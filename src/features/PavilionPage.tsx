import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { Bi, LearnPack, Pavilion } from '../data/schema'
import type { PavilionEntry } from '../data/pavilions/registry'
import { pubName, useAsync, useAtlas, type Atlas } from '../data/useData'
import { doneOf, useStage, usePrefs, useT, type Mode } from '../store'
import { arrows, focusAt, glide, go, useQuery } from '../router'
import { gl } from '../gl'
import { VISUALS } from '../three/pavilions/registry'
import type { SceneDef } from '../three/Stage'
import { Chip } from './Company'
import { Market, Matrix } from './Tables'
import { Glossary, Quiz } from './Learn'
import { PackCtx, openPart, toLab, toQuiz, tourTo } from './pack'
import { Rich } from './Rich'
import { Figure } from './Figure'
import { Next, Steps } from './Steps'
import { Broken, Catch } from './Catch'

const Stage = lazy(() => import('../three/Stage'))
const cam = (k: string) => window.dispatchEvent(new CustomEvent('stage-cam', { detail: k }))
class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? this.props.fallback : this.props.children } }

export default function PavilionPage({ entry }: { entry: PavilionEntry }) {
  const { t, b, lang } = useT(), d = useAsync('pav-' + entry.slug, () => entry.load!().then(m => m.default)), pack = useAsync('learn-' + entry.slug, () => entry.learn!().then(m => m.default)), atlas = useAtlas()
  const ctx = useMemo(() => d && pack && { d, pack }, [d, pack]), jump = useStage(s => s.jump), focus = useStage(s => s.part != null || s.tour != null)
  const Extra = useMemo(() => entry.extra && lazy(entry.extra.load), [entry.slug])
  const mode = useStage(s => s.mode), wide = useStage(s => s.wide)
  useEffect(() => { useStage.getState().reset(); const v = new URLSearchParams(location.search).get('view'); if (v === 'lab' || v === 'campus') useStage.getState().setMode(v) }, [entry.slug])
  useEffect(() => { // 從公司卡、學習路徑、學習頁跳過來：資料載入後才執行
    if (!d || !jump || jump.slug !== d.slug) return
    useStage.setState({ jump: null })
    if (jump.part) return openPart(d, jump.part)
    if (jump.mode) { useStage.getState().setMode(jump.mode); return }
    const ps = d.parts.filter(p => p.segments.includes(jump.segment!))
    if (!ps.length) { dispatchEvent(new CustomEvent('open-layer', { detail: d.layers.find(l => l.segments.some(s => s.id === jump.segment))?.id })); setTimeout(() => document.getElementById('seg-' + jump.segment)?.scrollIntoView({ block: 'center', behavior: glide() }), 60); return }
    const view = ps[0].view; useStage.getState().setMode(view); useStage.setState({ lit: ps.filter(p => p.view === view).map(p => p.id), company: jump.company ?? null }); scrollTo({ top: 0, behavior: glide() })
  }, [d, jump])
  if (!d || !atlas || !ctx) return <main className="pav" aria-busy="true"><div className="work"><div className="stage"><p className="wait">{t('載入中', 'Loading')}</p></div><aside className="panel" /></div></main>
  return <PackCtx.Provider value={ctx}><main className="pav">
    <div className="work" data-wide={wide || undefined} data-focus={(focus && mode !== 'lab') || undefined}><StageBox d={d} entry={entry} mode={mode} /><Panel d={d} pack={ctx.pack} atlas={atlas} mode={mode} notice={entry.notice} /></div>
    <nav className="jump" aria-label={t('本頁段落', 'On this page')}>{([['chain', t('產業鏈', 'Chain')], ...(entry.extra ? [['extra', b(entry.extra.nav)]] : []), ['matrix', t('公司圖譜', 'Company map')], ['market', t('行情', 'Share prices')], ['observe', t('觀察重點', 'What to watch')], ['think', t('想一想', 'Think')], ['quiz', t('測驗', 'Quiz')], ['glossary', t('術語', 'Glossary')], ['sources', t('來源', 'Sources')]]).map(([id, n]) => <a key={id} href={'#' + id}>{n}</a>)}</nav>
    <div className="page">
      <section id="chain"><h2>{t('一層一層看產業鏈', 'The chain, layer by layer')}</h2><Chain d={d} atlas={atlas} /></section>
      {Extra && <section id="extra"><h2>{b(entry.extra!.title)}</h2><Catch><Suspense fallback={<p className="wait">{t('載入中', 'Loading')}</p>}><Extra /></Suspense></Catch></section>}
      <section id="matrix"><h2>{t('誰在哪一段、在哪裡掛牌', 'Who does what, and where they list')}</h2><Matrix d={d} atlas={atlas} /></section>
      <section id="market"><h2>{t('台股公司收盤與營收', 'Taiwan-listed companies at the close')}</h2><Market d={d} atlas={atlas} /></section>
      <section id="observe"><h2>{t('觀察這個產業時，先看什麼', 'What to watch in this industry')}</h2><div className="obs">{d.observe.map((o, i) => <article key={i}><h3>{b(o.title)}</h3><p><Rich x={o.text} /></p><Src d={d} ids={o.src} /></article>)}</div><p className="small">{t('這裡整理事實與觀察角度，不是投資建議。', 'Facts and viewpoints only. Not investment advice.')}</p></section>
      <section id="think"><h2>{t('常見誤解與想一想', 'Common mix-ups and questions to think about')}</h2><Think d={d} pack={ctx.pack} /></section>
      <section id="quiz"><h2>{t('測一下你看懂多少', 'Check what you understood')}</h2><Quiz key={d.slug} d={d} /></section>
      <section id="glossary"><h2>{t('術語', 'Glossary')}</h2><Glossary d={d} /></section>
      <section id="sources"><h2>{t('來源', 'Sources')}</h2><ul className="srcs">{Object.entries(d.sources).map(([k, s]) => <li key={k}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="small">{pubName(s, lang, atlas)}　{t('查證', 'checked')} {s.checked}</span></li>)}</ul></section>
    </div>
  </main></PackCtx.Provider>
}
export const Src = ({ d, ids }: { d: Pavilion; ids: string[] }) => { const { t, lang } = useT(), atlas = useAtlas(); return <p className="small">{t('來源：', 'Source: ')}{ids.map(i => d.sources[i] && <a key={i} href={d.sources[i].url} target="_blank" rel="noreferrer">{pubName(d.sources[i], lang, atlas)}</a>)}</p> }

function Think({ d, pack }: { d: Pavilion; pack: LearnPack }) {
  const { t, b } = useT()
  return <><div className="obs">{pack.myths.map((m, i) => <article key={i}><h3><span className="tag">{t('誤解', 'Mix-up')}</span>{b(m.say)}</h3><p><Rich x={m.fact} /></p><Src d={d} ids={m.src} /></article>)}</div>
    <ol className="ask">{pack.discuss.map((x, i) => <li key={i}><details className="more"><summary>{b(x.q)}</summary><p><Rich x={x.hint} /></p><Src d={d} ids={x.src} /></details></li>)}</ol>
    <p className="row"><button type="button" className="btn" onClick={() => go('/worksheet/' + d.slug)}>{t('開啟可列印的學習單與教案', 'Open the printable worksheet and lesson plan')}</button></p></>
}

/** 3D 場景載入；失敗時不影響頁面其他內容 */
function useDef(k: string | null, f: () => Promise<SceneDef>) {
  const [s, set] = useState<{ k: string; def?: SceneDef }>()
  useEffect(() => { let live = true; if (k) f().then(def => live && set({ k, def }), () => live && set({ k })); return () => { live = false } }, [k])
  return s && s.k === k ? [s.def, !s.def] as const : [undefined, false] as const
}
function StageBox({ d, entry, mode }: { d: Pavilion; entry: PavilionEntry; mode: Mode }) {
  const { t, b } = useT(), still = usePrefs(s => s.still), { setMode, explode, cut, wide } = useStage(), vis = VISUALS[entry.slug]
  const [def, bad] = useDef(mode === 'lab' || !gl ? null : `${entry.slug}-${mode}`, () => vis[mode as 'machine' | 'campus']().then(m => m.default as SceneDef))
  const Lab = useMemo(() => lazy(vis.lab as () => Promise<{ default: ComponentType }>), [entry.slug])
  const parts = d.parts.filter(p => p.view === mode)
  const flat = <div className="flat"><p>{t('這台裝置無法顯示 3D，改用圖片。點編號或零件名稱看說明。', 'This device cannot show 3D, so here is a picture instead. Choose a number or a part name.')}</p>{mode !== 'lab' && <Figure slug={entry.slug} view={mode} parts={parts} />}</div>
  const key = (e: React.KeyboardEvent) => { const m: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '=': 'in', '-': 'out', '0': 'home' }; if (e.key === 'Escape') useStage.getState().select(null); if (m[e.key]) { e.preventDefault(); cam(m[e.key]) } }
  return <div className="stage">
    <div className="stage-top"><div className="seg-ctl" role="group" aria-label={t('檢視', 'View')}>{([['machine', entry.machine], ['campus', entry.campus], ['lab', entry.lab]] as const).map(([m, n]) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{b(n)}</button>)}</div></div>
    {mode === 'lab' ? <Catch key="lab"><Suspense fallback={<p className="wait">{t('載入中', 'Loading')}</p>}><Lab /></Suspense></Catch> : !gl ? flat : <>
      <div className="view" tabIndex={0} role="application" aria-label={t('3D 場景。方向鍵旋轉，加減號縮放，0 回到全景。零件也可以從清單選取。', '3D scene. Arrow keys rotate, plus and minus zoom, 0 resets. Parts can also be chosen from the list.')} onKeyDown={key}>
        <Guard fallback={flat}><Suspense fallback={<p className="wait">{t('3D 模型載入中', 'Loading the 3D model')}</p>}>{bad ? <div className="flat"><Broken /></div> : def ? <Stage key={entry.slug + mode} def={def} parts={parts} /> : <p className="wait">{t('3D 模型載入中', 'Loading the 3D model')}</p>}</Suspense></Guard></div>
      <div className="stage-bot"><div className="ctl">
        <label className="ex"><span>{t('拆解', 'Take apart')}</span><input type="range" min={0} max={1} step={.01} value={explode} onChange={e => useStage.setState({ explode: +e.target.value })} /></label>
        <label className="sw"><input type="checkbox" checked={cut} onChange={e => useStage.setState({ cut: e.target.checked })} /><span>{t('剖開外殼', 'Cut open')}</span></label>
        <div className="zoom"><button type="button" onClick={() => cam('out')} aria-label={t('縮小', 'Zoom out')}>−</button><button type="button" onClick={() => { useStage.getState().select(null); cam('home') }} aria-label={t('全景', 'Reset view')}>{t('全景', 'Reset')}{t('', ' view') && <span className="lg">{t('', ' view')}</span>}</button><button type="button" onClick={() => cam('in')} aria-label={t('放大', 'Zoom in')}>+</button>
          <button type="button" className="still" aria-pressed={still} onClick={() => usePrefs.getState().setStill(!still)} aria-label={t('暫停動畫', 'Pause motion')} title={still ? t('播放動畫', 'Play motion') : t('暫停動畫', 'Pause motion')}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={still ? 'M6 4l10 6-10 6z' : 'M5 4h3.4v12H5zM11.6 4H15v12h-3.4z'} /></svg></button>
          <button type="button" className="wide-btn" aria-pressed={wide} onClick={() => useStage.setState({ wide: !wide })}>{wide ? t('顯示解說', 'Show notes') : t('放大畫面', 'Expand')}</button></div></div>
        <PartsRow parts={parts} /></div></>}
  </div>
}
/** 零件列：固定在 3D 下方，選了零件也能直接跳到另一個 */
function PartsRow({ parts }: { parts: Pavilion['parts'] }) {
  const { b, t } = useT(), { part, lit, hover } = useStage(), row = useRef<HTMLOListElement>(null)
  useEffect(() => { const r = row.current, e = r?.querySelector<HTMLElement>('[aria-current]'); if (r && e) r.scrollTo({ left: e.offsetLeft - r.offsetLeft - r.clientWidth / 2 + e.offsetWidth / 2, behavior: glide() }) }, [part])
  return <ol className="parts" ref={row} aria-label={t('零件', 'Parts')}>{parts.map((p, i) => <li key={p.id}><button type="button" data-p={p.id} aria-current={part === p.id || undefined} data-lit={lit.includes(p.id) || hover === p.id || undefined} onClick={() => useStage.getState().select(p.id)} onPointerEnter={() => useStage.setState({ hover: p.id })} onPointerLeave={() => useStage.setState({ hover: null })}><i>{i + 1}</i><b>{b(p.name)}</b></button></li>)}</ol>
}
function Suppliers({ s, title, atlas }: { s: Pavilion['layers'][0]['segments'][0]; title: string; atlas: Atlas }) {
  const { b, t } = useT(), [all, setAll] = useState(false), n = s.companies.length
  return <section><h3>{title}</h3><div className="chips">{(all ? s.companies : s.companies.slice(0, 4)).map(c => <Chip key={c.id} c={atlas.companies.get(c.id)!} role={b(c.role)} quiet />)}</div>{n > 4 && !all && <button type="button" className="link" onClick={() => setAll(true)}>{t(`看全部 ${n} 家`, `Show all ${n}`)}</button>}</section>
}
const PathCard = lazy(() => import('./PathCard'))
function Panel({ d, pack, atlas, mode, notice }: { d: Pavilion; pack: LearnPack; atlas: Atlas; mode: Mode; notice?: Bi }) {
  const { t, b } = useT(), { part, tour, company, back, ended } = useStage(), { depth, setDepth, seePart } = usePrefs(), box = useRef<HTMLElement>(null), easy = depth === 'easy'
  const info = d.parts.find(p => p.id === part), stop = tour != null ? d.tour[tour] : null, on = stop != null && stop.part === part, path = new URLSearchParams(useQuery()).get('path')
  useEffect(() => { box.current?.scrollTo({ top: 0 }); if (part) { seePart(d.slug, part); if (innerWidth <= 860 && mode !== 'lab') scrollTo({ top: 0, behavior: glide() }) } }, [part, tour]) // 手機：換零件時回到舞台，說明緊接在 3D 下方
  const head = useRef<HTMLHeadingElement>(null), away = useRef(false), was = useRef({ tour, ended })
  useEffect(() => { const w = was.current; was.current = { tour, ended }; if (w.tour === tour && w.ended === ended) return; if (tour != null || ended) head.current?.focus({ preventScroll: true }); else if (!away.current) box.current?.querySelector<HTMLElement>('.btn.pri')?.focus({ preventScroll: true }); away.current = false }, [tour, ended]) // 換站、完成、離開導覽時，鍵盤焦點跟著內容走；直接去實驗或測驗時不搶焦點
  const goStop = (i: number | null) => tourTo(d, i)
  const all = () => { useStage.getState().select(null); setTimeout(() => document.querySelector<HTMLElement>(`.parts [data-p="${part}"]`)?.focus({ preventScroll: true }), 30) }
  const say = (p: Pavilion['parts'][0]) => easy && pack.plain[p.id] ? pack.plain[p.id] : p.what
  const segs = info ? d.layers.flatMap(l => l.segments.filter(s => info.segments.includes(s.id)).map(s => ({ l, s }))) : [], firms = new Set(segs.flatMap(x => x.s.companies.map(c => c.id))).size
  const suppliers = segs.map(({ l, s }) => <Suppliers key={s.id} s={s} atlas={atlas} title={`${b(l.name)}${t('：', ': ')}${b(s.name)}`} />)
  return <aside className="panel" ref={box} aria-label={t('解說', 'Details')}>
    <p className="sr" role="status">{info ? (on ? t(`導覽第 ${tour! + 1} 站，共 ${d.tour.length} 站。`, `Tour stop ${tour! + 1} of ${d.tour.length}. `) : t('已選零件：', 'Selected part: ')) + b(info.name) + t('。', '. ') + (on ? b(stop.text) : b(say(info))) : ''}</p>
    {path && !stop && <Catch fallback={null}><Suspense fallback={null}><PathCard id={path} d={d} /></Suspense></Catch>}
    {stop && tour != null ? <div className="tour"><p className="small">{t(`導覽 ${tour + 1} / ${d.tour.length}`, `Tour ${tour + 1} of ${d.tour.length}`)}</p>{on ? <><h2 ref={head} tabIndex={-1}>{info && b(info.name)}</h2><p className="say"><Rich x={stop.text} /></p></> : info && <h2>{b(info.name)}</h2>}
      <div className="row">{on ? <><button type="button" className="btn" disabled={tour === 0} onClick={() => goStop(tour - 1)}>{t('上一站', 'Back')}</button><button type="button" className="btn pri" onClick={() => goStop(tour + 1 < d.tour.length ? tour + 1 : null)}>{tour + 1 < d.tour.length ? t('下一站', 'Next stop') : t('完成導覽', 'Finish')}</button></> : <button type="button" className="btn pri" onClick={() => goStop(tour)}>{t(`回到導覽第 ${tour + 1} 站`, `Back to tour stop ${tour + 1}`)}</button>}<button type="button" className="link" onClick={() => useStage.setState({ tour: null })}>{t('離開導覽', 'Leave the tour')}</button></div></div>
      : info ? <div className="info"><button type="button" className="link" onClick={all}>{t('← 全部零件', '← All parts')}</button><h2>{b(info.name)}</h2>{back === 'quiz' && <button type="button" className="btn" onClick={() => { useStage.setState({ back: null }); toQuiz() }}>{t('回到測驗', 'Back to the quiz')}</button>}</div>
        : ended ? <div className="info"><h2 ref={head} tabIndex={-1}>{t('導覽走完了，記住這三件事', 'Tour complete. Three things to remember')}</h2><ol className="recap">{pack.recap.map((r, i) => <li key={i}><span><Rich x={r} /></span></li>)}</ol><div className="row"><button type="button" className="btn pri" onClick={() => { away.current = true; toLab() }}>{t('先猜，再做實驗', 'Guess, then experiment')}</button><button type="button" className="btn" onClick={() => { away.current = true; useStage.setState({ ended: false }); toQuiz() }}>{t('做 10 題測驗', 'Take the quiz')}</button><button type="button" className="link" onClick={() => useStage.setState({ ended: false })}>{t('回到館首頁', 'Back to the start')}</button></div></div>
        : <div className="info"><h1>{b(d.title)}</h1><p className="say">{b(pack.life)}</p>{notice && <p className="small">{b(notice)}</p>}<Next d={d} pack={pack} tour={() => goStop(0)} />
          <Steps d={d} pack={pack} tour={() => goStop(0)} />
          <details className="more"><summary>{t('看完你能回答什麼', 'What you will be able to answer')}</summary><ul className="dots">{pack.goals.map((g, i) => <li key={i}>{b(g)}</li>)}</ul></details>
          <details className="more"><summary>{t('關於這個產業', 'About this industry')}</summary><p><Rich x={d.intro} /></p></details>
          <section><h2 className="h-s">{t(`產業鏈分成 ${d.layers.length} 層`, `${d.layers.length} layers of the chain`)}</h2><ol className="lay">{d.layers.map(l => <li key={l.id}><button type="button" onClick={() => { dispatchEvent(new CustomEvent('open-layer', { detail: l.id })); document.getElementById('chain')?.scrollIntoView({ behavior: glide() }); setTimeout(() => document.getElementById('tab-' + l.id)?.focus({ preventScroll: true }), 30) }}><b>{b(l.name)}</b><span>{t(`${layerCount(l)} 家`, `${layerCount(l)} ${layerCount(l) === 1 ? 'company' : 'companies'}`)}</span></button></li>)}</ol></section></div>}
    {info ? <div className="info" key={info.id}>
      <div className="depth" role="group" aria-label={t('說明深度', 'Level of detail')}>{([['easy', t('入門', 'Simple')], ['full', t('進階', 'In depth')]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={depth === k} onClick={() => setDepth(k)}>{n}</button>)}</div>
      {!on && <p className="say"><Rich x={say(info)} /></p>}{on && !easy && <p><Rich x={info.what} /></p>}
      <section><h3>{t('為什麼重要', 'Why it matters')}</h3><p><Rich x={info.why} /></p></section>
      {easy ? <details className="more"><summary>{t(`數字與來源（${info.facts.length} 筆）`, `Figures and sources (${info.facts.length})`)}</summary><Facts d={d} p={info} /></details> : <Facts d={d} p={info} />}
      {easy ? <details className="more"><summary>{t(`相關公司（${firms} 家）`, `Related companies (${firms})`)}</summary>{suppliers}</details> : suppliers}</div>
      : mode !== 'lab' && company && <p className="lit-note">{t(`已標出和${atlas.companies.get(company)?.name.zh}相關的零件。`, `Showing parts related to ${atlas.companies.get(company)?.name.en}.`)} <button type="button" className="link" onClick={() => useStage.setState({ lit: [], company: null })}>{t('取消標示', 'Clear')}</button></p>}
  </aside>
}
const Facts = ({ d, p }: { d: Pavilion; p: Pavilion['parts'][0] }) => { const { b } = useT(); return <dl className="facts">{p.facts.map((f, i) => <div key={i}><dt>{b(f.label)}</dt><dd>{b(f.value)}{f.like && <small>{b(f.like)}</small>}</dd><Src d={d} ids={f.src} /></div>)}</dl> }
const layerCount = (l: Pavilion['layers'][0]) => new Set(l.segments.flatMap(s => s.companies.map(c => c.id))).size
function Chain({ d, atlas }: { d: Pavilion; atlas: Atlas }) {
  const { t, b } = useT(), [id, setId] = useState(d.layers[0].id), l = d.layers.find(x => x.id === id)!
  useEffect(() => { const f = (e: Event) => setId((e as CustomEvent<string>).detail); addEventListener('open-layer', f); return () => removeEventListener('open-layer', f) }, [])
  const partOf = (s: string) => d.parts.filter(p => p.segments.includes(s))
  const show = (s: string) => { useStage.setState({ jump: { slug: d.slug, segment: s } }); focusAt(gl ? '.view' : '.flat .fig [aria-pressed=true]') }
  return <div className="chain"><div className="tabs" role="tablist" aria-label={t('產業層', 'Layers')} onKeyDown={arrows}>{d.layers.map(x => <button key={x.id} id={'tab-' + x.id} type="button" role="tab" aria-controls="layer" aria-selected={x.id === id} tabIndex={x.id === id ? 0 : -1} onClick={() => setId(x.id)}>{b(x.name)}<span>{layerCount(x)}</span></button>)}</div>
    <div role="tabpanel" id="layer" aria-labelledby={'tab-' + id}><p className="lead"><Rich x={l.summary} /></p>{l.segments.map(s => <section key={s.id} id={'seg-' + s.id} className="segm"><div><h3>{b(s.name)}</h3><p><Rich x={s.note} /></p>{partOf(s.id).length > 0 && <button type="button" className="link" onClick={() => show(s.id)}>{gl ? t('在 3D 裡看', 'Show in 3D') : t('在圖上看', 'Show on the picture')}</button>}</div><div className="chips">{s.companies.map(c => <Chip key={c.id} c={atlas.companies.get(c.id)!} role={b(c.role)} />)}</div></section>)}</div></div>
}
