import { array, objective, introduction, steps, important, task } from '../src/concept.ts'
import type { Turn } from '../src/contract.ts'

export const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

function el<K extends keyof HTMLElementTagNameMap>(tag: K, value?: string, style?: string) {
  const element = document.createElement(tag)
  if (value) element.textContent = value
  if (style) element.className = style
  return element
}

function values(list: HTMLElement) {
  return array.map((value, index) => {
    const cell = el('li')
    cell.setAttribute('aria-label', `Index ${index}, value ${value}`)
    cell.append(el('strong', String(value)), el('small', String(index)))
    list.append(cell)
    return cell
  })
}

export function setupPractice() {
  values(byId('array'))
  for (const item of task) byId('requirements').append(el('li', item))

  const notes = byId('concept-body')
  const instructions = el('ol')
  const considerations = el('ul')
  for (const step of steps) instructions.append(el('li', step))
  for (const point of important) considerations.append(el('li', point))
  notes.append(
    el('h3', 'Learning objective'), el('p', objective, 'objective'),
    el('h3', 'What is binary search?'), el('p', introduction),
    el('h3', 'How it works'), el('p', 'For an array sorted in ascending order:'), instructions,
    el('h3', 'Important points'), considerations,
  )

  const dialog = byId<HTMLDialogElement>('concept')
  const trigger = byId<HTMLButtonElement>('concept-open')
  trigger.addEventListener('click', () => dialog.showModal())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
  dialog.addEventListener('close', () => trigger.focus())

  const compact = window.matchMedia('(max-width: 880px)')
  const checklist = document.querySelector<HTMLDetailsElement>('.checklist')!
  const order = () => { checklist.open = !compact.matches }
  order()
  compact.addEventListener('change', order)
}

export function entry(label: string, content: string, style = '') {
  const item = el('article', undefined, `message ${style}`)
  const isNote = style === 'notice'
  const mark = el('span', isNote ? '!' : style === 'learner' ? 'Y' : '✳', 'message-mark')
  mark.setAttribute('aria-hidden', 'true')
  const copy = el('div', undefined, 'message-copy')
  copy.append(el('p', label, 'message-label'), el('p', content, 'message-content'))
  if (style === 'loading') {
    const dots = el('span', undefined, 'thinking')
    dots.setAttribute('aria-hidden', 'true')
    dots.append(el('i'), el('i'), el('i'))
    copy.append(dots)
  }
  item.append(mark, copy)
  byId('conversation').append(item)
  return item
}

export function welcome(onHint: () => void) {
  const message = entry('Unfold tutor', 'How would you find the target? Walk me through each check and what you do next.', 'welcome')
  const action = el('button', 'Ask for a hint', 'button chip')
  action.type = 'button'
  action.addEventListener('click', onHint)
  message.querySelector('.message-copy')!.append(action)
}

export function paintProgress(turns: number, hints = 0, clarified = false) {
  byId('progress-label').textContent = `${turns} of 3 turns used`
  byId('hint-budget').textContent = turns === 0 ? 'Up to 2 hints' : `${hints} of ${clarified ? 1 : 2} hints used`
  document.querySelectorAll('.ticks i').forEach((tick, index) => tick.classList.toggle('spent', index < turns))
}

function section(title: string, style: string) {
  const box = el('section', undefined, style)
  const heading = el('h3', title)
  heading.tabIndex = -1
  box.append(heading)
  byId('conversation').append(box)
  return { box, heading }
}

function replay(solution: NonNullable<Turn['solution']>) {
  const panel = el('div', undefined, 'replay')
  const caption = el('p', undefined, 'replay-caption')
  caption.setAttribute('role', 'status')
  const cells = el('ol', undefined, 'array replay-array')
  cells.setAttribute('aria-label', 'Search range by value and index')
  const elements = values(cells)
  const previous = el('button', '← Previous', 'button secondary')
  const next = el('button', 'Next →', 'button secondary')
  previous.type = next.type = 'button'
  const markers = el('div', undefined, 'replay-markers')
  markers.setAttribute('aria-hidden', 'true')
  const steps = solution.rows.map(() => {
    const step = el('i')
    markers.append(step)
    return step
  })
  const buttons = el('div', undefined, 'replay-actions')
  buttons.append(previous, markers, next)
  panel.append(caption, cells, buttons)

  let index = 0
  function paint() {
    const { low, high, mid, value, decision } = solution.rows[index]
    caption.textContent = `Step ${index + 1} of ${solution.rows.length}. Midpoint ${mid} holds ${value}. ${decision}`
    for (const [position, cell] of elements.entries()) {
      const outside = position < low || position > high
      cell.classList.toggle('outside', outside)
      cell.classList.toggle('midpoint', position === mid)
      cell.setAttribute('aria-label', `Index ${position}, value ${array[position]}${outside ? ', discarded' : position === mid ? ', midpoint' : ', in range'}`)
    }
    steps.forEach((step, position) => step.classList.toggle('current', position === index))
    previous.setAttribute('aria-disabled', String(index === 0))
    next.setAttribute('aria-disabled', String(index === solution.rows.length - 1))
  }
  previous.addEventListener('click', () => { if (index > 0) { index--; paint() } })
  next.addEventListener('click', () => { if (index < solution.rows.length - 1) { index++; paint() } })
  paint()
  return panel
}

export function render(turn: Turn) {
  let firstResult: HTMLElement | undefined
  if (turn.fallback) entry('Temporary fallback', 'The AI tutor is temporarily unavailable. Offline verification is active.', 'notice')
  if (turn.message) {
    const label = turn.kind === 'hint' ? `Hint ${turn.hints}` : turn.kind === 'clarification' ? 'Clarification' : 'Unfold tutor'
    firstResult = entry(label, turn.message, turn.kind === 'hint' ? 'hint' : '')
  }
  if (turn.solution) {
    const { box, heading } = section('Worked solution', 'worked')
    firstResult = heading
    const solution = turn.solution
    const trace = el('details', undefined, 'trace-detail')
    trace.append(el('summary', 'Full trace'))
    const rows = el('ol', undefined, 'trace')
    for (const row of solution.rows) {
      const step = el('li')
      step.append(el('code', `low ${row.low} · high ${row.high} · mid ${row.mid} · value ${row.value}`), el('p', row.decision))
      rows.append(step)
    }
    trace.append(rows)
    box.append(replay(solution), el('p', `Found at index ${solution.index} after inspecting ${solution.inspected} middle elements.`, 'worked-result'),
      el('p', solution.explanation), trace)
  }
  if (turn.summary) {
    const { box, heading } = section('Understanding summary', 'report')
    if (!turn.solution) firstResult = heading
    const next = el('div', undefined, 'next-step')
    next.append(el('h4', 'Your next step'), el('p', turn.summary.next))
    box.append(el('p', turn.summary.label, 'report-label'), el('p', turn.summary.evidence), next)
  }
  return firstResult
}
