import { fmt, isTW, signed, tone, useAtlas, useQuotes } from '../data/useData'
import { MARKET_NAME } from '../data/schema'
import { entryOf } from '../data/pavilions/registry'
import { MAX_COMPARE, openCompany, usePrefs, useT } from '../store'
import { Chip, Mark, Spark } from './Company'

export default function Compare() {
  const { t, b } = useT(), { compare, favs, toggleCompare, clearCompare } = usePrefs(), atlas = useAtlas(), q = useQuotes()?.quotes ?? {}
  const cs = compare.map(id => atlas?.companies.get(id)).filter(x => !!x), fs = favs.map(id => atlas?.companies.get(id)).filter(x => !!x)
  const rows: [string, (id: string) => React.ReactNode][] = [
    [t('收盤價', 'Closing price'), id => fmt(q[id]?.close)], [t('日漲跌', 'Day change'), id => <span className={tone(q[id])}>{signed(q[id]?.pct)}</span>],
    [t('本益比', 'P/E'), id => fmt(q[id]?.pe)], [t('股價淨值比', 'P/B'), id => fmt(q[id]?.pb)], [t('殖利率', 'Dividend yield'), id => q[id]?.yield == null ? '–' : fmt(q[id].yield) + '%'],
    [t('月營收年增', 'Revenue vs. last year'), id => signed(q[id]?.revYoY)], [t('走勢', 'Trend'), id => isTW(atlas!.companies.get(id)!.market) ? <Spark id={id} /> : '–'],
    [t('產業鏈位置', 'Position'), id => <ul className="plain">{(atlas!.appear[id] ?? []).map((a, i) => <li key={i}><b>{b(entryOf(a.slug)!.name)}{t('／', ' / ')}{b(a.segmentName)}</b><br />{b(a.role)}</li>)}</ul>],
  ]
  return <main className="page"><h1>{t('公司比較', 'Compare companies')}</h1>
    {cs.length ? <><div className="scroll" tabIndex={0} role="region" aria-label={t('可左右捲動的比較表', 'Comparison table, scrolls sideways')}><table className="tbl cmp"><thead><tr><th><span className="sr">{t('項目', 'Item')}</span></th>{cs.map(c => <th key={c.id}><button type="button" className="link" onClick={() => openCompany(c.id)}><Mark c={c} />{b(c.name)}</button><span className="small">{c.ticker} {b(MARKET_NAME[c.market])}</span><button type="button" className="link small" onClick={() => toggleCompare(c.id)}>{t('移除', 'Remove')}</button></th>)}</tr></thead>
      <tbody>{rows.map(([n, f]) => <tr key={n}><th scope="row">{n}</th>{cs.map(c => <td key={c.id}>{f(c.id)}</td>)}</tr>)}</tbody></table></div>
      <button type="button" className="btn" onClick={clearCompare}>{t('清空比較', 'Clear')}</button></> : <p>{t(`還沒有加入公司。用搜尋或在產業館點公司，按「加入比較」，最多 ${MAX_COMPARE} 家。`, `Nothing here yet. Open any company and choose Compare, up to ${MAX_COMPARE}.`)}</p>}
    <h2>{t('收藏', 'Saved')}</h2>{fs.length ? <div className="chips">{fs.map(c => <Chip key={c.id} c={c} />)}</div> : <p>{t('收藏的公司會出現在這裡，只存在你的瀏覽器。', 'Saved companies appear here and stay in your browser.')}</p>}
  </main>
}
