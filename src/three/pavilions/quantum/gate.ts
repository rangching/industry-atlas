/** 閒置（退相干）錯誤與電路成功率的近似。時間一律用微秒 */
/** T2 不可能超過 2·T1：能量弛豫本身就會破壞相位 */
export const t2Limit = (t1: number, t2: number) => Math.min(t2, 2 * t1)
/** 單一量子位元經過時間 t 的平均閘錯誤，只計能量弛豫與退相位：1/2 − e^(−t/T1)/6 − e^(−t/T2)/3 */
export const decoherence = (t: number, t1: number, t2: number) => -Math.expm1(-t / t1) / 6 - Math.expm1(-t / t2) / 3
/** 每個閘的總錯誤：退相干加上控制誤差（視為彼此獨立） */
export const gateError = (t: number, t1: number, t2: number, control: number) => 1 - (1 - decoherence(t, t1, t2)) * (1 - control)
/** n 個量子位元、深度 d，每層每個位元一個閘，全部不出錯的機率 (1−p)^(n·d) */
export const success = (p: number, n: number, d: number) => Math.exp(n * d * Math.log1p(-p))
/** 成功率降到 1/2 時的深度 */
export const halfDepth = (p: number, n: number) => Math.LN2 / (-n * Math.log1p(-p))
