import { useEffect, useRef } from 'react'
import { fmt, isTW, signed, tone, useAtlas, useHistory, useQuotes, type CompanyX } from '../data/useData'
import { MARKET_NAME } from '../data/schema'
import { entryOf } from '../data/pavilions/registry'
import { MAX_COMPARE, openCompany, usePrefs, useStage, useT } from '../store'
import { go } from '../router'

const HUES = ['#1f5a66', '#7a4a2b', '#38617f', '#5b5a2a', '#6b3e57', '#2f6a4c', '#4a4f73', '#80463c']
export function Mark({ c }: { c: CompanyX }) { // 自製字母圖示，不使用公司商標
  const ch = [...c.name.zh][0].toUpperCase(), h = HUES[[...c.id].reduce((a, x) => a + x.charCodeAt(0), 0) % HUES.length]
  return <i className="mark" style={{ background: h }} aria-hidden="true">{ch}</i>
}
export function Chip({ c, role, lit }: { c: CompanyX; role?: string; lit?: boolean }) {
  const { b } = useT(), q = useQuotes()?.quotes[c.id]
  return <button type="button" className="co" data-lit={lit || undefined} onClick={() => openCompany(c.id)}>
    <Mark c={c} /><span className="co-n"><b>{b(c.name)}</b>{role && <span>{role}</span>}</span>
    <span className="co-t"><span>{c.ticker || b(MARKET_NAME[c.market])}</span>{q?.pct != null && <span className={tone(q)}>{signed(q.pct)}</span>}</span>
  </button>
}
export function Spark({ id, big }: { id: string; big?: boolean }) {
  const s = useHistory(true)?.series[id], { t } = useT()
  if (!s || s.length < 20) return <span className="small">{t(`累積中（${s?.length ?? 0}／20 日）`, `Collecting (${s?.length ?? 0}/20 days)`)}</span>
  const v = s.map(x => x[1]), lo = Math.min(...v), hi = Math.max(...v), W = big ? 320 : 96, H = big ? 80 : 26
  return <svg className="spark" viewBox={`0 -2 ${W} ${H + 4}`} width={W} height={H} role="img" aria-label={t(`近 ${s.length} 日收盤，最低 ${lo}，最高 ${hi}`, `${s.length} closes, low ${lo}, high ${hi}`)}><polyline points={v.map((y, i) => `${(i / (v.length - 1)) * W},${H - ((y - lo) / (hi - lo || 1)) * H}`).join(' ')} /></svg>
}
export function Sheet() {
  const id = useStage(s => s.companySheet), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (id && !d.open) d.showModal(); if (!id && d.open) d.close() }, [id])
  return <dialog ref={ref} className="sheet" aria-label="company" onClose={() => openCompany(null)} onClick={e => e.target === ref.current && openCompany(null)}>{id && <Card id={id} />}</dialog>
}
function Card({ id }: { id: string }) {
  const { t, b } = useT(), atlas = useAtlas(), qf = useQuotes(), p = usePrefs(), c = atlas?.companies.get(id)
  if (!c) return <div className="sheet-in"><p>{t('載入中', 'Loading')}</p></div>
  const q = qf?.quotes[id], ap = atlas!.appear[id] ?? [], tw = isTW(c.market), fav = p.favs.includes(id), cmp = p.compare.includes(id)
  const show = (slug: string, segment: string) => { openCompany(null); go('/industry/' + slug); setTimeout(() => window.dispatchEvent(new CustomEvent('light-segment', { detail: { segment, company: id } })), 60) }
  return <div className="sheet-in">
    <header className="sheet-h"><Mark c={c} /><div><h2>{b(c.name)}</h2><p>{p.lang === 'zh' && c.name.en !== c.name.zh ? c.name.en + '　' : ''}{c.ticker} {b(MARKET_NAME[c.market])}{c.county ? `　${c.county}` : ''}</p></div>
      <button type="button" className="x" onClick={() => openCompany(null)} aria-label={t('關閉', 'Close')}>×</button></header>
    {tw ? q?.close != null ? <section><p className="price"><b>{fmt(q.close)}</b> <span className={tone(q)}>{signed(q.pct)}</span></p>
      <dl className="facts">
        <div><dt>{t('本益比', 'P/E')}</dt><dd>{fmt(q.pe)}</dd></div><div><dt>{t('股價淨值比', 'P/B')}</dt><dd>{fmt(q.pb)}</dd></div>
        <div><dt>{t('殖利率', 'Yield')}</dt><dd>{q.yield == null ? '–' : fmt(q.yield) + '%'}</dd></div>
        <div><dt>{t('月營收年增', 'Revenue YoY')}{q.revMonth && ` ${q.revMonth}`}</dt><dd>{signed(q.revYoY)}</dd></div></dl>
      <Spark id={id} big /><p className="small">{t(`${q.date} 收盤，資料來自證交所與櫃買中心公開資料。`, `Close on ${q.date}. Data from TWSE and TPEx open data.`)}</p></section>
      : <p className="small">{t('目前沒有這檔的收盤資料。', 'No closing data for this company right now.')}</p>
      : <p className="small">{t('海外或未上市公司不提供行情，請看官方網站。', 'No quotes for overseas or private companies. See the official site.')}</p>}
    <section><h3>{t('在產業鏈的位置', 'Where it sits in the chain')}</h3>
      <ul className="spots">{ap.map((a, i) => <li key={i}>
        <button type="button" className="link" onClick={() => show(a.slug, a.segment)}>{b(entryOf(a.slug)!.name)}／{b(a.layerName)}／{b(a.segmentName)}</button>
        <p>{b(a.role)}</p><p className="small">{t('來源：', 'Source: ')}{a.src.map((s, k) => <a key={k} href={s.url} target="_blank" rel="noreferrer">{s.publisher}</a>)}</p></li>)}</ul></section>
    <footer className="row">
      <button type="button" className="btn" aria-pressed={cmp} disabled={!cmp && p.compare.length >= MAX_COMPARE} onClick={() => p.toggleCompare(id)}>{cmp ? t('移出比較', 'Remove from compare') : t('加入比較', 'Compare')}</button>
      <button type="button" className="btn" aria-pressed={fav} onClick={() => p.toggleFav(id)}>{fav ? t('取消收藏', 'Unsave') : t('收藏', 'Save')}</button>
      {c.url && <a className="btn" href={c.url} target="_blank" rel="noreferrer">{t('官方網站', 'Official site')}</a>}</footer>
  </div>
}
