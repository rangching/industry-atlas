/** 雷達方程式（單站、自由空間、教科書版本）。SI 單位 */
export const db = (x: number) => 10 ** (x / 10)
/** dBm 轉瓦 */
export const dbm = (x: number) => 10 ** ((x - 30) / 10)
/** 最大偵測距離 R＝[Pt·G²·λ²·σ／((4π)³·Pmin)]^(1/4)，公尺 */
export const range = (pt: number, g: number, lambda: number, sigma: number, pmin: number) => ((pt * g * g * lambda * lambda * sigma) / ((4 * Math.PI) ** 3 * pmin)) ** .25
/** 距離 r 處的回波功率，瓦 */
export const echo = (pt: number, g: number, lambda: number, sigma: number, r: number) => (pt * g * g * lambda * lambda * sigma) / ((4 * Math.PI) ** 3 * r ** 4)
/** 往返時間，秒 */
export const roundTrip = (r: number) => 2 * r / 299792458
