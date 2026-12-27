export type Bi = { zh: string; en: string }
export type Market = 'TWSE' | 'TPEX' | 'ESB' | 'US' | 'JP' | 'KR' | 'EU' | 'CN' | 'HK' | 'OTHER' | 'PRIVATE'
export type Company = { id: string; name: Bi; market: Market; ticker: string; country: string; url: string }
export type Placement = { id: string; role: Bi; src: string[] }
export type Segment = { id: string; name: Bi; note: Bi; companies: Placement[] }
export type Layer = { id: string; name: Bi; summary: Bi; segments: Segment[] }
export type Fact = { label: Bi; value: Bi; src: string[] }
export type View = 'machine' | 'campus'
export type PartInfo = { id: string; view: View; name: Bi; what: Bi; why: Bi; layer: string; segments: string[]; facts: Fact[] }
export type Source = { title: string; publisher: string; url: string; checked: string }
export type Pavilion = {
  slug: string; title: Bi; tagline: Bi; intro: Bi
  layers: Layer[]; parts: PartInfo[]
  tour: { part: string; text: Bi }[]
  quiz: { q: Bi; options: Bi[]; answer: number; why: Bi }[]
  glossary: { term: Bi; def: Bi }[]
  observe: { title: Bi; text: Bi; src: string[] }[]
  sources: Record<string, Source>
}
export type Quote = {
  date: string; close: number | null; change: number | null; pct: number | null
  pe: number | null; yield: number | null; pb: number | null
  revYoY: number | null; revMonth: string | null
}
export type QuoteFile = { updated: string; quotes: Record<string, Quote> }
export type HistoryFile = { series: Record<string, [string, number][]> }

/** 公司出現在哪些館、哪些鏈段（由 scripts/build_index.mjs 產生） */
export type Appearance = { slug: string; layer: string; segment: string; layerName: Bi; segmentName: Bi; role: Bi; src: Source[] }
export const MARKET_ORDER: Market[] = ['TWSE', 'TPEX', 'ESB', 'US', 'JP', 'KR', 'EU', 'CN', 'HK', 'OTHER', 'PRIVATE']
export const MARKET_NAME: Record<Market, Bi> = {
  TWSE: { zh: '上市', en: 'TWSE' }, TPEX: { zh: '上櫃', en: 'TPEx' }, ESB: { zh: '興櫃', en: 'Emerging' },
  US: { zh: '美國', en: 'US' }, JP: { zh: '日本', en: 'Japan' }, KR: { zh: '南韓', en: 'Korea' },
  EU: { zh: '歐洲', en: 'Europe' }, CN: { zh: '中國', en: 'China' }, HK: { zh: '香港', en: 'Hong Kong' },
  OTHER: { zh: '其他', en: 'Other' }, PRIVATE: { zh: '未上市', en: 'Private' },
}
