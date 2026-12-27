import { expect, it } from 'vitest'
import { db, dbm, echo, range, roundTrip } from './radar'
it('單位換算', () => { expect(db(30)).toBeCloseTo(1000, 6); expect(dbm(0)).toBeCloseTo(.001, 9); expect(dbm(-100)).toBeCloseTo(1e-13, 20) })
it('手算值：1 kW、30 dBi、λ＝0.1 m、σ＝1 m²、−100 dBm', () => {
  // 分子 1e3·1e6·0.01·1＝1e7；分母 1984.4017·1e-13；商 5.03930e16；四次方根 14983 m
  expect(range(1e3, db(30), .1, 1, dbm(-100))).toBeCloseTo(14982.8, 0)
})
it('功率變 16 倍，距離只變 2 倍；增益變 4 倍（平方後 16 倍），距離也是 2 倍', () => {
  const r = range(1e3, 1000, .1, 1, 1e-13); expect(range(16e3, 1000, .1, 1, 1e-13) / r).toBeCloseTo(2, 9); expect(range(1e3, 4000, .1, 1, 1e-13) / r).toBeCloseTo(2, 9); expect(range(1e3, 1000, .1, 16, 1e-13) / r).toBeCloseTo(2, 9)
})
it('在最大距離處，回波剛好等於最小可偵測功率；往返 150 km 約 1 毫秒', () => {
  const r = range(1e3, 1000, .1, 1, 1e-13); expect(echo(1e3, 1000, .1, 1, r) / 1e-13).toBeCloseTo(1, 9); expect(roundTrip(150e3)).toBeCloseTo(1.00069e-3, 7)
})
