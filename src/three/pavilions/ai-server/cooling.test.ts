import { expect, it } from 'vitest'
import { airM3h, heaters, judge, massFlow, velocity, waterLpm } from './cooling'

it('手算值：120 kW、液冷 80%、水溫差 10 K', () => {
  expect(massFlow(120, .8, 10)).toBeCloseTo(2.2934, 3) // 96000 / (4186 × 10)
  expect(waterLpm(120, .8, 10)).toBeCloseTo(138.0, 1)
  expect(airM3h(120, .8)).toBeCloseTo(5970, -1) // 24000 / (1.2 × 1005 × 12) × 3600
  expect(heaters(120)).toBe(60)
})
it('流速：138 L/min 在內徑 40 mm 約 1.83 m/s、25 mm 約 4.69 m/s', () => {
  expect(velocity(138, 40)).toBeCloseTo(1.83, 2); expect(velocity(138, 25)).toBeCloseTo(4.685, 2)
})
it('三種結論', () => {
  expect(judge(120, .8, 10, 40)).toBe('ok'); expect(judge(120, .8, 10, 25)).toBe('pipe'); expect(judge(120, .5, 10, 40)).toBe('air')
})
it('極端值不出現 NaN 或 Infinity', () => {
  for (const v of [massFlow(200, 0, 4), waterLpm(10, 1, 0), airM3h(10, 1), velocity(0, 0), waterLpm(200, 1.5, 4)]) expect(Number.isFinite(v)).toBe(true)
  expect(airM3h(10, 1)).toBe(0)
})
