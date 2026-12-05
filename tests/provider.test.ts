import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluator, type AiEnv } from '../src/provider.ts'
import { advance, fresh } from '../src/tutor.ts'

const modelOutput = {
  correctness: 'incorrect', misconception: 'scan', demonstrated: [],
  missing: ['start', 'middle', 'bounds', 'index', 'count'], focus: 'middle', next: 'middle',
}
const attempt = { kind: 'attempt', answer: 'I check each item from the left until I see 31.' } as const

test('mocked Workers AI gets official context and bounded learner data in separate messages', async () => {
  const AI = {
    run: async (_model: string, request: { messages: { role: string; content: string }[]; response_format: unknown }) => {
      const [system, user] = request.messages
      assert.equal(system.role, 'system')
      assert.match(system.content, /\[3,8,12,17,23,31,38,42,56\]/)
      assert.doesNotMatch(system.content, /I check each item/)
      assert.equal(user.role, 'user')
      assert.equal(JSON.parse(user.content).attempt, attempt.answer)
      assert.ok(request.response_format)
      return { response: JSON.stringify(modelOutput) }
    },
  } as unknown as AiEnv['AI']
  const result = await advance(fresh(), attempt, evaluator({ AI }))
  assert.equal(result.turn.fallback, false)
  assert.match(result.turn.message, /middle index/)
  assert.equal(result.turn.solution, undefined)
})

test('mocked provider invalid JSON, ill-shaped assessments and rejected calls stay in fallback', async () => {
  for (const run of [
    async () => ({ response: 'not JSON' }),
    async () => ({ response: { ...modelOutput, next: 'irrelevant data' } }),
    async () => { throw new Error('Quota exceeded') },
  ]) {
    const result = await advance(fresh(), attempt, evaluator({ AI: { run } as unknown as AiEnv['AI'] }))
    assert.equal(result.turn.fallback, true)
    assert.equal(result.turn.kind, 'hint')
    assert.equal(result.turn.solution, undefined)
    assert.equal(result.state.evidence.length, 0)
  }
})

test('mocked Groq honors strict schema and returns no provider-only metadata to learner', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: unknown, options?: { body?: unknown }) => {
    assert.equal(typeof options?.body, 'string')
    const request = JSON.parse(options!.body as string)
    assert.equal(request.response_format.json_schema.strict, true)
    return Response.json({ choices: [{ message: { content: JSON.stringify(modelOutput), reasoning: 'provider-only text' } }] })
  })
  const result = await advance(fresh(), attempt, evaluator({ GROQ_API_KEY: 'fixture' }))
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(result.turn.fallback, false)
  assert.doesNotMatch(JSON.stringify(result.turn), /provider-only text/)
})

test('slow Workers AI returns one labelled result after its deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let calls = 0
  let settle: (value: unknown) => void = () => {}
  const AI = { run: () => { calls++; return new Promise(resolve => { settle = resolve }) } } as unknown as AiEnv['AI']
  const pending = advance(fresh(), attempt, evaluator({ AI }))
  t.mock.timers.tick(12_001)
  const { turn, state } = await pending
  assert.equal(calls, 1)
  assert.equal(turn.fallback, true)
  assert.equal(turn.turns, 1)
  assert.equal(turn.hints, 1)
  settle({ response: modelOutput })
  await Promise.resolve()
  assert.deepEqual(state.evidence, [])
})

test('provider 429, service error, transport failure and empty payload never retry upstream', async t => {
  const outcome = [
    () => new Response(null, { status: 429 }),
    () => new Response(null, { status: 503 }),
    () => { throw new DOMException('Interrupted request', 'AbortError') },
    () => Response.json({ choices: [{ message: { content: '' } }] }),
    () => Response.json({ choices: [{ message: { content: '{}' } }] }),
    () => Response.json({ choices: [{ message: { content: JSON.stringify({ ...modelOutput, notes: '<em>fixture</em>' }) } }] }),
  ]
  let request = 0
  const fetch = t.mock.method(globalThis, 'fetch', async () => outcome[request++]())
  for (const [index] of outcome.entries()) {
    const { turn } = await advance(fresh(), attempt, evaluator({ GROQ_API_KEY: 'fixture' }))
    assert.equal(turn.fallback, true)
    assert.equal(turn.turns, 1)
    assert.equal(turn.solution, undefined)
    assert.equal(fetch.mock.callCount(), index + 1)
    assert.doesNotMatch(JSON.stringify(turn), /fixture|<em>|Interrupted/)
  }
})
