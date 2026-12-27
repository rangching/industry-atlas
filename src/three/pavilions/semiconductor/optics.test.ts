import { expect, it } from 'vitest'
import { dof, grade, k1, limit, mtf } from './optics'
it('手算值：EUV 0.33 NA 極限約 10.2 nm、0.55 NA 約 6.1 nm、浸潤式約 35.7 nm', () => {
  expect(limit(13.5, .33)).toBeCloseTo(10.227, 2); expect(limit(13.5, .55)).toBeCloseTo(6.136, 2); expect(limit(193, 1.35)).toBeCloseTo(35.74, 1)
})
it('k1 與景深', () => { expect(k1(13, 13.5, .33)).toBeCloseTo(.3178, 3); expect(dof(13.5, .33)).toBeCloseTo(61.98, 1) })
it('MTF：極大線寬趨近 1；k1=0.25 時剛好歸零；中間值 v=0.5 為 0.391', () => {
  expect(mtf(1e6, 193, .93)).toBeCloseTo(1, 3); expect(mtf(limit(193, .93), 193, .93)).toBeCloseTo(0, 6); expect(mtf(2 * limit(193, .93), 193, .93)).toBeCloseTo(.391, 3)
})
it('難易分三段：≤0.25 印不出、0.25–0.5 吃力、≥0.5 對比充足（k1=0.4 約 26%、0.5 約 39%）', () => {
  expect([.2, .25, .26, .4, .499, .5, .9].map(grade)).toEqual(['no', 'no', 'hard', 'hard', 'hard', 'ok', 'ok'])
  const at = (k: number) => mtf(k * 13.5 / .33, 13.5, .33)
  expect(at(.4)).toBeCloseTo(.259, 2); expect(at(.5)).toBeCloseTo(.391, 3)
})
