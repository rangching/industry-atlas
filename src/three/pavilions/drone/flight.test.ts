import { expect, it } from 'vitest'
import { AVIONICS, FM, USABLE, batteryMass, bestWh, diskArea, endurance, hoverPower, margin, totalMass } from './flight'

it('手算值：機體＋酬載 6 kg、500 Wh、4 槳、槳徑 0.7 m', () => {
  expect(batteryMass(500)).toBeCloseTo(2.5, 9)                 // 500 Wh ÷ 200 Wh/kg
  expect(totalMass(6, 500)).toBeCloseTo(8.5, 9)                // kg
  expect(diskArea(4, .7)).toBeCloseTo(1.5394, 4)               // 4 × π × 0.35² m²
  // T = 8.5×9.81 = 83.385 N；T^1.5 = 761.43；√(2×1.225×1.5394) = 1.9420；理想 392.1 W ÷ 0.55 = 712.9 W
  expect(hoverPower(8.5, 4, .7)).toBeCloseTo(712.87, 1)
  expect(endurance(6, 500, 4, .7)).toBeCloseTo(32.31, 1)       // 0.8×500 Wh ÷ (712.87＋30) W ＝ 0.5385 h
  expect((8.5) / diskArea(4, .7)).toBeCloseTo(5.52, 2)         // 槳盤負載 kg/m²
  expect([FM, USABLE, AVIONICS]).toEqual([.55, .8, 30])
})
it('加電池的報酬遞減：容量加倍，時間只多 38%', () => {
  expect(endurance(6, 1000, 4, .7)).toBeCloseTo(44.47, 1)
  expect(margin(6, 500, 4, .7).gain).toBeCloseTo(3.39, 1)     // 500→600 Wh 多飛約 3.4 分鐘
  expect(margin(6, 2000, 4, .7).gain).toBeLessThan(margin(6, 500, 4, .7).gain)
})
it('最佳電池容量約 2,497 Wh（逐點掃描比對），超過後愈加愈短', () => {
  const best = bestWh(6, 4, .7)
  expect(Math.abs(best - 2497)).toBeLessThan(5)
  expect(endurance(6, best, 4, .7)).toBeCloseTo(51.75, 1)
  expect(margin(6, best + 200, 4, .7).gain).toBeLessThan(0)
})
it('滑桿極端值都是有限正數', () => {
  for (const base of [2, 20]) for (const wh of [100, 3000]) for (const n of [4, 6, 8]) for (const d of [.3, 1]) {
    for (const v of [endurance(base, wh, n, d), hoverPower(totalMass(base, wh), n, d), bestWh(base, n, d), margin(base, wh, n, d).gain, margin(base, wh, n, d).ratio]) expect(Number.isFinite(v)).toBe(true)
    expect(endurance(base, wh, n, d)).toBeGreaterThan(0); expect(bestWh(base, n, d)).toBeGreaterThan(0)
  }
})
