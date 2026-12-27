import { useEffect, useMemo, useRef, useState } from 'react'
import { useAtlas } from '../data/useData'
import { PAVILIONS, entryOf } from '../data/pavilions/registry'
import { openCompany, useStage, useT } from '../store'
import { go, pathNow } from '../router'
import { Mark } from './Company'

export function Search() {
  const { t, b } = useT(), ref = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false), [q, setQ] = useState(''), atlas = useAtlas()
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))) { e.preventDefault(); setOpen(true) } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [])
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  const k = q.trim().toLowerCase()
  const hits = useMemo(() => {
    if (!k || !atlas) return []
    const score = (c: { id: string; ticker: string; name: { zh: string; en: string } }) => { const f = [c.ticker, c.name.zh, c.name.en].map(s => s.toLowerCase()); return f.some(x => x === k) ? 0 : f.some(x => x.startsWith(k)) ? 1 : f.some(x => x.includes(k)) ? 2 : (atlas.appear[c.id] ?? []).some(a => (a.segmentName.zh + a.segmentName.en + a.role.zh + a.role.en).toLowerCase().includes(k)) ? 3 : 9 }
    return [...atlas.companies.values()].map(c => [score(c), c] as const).filter(x => x[0] < 9).sort((a, z) => a[0] - z[0]).slice(0, 30).map(x => x[1])
  }, [k, atlas])
  const pav = k ? PAVILIONS.filter(p => (p.name.zh + p.name.en + p.machine.zh + p.machine.en).toLowerCase().includes(k)) : []
  const parts = k && atlas ? atlas.parts.filter(p => (p[3] + ' ' + p[4]).toLowerCase().includes(k)).slice(0, 8) : [], total = pav.length + parts.length + hits.length
  const seePart = (s: string, id: string) => { close(); useStage.setState({ jump: { slug: s, part: id } }); if (pathNow() !== '/industry/' + s) go('/industry/' + s) }
  const close = () => { setOpen(false); setQ('') }
  return <>
    <button type="button" className="search-btn" aria-label={t('搜尋公司或零件', 'Search companies and parts')} onClick={() => setOpen(true)}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 5 5" /></svg><span>{t('搜尋公司或零件', 'Search companies and parts')}</span></button>
    <dialog ref={ref} className="search" aria-label={t('搜尋', 'Search')} onClose={close} onClick={e => e.target === ref.current && close()}>
      <div><input autoFocus type="search" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ref.current?.querySelector<HTMLElement>('li button:not(:disabled)')?.click() } }} placeholder={t('輸入 2330、台積電、冷板', 'Try 2330, TSMC or cold plate')} aria-label={t('搜尋公司、代號或零件', 'Search by company, ticker or component')} />
        <p className="sr" role="status">{!k || !atlas ? '' : total ? t(`找到 ${total} 筆`, `${total} results`) : t('找不到', 'Nothing found')}</p>
        <ul>{pav.map(p => <li key={p.slug}><button type="button" disabled={!p.ready} onClick={() => { close(); go('/industry/' + p.slug) }}><b>{b(p.name)}</b><span>{p.ready ? t('產業館', 'Pavilion') : t('製作中', 'In progress')}</span></button></li>)}
          {parts.map(([s, , id, zh, en]) => <li key={s + id}><button type="button" onClick={() => seePart(s, id)}><b>{t(zh, en)}</b><span>{t('零件', 'Part')}{t('　', ' · ')}{b(entryOf(s)!.name)}</span></button></li>)}
          {hits.map(c => <li key={c.id}><button type="button" onClick={() => { close(); openCompany(c.id) }}><Mark c={c} /><b>{b(c.name)}</b><span>{c.ticker}　{[...new Set((atlas!.appear[c.id] ?? []).map(a => b(entryOf(a.slug)!.name)))].join(t('、', ', '))}</span></button></li>)}
          {k && atlas && !hits.length && !pav.length && <li className="none">{t('找不到。換成股票代號或較短的關鍵字試試。', 'Nothing found. Try a ticker or a shorter word.')}</li>}</ul></div>
    </dialog></>
}
