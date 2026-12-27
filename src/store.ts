import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Bi } from './data/schema'

export type Mode = 'machine' | 'campus' | 'lab'
export type Lang = 'zh' | 'en'
type Prefs = {
  lang: Lang; theme: 'light' | 'dark'; favs: string[]; compare: string[]; best: Record<string, number>
  setLang(l: Lang): void; setTheme(t: 'light' | 'dark'): void
  toggleFav(id: string): void; toggleCompare(id: string): void; clearCompare(): void; setBest(slug: string, n: number): void
}
const initialTheme = (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') ? 'dark' : 'light'
export const MAX_COMPARE = 4
export const usePrefs = create<Prefs>()(persist(set => ({
  lang: 'zh', theme: initialTheme, favs: [], compare: [], best: {},
  setLang: lang => set({ lang }),
  setTheme: theme => { document.documentElement.dataset.theme = theme; set({ theme }) },
  toggleFav: id => set(s => ({ favs: s.favs.includes(id) ? s.favs.filter(x => x !== id) : [...s.favs, id] })),
  toggleCompare: id => set(s => ({ compare: s.compare.includes(id) ? s.compare.filter(x => x !== id) : s.compare.length >= MAX_COMPARE ? s.compare : [...s.compare, id] })),
  clearCompare: () => set({ compare: [] }),
  setBest: (slug, n) => set(s => ({ best: { ...s.best, [slug]: Math.max(n, s.best[slug] ?? 0) } })),
}), { name: 'atlas' }))

type StageState = {
  mode: Mode; part: string | null; hover: string | null; explode: number; cut: boolean; wide: boolean; tour: number | null
  company: string | null; lit: string[]; companySheet: string | null
  reset(): void; setMode(m: Mode): void; select(id: string | null): void
}
/** 3D 舞台的暫時狀態；lit＝由公司反查而高亮的零件 */
export const useStage = create<StageState>(set => ({
  mode: 'machine', part: null, hover: null, explode: 0, cut: true, wide: false, tour: null, company: null, lit: [], companySheet: null,
  reset: () => set({ mode: 'machine', part: null, hover: null, explode: 0, cut: true, wide: false, tour: null, company: null, lit: [] }),
  setMode: mode => set({ mode, part: null, hover: null, explode: 0, tour: null, lit: [], company: null }),
  select: part => set(part ? { part, wide: false, lit: [], company: null } : { part, lit: [], company: null }),
}))
export const openCompany = (id: string | null) => useStage.setState({ companySheet: id })

export function useT() {
  const lang = usePrefs(s => s.lang)
  return {
    lang,
    b: (x: Bi) => x[lang] || x.zh,
    t: (zh: string, en: string) => (lang === 'zh' ? zh : en),
  }
}
