/** 瑞利準則與非同調成像的調變傳遞函數。長度一律用奈米 */
export type Src = { id: string; name: { zh: string; en: string }; wl: number; naMin: number; naMax: number; na: number }
export const SOURCES: Src[] = [
  { id: 'i', name: { zh: 'i-line 365 nm', en: 'i-line 365 nm' }, wl: 365, naMin: .3, naMax: .65, na: .6 },
  { id: 'krf', name: { zh: 'KrF 248 nm', en: 'KrF 248 nm' }, wl: 248, naMin: .4, naMax: .93, na: .8 },
  { id: 'arf', name: { zh: 'ArF 193 nm', en: 'ArF 193 nm' }, wl: 193, naMin: .5, naMax: .93, na: .93 },
  { id: 'arfi', name: { zh: 'ArF 浸潤式', en: 'ArF immersion' }, wl: 193, naMin: 1, naMax: 1.35, na: 1.35 },
  { id: 'euv', name: { zh: 'EUV 13.5 nm', en: 'EUV 13.5 nm' }, wl: 13.5, naMin: .25, naMax: .55, na: .33 },
]
/** 半週距 hp 所需的 k1 */
export const k1 = (hp: number, wl: number, na: number) => (hp * na) / wl
/** 單次曝光的物理極限半週距（k1＝0.25） */
export const limit = (wl: number, na: number) => (.25 * wl) / na
/** 景深近似 λ／(2·NA²)；乾式、NA 不大時的常用近似 */
export const dof = (wl: number, na: number) => wl / (2 * na * na)
/** 非同調照明的 MTF，v＝空間頻率／截止頻率，截止頻率 2NA/λ */
export function mtf(hp: number, wl: number, na: number) {
  const v = (1 / (2 * hp)) / ((2 * na) / wl)
  return v >= 1 ? 0 : (2 / Math.PI) * (Math.acos(v) - v * Math.sqrt(1 - v * v))
}
