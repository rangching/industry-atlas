export type Bi = { zh: string; en: string }
export type Market = 'TWSE' | 'TPEX' | 'ESB' | 'US' | 'JP' | 'KR' | 'EU' | 'CN' | 'HK' | 'OTHER' | 'PRIVATE'
export type Company = { id: string; name: Bi; market: Market; ticker: string; country: string; url: string }
export type Placement = { id: string; role: Bi; src: string[] }
export type Segment = { id: string; name: Bi; note: Bi; companies: Placement[] }
export type Layer = { id: string; name: Bi; summary: Bi; segments: Segment[] }
/** like：換成生活中的大小感，由本站換算，選填 */
export type Fact = { label: Bi; value: Bi; src: string[]; like?: Bi }
export type View = 'machine' | 'campus'
export type PartInfo = { id: string; view: View; name: Bi; what: Bi; why: Bi; layer: string; segments: string[]; facts: Fact[] }
export type Source = { title: string; publisher: string; url: string; checked: string }
/** alias：內文裡的其他寫法，就地解釋時一併比對（中英文放一起） */
export type Term = { term: Bi; def: Bi; alias?: string[] }
export type Pavilion = {
  slug: string; title: Bi; tagline: Bi; intro: Bi
  layers: Layer[]; parts: PartInfo[]
  tour: { part: string; text: Bi }[]
  quiz: { q: Bi; options: Bi[]; answer: number; why: Bi }[]
  glossary: Term[]
  observe: { title: Bi; text: Bi; src: string[] }[]
  sources: Record<string, Source>
}
/** 教學包 src/data/learn/<slug>.json：入門說明、先猜再驗證、測驗回看、討論題（格式見 research/LEARN.md） */
export type Predict = { q: Bi; options: Bi[]; answer: number; from: Record<string, unknown>; to: Record<string, unknown>; change: Bi; watch: number; expect: [number, number]; why: Bi; /** 教案用的實測讀數，由 scripts/predict.mjs --write 產生並由自動檢查核對 */ seen: Bi }
export type LearnPack = {
  slug: string
  /** life：這是什麼、跟我有什麼關係（兩句）；goals：看完能回答的三個問題；recap：導覽結束的三句重點 */
  life: Bi; goals: Bi[]; recap: Bi[]
  plain: Record<string, Bi>
  /** 入門時顯示哪幾個實驗參數（controls 的順序，從 0 起算） */
  basic: number[]
  /** 學習單第 3 大題的 5 個詞：填術語表的中文名，挑導覽或零件說明出現過的 */
  words: string[]
  /** 教案「一起拆開機器」那一段，走完導覽後再看哪裡（補足學習目標） */
  after?: Bi
  predict: Predict[]
  review: string[]
  myths: { say: Bi; fact: Bi; src: string[] }[]
  discuss: { q: Bi; hint: Bi; src: string[] }[]
}
export type Path = { id: string; title: Bi; question: Bi; minutes: number; stops: { slug: string; view: View; part: string; text: Bi }[] }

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
