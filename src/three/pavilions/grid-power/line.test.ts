import { describe, expect, it } from 'vitest'
import { VOLTS, current, lossMW, pct, resistance, solve } from './line'

describe('輸電線損耗', () => {
  it('手算值：100 MW、161 kV、50 km、鋁 400 mm²、pf 0.95', () => {
    expect(current(100, 161)).toBeCloseTo(377.5, 1)          // 1e8 ÷ (1.73205 × 161000 × 0.95)
    expect(resistance(50, 400, 'al')).toBeCloseTo(3.525, 3)  // 2.82e-8 × 50000 ÷ 4e-4
    expect(lossMW(377.47, 3.525)).toBeCloseTo(1.507, 2)
    const s = solve({ mw: 100, kv: 161, km: 50, mm2: 400, metal: 'al' })
    expect(s.loss).toBeCloseTo(1.507, 2); expect(s.ratio).toBeCloseTo(.01507, 4); expect(s.reach).toBe(true)
  })
  it('銅線 1 km、100 mm²＝0.172 Ω', () => expect(resistance(1, 100, 'cu')).toBeCloseTo(.172, 4))
  it('電壓變 2 倍，損失變 1/4', () => {
    const base = { mw: 50, km: 20, mm2: 240, metal: 'al' as const }
    expect(solve({ ...base, kv: 22.8 }).loss / solve({ ...base, kv: 11.4 }).loss).toBeCloseTo(.25, 10)
  })
  it('電流密度手算值：69 kV、300 MW、800 mm² 鋁 → 2642 A、3.30 A/mm²，導線承受不住', () => {
    const s = solve({ mw: 300, kv: 69, km: 1, mm2: 800, metal: 'al' }) // 3e8 ÷ (1.73205 × 69000 × 0.95)＝2642.3
    expect(s.i).toBeCloseTo(2642.3, 0); expect(s.j).toBeCloseTo(3.303, 2); expect(s.over).toBe(true); expect(s.ratio).toBeLessThan(.03)
    expect(solve({ mw: 100, kv: 161, km: 50, mm2: 400, metal: 'al' }).over).toBe(false) // 0.94 A/mm²
    const b = { mw: 36, kv: 22.8, km: 1, mm2: 400 } // 959.6 A → 2.40 A/mm²：鋁超過 2、銅未超過 2.5
    expect(solve({ ...b, metal: 'al' }).over).toBe(true); expect(solve({ ...b, metal: 'cu' }).over).toBe(false)
  })
  it('極端值：送不到時夾住比例，且沒有 NaN／Infinity', () => {
    const bad = solve({ mw: 300, kv: 11.4, km: 200, mm2: 50, metal: 'al' })
    expect(bad.reach).toBe(false); expect(bad.share).toBe(1); expect(pct(bad.ratio)).toBe('>100')
    for (const kv of VOLTS) for (const mw of [1, 300]) for (const km of [1, 200]) for (const mm2 of [50, 800]) for (const metal of ['al', 'cu'] as const)
      expect(Object.values(solve({ mw, kv, km, mm2, metal })).every(v => typeof v === 'boolean' || Number.isFinite(v))).toBe(true)
    expect(pct(solve({ mw: 1, kv: 345, km: 1, mm2: 800, metal: 'cu' }).ratio)).toBe('<0.001')
  })
})
