import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { Action, Turn } from '../src/contract.ts'

const origin = process.env.UNFOLD_TEST_URL
assert.ok(origin, 'Set UNFOLD_TEST_URL to a running Unfold URL')
const post = (path: string, payload: unknown, cookie = '', from = origin) =>
  fetch(origin + path, {
    method: 'POST',
    headers: { Origin: from!, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

async function start(cookie = '') {
  const response = await post('/api/run', {}, cookie)
  assert.equal(response.status, 201)
  const header = response.headers.get('set-cookie')!
  assert.match(header, /HttpOnly/)
  assert.match(header, /SameSite=Strict/)
  if (origin!.startsWith('https:')) assert.match(header, /; Secure/)
  return header.split(';')[0]
}

const payload = (revision: number, action: Action = { kind: 'attempt', answer: '' }) =>
  ({ revision, id: randomUUID(), action })

test('API serializes submissions sharing a revision and replays a duplicate', async () => {
  const cookie = await start()
  const a = payload(0)
  const b = payload(0)
  const [first, second] = await Promise.all([post('/api/turn', a, cookie), post('/api/turn', b, cookie)])
  assert.deepEqual([first.status, second.status].sort(), [200, 409])
  const winner = first.ok ? a : b
  const original = await (first.ok ? first : second).json()
  const replay = await post('/api/turn', winner, cookie)
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), original)
  const next = await post('/api/turn', payload(1), cookie)
  assert.equal((await next.json() as Turn).turns, 2)
})

test('API honors third-turn reveal and rejects a fourth submission', async () => {
  const cookie = await start()
  for (let revision = 0; revision < 3; revision++) {
    const response = await post('/api/turn', payload(revision), cookie)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const turn = await response.json() as Turn
    assert.equal(turn.turns, revision + 1)
    assert.equal(turn.hints, 0)
    assert.equal(Boolean(turn.solution), revision === 2)
    assert.equal(turn.summary?.label, revision === 2 ? 'Getting Started' : undefined)
  }
  assert.equal((await post('/api/turn', payload(3, { kind: 'solution' }), cookie)).status, 409)
})

test('API reset retires the previous run and resets counters', async () => {
  const previous = await start()
  const resolved = await post('/api/turn', payload(0, { kind: 'solution' }), previous)
  assert.equal((await resolved.json() as Turn).summary?.label, 'Getting Started')
  const current = await start(previous)
  assert.notEqual(previous, current)
  assert.equal((await post('/api/turn', payload(0), previous)).status, 410)
  const nextTurn = await post('/api/turn', payload(0), current)
  assert.equal((await nextTurn.json() as Turn).turns, 1)
})

test('API validates origin, action, revision and request size', async () => {
  const cookie = await start()
  assert.equal((await post('/api/turn', payload(0), cookie, 'https://example.com')).status, 403)
  assert.equal((await post('/api/turn', { ...payload(3), revision: -1 }, cookie)).status, 400)
  assert.equal((await post('/api/turn', { ...payload(0), action: { kind: 'other' } }, cookie)).status, 400)
  assert.equal((await post('/api/turn', { ...payload(0), padding: 'p'.repeat(17_000) }, cookie)).status, 400)
  const valid = await post('/api/turn', payload(0), cookie)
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
