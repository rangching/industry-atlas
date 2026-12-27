/** 多旋翼懸停估算（動量理論）。質量 kg、長度 m、能量 Wh、功率 W、時間 min */
export const G = 9.81          // 重力加速度 m/s²
export const RHO = 1.225       // 海平面空氣密度 kg/m³
export const FM = .55          // 整體懸停效率（假設：槳的品質因數約 0.68 × 馬達與電變效率約 0.81）
export const DENSITY = 200     // 電池包能量密度 Wh/kg（假設，含外殼與保護板）
export const USABLE = .8       // 可用容量比例（假設，保留安全餘量）
export const AVIONICS = 30     // 飛控、圖傳、雲台相機等耗電 W（假設）

export const batteryMass = (wh: number) => wh / DENSITY
export const totalMass = (base: number, wh: number) => base + batteryMass(wh)
/** 全部槳盤面積 m² */
export const diskArea = (n: number, d: number) => n * Math.PI * d * d / 4
/** 懸停時旋翼需要的電功率：(mg)^1.5 / √(2ρA) / FM */
export const hoverPower = (mass: number, n: number, d: number) => (mass * G) ** 1.5 / Math.sqrt(2 * RHO * diskArea(n, d)) / FM
/** 滯空時間（分鐘）＝可用電池能量／（旋翼功率＋航電功率） */
export const endurance = (base: number, wh: number, n: number, d: number) => 60 * USABLE * wh / (hoverPower(totalMass(base, wh), n, d) + AVIONICS)
/** 滯空時間最長的電池容量 Wh：dt/dE = 0，即 k·√m·(base − mb/2) + 航電 = 0（k 為 m^1.5 的係數，mb 為電池重），二分法求解 */
export function bestWh(base: number, n: number, d: number) {
  const k = hoverPower(1, n, d), f = (mb: number) => k * Math.sqrt(base + mb) * (base - mb / 2) + AVIONICS
  let lo = 2 * base, hi = 4 * base
  while (f(hi) > 0) hi *= 2
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; f(mid) > 0 ? (lo = mid) : (hi = mid) }
  return lo * DENSITY
}
/** 邊際效益：再加 100 Wh 多飛的分鐘數，與「目前每 100 Wh 平均飛行分鐘」之比 */
export function margin(base: number, wh: number, n: number, d: number) {
  const t = endurance(base, wh, n, d), gain = endurance(base, wh + 100, n, d) - t
  return { gain, ratio: gain / (t * 100 / wh) }
}
