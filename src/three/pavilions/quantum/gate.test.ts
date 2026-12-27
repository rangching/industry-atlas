import { expect, it } from 'vitest'
import { decoherence, gateError, halfDepth, success, t2Limit } from './gate'
it('T2 上限為 2·T1', () => { expect(t2Limit(100, 80)).toBe(80); expect(t2Limit(30, 100)).toBe(60) })
it('退相干錯誤：小 t 時約為 t/(6·T1)＋t/(3·T2)；t 很大時趨近 1/2', () => {
  // 手算：t＝0.05 µs、T1＝T2＝100 µs → 0.05/600＋0.05/300＝2.5e-4
  expect(decoherence(.05, 100, 100)).toBeCloseTo(2.5e-4, 6); expect(decoherence(1e6, 100, 100)).toBeCloseTo(.5, 6); expect(decoherence(0, 100, 100)).toBe(0)
  // t＝T1＝T2：(1−e⁻¹)/2＝0.316060
  expect(decoherence(100, 100, 100)).toBeCloseTo(.31606, 5)
})
it('總錯誤與成功率', () => {
  expect(gateError(.05, 100, 100, 1e-3)).toBeCloseTo(1.24969e-3, 7)
  expect(success(.001, 10, 100)).toBeCloseTo(.367695, 5); expect(success(.01, 5, 10)).toBeCloseTo(.605006, 5) // 0.999^1000、0.99^50
  expect(halfDepth(.001, 10)).toBeCloseTo(69.28, 1); expect(success(.001, 10, halfDepth(.001, 10))).toBeCloseTo(.5, 9)
})
