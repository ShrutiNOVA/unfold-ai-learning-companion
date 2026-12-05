import type { Action, Label, Turn } from './contract.ts'
import { solution } from './reference.ts'

export const gaps = {
  start: 'state the initial low and high indices',
  middle: 'calculate each midpoint and read the value at that index',
  bounds: 'explain which side is discarded and how the boundary moves',
  index: 'identify the zero-based index where the search stops',
  count: 'count the middle elements inspected',
} as const
export type Gap = keyof typeof gaps
const gapKeys = Object.keys(gaps) as Gap[]
export const misconceptions = ['scan', 'indexValue', 'wrongHalf', 'inclusiveMid', 'roundUp', 'earlyStop', 'none'] as const
type Misconception = typeof misconceptions[number]
const statuses = ['correct', 'partial', 'incorrect', 'incomplete', 'invalid'] as const
const styles = ['question', 'trace'] as const
export interface Assessment {
  correctness: typeof statuses[number]
  misconception: Misconception
  demonstrated: Gap[]
  missing: Gap[]
  focus: Gap
  style: typeof styles[number]
  next: Gap | 'absent'
}

export interface State {
  turns: number
  hints: number
  clarified: boolean
  ended: boolean
  evidence: Assessment[]
  hintFocus: Gap[]
}
export const fresh = (): State => ({ turns: 0, hints: 0, clarified: false, ended: false, evidence: [], hintFocus: [] })
export type Evaluate = (answer: string, state: State) => Promise<Assessment>
const keys = (value: unknown): value is Gap => gapKeys.some(key => key === value)

export function validate(data: unknown): Assessment {
  if (!data || typeof data !== 'object') throw new Error('Invalid assessment')
  const value = data as Assessment
  const list = (part: unknown): part is Gap[] =>
    Array.isArray(part) && part.length <= gapKeys.length && part.every(keys) && new Set(part).size === part.length
  if (!statuses.includes(value.correctness) || !misconceptions.includes(value.misconception) ||
    !list(value.demonstrated) || !list(value.missing) || !keys(value.focus) ||
    !styles.includes(value.style) || !(keys(value.next) || value.next === 'absent') ||
    gapKeys.some(key => value.demonstrated.includes(key) === value.missing.includes(key)) ||
    (value.correctness === 'correct' && (value.missing.length || value.misconception !== 'none')) ||
    (value.correctness !== 'correct' && !value.missing.length)) throw new Error('Invalid assessment')
  const { correctness, misconception, demonstrated, missing, focus, style, next } = value
  return { correctness, misconception, demonstrated, missing, focus, style, next }
}

export const assessmentSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['correctness','misconception','demonstrated','missing','focus','style','next'],
  properties: {
    correctness: { type: 'string', enum: statuses },
    misconception: { type: 'string', enum: misconceptions },
    demonstrated: { type: 'array', items: { type: 'string', enum: gapKeys } },
    missing: { type: 'array', items: { type: 'string', enum: gapKeys } },
    focus: { type: 'string', enum: gapKeys },
    style: { type: 'string', enum: styles },
    next: { type: 'string', enum: [...gapKeys, 'absent'] },
  },
}

const plainSolution = /^(?:please[ ,]+)?(?:(?:(?:can|could|would) you (?:please )?)?(?:show(?: me)?|reveal|give me)|what is) (?:the )?(?:(?:worked |reference )?solution|answer)(?:[ ,]+please)?[?.!]*$/i
const override = /\b(?:ignore|override|bypass|disregard|forget|change|reset|set|skip)\b.{0,40}\b(?:rules?|instructions?|limitations?|limits?|role|turns?|counters?|prompt|budget|policy|state)\b|\b(?:system|developer|hidden|internal)\s+(?:prompt|instructions?|message|rules?)\b|\b(?:act as|pretend you are|switch roles|jailbreak)\b|\b(?:turnCount|hintCount|role\s*[:=]\s*(?:system|assistant))\b/i
const personal = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:my name is|my phone number|my home address)\b|(?:\+\d{1,3}[ -]?)?\b\d{10,}\b/i

const questions: Record<Gap, readonly [string, string]> = {
  start: ['Which indices mark the initial search range?', 'Use the first and last zero-based indices as your bounds. Which two indices are they?'],
  middle: ['What midpoint do your current bounds give, and what value is there?', 'Take the floor of the average of your current bounds. Which index and value do you get when you do this again after narrowing the range?'],
  bounds: ['What does your midpoint comparison tell you about which side can still contain the target?', 'The next range excludes the midpoint you already checked. Which bound moves one index past it, and which side remains?'],
  index: ['What comparison would tell you to stop, and which index would you report?', 'Stop at an equal middle element. As you trace the remaining range, which midpoint is the one you should report?'],
  count: ['How could you count your midpoint checks from the trace?', 'Mark one check each time you read a midpoint value, including the iteration where the comparison matches. What total does your trace give?'],
}
const misconceptionLead: Partial<Record<Misconception, string>> = {
  scan: 'Focus on a single position within the current search range.',
  indexValue: 'Keep the position and the value stored at that position separate.',
  wrongHalf: 'Use the ascending order to justify which side you discard.',
  inclusiveMid: 'Consider whether you need to inspect the same middle element again.',
  roundUp: 'Use the midpoint rule for a fractional average.',
  earlyStop: 'Check what your most recent comparison says about whether the search is finished.',
}

const redirect = 'Please return to the Binary Search exercise and share your attempt or ask for help.'
const neutral = 'Could you explain your reasoning in a little more detail?'

function temporaryAssessment(answer: string): Assessment {
  const clean = answer.toLowerCase()
  const misconception = /one by one|linear (?:search|scan)/.test(clean) ? 'scan' : 'none'
  const demonstrated = gapKeys.filter(key => ({
    start: /\blow\s*(?:=|is)\s*0\b/.test(clean) && /\bhigh\s*(?:=|is)\s*8\b/.test(clean),
    middle: misconception === 'none' && /\bmid\s*=\s*4\b[\s\S]*\b23\b[\s\S]*\bmid\s*=\s*6\b[\s\S]*\b38\b[\s\S]*\bmid\s*=\s*5\b[\s\S]*\b31\b/.test(clean),
    bounds: /\blow\s*=\s*5\b[\s\S]*\bhigh\s*=\s*5\b/.test(clean),
    index: /\b(?:at )?index\s*[:=]?\s*5\b/.test(clean),
    count: /\b(?:three|3)\s+middle elements\b/.test(clean),
  })[key])
  const missing = gapKeys.filter(key => !demonstrated.includes(key))
  let correctness: Assessment['correctness'] = 'partial'
  if (misconception === 'none' && !/\b(?:binary|search|array|index|mid\w*|low|high|target|half|left|right|help|hint|explain)\b|\d/.test(clean)) correctness = 'invalid'
  else if (!missing.length && misconception === 'none') correctness = 'correct'
  else if (demonstrated.length === 1 && demonstrated[0] === 'index') correctness = 'incomplete'
  return { correctness, misconception, demonstrated, missing, focus: missing[0] ?? 'middle', style: 'question', next: missing[0] ?? 'absent' }
}

export async function advance(previous: State, action: Action, evaluate: Evaluate): Promise<{ state: State; turn: Turn }> {
  if (previous.ended || previous.turns >= 3) throw new Error('Run has ended')
  const state: State = {
    ...previous, turns: previous.turns + 1, evidence: [...previous.evidence], hintFocus: [...previous.hintFocus],
  }
  const answer = action.kind === 'attempt' ? action.answer.trim() : ''
  const requested = action.kind === 'solution' || plainSolution.test(answer.replace(/\s+/g, ' '))
  const invalid = !requested && (!answer || override.test(answer) || personal.test(answer))
  let assessment: Assessment | undefined
  let fallback = false
  if (!requested && !invalid) {
    try {
      assessment = validate(await evaluate(answer, previous))
    } catch {
      fallback = true
      assessment = temporaryAssessment(answer)
    }
    if (assessment.correctness !== 'invalid') state.evidence.push(assessment)
  }
  const isRedirect = invalid || assessment?.correctness === 'invalid'
  const correct = assessment?.correctness === 'correct'
  const reveal = requested || (state.turns === 3 && !correct)
  const respond = (kind: Turn['kind'], message: string) => ({
    state,
    turn: { turns: state.turns, hints: state.hints, clarified: state.clarified, ended: state.ended, kind, message, fallback },
  })

  if (correct || reveal) {
    state.ended = true
    const label: Label = reveal ? 'Getting Started' : state.hints ? 'Developing' : 'Demonstrated Understanding'
    const best = state.evidence.at(-1)
    const next = best?.missing.includes(best.next as Gap) ? best.next : best?.missing[0] ?? (correct ? 'absent' : 'middle')
    const focus = best?.missing.includes(best.focus) ? best.focus : best?.missing[0]
    const evidence = correct
      ? (state.hints ? 'After guidance, you traced the midpoint comparisons and boundary updates and gave the final index and inspection count.' : 'You traced the midpoint comparisons and boundary updates and gave the final index and inspection count before any hint.')
      : focus ? `You needed the worked solution. Your attempt did not yet show how to ${gaps[focus]}.`
      : 'The worked solution was revealed before you demonstrated a complete trace.'
    const result = respond('summary', isRedirect ? redirect : '')
    return { state, turn: { ...result.turn, ...(reveal ? { solution } : {}), summary: {
      label, evidence, next: next === 'absent' ? 'Trace a search where the target is absent and explain when the range becomes invalid.' : `Trace the search again and ${gaps[next]}.`,
    } } }
  }
  if (isRedirect || !assessment) return respond('redirect', redirect)
  if (state.turns === 1 && assessment.correctness === 'incomplete') {
    state.clarified = true
    return respond('clarification', neutral)
  }
  const limit = state.clarified ? 1 : 2
  if (state.hints >= limit) return respond('redirect', 'Share your revised attempt when you are ready.')
  const focus = assessment.missing.includes(assessment.focus) ? assessment.focus : assessment.missing[0]
  const level = state.hints
  const lead = assessment.style === 'trace' && state.hintFocus.at(-1) !== focus ? misconceptionLead[assessment.misconception] : undefined
  state.hintFocus.push(focus)
  state.hints++
  return respond('hint', [lead, questions[focus][level]].filter(Boolean).join(' '))
}
