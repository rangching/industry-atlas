import { expect, it } from 'vitest'
import { BANDS, loss, mW, maxKm, modalLimited, profile, rxPower, splices } from './link'

it('熔接點數：每 4 km 一個，終點不算', () => {
  expect([0, 1, 4, 4.1, 8, 10, 120].map(splices)).toEqual([0, 0, 0, 1, 1, 2, 29])
})
it('手算 1：0 dBm、1310、10 km、2 接頭、熔接 2 點 → 0−3.2−0.6−0.3＝−4.1 dBm＝0.389 mW', () => {
  expect(loss(.32, 10, 2)).toBeCloseTo(4.1, 9); expect(rxPower(0, .32, 10, 2)).toBeCloseTo(-4.1, 9); expect(mW(-4.1)).toBeCloseTo(.389, 3)
})
it('手算 2：+2 dBm、1550、80 km、4 接頭、熔接 19 點 → 2−14.4−1.2−2.85＝−16.45 dBm＝22.6 µW', () => {
  expect(rxPower(2, .18, 80, 4)).toBeCloseTo(-16.45, 9); expect(mW(-16.45) * 1000).toBeCloseTo(22.65, 1)
})
it('手算 3：−1 dBm、850、0.1 km、2 接頭 → −1−0.23−0.6＝−1.83 dBm＝0.656 mW', () => {
  expect(rxPower(-1, 2.3, .1, 2)).toBeCloseTo(-1.83, 9); expect(mW(-1.83)).toBeCloseTo(.6561, 3)
})
it('最遠距離：0 dBm、靈敏度 −14、1310、2 接頭 → 預算 13.4 dB；熔接 9 點時 (13.4−1.35)/0.32＝37.66 km', () => {
  const L = maxKm(0, -14, .32, 2)
  expect(L).toBeCloseTo(37.656, 2); expect(rxPower(0, .32, L, 2)).toBeCloseTo(-14, 9)
})
it('最遠距離卡在熔接點：預算剛好不夠付下一個熔接時停在 4 km', () => {
  expect(maxKm(1.35 - 14, -14, .32, 0)).toBeCloseTo(4, 9) // 預算 1.35 dB：4 km 用掉 1.28，剩 0.07 不夠熔接
})
it('接頭就超出預算時回傳 0', () => { expect(maxKm(-5, -6, .2, 8)).toBe(0) })
it('功率曲線：起點為發射功率、終點等於接收功率、單調不增', () => {
  for (const b of BANDS) for (const km of [0, b.maxKm / 2, b.maxKm]) for (const n of [0, 1, 8]) {
    const p = profile(3, b.loss, km, n)
    expect(p[0]).toEqual([0, 3]); expect(p[p.length - 1][0]).toBeCloseTo(km, 9); expect(p[p.length - 1][1]).toBeCloseTo(rxPower(3, b.loss, km, n), 9)
    for (let i = 1; i < p.length; i++) { expect(p[i][0]).toBeGreaterThanOrEqual(p[i - 1][0] - 1e-9); expect(p[i][1]).toBeLessThanOrEqual(p[i - 1][1] + 1e-9) }
    expect(p.flat().every(Number.isFinite)).toBe(true)
  }
})
it('多模超過 100 m 才提示模態頻寬限制；單模不受影響', () => {
  expect([0, .05, .1, .11, .5].map(k => modalLimited('850', k))).toEqual([false, false, false, true, true])
  expect(modalLimited('1310', 80)).toBe(false)
  expect(rxPower(0, 2.3, .5, 2) - -14).toBeCloseTo(12.25, 9) // 功率上仍有 12 dB 餘裕，所以要另外提醒
})
