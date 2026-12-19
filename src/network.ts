export const stations = {
  ridge: ['山麓', 75, 288],
  bridge: ['岚桥', 190, 288],
  college: ['书院', 314, 288],
  central: ['中央站', 433, 288],
  pier: ['码头', 556, 288],
  gallery: ['艺术馆', 666, 178],
  light: ['灯塔', 789, 178],
  dome: ['天文台', 433, 72],
  garden: ['植物园', 433, 178],
  bazaar: ['市集', 433, 404],
  park: ['潮汐公园', 433, 510],
  bank: ['西堤', 190, 404],
  theatre: ['剧场', 314, 404],
  isle: ['青屿', 556, 404],
  bay: ['东湾', 666, 404],
  sea: ['海洋馆', 764, 502],
  airport: ['旧机场', 75, 72],
  lake: ['北湖', 198, 72],
  music: ['音乐厅', 314, 188],
  south: ['南岸', 314, 510],
  gingko: ['银杏街', 314, 72],
  peak: ['山顶', 556, 72],
  academy: ['学园', 666, 72],
  sand: ['沙洲', 556, 510],
} as const
export type Station = keyof typeof stations
export type Line = {
  id: number
  name: string
  color: string
  interval: number
  start: number
  end: number
  route: Station[]
  run: number[]
}
export const lines: Line[] = [
  {
    id: 1,
    name: '港湾线',
    color: '#e55528',
    interval: 6,
    start: 355,
    end: 1350,
    route: ['ridge', 'bridge', 'college', 'central', 'pier', 'gallery', 'light'],
    run: [2, 3, 2, 3, 3, 3],
  },
  {
    id: 2,
    name: '中轴线',
    color: '#2b63b8',
    interval: 5,
    start: 360,
    end: 1340,
    route: ['dome', 'garden', 'central', 'bazaar', 'park'],
    run: [3, 3, 4, 3],
  },
  {
    id: 3,
    name: '滨河线',
    color: '#0c886b',
    interval: 10,
    start: 360,
    end: 1360,
    route: ['bridge', 'bank', 'theatre', 'bazaar', 'isle', 'bay', 'sea'],
    run: [7, 7, 6, 6, 6, 4],
  },
  {
    id: 4,
    name: '空港线',
    color: '#8962bc',
    interval: 9,
    start: 358,
    end: 1320,
    route: ['airport', 'lake', 'music', 'college', 'theatre', 'south'],
    run: [4, 5, 3, 4, 3],
  },
  {
    id: 5,
    name: '环山线',
    color: '#be4075',
    interval: 8,
    start: 362,
    end: 1330,
    route: ['lake', 'gingko', 'dome', 'peak', 'academy', 'gallery', 'bay'],
    run: [4, 3, 3, 5, 3, 5],
  },
  {
    id: 6,
    name: '沙洲线',
    color: '#ad7808',
    interval: 7,
    start: 365,
    end: 1350,
    route: ['pier', 'isle', 'sand', 'park', 'south'],
    run: [3, 3, 4, 4],
  },
]
export const ids = Object.keys(stations) as Station[]
export const name = (id: Station) => stations[id][0]
export function time(min: number) {
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0')
}
