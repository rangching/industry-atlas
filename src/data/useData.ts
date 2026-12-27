import { useEffect, useState } from 'react'
import type { Appearance, Company, HistoryFile, Quote, QuoteFile } from './schema'

const memo = new Map<string, Promise<unknown>>()
function once<T>(k: string, f: () => Promise<T>) { if (!memo.has(k)) memo.set(k, f().catch(e => { memo.delete(k); throw e })); return memo.get(k) as Promise<T> }
export function useAsync<T>(k: string | null, f: () => Promise<T>): T | undefined {
  const [v, set] = useState<{ k: string; v: T }>()
  useEffect(() => { let live = true; if (k) once(k, f).then(x => live && set({ k, v: x }), () => {}); return () => { live = false } }, [k])
  return v && v.k === k ? v.v : undefined
}
const json = <T,>(p: string) => fetch(import.meta.env.BASE_URL + p).then(r => { if (!r.ok) throw new Error(p); return r.json() as Promise<T> })
export type CompanyX = Company & { county: string | null }
export type Atlas = { companies: Map<string, CompanyX>; appear: Record<string, Appearance[]> }
export const useAtlas = () => useAsync<Atlas>('atlas', async () => {
  const [c, i] = await Promise.all([import('./companies.json'), import('./index.json')])
  return { companies: new Map((c.default as unknown as CompanyX[]).map(x => [x.id, x])), appear: i.default as unknown as Record<string, Appearance[]> }
})
export const useQuotes = () => useAsync<QuoteFile>('quotes', () => json('data/quotes.json'))
export const useHistory = (on: boolean) => useAsync<HistoryFile>(on ? 'history' : null, () => json('data/history.json'))
export const fmt = (n: number | null | undefined, d = 2) => n == null ? '–' : n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const signed = (n: number | null | undefined) => n == null ? '–' : (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2) + '%'
/** 台股慣例：紅漲綠跌 */
export const tone = (q?: Pick<Quote, 'pct'>) => q?.pct == null || q.pct === 0 ? '' : q.pct > 0 ? 'up' : 'down'
export const isTW = (m: string) => m === 'TWSE' || m === 'TPEX' || m === 'ESB'
