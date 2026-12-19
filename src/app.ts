import { plan, example, breakdown, type Query } from './core.ts'
import { stations, lines, ids, time, name, type Station } from './network.ts'
import { map } from './map.ts'
import { $, save } from './ui.ts'
let q: Query = structuredClone(example),
  field: 'from' | 'to' = 'from',
  chosen = 0
const select = (k: string) => $<HTMLSelectElement>(k)
const depart = $<HTMLInputElement>('depart')
function plot() {
  const options = plan(q),
    trip = options[chosen],
    normal = plan({ ...q, closed: [] })[0]
  select('from').value = q.from
  select('to').value = q.to
  depart.value = time(q.depart)
  select('buffer').value = String(q.buffer)
  select('cap').value = String(q.maxTransfers)
  $('setFrom').setAttribute('aria-pressed', String(field === 'from'))
  $('setTo').setAttribute('aria-pressed', String(field === 'to'))
  $('map').innerHTML = map(q, trip)
  $('map')
    .querySelectorAll<SVGGElement>('.station')
    .forEach((g) => {
      const choose = () => {
        q[field] = g.dataset.id as Station
        field = field === 'from' ? 'to' : 'from'
        reset()
      }
      g.onclick = choose
      g.onkeydown = (ev) => {
        if (['Enter', ' '].includes(ev.key)) {
          ev.preventDefault()
          choose()
          document.querySelector<SVGGElement>('[data-id="' + g.dataset.id + '"]')?.focus()
        }
      }
    })
  const delta = normal && options.length ? options[0].arrival - normal.arrival : 0
  $('impact').textContent = !q.closed.length
    ? '全线运行'
    : !normal
      ? '当前时间或条件下无方案'
      : !trip
        ? '停运后无解'
        : delta
          ? '最快到达推迟 ' + delta + ' 分钟'
          : '最快到达时间不变'
  $('switches').innerHTML = lines
    .map((l) => {
      const off = q.closed.includes(l.id)
      return `<button data-line="${l.id}" aria-label="模拟停运${l.name}" aria-pressed="${off}"><b style="background:${l.color}">${l.id}</b><span>${l.name}<small>${off ? '已停运' : l.interval + ' 分钟一班'}</small></span></button>`
    })
    .join('')
  $('switches')
    .querySelectorAll('button')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          const n = i + 1
          q.closed = q.closed.includes(n) ? q.closed.filter((k) => k !== n) : [...q.closed, n]
          reset()
          $('switches').querySelectorAll('button')[i].focus({ preventScroll: true })
        }),
    )
  $('options').innerHTML = options
    .map(
      (t, i) =>
        `<button aria-pressed="${i === chosen}"><b>${!i ? '最快到达' : i === options.length - 1 ? '换乘最少' : '折中方案'}</b><span>${t.arrival - q.depart} 分钟 · ${Math.max(0, t.legs.length - 1)} 次</span></button>`,
    )
    .join('')
  $('options')
    .querySelectorAll('button')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          chosen = i
          plot()
          $('options').querySelectorAll('button')[i].focus()
        }),
    )
  $('export').toggleAttribute('disabled', !trip)
  if (!trip) {
    $('itinerary').innerHTML =
      '<div class="empty"><h2>当前条件下没有可达班次</h2><p>试试提前出发、恢复停运线路或增加换乘上限。</p></div>'
    return
  }
  if (!trip.legs.length) {
    $('itinerary').innerHTML =
      '<div class="empty"><h2>起终点相同，已到达</h2><p>在地图上选择另一个站点。</p></div>'
    return
  }
  const { ride, change, wait, total } = breakdown(q, trip)
  $('itinerary').innerHTML =
    `<div class="arrival"><strong>${time(trip.arrival)}</strong> 抵达 <b>${name(q.to)}</b><div class="push"></div><b>共 ${total} 分钟</b></div>
 <div class="times"><i style="width:${(100 * ride) / total}%"></i><i style="width:${(100 * change) / total}%"></i><i style="width:${(100 * wait) / total}%"></i></div>
 <div class="legend">乘车 ${ride}　换乘 ${change}　候车 ${wait} 分钟</div>` +
    trip.legs
      .map((l, i) => {
        const line = lines[l.line - 1],
          prev = trip.legs[i - 1]?.arrival ?? q.depart
        const first = l.stops[0],
          end = l.stops.at(-1)!
        return `<div class="leg" style="--line:${line.color}"><div class="wait">${i ? '换乘 ' + q.buffer + ' 分钟　·　' : ''}候车 ${l.board - prev - (i ? q.buffer : 0)} 分钟</div>
 <div class="step"><code>${time(l.board)}</code><b>${name(first)}</b></div>
 <div class="rail"><span>${l.line}　${line.name}</span>　往${name(l.direction)}　·　${l.stops.length - 1} 站</div>
 <div class="step"><code>${time(l.arrival)}</code><b>${name(end)}</b></div></div>`
      })
      .join('')
}
function reset() {
  chosen = 0
  plot()
}
for (const k of ['from', 'to'] as const) {
  for (const id of ids) select(k).add(new Option(name(id), id))
  select(k).onchange = () => {
    q[k] = select(k).value as Station
    reset()
  }
}
depart.onchange = () => {
  if (depart.value) {
    const [h, m] = depart.value.split(':').map(Number)
    q.depart = h * 60 + m
  }
  reset()
}
select('buffer').onchange = () => {
  q.buffer = Number(select('buffer').value)
  reset()
}
select('cap').onchange = () => {
  q.maxTransfers = Number(select('cap').value)
  reset()
}
$('reset').onclick = () => {
  q = structuredClone(example)
  field = 'from'
  reset()
}
$('swap').onclick = () => {
  ;[q.from, q.to] = [q.to, q.from]
  reset()
}
$('setFrom').onclick = () => {
  field = 'from'
  plot()
}
$('setTo').onclick = () => {
  field = 'to'
  plot()
}
$('export').onclick = () =>
  save(
    'routeloom.json',
    JSON.stringify(
      { simulation: true, query: q, stations, lines, selected: chosen, options: plan(q) },
      null,
      2,
    ),
    'application/json',
  )
plot()
