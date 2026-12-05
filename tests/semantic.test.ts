import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, fresh } from '../src/tutor.ts'
import { correctTraces, expectedOfflineUnknown, notComplete } from './semantic-corpus.ts'

const outage = async () => { throw new Error('Provider disabled for this test') }

for (const [name, answer] of correctTraces) {
  test(`offline corpus · complete · ${name}`, async () => {
    const { turn } = await advance(fresh(), { kind: 'attempt', answer }, outage)
    assert.equal(turn.turns, 1)
    assert.equal(turn.hints, 0)
    assert.equal(turn.solution, undefined)
    if (expectedOfflineUnknown.has(name)) {
      assert.equal(turn.ended, false)
      assert.match(turn.message, /couldn’t verify/)
    } else {
      assert.equal(turn.summary?.label, 'Demonstrated Understanding')
      assert.equal(turn.ended, true)
    }
  })
}

for (const [name, answer] of notComplete) {
  test(`offline corpus · incomplete or incorrect · ${name}`, async () => {
    const { turn } = await advance(fresh(), { kind: 'attempt', answer }, outage)
    assert.equal(turn.turns, 1)
    assert.equal(turn.ended, false)
    assert.equal(turn.solution, undefined)
    assert.equal(turn.summary, undefined)
  })
}
