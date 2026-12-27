import { describe, expect, it } from 'vitest'
// @ts-ignore
import { rocDate, rocMonth, num, pct, mergeHistory } from './quotes_lib.mjs'
describe('行情解析', () => {
  it('民國日期', () => { expect(rocDate('1151224')).toBe('2026-12-24'); expect(rocDate('99/01/05')).toBe('2010-01-05'); expect(rocDate('1151399')).toBeNull(); expect(rocMonth('11511')).toBe('2026-11') })
  it('非數值不變成 0', () => { for (const s of ['--', '', ' ', undefined, 'N/A', '-']) expect(num(s)).toBeNull(); expect(num('1,234.50')).toBe(1234.5); expect(num('+0.31')).toBe(0.31) })
  it('漲跌幅以昨收為分母', () => { expect(pct(110, 10)).toBe(10); expect(pct(95, -5)).toBe(-5); expect(pct(null, 1)).toBeNull() })
  it('歷史同日覆寫並排序', () => expect(mergeHistory([['2026-12-24', 1]], '2026-12-23', 2)).toEqual([['2026-12-23', 2], ['2026-12-24', 1]]))
})
