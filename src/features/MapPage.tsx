import { useMemo, useState } from 'react'
import { isTW, useAtlas } from '../data/useData'
import geo from '../data/tw_counties.json'
import { PAVILIONS } from '../data/pavilions/registry'
import { useT } from '../store'
import { Chip } from './Company'
const norm = (s: string) => s.replace('臺', '台')
export default function MapPage() {
  const { t, b, lang } = useT(), atlas = useAtlas(), [sel, setSel] = useState('新竹市'), [slug, setSlug] = useState('')
  const by = useMemo(() => {
    const m = new Map<string, string[]>()
    atlas?.companies.forEach(c => { if (!isTW(c.market) || !c.county) return; if (slug && !atlas.appear[c.id]?.some(a => a.slug === slug)) return; const k = norm(c.county); m.set(k, [...(m.get(k) ?? []), c.id]) })
    return m
  }, [atlas, slug])
  const max = Math.max(1, ...[...by.values()].map(v => v.length)), list = by.get(sel) ?? [], cur = geo.counties.find(c => c.name === sel)
  const nm = (c: { name: string; en: string }) => lang === 'zh' ? c.name : c.en
  return <main className="page map-page"><h1>{t('總公司在哪裡', 'Where the companies are based')}</h1>
    <p>{t('依上市櫃公司登記地址統計，工廠可能在其他縣市。點縣市看公司。', 'Counted by registered head office. Factories may be elsewhere. Pick a county to list its companies.')}</p>
    <div className="row"><label className="pick">{t('產業館', 'Pavilion')} <select value={slug} onChange={e => setSlug(e.target.value)}><option value="">{t('全部', 'All')}</option>{PAVILIONS.filter(p => p.ready).map(p => <option key={p.slug} value={p.slug}>{b(p.name)}</option>)}</select></label>
    <label className="pick">{t('縣市', 'County or city')} <select value={sel} onChange={e => setSel(e.target.value)}>{geo.counties.map(c => [c, by.get(c.name)?.length ?? 0] as const).sort((a, z) => z[1] - a[1]).map(([c, n]) => <option key={c.name} value={c.name}>{nm(c)}{t(`（${n}）`, ` (${n})`)}</option>)}</select></label></div>
    <p className="legend"><i style={{ opacity: 1 }} />{t('多', 'Many')}<i style={{ opacity: .3 }} />{t('少', 'Few')}<i data-none="" />{t('沒有', 'None')}</p>
    <div className="map-grid"><svg viewBox={`0 0 ${geo.w} ${geo.h}`} role="group" aria-label={t('臺灣縣市地圖', 'Map of Taiwan by county')}>
      {geo.counties.map(c => { const n = by.get(c.name)?.length ?? 0; return <path key={c.name} d={c.d} className="cty" data-on={sel === c.name || undefined} style={{ fillOpacity: n ? .22 + .78 * Math.sqrt(n / max) : undefined }} data-has={n > 0 || undefined} role="button" aria-pressed={sel === c.name} tabIndex={n ? 0 : -1} aria-label={`${nm(c)} ${n}`} onClick={() => setSel(c.name)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(c.name))}><title>{nm(c)} {n}</title></path> })}
      {geo.counties.filter(c => c.inset).map(c => <text key={c.name} x={c.c[0]} y={c.c[1] + 42} textAnchor="middle" className="svg-t">{nm(c)}</text>)}
      {cur && <path d={cur.d} className="cty-line" />}</svg>
      <section><h2>{cur && nm(cur)}</h2><p role="status">{cur && nm(cur)}{t(`：${list.length} 家公司`, `: ${list.length} ${list.length === 1 ? 'company' : 'companies'}`)}</p><div className="chips">{list.map(id => <Chip key={id} c={atlas!.companies.get(id)!} />)}</div></section></div>
    <p className="small">{t('縣市界：內政部國土測繪中心資料（taiwan-atlas 套件）。金門、連江以同比例小圖移近顯示；東沙、釣魚臺等遠離本島的島嶼未畫出。興櫃公司缺公開地址清單，未計入。', 'County boundaries: National Land Surveying and Mapping Center via taiwan-atlas. Kinmen and Lienchiang are drawn to scale but moved closer. Remote islets are omitted. Emerging-market companies are not counted.')}</p>
  </main>
}
