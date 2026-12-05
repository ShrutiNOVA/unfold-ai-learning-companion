import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, fresh } from '../src/tutor.ts'

const outage = async () => { throw new Error('Inference unavailable') }
import { reportedAnswer } from './trace-fixture.ts'
const variants = [
  ['reported answer', reportedAnswer],
  ['assignment notation', 'low=0 high=8; mid=4 a[4]=23; low=5; mid=6 a[6]=38; high=5; mid=5 a[5]=31. Found at index 5 after 3 comparisons.'],
  ['contrast in words', 'Start with low at 0 and high at 8. Midpoint is 4, containing 23. Because the target is greater than 23, move low to 5. Midpoint is 6, containing 38. Because the target is smaller than 38, move high to 5. Midpoint is 5, containing 31. Found at index 5 with 3 probes.'],
  ['comparison reversed', 'Low 0, high 8. Mid 4 holds 23, and 23 < 31, so low goes to 5. Mid 6 holds 38, and 38 > 31, so high goes to 5. Mid 5 holds 31. Final index: 5. 3 checks.'],
  ['numbers in words', 'Low zero and high eight. Mid four holds twenty-three. Target is larger than twenty-three, so low becomes five. Mid six contains thirty-eight. Target is less than thirty-eight, so high becomes five. Mid five holds thirty-one. Found at index five after three inspections.'],
  ['direction and discard', 'Low 0, high 8. Mid 4 contains 23. Go right and low is 5. Mid 6 contains 38. Discard the right half and high is 5. Mid 5 contains 31. Found at index 5 in 3 iterations.'],
  ['all iterations with bounds', 'Step 1: low: 0; high: 8; mid: 4; value: 23. Step 2: low: 5; high: 8; mid: 6; value: 38. Step 3: low: 5; high: 5; mid: 5; value: 31. Final index: 5. 3 midpoint checks.'],
  ['table', '| low | high | mid | value |\n|---|---|---|---|\n| 0 | 8 | 4 | 23 |\n| 5 | 8 | 6 | 38 |\n| 5 | 5 | 5 | 31 |\nFound at index 5 after 3 inspections.'],
  ['array with mathematical floor glyphs', 'low=0, high=8. mid=⌊(0+8)/2⌋=4, arr[4]=23. Set low to 5. mid=⌊(5+8)/2⌋=6, arr[6]=38. Set high to 5. mid=⌊(5+5)/2⌋=5, arr[5]=31. Result at index 5 in 3 probes.'],
  ['Markdown and multiline', '**Low** = 0, **high** = 8.\nMid = 4 at value 23.\nLow becomes 5. Mid = 6 at value 38.\nHigh becomes 5. Mid = 5 at value 31.\nTarget found at index 5 after 3 checks.'],
  ['described ranges and slots', 'I start with the inclusive interval [0,8]. Slot four holds twenty-three, which is too low, leaving slots five through eight. Slot six contains thirty-eight, which is too high, leaving only slot five. Slot five holds thirty-one. Final index: five after three probes.'],
  ['symbolic updates', 'Low: 0; high: 8. Midpoint: 4; value: 23. Low → 5. Midpoint: 6; value: 38. High → 5. Midpoint: 5; value: 31. Final position: 5. 3 midpoint comparisons.'],
] as const

for (const [name, answer] of variants) {
  test(`fallback verifies complete trace: ${name}`, async () => {
    const { state, turn } = await advance(fresh(), { kind: 'attempt', answer }, outage)
    assert.equal(turn.fallback, true)
    assert.equal(turn.turns, 1)
    assert.equal(turn.hints, 0)
    assert.equal(turn.ended, true)
    assert.equal(turn.kind, 'summary')
    assert.equal(turn.summary?.label, 'Demonstrated Understanding')
    assert.match(turn.summary!.evidence, /midpoint comparisons and boundary updates/)
    assert.match(turn.summary!.next, /target is absent/)
    assert.equal(turn.solution, undefined)
    await assert.rejects(() => advance(state, { kind: 'attempt', answer }, outage))
  })
}

for (const [name, answer] of [
  ['incorrect count', reportedAnswer.replace('3 middle elements', '4 middle elements')],
  ['wrong starting bounds', reportedAnswer.replace('high = 8', 'high = 9')],
  ['wrong midpoint operand', reportedAnswer.replace('0+8', '1+8')],
  ['wrong middle value', reportedAnswer.replace('array[6] = 38', 'array[6] = 42')],
  ['incorrect direction', reportedAnswer.replace('31 > 23', '31 < 23')],
  ['inclusive lower boundary', reportedAnswer.replace('low becomes 5', 'low becomes 4')],
  ['unexplained intermediate value', reportedAnswer.replace('and array[6] = 38', '')],
  ['correct index with no trace', 'The target is found at index 5 after inspecting 3 middle elements.'],
  ['contradictory conclusion after correct trace', reportedAnswer + ' Actually, the target is at index 6.'],
  ['reversed step order', reportedAnswer.replace('Next mid = 6', 'Next mid = 5')],
  ['extra inspection', reportedAnswer.replace('array[5] = 31.', 'array[5] = 31. Next mid = 5 and array[5] = 31.')],
  ['contradictory no-op update before correct update', reportedAnswer.replace('low becomes 5', 'low becomes 0 and low becomes 5')],
  ['reversed comparison in relative prose', variants[10][1].replace('too low', 'too high')],
  ['wrong side in prose', reportedAnswer.replace('low becomes 5', 'go left and low becomes 5')],
] as const) {
  test(`fallback withholds full credit: ${name}`, async () => {
    const { state, turn } = await advance(fresh(), { kind: 'attempt', answer }, outage)
    assert.equal(turn.fallback, true)
    assert.equal(turn.turns, 1)
    assert.equal(turn.ended, false)
    assert.equal(turn.summary, undefined)
    assert.equal(turn.solution, undefined)
    assert.deepEqual(state.evidence, [])
  })
}


test('unverified wording discloses uncertainty without spending a hint or diagnosing a negated action', async () => {
  const answer = 'I did not round up. My midpoint is based on a calculation I can describe.'
  const { turn } = await advance(fresh(), { kind: 'attempt', answer }, outage)
  assert.equal(turn.fallback, true)
  assert.equal(turn.turns, 1)
  assert.equal(turn.hints, 0)
  assert.match(turn.message, /couldn’t verify/)
})

test('a successful provider assessment remains primary for the reported trace', async () => {
  let calls = 0
  const { turn } = await advance(fresh(), { kind: 'attempt', answer: reportedAnswer }, async answer => {
    calls++
    assert.equal(answer, reportedAnswer)
    return {
      correctness: 'correct', misconception: 'none', demonstrated: ['start', 'middle', 'bounds', 'index', 'count'],
      missing: [], focus: 'middle', next: 'absent',
    }
  })
  assert.equal(calls, 1)
  assert.equal(turn.fallback, false)
  assert.equal(turn.summary?.label, 'Demonstrated Understanding')
})
