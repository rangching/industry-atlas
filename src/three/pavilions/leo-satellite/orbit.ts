/** 圓軌道與單顆衛星覆蓋的基本幾何（球形地球）。長度用公里、時間用秒、角度輸入用度 */
export const MU = 398600.4418        // 地球重力常數 km³/s²
export const RE = 6378.137           // 地球赤道半徑 km
export const C = 299792.458          // 光速 km/s
export const GEO_H = 35786           // 地球靜止軌道（GEO）高度 km
const rad = (deg: number) => (deg * Math.PI) / 180
/** 開普勒週期 T＝2π√(a³/μ)，秒 */
export const period = (h: number) => 2 * Math.PI * Math.sqrt((RE + h) ** 3 / MU)
/** 單向最短傳播延遲 h/c（衛星在正上方），秒 */
export const delay = (h: number) => h / C
/** 可見範圍邊緣對應的地心角 λ＝acos(Re·cosε/(Re+h))−ε，弧度 */
export const centralAngle = (h: number, elev: number) => Math.max(0, Math.acos((RE * Math.cos(rad(elev))) / (RE + h)) - rad(elev))
/** 覆蓋半徑：沿地表量的弧長 Re·λ，公里 */
export const coverage = (h: number, elev: number) => RE * centralAngle(h, elev)
/** 最大斜距：衛星到可見範圍邊緣的直線距離（餘弦定理），公里 */
export const slant = (h: number, elev: number) => { const r = RE + h; return Math.sqrt(Math.max(0, RE * RE + r * r - 2 * RE * r * Math.cos(centralAngle(h, elev)))) }
/** 單顆可見範圍占整個地球表面的比例：球冠面積 (1−cos λ)/2 */
export const capFraction = (h: number, elev: number) => (1 - Math.cos(centralAngle(h, elev))) / 2
