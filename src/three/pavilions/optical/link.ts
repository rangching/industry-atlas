/** 光鏈路功率預算。長度 km，功率 dBm，損耗 dB。只算功率損耗，未計色散、雜訊等代價 */

// 常數來源：research/optical/learn.json 的 lab（Corning PI-1424／PI-1468 光纖最大值、FOA 損耗預算指南）
export type Band = { id: string; wl: number; name: { zh: string; en: string }; loss: number; maxKm: number; step: number }
export const BANDS: Band[] = [
  // loss：每公里衰減 dB/km；maxKm：距離滑桿上限；step：滑桿刻度
  { id: '850', wl: 850, name: { zh: '850 nm・多模光纖（短距離）', en: '850 nm, multimode fiber (short reach)' }, loss: 2.3, maxKm: .5, step: .01 },
  { id: '1310', wl: 1310, name: { zh: '1310 nm・單模光纖', en: '1310 nm, single-mode fiber' }, loss: .32, maxKm: 120, step: 1 },
  { id: '1550', wl: 1550, name: { zh: '1550 nm・單模光纖', en: '1550 nm, single-mode fiber' }, loss: .18, maxKm: 120, step: 1 },
]
export const CONN_DB = .3       // 每個接頭 dB
export const SPLICE_DB = .15    // 每個熔接點 dB
export const SPLICE_KM = 4      // 每盤光纜長度：每 4 km 一個熔接點
export const TIGHT_DB = 3       // 餘裕低於此值視為吃緊
export const MM_LIMIT_KM = .1   // 高速模組在 OM4 多模上約超過 100 m 就受模態頻寬限制（只算功率看不出來）
/** 多模距離超過模態頻寬的常見範圍 */
export const modalLimited = (bandId: string, km: number) => bandId === '850' && km > MM_LIMIT_KM + 1e-9

/** 熔接點數：位於 4、8、12… km 且不含終點 */
export const splices = (km: number) => km > 0 ? Math.max(0, Math.ceil(km / SPLICE_KM - 1e-9) - 1) : 0
export const loss = (a: number, km: number, conns: number) => a * km + conns * CONN_DB + splices(km) * SPLICE_DB
export const rxPower = (tx: number, a: number, km: number, conns: number) => tx - loss(a, km, conns)
export const mW = (dbm: number) => 10 ** (dbm / 10)
/** 接收功率剛好等於靈敏度時的距離；接頭就把預算用完時回傳 0 */
export function maxKm(tx: number, sens: number, a: number, conns: number) {
  const budget = tx - sens - conns * CONN_DB
  if (budget <= 0 || a <= 0) return 0
  for (let n = 0; ; n++) { const km = (budget - n * SPLICE_DB) / a; if (km <= SPLICE_KM * (n + 1)) return Math.max(km, SPLICE_KM * n) }
}
export type Pt = [km: number, dbm: number]
/** 沿光纖的功率折線：接頭平均分布在兩端與中間（只有一個時放在起點），熔接點每 4 km 一個，事件處垂直下降 */
export function profile(tx: number, a: number, km: number, conns: number): Pt[] {
  const ev: [number, number][] = [
    ...Array.from({ length: conns }, (_, i) => [conns > 1 ? (km * i) / (conns - 1) : 0, CONN_DB] as [number, number]),
    ...Array.from({ length: splices(km) }, (_, i) => [(i + 1) * SPLICE_KM, SPLICE_DB] as [number, number]),
  ].sort((p, q) => p[0] - q[0])
  const out: Pt[] = [[0, tx]]
  let x = 0, p = tx
  for (const [at, db] of ev) { p -= a * (at - x); x = at; out.push([x, p]); p -= db; out.push([x, p]) }
  out.push([km, p - a * (km - x)])
  return out
}
