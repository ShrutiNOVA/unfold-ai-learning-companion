import './style.css'
import { containsPersonalDetails } from '../src/private-input.ts'
import type { Action, Turn } from '../src/contract.ts'

import { byId, entry, paintProgress, render, setupPractice, welcome } from './presentation.ts'
const conversation = byId('conversation')
const composer = byId<HTMLFormElement>('composer')
const input = byId<HTMLTextAreaElement>('answer')
const send = byId<HTMLButtonElement>('submit')
const show = byId<HTMLButtonElement>('show')
const reset = byId<HTMLButtonElement>('reset')
const footer = byId('run-footer')
const status = byId('status')

setupPractice()
byId('submit-key').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

let run: string | undefined
let revision = 0
let ready = false
let pending = false
let ended = false
let retry: { id: string; revision: number; action: Action } | undefined
let inactive = false
const scrollToEntry = (entry: HTMLElement) => entry.scrollIntoView({ block: 'nearest' })

class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

function controls() {
  send.disabled = !ready || pending || ended || inactive
  show.disabled = !ready || pending || ended || inactive || Boolean(retry)
  input.readOnly = pending || Boolean(retry) || inactive
  reset.disabled = pending
  composer.hidden = ended || !ready
  footer.hidden = ready && !ended && !retry && !inactive
  byId('submit-label').textContent = retry ? 'Retry submission' : 'Send attempt'
  byId('run-footer-title').textContent = ended ? 'Run complete' : inactive ? 'Run expired' : 'Need a fresh start?'
  byId('run-footer-detail').textContent = ended ? 'Start again with a fresh attempt.' : 'Start a new run to reset your progress.'
  conversation.querySelector<HTMLButtonElement>('.chip')?.toggleAttribute('disabled', pending || ended || inactive || Boolean(retry))
}

async function post<T>(route: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(route, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new RequestError('The connection was interrupted. Try again to continue.', 0)
  }
  const json = await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new RequestError(json?.error ?? 'Unfold is temporarily unavailable. Please try again.', response.status)
  }
  if (!json) throw new RequestError('The response could not be read. Please try again.', response.status)
  return json as T
}

async function start(focus = false) {
  if (pending) return
  pending = true
  controls()
  status.classList.remove('error')
  status.textContent = 'Starting your run…'
  try {
    const created = await post<{ run: string }>(run ? `/api/runs/${run}/reset` : '/api/run', {}).catch(error => {
      if (run && error instanceof RequestError && error.status === 410) return post<{ run: string }>('/api/run', {})
      throw error
    })
    run = created.run
    revision = 0
    ready = true
    ended = false
    inactive = false
    retry = undefined
    input.value = ''
    conversation.replaceChildren()
    welcome(() => {
      if (input.value) { input.focus(); return }
      input.value = 'Can I have a hint?'
      input.focus()
    })
    paintProgress(0)
    status.textContent = ''
  } catch (error) {
    status.classList.add('error')
    status.textContent = error instanceof Error ? error.message : 'Could not start a run.'
  } finally {
    pending = false
    controls()
    if (status.classList.contains('error')) status.focus()
    else if (focus) input.focus()
  }
}

async function submit(action: Action) {
  if (!run || !ready || ended || pending || inactive) return
  if (!retry) {
    conversation.querySelector('.chip')?.remove()
    const privateDetails = action.kind === 'attempt' && containsPersonalDetails(action.answer)
    retry = { id: crypto.randomUUID(), revision, action: privateDetails ? { kind: 'attempt', answer: '' } : action }
    const description = privateDetails ? 'Personal details omitted' : action.kind === 'solution' ? 'Show solution' : action.answer.trim() || 'Empty submission'
    entry('You', description, 'learner')
    if (privateDetails) input.value = ''
  }
  pending = true
  controls()
  status.classList.remove('error')
  status.textContent = ''
  const loading = entry('Unfold tutor', 'Reviewing your turn…', 'loading')
  scrollToEntry(loading)
  let result: HTMLElement | undefined
  try {
    const turn = await post<Turn>(`/api/runs/${run}/turn`, retry)
    loading.remove()
    revision = turn.turns
    ended = turn.ended
    paintProgress(turn.turns, turn.hints, turn.clarified)
    result = render(turn)
    retry = undefined
    input.value = ''
  } catch (error) {
    loading.remove()
    inactive = error instanceof RequestError && (error.status === 409 || error.status === 410)
    if (inactive) retry = undefined
    status.classList.add('error')
    status.textContent = error instanceof Error ? error.message : 'Could not submit your turn.'
  } finally {
    pending = false
    controls()
    if (status.classList.contains('error')) {
      status.focus()
    } else if (ended && result) {
      result.focus({ preventScroll: true })
      result.scrollIntoView({ block: 'start' })
    } else {
      if (result) scrollToEntry(result)
      input.focus({ preventScroll: true })
    }
  }
}

composer.addEventListener('submit', event => {
  event.preventDefault()
  void submit({ kind: 'attempt', answer: input.value })
})
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.isComposing && !send.disabled) {
    event.preventDefault()
    composer.requestSubmit()
  }
})
show.addEventListener('click', () => void submit({ kind: 'solution' }))
reset.addEventListener('click', () => void start(true))
void start()
