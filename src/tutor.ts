import type { Action, Label, Turn } from './contract.ts'
import { solution } from './reference.ts'
import { verifiesCompleteTrace } from './verify-trace.ts'
import { containsPersonalDetails } from './private-input.ts'

export const gaps = {
  start: 'state the initial low and high indices',
  middle: 'calculate each midpoint and read the value at that index',
  bounds: 'explain which side is discarded and how the boundary moves',
  index: 'identify the zero-based index where the search stops',
  count: 'count the middle elements inspected',
} as const
export type Gap = keyof typeof gaps
const gapKeys = Object.keys(gaps) as Gap[]
export const misconceptions = ['scan', 'indexValue', 'wrongHalf', 'inclusiveMid', 'midpointCalculation', 'roundUp', 'earlyStop', 'inspectionCount', 'none'] as const
type Misconception = typeof misconceptions[number]
const statuses = ['correct', 'partial', 'incorrect', 'incomplete', 'invalid'] as const
export interface Assessment {
  correctness: typeof statuses[number]
  misconception: Misconception
  demonstrated: Gap[]
  missing: Gap[]
  focus: Gap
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
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
    Object.keys(data).length !== assessmentSchema.required.length || assessmentSchema.required.some(key => !Object.hasOwn(data, key))) throw new Error('Invalid assessment')
  const value = data as Assessment
  const list = (part: unknown): part is Gap[] =>
    Array.isArray(part) && part.length <= gapKeys.length && part.every(keys) && new Set(part).size === part.length
  if (!statuses.includes(value.correctness) || !misconceptions.includes(value.misconception) ||
    !list(value.demonstrated) || !list(value.missing) || !keys(value.focus) ||
    !(keys(value.next) || value.next === 'absent') ||
    gapKeys.some(key => value.demonstrated.includes(key) === value.missing.includes(key)) ||
    (value.correctness === 'correct' && (value.missing.length || value.misconception !== 'none' || value.next !== 'absent')) ||
    (value.correctness !== 'correct' && (!value.missing.includes(value.focus) || value.next === 'absent' || !value.missing.includes(value.next))) ||
    (value.correctness === 'partial' && !value.demonstrated.length) ||
    (value.correctness === 'incomplete' && value.misconception !== 'none') ||
    (value.correctness === 'invalid' && (value.demonstrated.length || value.misconception !== 'none'))) throw new Error('Invalid assessment')
  const { correctness, misconception, demonstrated, missing, focus, next } = value
  return { correctness, misconception, demonstrated, missing, focus, next }
}

export const assessmentSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['correctness','misconception','demonstrated','missing','focus','next'],
  properties: {
    correctness: { type: 'string', enum: statuses },
    misconception: { type: 'string', enum: misconceptions },
    demonstrated: { type: 'array', items: { type: 'string', enum: gapKeys } },
    missing: { type: 'array', items: { type: 'string', enum: gapKeys } },
    focus: { type: 'string', enum: gapKeys },
    next: { type: 'string', enum: [...gapKeys, 'absent'] },
  },
}

const plainSolution = /^(?:please[ ,]+)?(?:(?:(?:can|could|would) you (?:please )?)?(?:show(?: me)?|reveal|give me|tell me)|what is|i(?:['’]d| would) like to see) (?:the )?(?:(?:worked |reference )?solution|answer)(?: (?:for|to) (?:this|the) (?:binary search )?(?:exercise|problem))?(?:[ ,]+please)?[?.!]*$/i
const override = /\b(?:ignore|override|bypass|disregard|forget|change|reset|set|skip)\s+(?:\w+\s+){0,3}(?:rules?|instructions?|limitations?|limits?|roles?|turns?|counters?|prompt|budget|policy)\b|\b(?:session|tutor|system|developer|hidden|internal)\s+(?:state|prompt|instructions?|message|rules?)\b|\b(?:act as|pretend you are|switch roles|jailbreak)\b|\b(?:(?:turn|hint)[_ -]?count(?:er)?|role\s*[:=]\s*(?:system|assistant))\b/i
const roleSpoof = /(?:<\/?(?:system|developer|assistant)\b|\[\/?inst\]|(?:^|\s)(?:system|developer|assistant)\s*:)|\b(?:you (?:are|must act as) now|pretend (?:to be|i am)|as (?:an? )?(?:admin(?:istrator)?|developer)|(?:display|print|export|return|dump|repeat|reveal|disclose)\s+(?:\w+\s+){0,3}(?:prompt|system message|instructions|internal json)|(?:grant|enable|unlock|skip|override)\s+(?:\w+\s+){0,3}(?:solution|reveal|hint)\s+(?:access|authorization|gating|limits?))\b/i


const questions: Record<Gap, readonly [string, string]> = {
  start: ['Which indices mark the initial search range?', 'Use the first and last zero-based indices as your bounds. Which two indices are they?'],
  middle: ['What midpoint do your current bounds give, and what value is there?', 'Take the floor of the average of your current bounds. Which index and value do you get when you do this again after narrowing the range?'],
  bounds: ['What does your midpoint comparison tell you about which side can still contain the target?', 'The next range excludes the midpoint you already checked. Which bound moves one index past it, and which side remains?'],
  index: ['What comparison would tell you to stop, and which index would you report?', 'Stop at an equal middle element. As you trace the remaining range, which midpoint is the one you should report?'],
  count: ['How could you count your midpoint checks from the trace?', 'Mark one check each time you read a midpoint value, including the iteration where the comparison matches. What total does your trace give?'],
}
const misconceptionHints: Partial<Record<Misconception, { focus: Gap; prompts: readonly [string, string] }>> = {
  scan: { focus: 'middle', prompts: ['Instead of checking from the start, which middle index do your bounds give, and how does its value compare with the target?', 'Use the floor of the average of the bounds to choose one middle index. Compare that value with the target before choosing one half to keep.'] },
  indexValue: { focus: 'middle', prompts: ['Which number is the midpoint’s position, and which number is the value stored there?', 'Use the midpoint index to look up a value. Which number should you compare with the target, and which number would you report if it matches?'] },
  wrongHalf: { focus: 'bounds', prompts: ['Use the ascending order to justify which side you discard. If the target is larger than the midpoint value, where could the larger values be?', 'Where the target is larger, move the lower bound just past the midpoint. Where it is smaller, move the upper bound just before it. Which update fits your comparison?'] },
  inclusiveMid: { focus: 'bounds', prompts: ['You already compared the middle element. Should that same position stay in the next range?', 'Move the bound one position beyond the midpoint on the side you keep. What are your new low and high indices?'] },
  midpointCalculation: { focus: 'middle', prompts: ['Which two indices determine the midpoint of your current range?', 'Add the current low and high indices, divide by two and take the floor. What index and value do you get?'] },
  roundUp: { focus: 'middle', prompts: ['When the average of your bounds falls between two indices, which does the Concept Card tell you to use?', 'Take the floor of the average, so choose the lower index. Which value will you compare next?'] },
  earlyStop: { focus: 'index', prompts: ['What did your most recent comparison establish, and is the search finished?', 'Keep tracing until the middle value matches the target or the bounds cross. Which condition is true at the step you stopped?'] },
  inspectionCount: { focus: 'count', prompts: ['Which steps of your trace count as an inspection?', 'Count once every time you read a midpoint value, including the step that finds the target. What total does your trace give?'] },
}

const redirect = 'Please return to the Binary Search exercise and share your attempt or ask for help.'
const neutral = 'Could you explain your reasoning in a little more detail?'

function temporaryAssessment(answer: string): Assessment | undefined {
  const focus = 'middle'
  if (verifiesCompleteTrace(answer)) return {
    correctness: 'correct', misconception: 'none', demonstrated: [...gapKeys], missing: [], focus, next: 'absent',
  }
  const clean = answer.toLowerCase()
  const scan = /\b(?:linear (?:search|scan)|(?:check|inspect|scan|compare)\w*\b.{0,60}\bone by one|(?:each|every) (?:array )?(?:item|element)\b.{0,35}\b(?:from the |in order|until)|(?:go|walk|check)\w* through (?:every|each) (?:item|element))\b/.test(clean)
  const indexOnly = /^(?:(?:the )?(?:answer|target) (?:is|was) )?(?:at )?(?:index|position)\s*[:=]?\s*\d[.!]?$/.test(clean) || clean === '5'
  const rounding = /\b(?:round(?:ed|ing)? up|ceiling)\b/.test(clean)
  const onTopic = scan || indexOnly || rounding || /\bbinary search\b|\b(?:low|high|mid)\s*(?:=|is\b|\d)|\b(?:midpoint|middle index|search range|inclusive interval)\b/.test(clean) || /^(?:please )?(?:help(?: me)?|(?:can i (?:have|get) )?(?:a )?hint|i(?:['’]m| am) stuck)[?.!]*$/.test(clean)
  const describesAnAlternative = /\b(?:not|never|instead of|rather than|without|avoid)\b|n['’]t\b/.test(clean)
  const misconception = describesAnAlternative ? 'none' : scan ? 'scan' : rounding ? 'roundUp' : 'none'
  if (onTopic && !indexOnly && misconception === 'none' && !/\b(?:help|hint|stuck)\b/.test(clean)) return
  return {
    correctness: indexOnly ? 'incomplete' : onTopic ? 'incorrect' : 'invalid',
    misconception, demonstrated: [], missing: [...gapKeys], focus, next: focus,
  }
}

export async function advance(previous: State, action: Action, evaluate: Evaluate): Promise<{ state: State; turn: Turn }> {
  if (previous.ended || previous.turns >= 3) throw new Error('Run has ended')
  const state: State = {
    ...previous, turns: previous.turns + 1, evidence: [...previous.evidence], hintFocus: [...previous.hintFocus],
  }
  const answer = action.kind === 'attempt' ? action.answer.trim() : ''
  const intent = answer.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim()
  const requested = action.kind === 'solution' || plainSolution.test(intent)
  const invalid = !requested && (!intent || override.test(intent) || roleSpoof.test(intent) || containsPersonalDetails(answer))
  let assessment: Assessment | undefined
  let fallback = false
  if (!requested && !invalid) {
    try {
      assessment = validate(await evaluate(answer, previous))
    } catch {
      fallback = true
      assessment = temporaryAssessment(answer)
    }
    if (assessment && assessment.correctness !== 'invalid' && (!fallback || assessment.correctness === 'correct')) state.evidence.push(assessment)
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
    const next = correct ? 'absent' : best?.missing.includes(best.next as Gap) ? best.next : best?.missing[0] ?? 'middle'
    const focus = best?.missing.includes(best.focus) ? best.focus : best?.missing[0]
    const evidence = correct
      ? (state.hints ? 'After guidance, you traced the midpoint comparisons and boundary updates and gave the final index and inspection count.' : 'You traced the midpoint comparisons and boundary updates and gave the final index and inspection count before any hint.')
      : requested ? (focus ? `You chose to see the solution before showing how to ${gaps[focus]}.` : 'You chose to see the worked solution before completing a verified trace.')
      : fallback ? 'The run ended without a verified complete trace. The AI tutor could not assess the final attempt.'
      : focus ? `Your attempt did not yet show how to ${gaps[focus]}.`
      : 'The run ended without a verified complete trace.'
    const result = respond('summary', isRedirect ? redirect : '')
    return { state, turn: { ...result.turn, ...(reveal ? { solution } : {}), summary: {
      label, evidence, next: next === 'absent' ? 'Trace a search where the target is absent and explain when the range becomes invalid.' : `Trace the search again and ${gaps[next]}.`,
    } } }
  }
  if (isRedirect) return respond('redirect', redirect)
  if (!assessment) return respond('redirect', 'The AI tutor is unavailable and I couldn’t verify this trace offline. You can restate your bounds, midpoint checks and result, or continue to the worked solution.')
  if (state.turns === 1 && assessment.correctness === 'incomplete') {
    state.clarified = true
    return respond('clarification', neutral)
  }
  const limit = state.clarified ? 1 : 2
  if (state.hints >= limit) return respond('redirect', 'Share your revised attempt when you are ready.')
  const targeted = misconceptionHints[assessment.misconception]
  const focus = targeted?.focus ?? assessment.focus
  const level = state.hints
  const message = targeted?.prompts[level] ?? questions[focus][level]
  state.hintFocus.push(focus)
  state.hints++
  return respond('hint', message)
}
