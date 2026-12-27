import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { Bi, Pavilion } from '../data/schema'
import type { PavilionEntry } from '../data/pavilions/registry'
import { useAsync, useAtlas, type Atlas } from '../data/useData'
import { useStage, useT, type Mode } from '../store'
import { VISUALS } from '../three/pavilions/registry'
import type { SceneDef } from '../three/Stage'
import { Chip } from './Company'
import { Market, Matrix } from './Tables'
import { Glossary, Quiz } from './Learn'

const Stage = lazy(() => import('../three/Stage'))
const cam = (k: string) => window.dispatchEvent(new CustomEvent('stage-cam', { detail: k }))
class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? this.props.fallback : this.props.children } }
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()

export default function PavilionPage({ entry }: { entry: PavilionEntry }) {
  const { t, b } = useT(), d = useAsync('pav-' + entry.slug, () => entry.load!().then(m => m.default)), atlas = useAtlas()
  const Extra = useMemo(() => entry.extra && lazy(entry.extra.load), [entry.slug])
  const mode = useStage(s => s.mode), wide = useStage(s => s.wide)
  useEffect(() => { useStage.getState().reset() }, [entry.slug])
  useEffect(() => { // 從公司卡跳過來：高亮該鏈段對應的零件
    if (!d) return
    const f = (e: Event) => {
      const { segment, company } = (e as CustomEvent).detail, ps = d.parts.filter(p => p.segments.includes(segment))
      if (!ps.length) { document.getElementById('seg-' + segment)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
      const view = ps[0].view; useStage.getState().setMode(view); useStage.setState({ lit: ps.filter(p => p.view === view).map(p => p.id), company }); scrollTo({ top: 0, behavior: 'smooth' })
    }
    addEventListener('light-segment', f); return () => removeEventListener('light-segment', f)
  }, [d])
  if (!d || !atlas) return <main className="pav" aria-busy="true"><div className="work"><div className="stage"><p className="wait">{t('載入中', 'Loading')}</p></div><aside className="panel" /></div></main>
  return <main className="pav">
    <div className="work" data-wide={wide || undefined}><StageBox d={d} entry={entry} mode={mode} /><Panel d={d} atlas={atlas} mode={mode} notice={entry.notice} /></div>
    <nav className="jump" aria-label={t('本頁段落', 'On this page')}>{([['chain', t('產業鏈', 'Chain')], ...(entry.extra ? [['extra', b(entry.extra.nav)]] : []), ['matrix', t('公司圖譜', 'Company map')], ['market', t('行情', 'Quotes')], ['observe', t('觀察重點', 'What to watch')], ['quiz', t('測驗', 'Quiz')], ['glossary', t('術語', 'Glossary')], ['sources', t('來源', 'Sources')]]).map(([id, n]) => <a key={id} href={'#' + id}>{n}</a>)}</nav>
    <div className="page">
      <section id="chain"><h2>{t('一層一層看產業鏈', 'The chain, layer by layer')}</h2><Chain d={d} atlas={atlas} /></section>
      {Extra && <section id="extra"><h2>{b(entry.extra!.title)}</h2><Suspense fallback={<p className="wait">{t('載入中', 'Loading')}</p>}><Extra /></Suspense></section>}
      <section id="matrix"><h2>{t('誰在哪一段、在哪裡掛牌', 'Who does what, and where they list')}</h2><Matrix d={d} atlas={atlas} /></section>
      <section id="market"><h2>{t('台股公司收盤與營收', 'Taiwan-listed companies at the close')}</h2><Market d={d} atlas={atlas} /></section>
      <section id="observe"><h2>{t('觀察這個產業時，先看什麼', 'What to watch in this industry')}</h2><div className="obs">{d.observe.map((o, i) => <article key={i}><h3>{b(o.title)}</h3><p>{b(o.text)}</p><Src d={d} ids={o.src} /></article>)}</div><p className="small">{t('這裡整理事實與觀察角度，不是投資建議。', 'Facts and viewpoints only. Not investment advice.')}</p></section>
      <section id="quiz"><h2>{t('測一下你記得多少', 'Check what you remember')}</h2><Quiz key={d.slug} d={d} /></section>
      <section id="glossary"><h2>{t('術語', 'Glossary')}</h2><Glossary d={d} /></section>
      <section id="sources"><h2>{t('來源', 'Sources')}</h2><ul className="srcs">{Object.entries(d.sources).map(([k, s]) => <li key={k}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="small">{s.publisher}　{t('查證', 'checked')} {s.checked}</span></li>)}</ul></section>
    </div>
  </main>
}
export const Src = ({ d, ids }: { d: Pavilion; ids: string[] }) => { const { t } = useT(); return <p className="small">{t('來源：', 'Source: ')}{ids.map(i => d.sources[i] && <a key={i} href={d.sources[i].url} target="_blank" rel="noreferrer">{d.sources[i].publisher}</a>)}</p> }

function StageBox({ d, entry, mode }: { d: Pavilion; entry: PavilionEntry; mode: Mode }) {
  const { t, b } = useT(), { setMode, explode, cut, wide } = useStage(), vis = VISUALS[entry.slug]
  const def = useAsync<SceneDef>(mode === 'lab' || !gl ? null : `${entry.slug}-${mode}`, () => vis[mode as 'machine' | 'campus']().then(m => m.default))
  const Lab = useMemo(() => lazy(vis.lab as () => Promise<{ default: ComponentType }>), [entry.slug])
  const parts = d.parts.filter(p => p.view === mode)
  const flat = <div className="flat"><p>{t('這台裝置無法顯示 3D，改用零件清單。點零件看說明。', 'This device cannot show 3D, so here is a parts list instead.')}</p><ol>{parts.map(p => <li key={p.id}><button type="button" className="link" onClick={() => useStage.getState().select(p.id)}>{b(p.name)}</button></li>)}</ol></div>
  const key = (e: React.KeyboardEvent) => { const m: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '=': 'in', '-': 'out', '0': 'home' }; if (e.key === 'Escape') useStage.getState().select(null); if (m[e.key]) { e.preventDefault(); cam(m[e.key]) } }
  return <div className="stage">
    <div className="stage-top"><div className="seg-ctl" role="radiogroup" aria-label={t('檢視', 'View')}>{([['machine', entry.machine], ['campus', entry.campus], ['lab', entry.lab]] as const).map(([m, n]) => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{b(n)}</button>)}</div></div>
    {mode === 'lab' ? <Suspense fallback={<p className="wait">{t('載入中', 'Loading')}</p>}><Lab /></Suspense> : !gl ? flat : <>
      <div className="view" tabIndex={0} role="application" aria-label={t('3D 場景。方向鍵旋轉，加減號縮放，0 回到全景。零件也可以從清單選取。', '3D scene. Arrow keys rotate, plus and minus zoom, 0 resets. Parts can also be chosen from the list.')} onKeyDown={key}>
        <Guard fallback={flat}><Suspense fallback={<p className="wait">{t('3D 模型載入中', 'Loading the 3D model')}</p>}>{def ? <Stage key={entry.slug + mode} def={def} parts={parts} /> : <p className="wait">{t('3D 模型載入中', 'Loading the 3D model')}</p>}</Suspense></Guard></div>
      <div className="stage-bot"><div className="ctl">
        <label className="ex"><span>{t('拆解', 'Explode')}</span><input type="range" min={0} max={1} step={.01} value={explode} onChange={e => useStage.setState({ explode: +e.target.value })} /></label>
        <label className="sw"><input type="checkbox" checked={cut} onChange={e => useStage.setState({ cut: e.target.checked })} /><span>{t('剖開外殼', 'Cut open')}</span></label>
        <div className="zoom"><button type="button" onClick={() => cam('out')} aria-label={t('縮小', 'Zoom out')}>−</button><button type="button" onClick={() => { useStage.getState().select(null); cam('home') }}>{t('全景', 'Reset')}</button><button type="button" onClick={() => cam('in')} aria-label={t('放大', 'Zoom in')}>+</button>
          <button type="button" className="wide-btn" aria-pressed={wide} onClick={() => useStage.setState({ wide: !wide })}>{wide ? t('顯示解說', 'Show notes') : t('放大畫面', 'Expand')}</button></div></div>
        <PartsRow parts={parts} /></div></>}
  </div>
}
/** 零件列：固定在 3D 下方，選了零件也能直接跳到另一個 */
function PartsRow({ parts }: { parts: Pavilion['parts'] }) {
  const { b, t } = useT(), { part, lit, hover } = useStage(), row = useRef<HTMLOListElement>(null)
  useEffect(() => { const r = row.current, e = r?.querySelector<HTMLElement>('[aria-current]'); if (r && e) r.scrollTo({ left: e.offsetLeft - r.offsetLeft - r.clientWidth / 2 + e.offsetWidth / 2, behavior: 'smooth' }) }, [part])
  return <ol className="parts" ref={row} aria-label={t('零件', 'Parts')}>{parts.map((p, i) => <li key={p.id}><button type="button" aria-current={part === p.id || undefined} data-lit={lit.includes(p.id) || hover === p.id || undefined} onClick={() => useStage.getState().select(p.id)} onPointerEnter={() => useStage.setState({ hover: p.id })} onPointerLeave={() => useStage.setState({ hover: null })}><i>{i + 1}</i><b>{b(p.name)}</b></button></li>)}</ol>
}
function Suppliers({ s, title, atlas }: { s: Pavilion['layers'][0]['segments'][0]; title: string; atlas: Atlas }) {
  const { b, t } = useT(), [all, setAll] = useState(false), n = s.companies.length
  return <section><h3>{title}</h3><div className="chips">{(all ? s.companies : s.companies.slice(0, 4)).map(c => <Chip key={c.id} c={atlas.companies.get(c.id)!} role={b(c.role)} />)}</div>{n > 4 && !all && <button type="button" className="link" onClick={() => setAll(true)}>{t(`看全部 ${n} 家`, `Show all ${n}`)}</button>}</section>
}
function Panel({ d, atlas, mode, notice }: { d: Pavilion; atlas: Atlas; mode: Mode; notice?: Bi }) {
  const { t, b } = useT(), { part, tour, company } = useStage(), [, force] = useState(0)
  const info = d.parts.find(p => p.id === part), stop = tour != null ? d.tour[tour] : null
  const goStop = (i: number | null) => { if (i == null) { useStage.setState({ tour: null }); useStage.getState().select(null); return } const p = d.parts.find(x => x.id === d.tour[i].part)!; const s = useStage.getState(); if (s.mode !== p.view) s.setMode(p.view); useStage.setState({ tour: i, part: p.id, lit: [], company: null, explode: 0 }); force(n => n + 1) }
  return <aside className="panel" aria-label={t('解說', 'Details')}>
    {stop && tour != null ? <div className="tour"><p className="small">{t(`導覽 ${tour + 1} / ${d.tour.length}`, `Tour ${tour + 1} of ${d.tour.length}`)}</p><h2>{info && b(info.name)}</h2><p className="say">{b(stop.text)}</p>
      <div className="row"><button type="button" className="btn" disabled={tour === 0} onClick={() => goStop(tour - 1)}>{t('上一站', 'Back')}</button><button type="button" className="btn pri" onClick={() => goStop(tour + 1 < d.tour.length ? tour + 1 : null)}>{tour + 1 < d.tour.length ? t('下一站', 'Next stop') : t('完成導覽', 'Finish')}</button><button type="button" className="link" onClick={() => useStage.setState({ tour: null })}>{t('結束', 'Exit')}</button></div></div>
      : info ? <div className="info"><button type="button" className="link" onClick={() => useStage.getState().select(null)}>{t('← 全部零件', '← All parts')}</button><h2>{b(info.name)}</h2></div>
        : <div className="info"><h1>{b(d.title)}</h1><p className="say">{b(d.tagline)}</p>{notice && <p className="small">{b(notice)}</p>}<button type="button" className="btn pri" onClick={() => goStop(0)}>{t(`開始導覽（${d.tour.length} 站）`, `Start the tour (${d.tour.length} stops)`)}</button><p>{t('也可以直接點 3D 模型上的編號，或從下方選一個零件。', 'Or click a number on the model, or pick a part below it.')}</p><details className="more"><summary>{t('關於這個產業', 'About this industry')}</summary><p>{b(d.intro)}</p></details>
          <section><h2 className="h-s">{t(`產業鏈分成 ${d.layers.length} 層`, `${d.layers.length} layers of the chain`)}</h2><ol className="lay">{d.layers.map(l => <li key={l.id}><button type="button" onClick={() => { dispatchEvent(new CustomEvent('open-layer', { detail: l.id })); document.getElementById('chain')?.scrollIntoView({ behavior: 'smooth' }) }}><b>{b(l.name)}</b><span>{t(`${layerCount(l)} 家`, `${layerCount(l)}`)}</span></button></li>)}</ol></section></div>}
    {info ? <div className="info" key={info.id}>{!stop && <p className="say">{b(info.what)}</p>}
      <dl className="facts">{info.facts.map((f, i) => <div key={i}><dt>{b(f.label)}</dt><dd>{b(f.value)}</dd><Src d={d} ids={f.src} /></div>)}</dl>
      <details className="more"><summary>{t('為什麼重要', 'Why it matters')}</summary><p>{b(info.why)}</p></details>
      {d.layers.flatMap(l => l.segments.filter(s => info.segments.includes(s.id)).map(s => <Suppliers key={s.id} s={s} atlas={atlas} title={`${b(l.name)}${t('：', ': ')}${b(s.name)}`} />))}</div>
      : mode !== 'lab' && company && <p className="lit-note">{t(`已標出和${atlas.companies.get(company)?.name.zh}相關的零件。`, `Showing parts related to ${atlas.companies.get(company)?.name.en}.`)} <button type="button" className="link" onClick={() => useStage.setState({ lit: [], company: null })}>{t('取消標示', 'Clear')}</button></p>}
  </aside>
}
const layerCount = (l: Pavilion['layers'][0]) => new Set(l.segments.flatMap(s => s.companies.map(c => c.id))).size
function Chain({ d, atlas }: { d: Pavilion; atlas: Atlas }) {
  const { t, b } = useT(), [id, setId] = useState(d.layers[0].id), l = d.layers.find(x => x.id === id)!
  useEffect(() => { const f = (e: Event) => setId((e as CustomEvent<string>).detail); addEventListener('open-layer', f); return () => removeEventListener('open-layer', f) }, [])
  const partOf = (s: string) => d.parts.filter(p => p.segments.includes(s))
  const show = (s: string) => window.dispatchEvent(new CustomEvent('light-segment', { detail: { segment: s, company: null } }))
  return <div className="chain"><div className="tabs" role="tablist">{d.layers.map(x => <button key={x.id} type="button" role="tab" aria-selected={x.id === id} onClick={() => setId(x.id)}>{b(x.name)}<span>{layerCount(x)}</span></button>)}</div>
    <div role="tabpanel"><p className="lead">{b(l.summary)}</p>{l.segments.map(s => <section key={s.id} id={'seg-' + s.id} className="segm"><div><h3>{b(s.name)}</h3><p>{b(s.note)}</p>{partOf(s.id).length > 0 && <button type="button" className="link" onClick={() => show(s.id)}>{t('在 3D 裡看', 'Show in 3D')}</button>}</div><div className="chips">{s.companies.map(c => <Chip key={c.id} c={atlas.companies.get(c.id)!} role={b(c.role)} />)}</div></section>)}</div></div>
}
