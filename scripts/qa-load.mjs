import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { setTimeout as pause } from 'node:timers/promises'

const origin = new URL(process.env.UNFOLD_TEST_URL ?? 'http://127.0.0.1:8787')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname), 'Use a loopback Worker with inference disabled')
assert.equal(process.env.UNFOLD_LOCAL_NO_AI, '1', 'Confirm the local Worker is using disabled inference')
const correct = 'low=0 high=8; mid=4 a[4]=23; low=5; mid=6 a[6]=38; high=5; mid=5 a[5]=31. Found at index 5 after 3 comparisons.'
const scan = 'I check the elements one by one from the left.'
const timings = []
let failures = 0

async function request(path, body, cookie = '') {
  const before = performance.now()
  try {
    const response = await fetch(new URL(path, origin), {
      redirect: 'error',
      ...(body && { method: 'POST', headers: { Origin: origin.origin, Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(4000),
    })
    const result = path === '/' ? await response.text() : await response.json()
    if (!response.ok) throw new Error(`HTTP ${response.status} at ${path.split('/').at(-1)}`)
    return { result, response }
  } catch (error) {
    failures++
    throw error
  } finally {
    timings.push(performance.now() - before)
  }
}

async function create(old) {
  const { result, response } = await request(old ? `/api/runs/${old.run}/reset` : '/api/run', {}, old?.cookie)
  assert.equal(result.turns, 0)
  return { run: result.run, cookie: response.headers.getSetCookie()[0].split(';')[0] }
}

async function turn(session, revision, action) {
  const { result } = await request(`/api/runs/${session.run}/turn`, { revision, id: randomUUID(), action }, session.cookie)
  assert.equal(result.turns, revision + 1)
  return result
}

async function exercise(session, variant) {
  if (variant % 3 === 0) {
    const done = await turn(session, 0, { kind: 'attempt', answer: correct })
    assert.equal(done.fallback, true, 'The load fixture must not contact a live provider')
    assert.equal(done.summary.label, 'Demonstrated Understanding')
    assert.equal(done.hints, 0)
  } else if (variant % 3 === 1) {
    for (const revision of [0, 1, 2]) {
      const result = await turn(session, revision, { kind: 'attempt', answer: scan })
      assert.equal(result.fallback, true)
      assert.equal(result.hints, Math.min(2, revision + 1))
      assert.equal(Boolean(result.solution), revision === 2)
      assert.equal(result.summary?.label, revision === 2 ? 'Getting Started' : undefined)
    }
  } else {
    const done = await turn(session, 0, { kind: 'solution' })
    assert.equal(done.summary.label, 'Getting Started')
    assert.equal(done.solution.index, 5)
  }
  return create(session)
}

function report(label, before, runs) {
  const elapsed = (performance.now() - before) / 1000
  const ordered = timings.slice().sort((a, b) => a - b)
  const percentile = p => +(ordered[Math.max(0, Math.ceil(ordered.length * p) - 1)] ?? 0).toFixed(2)
  console.log(JSON.stringify({
    label, runs, requests: timings.length, success: timings.length - failures, failures,
    p50Ms: percentile(.5), p95Ms: percentile(.95), requestsPerSecond: +(timings.length / elapsed).toFixed(1),
    seconds: +elapsed.toFixed(1), harnessRssMiB: +(process.memoryUsage.rss() / 1048576).toFixed(1),
  }))
}

if (process.argv.includes('--endurance')) {
  const before = performance.now()
  await request('/')
  let run = await create()
  for (let index = 0; index < 110; index++) {
    run = await exercise(run, index)
    if ((index + 1) % 10 === 0) report('endurance', before, index + 1)
    if (index < 109) await pause(6000)
  }
} else {
  for (const batch of [1, 5, 10, 25, 50]) {
    timings.length = 0
    failures = 0
    const before = performance.now()
    const results = await Promise.allSettled(Array.from({ length: batch }, async (_, index) => {
      await request('/')
      await exercise(await create(), index)
    }))
    report(`concurrency-${batch}`, before, results.filter(result => result.status === 'fulfilled').length)
    const failed = results.find(result => result.status === 'rejected')
    if (failed) throw failed.reason
    await pause(350)
  }
}
