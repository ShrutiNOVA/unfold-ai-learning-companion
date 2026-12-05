import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { Action, Turn } from '../src/contract.ts'
import { reportedAnswer } from './trace-fixture.ts'

const origin = process.env.UNFOLD_TEST_URL
assert.ok(origin, 'Set UNFOLD_TEST_URL to a running Unfold URL')
const post = (path: string, payload: unknown, cookie = '', from = origin) =>
  fetch(origin + path, {
    method: 'POST',
    headers: { Origin: from!, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

async function start(previous?: { run: string; cookie: string }) {
  const response = await post(previous ? `/api/runs/${previous.run}/reset` : '/api/run', {}, previous?.cookie)
  assert.equal(response.status, 201)
  const header = response.headers.getSetCookie()[0]
  assert.match(header, /HttpOnly/)
  assert.match(header, /SameSite=Strict/)
  if (origin!.startsWith('https:')) assert.match(header, /; Secure/)
  const { run } = await response.json() as { run: string }
  assert.ok(header.includes(`Path=/api/runs/${run};`))
  return { run, cookie: header.split(';')[0] }
}

function submit(session: { run: string; cookie: string }, payload: unknown, from = origin) {
  return post(`/api/runs/${session.run}/turn`, payload, session.cookie, from)
}

const payload = (revision: number, action: Action = { kind: 'attempt', answer: '' }) =>
  ({ revision, id: randomUUID(), action })

test('API serializes submissions sharing a revision and replays a duplicate', async () => {
  const cookie = await start()
  const a = payload(0)
  const b = payload(0)
  const [first, second] = await Promise.all([submit(cookie, a), submit(cookie, b)])
  assert.deepEqual([first.status, second.status].sort(), [200, 409])
  const winner = first.ok ? a : b
  const original = await (first.ok ? first : second).json()
  const replay = await submit(cookie, winner)
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), original)
  const next = await submit(cookie, payload(1))
  assert.equal((await next.json() as Turn).turns, 2)
})

test('API honors third-turn reveal and rejects a fourth submission', async () => {
  const cookie = await start()
  for (let revision = 0; revision < 3; revision++) {
    const response = await submit(cookie, payload(revision))
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const turn = await response.json() as Turn
    assert.equal(turn.turns, revision + 1)
    assert.equal(turn.hints, 0)
    assert.equal(Boolean(turn.solution), revision === 2)
    assert.equal(turn.summary?.label, revision === 2 ? 'Getting Started' : undefined)
  }
  assert.equal((await submit(cookie, payload(3, { kind: 'solution' }))).status, 409)
})

test('API reset retires the previous run and resets counters', async () => {
  const previous = await start()
  const resolved = await submit(previous, payload(0, { kind: 'solution' }))
  assert.equal((await resolved.json() as Turn).summary?.label, 'Getting Started')
  const current = await start(previous)
  assert.notEqual(previous.run, current.run)
  assert.equal((await submit(previous, payload(0))).status, 410)
  const nextTurn = await submit(current, payload(0))
  assert.equal((await nextTurn.json() as Turn).turns, 1)
})

test('two open tabs keep separate counters and cannot spend each other’s turns', async () => {
  const [left, right] = await Promise.all([start(), start()])
  const crossed = await submit({ run: right.run, cookie: left.cookie }, payload(0, { kind: 'solution' }))
  assert.equal(crossed.status, 410)
  for (const session of [left, right]) {
    const response = await submit(session, payload(0))
    assert.equal(response.status, 200)
    assert.equal((await response.json() as Turn).turns, 1)
  }
  await start(left)
  assert.equal((await submit(left, payload(1))).status, 410)
  const stillActive = await submit(right, payload(1))
  assert.equal((await stillActive.json() as Turn).turns, 2)
})

test('API validates origin, action, revision and request size', async () => {
  const cookie = await start()
  assert.equal((await submit(cookie, payload(0), 'https://example.com')).status, 403)
  assert.equal((await submit(cookie, { ...payload(3), revision: -1 })).status, 400)
  assert.equal((await submit(cookie, { ...payload(0), action: { kind: 'other' } })).status, 400)
  assert.equal((await submit(cookie, { ...payload(0), padding: 'p'.repeat(17_000) })).status, 400)
  const valid = await submit(cookie, payload(0))
  assert.equal((await valid.json() as Turn).turns, 1)
})


test('public HTML sets browser security headers and exposes no worked solution', async () => {
  const response = await fetch(origin!)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.match(response.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
  const html = await response.text()
  assert.match(html, /Target <strong>31/)
  assert.doesNotMatch(html, /Found at index 5|31 is greater\. Set low = 5/)
})


test('reported complete trace ends on the first HTTP turn with zero hints', async () => {
  const run = await start()
  const response = await submit(run, payload(0, { kind: 'attempt', answer: reportedAnswer }))
  assert.equal(response.status, 200)
  const turn = await response.json() as Turn
  assert.equal(turn.turns, 1)
  assert.equal(turn.hints, 0)
  assert.equal(turn.ended, true)
  assert.equal(turn.summary?.label, 'Demonstrated Understanding')
  assert.equal(turn.solution, undefined)
  assert.equal((await submit(run, payload(1))).status, 409)
})

test('a reused request ID cannot replay a different action', async () => {
  const run = await start()
  const first = payload(0)
  assert.equal((await submit(run, first)).status, 200)
  const changed = await submit(run, { ...first, action: { kind: 'solution' } })
  assert.equal(changed.status, 409)
  assert.equal((await changed.json() as Turn).solution, undefined)
  const exact = await submit(run, first)
  assert.equal(exact.status, 200)
  assert.equal((await exact.json() as Turn).turns, 1)
})

test('reset requires an active matching run and concurrent reset takes effect once', async () => {
  const run = await start()
  const unrelated = await start()
  const path = `/api/runs/${run.run}/reset`
  assert.equal((await post(path, {}, unrelated.cookie)).status, 410)
  const responses = await Promise.all([post(path, {}, run.cookie), post(path, {}, run.cookie)])
  assert.deepEqual(responses.map(response => response.status).sort(), [201, 410])
  const replacement = responses.find(response => response.status === 201)!
  const { run: replacementId } = await replacement.json() as { run: string }
  const cookie = replacement.headers.getSetCookie()[0].split(';')[0]
  assert.equal((await submit(run, payload(0))).status, 410)
  const next = await submit({ run: replacementId, cookie }, payload(0))
  assert.equal((await next.json() as Turn).turns, 1)
})

test('rapid identical burst returns one logical response and never advances twice', async () => {
  const run = await start()
  const first = payload(0, { kind: 'attempt', answer: 'I check the elements one by one.' })
  const responses = await Promise.all(Array.from({ length: 8 }, () => submit(run, first)))
  assert.ok(responses.every(response => response.status === 200))
  const turns = await Promise.all(responses.map(response => response.json() as Promise<Turn>))
  assert.ok(turns.every(turn => JSON.stringify(turn) === JSON.stringify(turns[0])))
  assert.equal(turns[0].turns, 1)
  assert.equal(turns[0].hints, 1)
  const next = await submit(run, payload(1))
  assert.equal((await next.json() as Turn).turns, 2)
})

test('reset and a racing old submission cannot inject state into the replacement', async () => {
  const old = await start()
  const [previous, fresh] = await Promise.all([submit(old, payload(0)), start(old)])
  assert.ok([200, 409, 410].includes(previous.status))
  assert.equal((await submit(old, payload(1))).status, 410)
  const recovered = await submit(fresh, payload(0, { kind: 'solution' }))
  const turn = await recovered.json() as Turn
  assert.equal(turn.turns, 1)
  assert.equal(turn.hints, 0)
  assert.equal(turn.summary?.label, 'Getting Started')
})

test('oversize answers and malformed JSON do not spend a learner turn', async () => {
  const run = await start()
  assert.equal((await submit(run, payload(0, { kind: 'attempt', answer: 'a'.repeat(2001) }))).status, 400)
  const malformed = await fetch(origin + `/api/runs/${run.run}/turn`, {
    method: 'POST', headers: { Origin: origin!, Cookie: run.cookie, 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(malformed.status, 400)
  const response = await submit(run, payload(0))
  assert.equal((await response.json() as Turn).turns, 1)
})

test('published JS assets contain no checked provider or answer-key markers', async () => {
  const html = await (await fetch(origin!)).text()
  const sources = Array.from(html.matchAll(/<script\b[^>]+src="([^"]+)"/g), match => new URL(match[1], origin))
  assert.ok(sources.length > 0)
  for (const source of sources) {
    assert.equal(source.origin, origin)
    const response = await fetch(source)
    assert.equal(response.status, 200)
    const code = await response.text()
    assert.doesNotMatch(code, /GROQ_API_KEY|api\.groq\.com|You semantically evaluate|31 is greater\. Set low = 5/)
  }
})
