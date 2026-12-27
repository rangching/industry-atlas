import { Suspense, lazy } from 'react'
import { PAVILIONS } from '../data/pavilions/registry'
import { Link } from '../router'
import { useT } from '../store'
const Park = lazy(() => import('../three/Park'))
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
export default function Home() {
  const { t, b } = useT()
  return <main className="home">
    <section className="hero"><h1>{t('拆開機器，看懂產業鏈', 'Open the machine, see the industry')}</h1><p>{t('十個可以旋轉、拆解、走進去的產業館。每家公司的定位都附來源。', 'Ten industries you can rotate, take apart and walk into. Every company placement cites its source.')}</p>
      <div className="park">{gl && <Suspense fallback={<p className="wait">{t('園區載入中', 'Loading the park')}</p>}><Park /></Suspense>}</div></section>
    <section className="page"><h2>{t('選一個產業館', 'Choose a pavilion')}</h2><ul className="dir">{PAVILIONS.map(p => <li key={p.slug} data-ready={p.ready || undefined}>{p.ready ? <Link to={'/industry/' + p.slug}><b>{b(p.name)}</b><span>{b(p.machine)}、{b(p.campus)}、{b(p.lab)}</span></Link> : <div><b>{b(p.name)}</b><span>{t('製作中', 'In progress')}</span></div>}</li>)}</ul></section>
  </main>
}
