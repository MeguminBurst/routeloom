import { lines, type Line, type Station } from './network.ts'
export type Query = {
  from: Station
  to: Station
  depart: number
  buffer: number
  closed: number[]
  maxTransfers: number
}
export type Leg = { line: number; stops: Station[]; board: number; arrival: number; direction: Station }
export type Trip = { arrival: number; legs: Leg[] }
export const example: Query = {
  from: 'bridge',
  to: 'bay',
  depart: 480,
  buffer: 3,
  closed: [],
  maxTransfers: 4,
}
export function directions(line: Line) {
  return [false, true].map((back) => {
    const path = back ? line.route.toReversed() : line.route
    const run = back ? line.run.toReversed() : line.run
    const offsets = [0]
    for (const d of run) offsets.push(offsets.at(-1)! + d)
    return { line, path, offsets }
  })
}
// All trips on a pattern have equal running times. Boarding the first reachable
// departure minimizes the arrival time at every downstream station.
export function plan(q: Query): Trip[] {
  if (
    !Number.isInteger(q.depart) ||
    q.depart < 0 ||
    q.depart > 1439 ||
    !Number.isInteger(q.buffer) ||
    q.buffer < 0 ||
    q.buffer > 60 ||
    !Number.isInteger(q.maxTransfers) ||
    q.maxTransfers < 0 ||
    q.maxTransfers > 8
  )
    throw Error('时间或换乘次数超出范围')
  const routes = lines.filter((l) => !q.closed.includes(l.id)).flatMap(directions)
  if (q.from === q.to) return [{ arrival: q.depart, legs: [] }]
  const options: Trip[] = []
  const best = new Map<Station, number>([[q.from, q.depart]])
  let prev = new Map<Station, Trip>([[q.from, { arrival: q.depart, legs: [] }]])
  for (let round = 0; round <= q.maxTransfers && prev.size; round++) {
    const next = new Map<Station, Trip>()
    for (const { line, path, offsets } of routes)
      for (let i = 0; i < path.length - 1; i++) {
        const trip = prev.get(path[i])
        if (!trip) continue
        const ready = trip.arrival + (round === 0 ? 0 : q.buffer)
        const base =
          line.start +
          Math.max(0, Math.ceil((ready - line.start - offsets[i]) / line.interval)) * line.interval
        if (base > line.end) continue
        const board = base + offsets[i]
        for (let j = i + 1; j < path.length; j++) {
          const arrival = base + offsets[j],
            dest = path[j]
          if (arrival >= (best.get(dest) ?? Infinity)) continue
          best.set(dest, arrival)
          const leg = {
            line: line.id,
            stops: path.slice(i, j + 1),
            board,
            arrival,
            direction: path.at(-1)!,
          }
          next.set(dest, { arrival, legs: [...trip.legs, leg] })
        }
      }
    if (next.has(q.to)) options.push(next.get(q.to)!)
    prev = next
  }
  return options.reverse()
}
export function breakdown(q: Query, trip: Trip) {
  const ride = trip.legs.reduce((acc, l) => acc + l.arrival - l.board, 0)
  const transfers = Math.max(0, trip.legs.length - 1)
  const change = transfers * q.buffer
  const total = trip.arrival - q.depart
  return { ride, change, wait: total - ride - change, transfers, total }
}
