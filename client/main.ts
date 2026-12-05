import './style.css'
import { array, objective, introduction, steps, important, task } from '../src/concept.ts'
import { containsPersonalDetails } from '../src/private-input.ts'
import type { Action, Turn } from '../src/contract.ts'

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const conversation = byId('conversation')
const composer = byId<HTMLFormElement>('composer')
const input = byId<HTMLTextAreaElement>('answer')
const send = byId<HTMLButtonElement>('submit')
const show = byId<HTMLButtonElement>('show')
const reset = byId<HTMLButtonElement>('reset')
const footer = byId('run-footer')
const status = byId('status')
const dialog = byId<HTMLDialogElement>('concept')

function el<K extends keyof HTMLElementTagNameMap>(tag: K, value?: string, style?: string) {
  const element = document.createElement(tag)
  if (value) element.textContent = value
  if (style) element.className = style
  return element
}

for (const [index, value] of array.entries()) {
  const cell = el('li')
  cell.setAttribute('aria-label', `Index ${index}, value ${value}`)
  cell.append(el('strong', String(value)), el('small', String(index)))
  byId('array').append(cell)
}
for (const item of task) byId('requirements').append(el('li', item))

const notes = byId('concept-body')
notes.append(el('p', objective), el('h3', 'What is Binary Search?'), el('p', introduction),
  el('h3', 'How does it work?'), el('p', 'For an array sorted in ascending order:'))
const instructions = el('ol')
const considerations = el('ul')
for (const step of steps) instructions.append(el('li', step))
for (const point of important) considerations.append(el('li', point))
notes.append(instructions, el('h3', 'Important points'), considerations)
byId<HTMLButtonElement>('concept-open').addEventListener('click', () => dialog.showModal())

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

function entry(label: string, content: string, style = '') {
  const item = el('article', undefined, `message ${style}`)
  item.append(el('p', label, 'message-label'), el('p', content, 'message-content'))
  conversation.append(item)
  return item
}

function paintProgress(turns: number, hints = 0, clarified = false) {
  byId('progress-label').textContent = `${turns} of 3 turns used`
  byId('hint-budget').textContent = turns === 0 ? 'Up to 2 hints' : `${hints} of ${clarified ? 1 : 2} hints used`
  document.querySelectorAll('.ticks i').forEach((tick, index) => tick.classList.toggle('spent', index < turns))
}

function controls() {
  send.disabled = !ready || pending || ended || inactive
  show.disabled = !ready || pending || ended || inactive || Boolean(retry)
  input.readOnly = pending || Boolean(retry) || inactive
  reset.disabled = pending
  composer.hidden = ended || !ready
  footer.hidden = ready && !ended && !retry && !inactive
  send.firstChild!.textContent = retry ? 'Retry submission ' : 'Send attempt '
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

function section(title: string, style: string) {
  const box = el('section', undefined, style)
  const heading = el('h3', title)
  heading.tabIndex = -1
  box.append(heading)
  conversation.append(box)
  return box
}

function replay(solution: NonNullable<Turn['solution']>) {
  const panel = el('div', undefined, 'replay')
  const caption = el('p', undefined, 'replay-caption')
  caption.setAttribute('role', 'status')
  const cells = el('ol', undefined, 'array replay-array')
  cells.setAttribute('aria-label', 'Search range by value and index')
  const previous = el('button', '← Previous', 'quiet')
  const next = el('button', 'Next →', 'quiet')
  previous.type = next.type = 'button'
  const buttons = el('div', undefined, 'replay-actions')
  buttons.append(previous, next)
  panel.append(caption, cells, buttons)

  const elements = array.map((value, index) => {
    const cell = el('li')
    cell.append(el('strong', String(value)), el('small', String(index)))
    cells.append(cell)
    return cell
  })
  let index = 0
  function paint() {
    const { low, high, mid, value, decision } = solution.rows[index]
    caption.textContent = `Step ${index + 1} of ${solution.rows.length}. Midpoint ${mid} holds ${value}. ${decision}`
    elements.forEach((cell, position) => {
      const outside = position < low || position > high
      cell.classList.toggle('outside', outside)
      cell.classList.toggle('midpoint', position === mid)
      cell.setAttribute('aria-label', `Index ${position}, value ${array[position]}${outside ? ', discarded' : position === mid ? ', midpoint' : ', in range'}`)
    })
    previous.setAttribute('aria-disabled', String(index === 0))
    next.setAttribute('aria-disabled', String(index === solution.rows.length - 1))
  }
  previous.addEventListener('click', () => { if (index > 0) { index--; paint() } })
  next.addEventListener('click', () => { if (index < solution.rows.length - 1) { index++; paint() } })
  paint()
  return panel
}

function render(turn: Turn) {
  let firstResult: HTMLElement | undefined
  if (turn.fallback) entry('Temporary fallback', 'The AI tutor is temporarily unavailable. Feedback is limited for this turn.', 'notice')
  if (turn.message) {
    const label = turn.kind === 'hint' ? `Hint ${turn.hints}` : turn.kind === 'clarification' ? 'Clarification' : 'Unfold tutor'
    firstResult = entry(label, turn.message, turn.kind === 'hint' ? 'hint' : '')
  }
  if (turn.solution) {
    const box = section('Worked solution', 'worked')
    firstResult = box.querySelector('h3')!
    const solution = turn.solution
    const rows = el('ol', undefined, 'trace')
    for (const row of solution.rows) {
      const step = el('li')
      step.append(el('code', `low ${row.low} · high ${row.high} · mid ${row.mid} · value ${row.value}`),
        el('p', row.decision))
      rows.append(step)
    }
    box.append(replay(solution), rows, el('p', `Found at index ${solution.index} after inspecting ${solution.inspected} middle elements.`),
      el('p', solution.explanation))
  }
  if (turn.summary) {
    const box = section('Understanding summary', 'report')
    if (!turn.solution) firstResult = box.querySelector('h3')!
    box.append(el('p', turn.summary.label, 'report-label'), el('p', turn.summary.evidence),
      el('h4', 'Your next step'), el('p', turn.summary.next))
  }
  return firstResult
}

async function start(focus = false) {
  if (pending) return
  pending = true
  controls()
  status.classList.remove('error')
  status.textContent = 'Starting your run…'
  try {
    const created = await post<{ run: string }>(run ? `/api/runs/${run}/reset` : '/api/run', {})
    run = created.run
    revision = 0
    ready = true
    ended = false
    inactive = false
    retry = undefined
    input.value = ''
    conversation.replaceChildren()
    entry('Unfold tutor', 'Walk me through your search. If you get stuck, send a question and we’ll take it one step at a time.')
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
show.addEventListener('click', () => void submit({ kind: 'solution' }))
reset.addEventListener('click', () => void start(true))
void start()

const compact = window.matchMedia('(max-width: 720px)')
const checklist = document.querySelector<HTMLDetailsElement>('.checklist')!
function setChecklist(event: Pick<MediaQueryList, 'matches'>) {
  checklist.open = !event.matches
}
setChecklist(compact)
compact.addEventListener('change', setChecklist)
