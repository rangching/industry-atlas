import { useEffect, useState } from 'react'
import type { Appearance, Company, HistoryFile, Quote, QuoteFile } from './schema'

const memo = new Map<string, Promise<unknown>>()
function once<T>(k: string, f: () => Promise<T>) { if (!memo.has(k)) memo.set(k, f().catch(e => { memo.delete(k); throw e })); return memo.get(k) as Promise<T> }
/** soft：抓不到就當作沒有（行情）；其餘失敗時往上丟，由 Catch 顯示重試 */
export function useAsync<T>(k: string | null, f: () => Promise<T>, soft = false): T | undefined {
  const [v, set] = useState<{ k: string; v?: T; err?: unknown }>()
  useEffect(() => { let live = true; if (k) once(k, f).then(x => live && set({ k, v: x }), err => live && set({ k, err })); return () => { live = false } }, [k])
  if (v && v.k === k && v.err && !soft) throw v.err
  return v && v.k === k ? v.v : undefined
}
const json = <T,>(p: string) => fetch(import.meta.env.BASE_URL + p).then(r => { if (!r.ok) throw new Error(p); return r.json() as Promise<T> })
export type CompanyX = Company & { county: string | null }
export type Atlas = { companies: Map<string, CompanyX>; appear: Record<string, Appearance[]>; pubs: Record<string, string>; parts: PartHit[] }
/** 搜尋用的零件清單 [館, 檢視, id, 中文, 英文] */
export type PartHit = [string, 'machine' | 'campus', string, string, string]
/** 來源單位名稱：英文介面顯示英文名，沒有就顯示網域，並標明原文為中文 */
export const pubName = (s: { publisher: string; url: string }, lang: string, a?: Atlas) => lang === 'zh' ? s.publisher : !/[\u4e00-\u9fff]/.test(s.publisher) ? s.publisher.replace(/（/g, ' (').replace(/）/g, ')').replace(/、/g, ', ') : `${a?.pubs[s.publisher] ?? new URL(s.url).hostname.replace(/^www\./, '')} (in Chinese)`
export const useAtlas = () => useAsync<Atlas>('atlas', async () => {
  const [c, i, p, q] = await Promise.all([import('./companies.json'), import('./index.json'), import('./publishers.json'), import('./parts.json')])
  return { companies: new Map((c.default as unknown as CompanyX[]).map(x => [x.id, x])), appear: i.default as unknown as Record<string, Appearance[]>, pubs: p.default as Record<string, string>, parts: q.default as unknown as PartHit[] }
})
export const useQuotes = () => useAsync<QuoteFile>('quotes', () => json('data/quotes.json'), true)
export const useHistory = (on: boolean) => useAsync<HistoryFile>(on ? 'history' : null, () => json('data/history.json'), true)
export const fmt = (n: number | null | undefined, d = 2) => n == null ? '–' : n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const signed = (n: number | null | undefined) => n == null ? '–' : (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2) + '%'
/** 台股慣例：紅漲綠跌 */
export const tone = (q?: Pick<Quote, 'pct'>) => q?.pct == null || q.pct === 0 ? '' : q.pct > 0 ? 'up' : 'down'
export const isTW = (m: string) => m === 'TWSE' || m === 'TPEX' || m === 'ESB'
