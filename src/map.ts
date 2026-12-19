import { stations, lines, ids, type Station } from './network.ts'
import type { Query, Trip } from './core.ts'
const base = `<defs><pattern id="grid" x="0" y="0" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M0 0H36V36" fill="none" stroke="#ebe8dc"/></pattern></defs>
 <rect width="860" height="580" fill="#f8f7ef"/>
 <rect width="860" height="580" fill="url(#grid)"/>
 <path fill="#e5eddc" d="M0 92 Q130 116 120 165 Q134 226 56 231 L0 205 M460 108 H537 L590 175 L552 206 H462Z M15 487 H215 L248 580H0Z"/>
 <path stroke="#d4e9ee" stroke-width="31" fill="none" d="M-40 499 C167 502 185 319 369 349 S578 302 633 333 Q720 390 899 250"/>
 <path fill="#d4e9ee" d="M850 580 H528 Q605 483 650 516 Q710 550 738 434 Q762 382 860 364V580Z"/>
 <path fill="#d4e9ee" d="M76 0 Q105 41 223 30 Q257 27 266 0Z"/>
 <g fill="#6b918f" font-size="11" letter-spacing="4"><text x="57" y="185">西山公园</text><text x="751" y="558">海 岬 湾</text><text x="236" y="355" transform="rotate(-18 236 355)">青江</text></g>
 <path d="M801 54 L792 81 L801 75 L810 81Z" fill="#323e4b"/><text x="796" y="48" font-size="13" font-weight="bold">N</text>`
const path = (ids: Station[]) => ids.map((k) => stations[k].slice(1).join(',')).join(' ')
const rail = (points: Station[], color: string, width: number, suspended = false) =>
  `<polyline points="${path(points)}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${suspended ? '5 8' : 'none'}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
export function map(q: Query, trip?: Trip) {
  const background = lines
    .map((l) => rail(l.route, q.closed.includes(l.id) ? '#99968d' : l.color, 6, q.closed.includes(l.id)))
    .join('')
  const selected =
    trip?.legs
      .map((l) => rail(l.stops, 'white', 15) + rail(l.stops, lines[l.line - 1].color, 10))
      .join('') || ''
  const dots = ids
    .map((k) => {
      const [label, x, y] = stations[k],
        active = k === q.from || k === q.to,
        swap = lines.filter((l) => l.route.includes(k)).length > 1
      const fill = k === q.from ? '#143d33' : '#142944'
      const right = [
        'isle',
        'gallery',
        'pier',
        'garden',
        'music',
        'park',
        'central',
        'bazaar',
        'college',
        'theatre',
        'sand',
        'south',
        'bank',
      ].includes(k)
      const offset = right ? 18 : 0,
        top = right ? -14 : 28
      return `<g class="station" data-id="${k}" transform="translate(${x},${y})" tabindex="0" role="button" aria-label="${label}">
 <circle r="22" fill="transparent"/>
 <circle class="stop" r="${swap ? 9 : 6}" stroke="#263d4b" stroke-width="${swap ? 3 : 2}" fill="#fffefa"/>
 ${active ? `<circle r="18" fill="${fill}" stroke="white" stroke-width="3"/><text y="6" font-size="16" fill="white" font-weight="bold" text-anchor="middle">${k === q.from ? 'A' : 'B'}</text>` : ''}
 <text class="station-name" y="${active && !right ? 38 : top}" x="${offset}" text-anchor="${right ? 'start' : 'middle'}" stroke="#faf9f1" stroke-width="5" paint-order="stroke" font-size="15" font-weight="${active || swap ? '750' : '500'}" fill="#23374a">${label}</text></g>`
    })
    .join('')
  return base + `<g opacity="${selected?.length ? 0.54 : 1}">${background}</g>` + selected + dots
}
