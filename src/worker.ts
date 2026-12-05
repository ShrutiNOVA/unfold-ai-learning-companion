import { DurableObject } from 'cloudflare:workers'
import { advance, fresh, type State } from './tutor.ts'
import type { Action, Turn } from './contract.ts'
import { evaluator, type AiEnv } from './provider.ts'

interface Env extends AiEnv {
  RUNS: DurableObjectNamespace<TutorRun>
  ASSETS: Fetcher
}
interface Submission { revision: number; id: string; action: Action }
interface StoredRun {
  state: State
  expiresAt?: number
  last?: { id: string; revision: number; fingerprint?: string; turn: Turn }
}
type RunResponse = { status: number; body: Turn | { error: string } }
const expired: RunResponse = { status: 410, body: { error: 'This run expired. Start a new run to continue.' } }
const conflict: RunResponse = { status: 409, body: { error: 'This run has moved on. Start a new run to continue.' } }
const expiry = 30 * 60
const runCookie = 'unfold_run'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const secureHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
}
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { ...secureHeaders, 'Cache-Control': 'no-store', ...headers } })
const failure = (message: string, status: number) => json({ error: message }, status)

async function readSubmission(request: Request): Promise<Submission | undefined> {
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json' || !request.body) return
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let length = 0
  let body = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > 16_384) {
        await reader.cancel()
        return
      }
      body += decoder.decode(value, { stream: true })
    }
    const input = JSON.parse(body + decoder.decode()) as Submission
    if (!input || typeof input.id !== 'string' || !uuid.test(input.id) ||
      !Number.isInteger(input.revision) || input.revision < 0 || input.revision > 3) return
    const action = input.action
    if (action?.kind === 'solution') return { id: input.id, revision: input.revision, action: { kind: 'solution' } }
    if (action?.kind === 'attempt' && typeof action.answer === 'string' && action.answer.length <= 2000) {
      return { id: input.id, revision: input.revision, action: { kind: 'attempt', answer: action.answer } }
    }
  } catch {
    return
  } finally {
    reader.releaseLock()
  }
}

export class TutorRun extends DurableObject<Env> {
  private queue: Promise<unknown> = Promise.resolve()
  private retiring = false
  private active?: { submission: Submission; response: Promise<RunResponse> }

  private enqueue<T>(operation: () => Promise<T>) {
    const job = this.queue.then(operation)
    this.queue = job.catch(() => {})
    return job
  }

  initialise() {
    return this.enqueue(async () => {
      const expiresAt = Date.now() + expiry * 1000
      await this.ctx.storage.put('run', { state: fresh(), expiresAt })
      await this.ctx.storage.setAlarm(expiresAt)
    })
  }

  private async clearRun() {
    await this.ctx.storage.deleteAll()
    await this.ctx.storage.deleteAlarm()
  }

  retire() {
    if (this.retiring) return Promise.resolve(false)
    this.retiring = true
    return this.enqueue(async () => {
      const current = await this.readRun()
      if (!current) return false
      await this.clearRun()
      return true
    }).finally(() => { this.retiring = false })
  }

  private async readRun() {
    const current = await this.ctx.storage.get<StoredRun>('run')
    if (!current) return
    const expiresAt = current.expiresAt ?? await this.ctx.storage.getAlarm()
    if (expiresAt === null || expiresAt <= Date.now()) {
      await this.clearRun()
      return
    }
    return current
  }

  async alarm() {
    await this.enqueue(() => this.clearRun())
  }

  submit(submission: Submission): Promise<RunResponse> {
    const { action, id, revision } = submission
    if (this.retiring) return Promise.resolve(expired)
    if (this.active) {
      const pending = this.active.submission
      const sameAction = pending.action.kind === action.kind &&
        (action.kind === 'solution' || (pending.action.kind === 'attempt' && pending.action.answer === action.answer))
      return id === pending.id && revision === pending.revision && sameAction
        ? this.active.response
        : Promise.resolve({ status: 409, body: { error: 'Another turn is being reviewed for this run.' } })
    }
    const response = this.enqueue(async () => {
      const current = await this.readRun()
      if (!current) return expired
      // Store a per-run digest for retry identity without retaining the raw message.
      const content = JSON.stringify([this.ctx.id.toString(), action])
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content))
      const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
      if (current.last?.id === id) {
        return current.last.revision === revision && current.last.fingerprint === fingerprint
          ? { status: 200, body: current.last.turn }
          : conflict
      }
      if (revision !== current.state.turns || current.state.ended) return conflict
      const next = await advance(current.state, action, evaluator(this.env))
      const last = { id, revision, fingerprint, turn: next.turn }
      await this.ctx.storage.put('run', { ...current, state: next.state, last })
      return { status: 200, body: next.turn }
    }).finally(() => { this.active = undefined })
    this.active = { submission, response }
    return response
  }

}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) {
      const asset = await env.ASSETS.fetch(request)
      const headers = new Headers(asset.headers)
      for (const [key, value] of Object.entries(secureHeaders)) headers.set(key, value)
      return new Response(asset.body, { status: asset.status, headers })
    }
    if (request.method === 'GET' && url.pathname === '/api/health') return json({ status: 'ok' })
    if (request.method !== 'POST') return failure('Use POST for this operation.', 405)
    if (request.headers.get('Origin') !== url.origin) return failure('This request must come from Unfold.', 403)
    const matched = /^\/api\/runs\/([a-f0-9-]+)\/(turn|reset)$/.exec(url.pathname)
    const route = matched && uuid.test(matched[1]) ? matched : null
    const cookie = request.headers.get('Cookie')?.split(';').map(item => item.trim())
      .find(item => item.startsWith(runCookie + '='))?.slice(runCookie.length + 1)
    const existing = route && cookie && uuid.test(cookie)
      ? env.RUNS.getByName(`${route[1]}:${cookie}`) : undefined
    const secure = url.protocol === 'https:' ? '; Secure' : ''
    const cookieFor = (run: string, secret: string, age: number) =>
      `${runCookie}=${secret}; Path=/api/runs/${run}; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`

    try {
      if (url.pathname === '/api/run' || route?.[2] === 'reset') {
        if (route && (!existing || !await existing.retire())) return json(expired.body, expired.status)
        const run = crypto.randomUUID()
        const secret = crypto.randomUUID()
        await env.RUNS.getByName(`${run}:${secret}`).initialise()
        const response = json({ run, turns: 0 }, 201)
        response.headers.append('Set-Cookie', cookieFor(run, secret, expiry))
        if (route) response.headers.append('Set-Cookie', cookieFor(route[1], '', 0))
        return response
      }
      if (route?.[2] === 'turn') {
        if (!existing) return failure('This run expired. Start a new run to continue.', 410)
        const submission = await readSubmission(request)
        if (!submission) return failure('This submission could not be read.', 400)
        const result = await existing.submit(submission)
        return json(result.body, result.status)
      }
      return failure('Unknown route.', 404)
    } catch {
      return failure('Unfold could not complete the request. Please try again.', 503)
    }
  },
} satisfies ExportedHandler<Env>
