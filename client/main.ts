import './style.css'
import { array, objective, introduction, steps, important, task } from '../src/concept.ts'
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

let revision = 0
let ready = false
let pending = false
let ended = false
let retry: { id: string; revision: number; action: Action } | undefined

function entry(label: string, content: string, student = false) {
  const item = el('article', undefined, student ? 'message learner' : 'message')
  item.append(el('p', label, 'message-label'), el('p', content, 'message-content'))
  conversation.append(item)
}

function paintProgress(turns: number) {
  byId('progress-label').textContent = `${turns} of 3 turns used`
  document.querySelectorAll('.ticks i').forEach((tick, index) => tick.classList.toggle('spent', index < turns))
}

function controls() {
  send.disabled = !ready || pending || ended
  show.disabled = !ready || pending || ended || Boolean(retry)
  input.readOnly = pending || Boolean(retry)
  reset.disabled = pending
  composer.hidden = ended || !ready
  footer.hidden = ready && !ended
  send.firstChild!.textContent = retry ? 'Retry submission ' : 'Send attempt '
}

async function post<T>(route: string, body: unknown): Promise<T> {
  const response = await fetch(route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error ?? 'Something went wrong.')
  return result as T
}

function section(title: string, style: string) {
  const box = el('section', undefined, style)
  box.append(el('h3', title))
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
    previous.disabled = index === 0
    next.disabled = index === solution.rows.length - 1
  }
  previous.addEventListener('click', () => { index--; paint(); if (previous.disabled) next.focus() })
  next.addEventListener('click', () => { index++; paint(); if (next.disabled) previous.focus() })
  paint()
  return panel
}

function render(turn: Turn) {
  if (turn.fallback) entry('Temporary fallback', 'The AI tutor is temporarily unavailable. Feedback is limited for this turn.')
  if (turn.message) {
    const label = turn.kind === 'hint' ? `Hint ${turn.hints}` : turn.kind === 'clarification' ? 'Clarification' : 'Unfold tutor'
    entry(label, turn.message)
  }
  if (turn.solution) {
    const box = section('Worked solution', 'worked')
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
    box.append(el('p', turn.summary.label, 'report-label'), el('p', turn.summary.evidence),
      el('h4', 'Your next step'), el('p', turn.summary.next))
  }
}

async function start(focus = false) {
  if (pending) return
  pending = true
  controls()
  status.textContent = 'Starting your run…'
  try {
    await post('/api/run', {})
    revision = 0
    ready = true
    ended = false
    retry = undefined
    input.value = ''
    conversation.replaceChildren()
    entry('Unfold tutor', 'Share your Binary Search trace when you’re ready. You can ask for help at any point.')
    paintProgress(0)
    status.textContent = ''
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Could not start a run.'
  } finally {
    pending = false
    controls()
    if (focus) input.focus()
  }
}

async function submit(action: Action) {
  if (!ready || ended || pending) return
  retry ??= { id: crypto.randomUUID(), revision, action }
  pending = true
  controls()
  status.textContent = 'Reviewing your turn…'
  try {
    const turn = await post<Turn>('/api/turn', retry)
    const accepted = retry.action
    entry('You', accepted.kind === 'solution' ? 'Show solution' : accepted.answer.trim() || 'Empty submission', true)
    revision = turn.turns
    ended = turn.ended
    paintProgress(turn.turns)
    render(turn)
    retry = undefined
    input.value = ''
    status.textContent = ''
    conversation.scrollTop = conversation.scrollHeight
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Could not submit your turn.'
    footer.hidden = false
  } finally {
    pending = false
    controls()
    if (retry) footer.hidden = false
    if (ended) reset.focus()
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
