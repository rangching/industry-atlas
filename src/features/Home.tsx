import { Suspense, lazy } from 'react'
import { PAVILIONS } from '../data/pavilions/registry'
import { Link } from '../router'
import { usePrefs, useT } from '../store'
import { useSteps } from './Steps'
import { Catch } from './Catch'
const Park = lazy(() => import('../three/Park'))
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
/** 做過的步驟打勾；還沒開始的館不顯示 */
function Marks({ slug }: { slug: string }) { const { t } = useT(), ok = useSteps(slug), n = ok.filter(Boolean).length; return n ? <span className="done">{t(`完成 ${n}／4 步`, `${n} of 4 steps done`)}</span> : null }
export default function Home() {
  const { t, b } = useT(), still = usePrefs(s => s.still)
  return <main className="home">
    <section className="hero" data-flat={!gl || undefined}><h1>{t('拆開機器，看懂產業鏈', 'Open the machine, see the industry')}</h1><p>{t('十個可以旋轉、拆解、走進去的產業館。每家公司的定位都附來源。', 'Ten industries you can rotate, take apart and walk into. Every company placement cites its source.')}</p>
      <div className="park">{gl && <Catch fallback={null}><Suspense fallback={<p className="wait">{t('園區載入中', 'Loading the park')}</p>}><Park /></Suspense></Catch>}</div>{gl && <button type="button" className="still" aria-pressed={still} aria-label={t('暫停動畫', 'Pause motion')} onClick={() => usePrefs.getState().setStill(!still)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={still ? 'M6 4l10 6-10 6z' : 'M5 4h3.4v12H5zM11.6 4H15v12h-3.4z'} /></svg></button>}</section>
    <section className="page"><h2>{t('從一個問題開始', 'Start with a question')}</h2><p className="row"><span>{t('第一次來？', 'New here?')}</span><Link to="/industry/semiconductor" className="btn pri">{t('從半導體館開始', 'Start with Semiconductors')}</Link><Link to="/learn" className="btn">{t('走一條跨館路徑', 'Walk a path across pavilions')}</Link></p><ul className="dir">{PAVILIONS.map(p => <li key={p.slug} data-ready={p.ready || undefined}>{p.ready ? <Link to={'/industry/' + p.slug}><b>{b(p.name)}</b><span className="q">{b(p.ask)}</span><Marks slug={p.slug} /></Link> : <div><b>{b(p.name)}</b><span>{t('製作中', 'In progress')}</span></div>}</li>)}</ul></section>
  </main>
}
