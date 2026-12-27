/** 三相輸電線的電阻損耗（單回線、只算電阻）。單位寫在各函式上 */
export type Metal = 'al' | 'cu'
export const RHO: Record<Metal, number> = { al: 2.82e-8, cu: 1.72e-8 } // 電阻率 Ω·m，20 °C
export const VOLTS = [11.4, 22.8, 69, 161, 345]                         // 台灣常見線電壓等級 kV
export const PF = .95                                                   // 功率因數（固定）
/** 示意用的電流密度上限 A/mm²（概估，每相一條導線）；實際容許電流看導線型式、氣溫與風速 */
export const JMAX: Record<Metal, number> = { al: 2, cu: 2.5 }
/** 線電流 A：I＝P/(√3·V·pf)；P 單位 MW，V 單位 kV */
export const current = (mw: number, kv: number, pf = PF) => (mw * 1e6) / (Math.sqrt(3) * kv * 1e3 * pf)
/** 每相電阻 Ω：R＝ρL/A；L 單位 km，A 單位 mm² */
export const resistance = (km: number, mm2: number, metal: Metal) => (RHO[metal] * km * 1e3) / (mm2 * 1e-6)
/** 三相線路損耗 MW：3I²R */
export const lossMW = (i: number, r: number) => (3 * i * i * r) / 1e6
export type Input = { mw: number; kv: number; km: number; mm2: number; metal: Metal }
/** ratio＝損耗／送端功率；超過 1 代表這個條件根本送不到（reach=false），share 為夾在 0–1 的畫圖用值。
 *  j＝電流密度 I/A；超過上限代表導線會過熱（over=true） */
export function solve({ mw, kv, km, mm2, metal }: Input) {
  const i = current(mw, kv), r = resistance(km, mm2, metal), loss = lossMW(i, r), ratio = loss / mw
  const j = i / mm2
  return { i, r, loss, ratio, reach: ratio < 1, share: Math.min(1, ratio), j, over: j > JMAX[metal] }
}
/** 百分比顯示：位數隨大小調整 */
export function pct(ratio: number) {
  const p = ratio * 100
  return p >= 100 ? '>100' : p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= .1 ? p.toFixed(2) : p >= .001 ? p.toFixed(3) : '<0.001'
}
