/** 民國日期 1151224 或 115/12/24 → 2026-12-24；格式不符回 null */
export function rocDate(s) {
  const m = String(s ?? '').replace(/\D/g, '').match(/^(\d{2,3})(\d{2})(\d{2})$/)
  if (!m) return null
  const [mo, d] = [+m[2], +m[3]]
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? `${+m[1] + 1911}-${m[2]}-${m[3]}` : null
}
export function rocMonth(s) {
  const m = String(s ?? '').match(/^(\d{2,3})(\d{2})$/)
  return m && +m[2] >= 1 && +m[2] <= 12 ? `${+m[1] + 1911}-${m[2]}` : null
}
/** '1,234.5'、'+0.31'、'X0.00' → 數字；'--'、''、'N/A' → null（不以 0 代替） */
export function num(s) {
  const t = String(s ?? '').replace(/[,\s]/g, '')
  return /^[+-]?\d+(\.\d+)?$/.test(t) ? Number(t) : null
}
export function pct(close, change) {
  if (close == null || change == null) return null
  const prev = close - change
  return prev > 0 ? Math.round((change / prev) * 1e4) / 100 : null
}
/** 本益比、殖利率為 0 代表無資料（虧損或未配息由來源決定），本益比 0 視為無 */
export const posOrNull = v => (v != null && v > 0 ? v : null)
export function mergeHistory(old, date, close, keep = 260) {
  if (!date || close == null) return old ?? []
  const m = new Map(old ?? []); m.set(date, close)
  return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-keep)
}
