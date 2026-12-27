/** 一室口服模型（一級吸收、一級排除）。單位：劑量 mg、時間 h、體積 L、清除率 L/h、速率常數 1/h、濃度 mg/L */
export type Pk = { dose: number; f: number; ka: number; cl: number; v: number }
export const ke = (p: Pk) => p.cl / p.v
export const half = (p: Pk) => Math.LN2 / ke(p)
/** ka 與 ke 視為相等的門檻：相差太小時，原式會變成 0÷0，改用極限式 */
const same = (p: Pk) => Math.abs(p.ka - ke(p)) < 1e-6 * p.ka
/** 單次給藥後 t 小時的血中濃度。ka≈ke 的極限式：F·D·k／V·t·e^(−k·t) */
export function conc(p: Pk, t: number) {
  if (t <= 0) return 0
  const k = ke(p), a = p.f * p.dose * p.ka / p.v
  return same(p) ? a * t * Math.exp(-k * t) : a / (p.ka - k) * (Math.exp(-k * t) - Math.exp(-p.ka * t))
}
/** 達峰時間：ln(ka／ke)／(ka−ke)，極限為 1／k */
export const tmax = (p: Pk) => same(p) ? 1 / ke(p) : Math.log(p.ka / ke(p)) / (p.ka - ke(p))
export const cmax = (p: Pk) => conc(p, tmax(p))
/** 每隔 tau 小時給一次，t 小時的濃度：把每一次給藥的曲線疊加 */
export function multi(p: Pk, tau: number, t: number) {
  let s = 0
  for (let n = Math.floor(t / tau + 1e-9); n >= 0; n--) s += conc(p, t - n * tau)
  return s
}
/** 穩態時，距離上次給藥 t 小時（0≤t≤tau）的濃度：無限多次疊加的等比級數和 */
export function steady(p: Pk, tau: number, t: number) {
  const k = ke(p), a = p.f * p.dose * p.ka / p.v, q = Math.exp(-k * tau)
  return same(p) ? a * Math.exp(-k * t) * (t / (1 - q) + tau * q / (1 - q) ** 2) : a / (p.ka - k) * (Math.exp(-k * t) / (1 - q) - Math.exp(-p.ka * t) / (1 - Math.exp(-p.ka * tau)))
}
/** 穩態的最高、最低濃度，以及最高濃度相對於第一次給藥的倍數 */
export function steadyState(p: Pk, tau: number) {
  const k = ke(p), q = Math.exp(-k * tau)
  const t = same(p) ? 1 / k - tau * q / (1 - q) : Math.log(p.ka * (1 - q) / (k * (1 - Math.exp(-p.ka * tau)))) / (p.ka - k)
  const max = steady(p, tau, Math.min(tau, Math.max(0, t))), min = steady(p, tau, 0)
  let first = 0; for (let i = 1; i <= 400; i++) first = Math.max(first, conc(p, tau * i / 400)) // 第一個給藥間隔內的最高值
  return { max, min, ratio: max / first }
}
