/* 關節扭力與轉速（理想穩態模型）。扭力 N·m、轉速 rpm、長度 m、質量 kg */
export const G = 9.81
/** 輸出扭力 τout = τm × N × η */
export const outputTorque = (motor: number, ratio: number, eff: number) => motor * ratio * eff
/** 輸出轉速 ωout = ωm ÷ N（rpm） */
export const outputRpm = (motorRpm: number, ratio: number) => motorRpm / Math.max(1, ratio)
export const degPerSec = (rpm: number) => rpm * 6
/** 手臂水平靜止時關節要撐的扭力：負重在手臂末端 L，手臂自重視為集中在 L/2 */
export const holdTorque = (payload: number, length: number, arm: number) => G * length * (payload + arm / 2)
/** 可撐的倍數；不需要扭力時回傳 null（畫面顯示「—」） */
export const safety = (out: number, need: number) => need > 0 ? out / need : null
/** 剛好撐住需要的最小減速比 */
export const minRatio = (need: number, motor: number, eff: number) => motor * eff > 0 ? need / (motor * eff) : 0
/** 水平手臂舉得住的最大末端負重（kg） */
export const maxPayload = (out: number, length: number, arm: number) => length > 0 ? Math.max(0, out / (G * length) - arm / 2) : 0
