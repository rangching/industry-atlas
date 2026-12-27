/** 機櫃散熱：Q＝ṁ·cp·ΔT。功率 kW、溫差 K、比例 0–1、管內徑 mm */
export const WATER = { cp: 4186 /* J/(kg·K) */, rho: 997 /* kg/m³ */ }
export const AIR = { cp: 1005, rho: 1.2, dT: 12 /* 進出風溫差 K */ }
export const PIPES = [{ id: 'dn25', d: 25 }, { id: 'dn40', d: 40 }, { id: 'dn50', d: 50 }] // 內徑以公稱尺寸近似
export const V_MAX = 2.5 // m/s，一般水管設計流速上限的約略值
export const AIR_MAX = 30 // kW／櫃，純氣冷大致吃力的量級（示意門檻）
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** 冷卻水質量流率 kg/s */
export const massFlow = (kw: number, share: number, dT: number) => dT > 0 ? (kw * 1000 * clamp01(share)) / (WATER.cp * dT) : 0
/** 冷卻水體積流量 L/min */
export const waterLpm = (kw: number, share: number, dT: number) => (massFlow(kw, share, dT) / WATER.rho) * 1000 * 60
/** 液冷帶不走的熱，改用風帶走所需風量 m³/h */
export const airM3h = (kw: number, share: number) => (kw * 1000 * (1 - clamp01(share))) / (AIR.rho * AIR.cp * AIR.dT) * 3600
/** 管內流速 m/s */
export const velocity = (lpm: number, dmm: number) => dmm > 0 ? (lpm / 60000) / (Math.PI * (dmm / 2000) ** 2) : 0
/** 相當於幾台 2 kW 電暖器 */
export const heaters = (kw: number) => kw / 2
/** 'air'＝剩給風的熱太多；'pipe'＝流速偏高；'ok' */
export const judge = (kw: number, share: number, dT: number, dmm: number) =>
  kw * (1 - clamp01(share)) > AIR_MAX ? 'air' : velocity(waterLpm(kw, share, dT), dmm) > V_MAX ? 'pipe' : 'ok'
