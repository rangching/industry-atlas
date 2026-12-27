import { expect, it } from 'vitest'
import { degPerSec, holdTorque, maxPayload, minRatio, outputRpm, outputTorque, safety } from './joint'

it('手算值：馬達 1.5 N·m、減速比 100、效率 70% → 105 N·m；3000 rpm → 30 rpm＝180°/s', () => {
  expect(outputTorque(1.5, 100, .7)).toBeCloseTo(105, 6); expect(outputRpm(3000, 100)).toBeCloseTo(30, 6); expect(degPerSec(30)).toBe(180)
})
it('手算值：負重 5 kg、臂長 0.6 m、自重 2 kg → 9.81×0.6×(5＋1)＝35.316 N·m', () => {
  const need = holdTorque(5, .6, 2)
  expect(need).toBeCloseTo(35.316, 3); expect(safety(105, need)).toBeCloseTo(2.973, 3)
  expect(minRatio(need, 1.5, .7)).toBeCloseTo(33.634, 3); expect(maxPayload(35.316, .6, 2)).toBeCloseTo(5, 6)
})
it('極端值不產生 NaN／Infinity', () => {
  expect(safety(10, holdTorque(0, .6, 0))).toBeNull(); expect(minRatio(10, 0, .7)).toBe(0); expect(maxPayload(0, .2, 5)).toBe(0); expect(maxPayload(10, 0, 1)).toBe(0); expect(outputRpm(3000, 0)).toBe(3000)
})
