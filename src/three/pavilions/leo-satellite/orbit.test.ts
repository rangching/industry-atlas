import { expect, it } from 'vitest'
import { GEO_H, RE, capFraction, centralAngle, coverage, delay, period, slant } from './orbit'

it('手算值：550 km 週期約 95.6 分、GEO 約 1436 分（a＝6928.137 與 42164.137 km）', () => {
  expect(period(550) / 60).toBeCloseTo(95.65, 1); expect(period(GEO_H) / 60).toBeCloseTo(1436.07, 0)
})
it('手算值：單向延遲 550 km 約 1.83 ms、GEO 約 119.4 ms', () => {
  expect(delay(550) * 1000).toBeCloseTo(1.835, 2); expect(delay(GEO_H) * 1000).toBeCloseTo(119.37, 1)
})
it('手算值：550 km、最低仰角 25°：λ 約 8.45°、覆蓋半徑約 941 km、斜距約 1123 km', () => {
  expect((centralAngle(550, 25) * 180) / Math.PI).toBeCloseTo(8.451, 2); expect(coverage(550, 25)).toBeCloseTo(940.7, 0); expect(slant(550, 25)).toBeCloseTo(1123.4, 0)
})
it('邊界：仰角 90° 只看到正下方（斜距＝高度）；仰角 0° 是地平線（cos λ＝Re/(Re+h)）', () => {
  expect(coverage(550, 90)).toBeCloseTo(0, 3); expect(slant(550, 90)).toBeCloseTo(550, 3)
  expect(Math.cos(centralAngle(GEO_H, 0))).toBeCloseTo(RE / (RE + GEO_H), 9)
})
it('滑桿全範圍都是有限正值，且高度愈高覆蓋愈大、仰角愈高覆蓋愈小', () => {
  for (const h of [300, 550, 2000, GEO_H]) for (const e of [5, 25, 60]) for (const v of [period(h), delay(h), coverage(h, e), slant(h, e), capFraction(h, e)]) expect(Number.isFinite(v) && v > 0).toBe(true)
  expect(coverage(1200, 25)).toBeGreaterThan(coverage(550, 25)); expect(coverage(550, 10)).toBeGreaterThan(coverage(550, 40))
})
