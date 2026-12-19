import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, example, breakdown, type Query } from '../src/core.ts'
import { lines, ids, type Station } from '../src/network.ts'
// Independent oracle: materialize daily vehicles, board each one at the first
// reachable station, and relax all its downstream stops in each round.
const services: { line: number; stops: [Station, number][] }[] = []
for (const line of lines) {
  for (const d of [-1, 1])
    for (let minute = line.start; minute <= line.end; minute += line.interval) {
      let t = minute
      const stops: [Station, number][] = []
      for (let i = d === 1 ? 0 : line.route.length - 1; i >= 0 && i < line.route.length; i += d) {
        stops.push([line.route[i], t])
        t += line.run[d === 1 ? i : i - 1] ?? 0
      }
      services.push({ line: line.id, stops })
    }
}
function oracle(q: Query) {
  let prev = new Map<Station, number>([[q.from, q.depart]])
  const out = new Map<Station, [number, number][]>([[q.from, [[0, q.depart]]]])
  for (let k = 0; k <= q.maxTransfers; k++) {
    const next = new Map(prev)
    for (const { line, stops } of services) {
      if (q.closed.includes(line)) continue
      let onboard = false
      for (const [station, min] of stops) {
        if (onboard && min < (next.get(station) ?? Infinity)) next.set(station, min)
        if ((prev.get(station) ?? Infinity) + (k ? q.buffer : 0) <= min) onboard = true
      }
    }
    for (const [s, t] of next)
      if (t < (prev.get(s) ?? Infinity)) out.set(s, [[k + 1, t], ...(out.get(s) ?? [])])
    prev = next
  }
  return out
}
test('reference query', () =>
  assert.deepEqual(
    plan(example).map((t) => t.arrival),
    [505, 512],
  ))
test('zero transfer budget', () => assert.equal(plan({ ...example, maxTransfers: 0 })[0].arrival, 512))
test('closed main line', () => assert.equal(plan({ ...example, closed: [1] })[0].arrival, 512))
test('last run may reach a downstream stop after origin cutoff', () => {
  const trip = plan({ ...example, from: 'gallery', to: 'light', depart: 1356, maxTransfers: 0 })[0]
  assert.ok(trip)
  // 05:55 + 165 six-minute intervals = 22:25, then 13 min to Gallery.
  assert.equal(trip.legs[0].board, 1358)
  assert.equal(trip.arrival, 1361)
  assert.deepEqual(plan({ ...example, from: 'gallery', to: 'light', depart: 1359, maxTransfers: 0 }), [])
})
test('missed last service', () => assert.deepEqual(plan({ ...example, depart: 1439 }), []))
test('identity journey', () =>
  assert.deepEqual(plan({ ...example, to: 'bridge' }), [{ arrival: 480, legs: [] }]))
test('reject invalid transfer buffer', () => assert.throws(() => plan({ ...example, buffer: -1 })))
test('all ordered pairs match exhaustive timetable for four service scenarios', () => {
  let count = 0
  for (const config of [
    {},
    { depart: 347, buffer: 0 },
    { depart: 521, closed: [3, 6], buffer: 8 },
    { depart: 1345, closed: [4] },
  ]) {
    for (const from of ids) {
      const q = { ...example, ...config, from },
        truth = oracle(q)
      for (const to of ids) {
        const trips = plan({ ...q, to })
        assert.deepEqual(
          trips.map((t) => [t.legs.length, t.arrival]),
          truth.get(to) ?? [],
          from + ' → ' + to,
        )
        for (const trip of trips) {
          const v = breakdown(q, trip)
          assert.ok(v.wait >= 0)
          assert.equal(v.ride + v.wait + v.change, v.total)
          let s = from,
            t = q.depart
          for (const leg of trip.legs) {
            assert.equal(leg.stops[0], s)
            assert.ok(leg.board >= t)
            assert.ok(!q.closed.includes(leg.line))
            s = leg.stops.at(-1)!
            t = leg.arrival + q.buffer
          }
          assert.equal(s, to)
        }
        count++
      }
    }
  }
  assert.equal(count, 2304)
})
