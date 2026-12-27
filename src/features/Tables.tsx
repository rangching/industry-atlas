import { useMemo, useState } from 'react'
import { MARKET_NAME, MARKET_ORDER, type Pavilion } from '../data/schema'
import { fmt, isTW, signed, tone, useQuotes, type Atlas } from '../data/useData'
import { MAX_COMPARE, openCompany, usePrefs, useT } from '../store'
import { Mark, Spark } from './Company'
import { TABLE } from '../data/learn/common'

export function Matrix({ d, atlas }: { d: Pavilion; atlas: Atlas }) {
  const { t, b } = useT()
  const used = MARKET_ORDER.filter(m => d.layers.some(l => l.segments.some(s => s.companies.some(c => atlas.companies.get(c.id)?.market === m))))
  return <div className="scroll" tabIndex={0} role="region" aria-label={t('可左右捲動的公司圖譜', 'Company map, scrolls sideways')}><table className="tbl matrix"><thead><tr><th>{t('鏈段', 'Segment')}</th>{used.map(m => <th key={m}>{b(MARKET_NAME[m])}</th>)}</tr></thead>
    {d.layers.map(l => <tbody key={l.id}><tr className="grp"><th colSpan={used.length + 1}>{b(l.name)}</th></tr>{l.segments.map(s => <tr key={s.id}><th scope="row">{b(s.name)}</th>{used.map(m => <td key={m}>{s.companies.map(c => atlas.companies.get(c.id)!).filter(c => c?.market === m).map(c => <button type="button" key={c.id} className="link mini" onClick={() => openCompany(c.id)}>{b(c.name)}</button>)}</td>)}</tr>)}</tbody>)}</table></div>
}
type Key = 'id' | 'close' | 'pct' | 'pe' | 'pb' | 'yield' | 'revYoY'
export function Market({ d, atlas }: { d: Pavilion; atlas: Atlas }) {
  const { t, b } = useT(), qf = useQuotes(), p = usePrefs(), [key, setKey] = useState<Key>('id'), [desc, setDesc] = useState(false), [layer, setLayer] = useState('')
  const rows = useMemo(() => {
    const m = new Map<string, string[]>()
    d.layers.filter(l => !layer || l.id === layer).forEach(l => l.segments.forEach(s => s.companies.forEach(c => { if (isTW(atlas.companies.get(c.id)?.market ?? '')) m.set(c.id, [...(m.get(c.id) ?? []), b(s.name)]) })))
    const v = (id: string) => key === 'id' ? id : qf?.quotes[id]?.[key] ?? null
    return [...m].sort(([a], [z]) => { const x = v(a), y = v(z); if (x == null) return y == null ? 0 : 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1) })
  }, [d, layer, key, desc, qf, p.lang])
  const H = ({ k, n }: { k: Key; n: string }) => <th aria-sort={key === k ? (desc ? 'descending' : 'ascending') : 'none'}><button type="button" onClick={() => { if (key === k) setDesc(!desc); else { setKey(k); setDesc(k !== 'id') } }}>{n}{key === k ? (desc ? ' ↓' : ' ↑') : ''}</button></th>
  const dates = Object.values(qf?.quotes ?? {}).map(q => q.date).filter(Boolean).sort(), last = dates[dates.length - 1]
  return <><div className="row spread"><label className="pick">{t('產業層', 'Layer')} <select value={layer} onChange={e => setLayer(e.target.value)}><option value="">{t('全部', 'All')}</option>{d.layers.map(l => <option key={l.id} value={l.id}>{b(l.name)}</option>)}</select></label>
    <p className="small">{last ? t(`${last} 收盤。資料來自證交所與櫃買中心。`, `Close on ${last}. Data from TWSE and TPEx.`) : t('行情載入中', 'Loading quotes')}</p></div>
    <div className="scroll" tabIndex={0} role="region" aria-label={t('可左右捲動的行情表', 'Share price table, scrolls sideways')}><table className="tbl market"><thead><tr><H k="id" n={t('公司', 'Company')} /><th>{t('鏈段', 'Segment')}</th><H k="close" n={t('收盤', 'Closing price')} /><H k="pct" n={t('漲跌', 'Change')} /><H k="pe" n={t('本益比', 'P/E')} /><H k="pb" n={t('淨值比', 'P/B')} /><H k="yield" n={t('殖利率', 'Div. yield')} /><H k="revYoY" n={t('月營收年增', 'Revenue vs. last year')} /><th>{t('走勢', 'Trend')}</th><th>{t('比較', 'Compare')}</th></tr></thead>
      <tbody>{rows.map(([id, seg]) => { const c = atlas.companies.get(id)!, q = qf?.quotes[id], on = p.compare.includes(id); return <tr key={id}><th scope="row"><button type="button" className="link" onClick={() => openCompany(id)}><Mark c={c} />{b(c.name)}<span className="small">{id}</span></button></th><td className="seg">{seg.join(t('、', ', '))}</td>
        <td>{fmt(q?.close)}</td><td className={tone(q)}>{signed(q?.pct)}</td><td>{fmt(q?.pe)}</td><td>{fmt(q?.pb)}</td><td>{q?.yield == null ? '–' : fmt(q.yield) + '%'}</td><td>{signed(q?.revYoY)}</td><td><Spark id={id} /></td>
        <td><label className="tick"><input type="checkbox" checked={on} disabled={!on && p.compare.length >= MAX_COMPARE} onChange={() => p.toggleCompare(id)} aria-label={t(`比較${c.name.zh}`, `Compare ${c.name.en}`)} /></label></td></tr> })}</tbody></table></div>
    <details className="more"><summary>{t('看懂這張表', 'How to read this table')}</summary><dl className="gloss">{TABLE.map((g, i) => <div key={i}><dt>{b(g.term)}</dt><dd>{b(g.def)}</dd></div>)}</dl><p className="small">{t('這些數字用來認識公司，不是買賣建議。', 'These figures help you get to know a company. They are not trading advice.')}</p></details></>
}
