import { expect, it } from 'vitest'
import { cmax, conc, half, ke, multi, steady, steadyState, tmax, type Pk } from './pk'
const p: Pk = { dose: 100, f: 1, ka: 1, cl: 5, v: 50 }, eq: Pk = { ...p, ka: .1 }
it('手算值：ke 0.1、半衰期 6.931 h、達峰 2.558 h、最高濃度 1.5485 mg/L', () => {
  expect(ke(p)).toBeCloseTo(.1, 10); expect(half(p)).toBeCloseTo(6.9315, 3); expect(tmax(p)).toBeCloseTo(2.5584, 3); expect(cmax(p)).toBeCloseTo(1.5485, 3)
})
it('ka＝ke 的極限：達峰 1/k＝10 h、最高濃度 (D/V)/e＝0.7358；和兩側的一般式連續', () => {
  expect(tmax(eq)).toBeCloseTo(10, 8); expect(cmax(eq)).toBeCloseTo(.73576, 4)
  for (const d of [-1e-4, 1e-4, -1e-9, 1e-9]) { expect(conc({ ...p, ka: .1 + d }, 7)).toBeCloseTo(conc(eq, 7), 3); expect(tmax({ ...p, ka: .1 + d })).toBeCloseTo(10, 1); expect(steady({ ...p, ka: .1 + d }, 12, 5)).toBeCloseTo(steady(eq, 12, 5), 3) }
})
it('曲線下面積＝F·D／CL＝20 mg·h/L', () => { let s = 0; for (let t = 0; t < 200; t += .01) s += conc(p, t + .005) * .01; expect(s).toBeCloseTo(20, 2) })
it('間隔等於半衰期時，靜脈般快速吸收的累積倍數為 2；疊加很多次後等於穩態公式', () => {
  const tau = half(p), fast = { ...p, ka: 500 }
  expect(steadyState(fast, tau).ratio).toBeCloseTo(2, 1); expect(multi(p, 8, 8 * 60 + 3)).toBeCloseTo(steady(p, 8, 3), 6); expect(multi(eq, 8, 8 * 60 + 3)).toBeCloseTo(steady(eq, 8, 3), 6)
})
it('慢速吸收（ka＜ke）與各種極端值都是有限正數', () => {
  for (const ka of [.05, .1, 3]) for (const cl of [1, 20]) for (const v of [10, 100]) for (const tau of [4, 24]) { const s = steadyState({ dose: 50, f: .8, ka, cl, v }, tau); expect(s.max).toBeGreaterThan(s.min); expect(s.min).toBeGreaterThanOrEqual(0); expect(s.ratio).toBeGreaterThanOrEqual(.999); expect(Number.isFinite(s.ratio)).toBe(true) }
})
