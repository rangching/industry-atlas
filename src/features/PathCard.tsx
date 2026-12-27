import { useEffect, useRef } from 'react'
import paths from '../data/paths.json'
import type { Path, Pavilion } from '../data/schema'
import { entryOf } from '../data/pavilions/registry'
import { usePrefs, useStage, useT } from '../store'
import { go, useQuery } from '../router'
import { openPart } from './pack'
import { Rich } from './Rich'

export const PATHS = paths as Path[]
export const toStop = (p: Path, i: number) => go('/industry/' + p.stops[i].slug, `?path=${p.id}&stop=${i + 1}`)
/** 跨館學習路徑：目前這一站的說明，下一站會直接換到另一館 */
export default function PathCard({ id, d }: { id: string; d: Pavilion }) {
  const { t, b } = useT(), q = useQuery(), part = useStage(s => s.part), walk = usePrefs(s => s.walk), p = PATHS.find(x => x.id === id), i = Math.max(1, +(new URLSearchParams(q).get('stop') ?? 1)) - 1, s = p?.stops[i], here = s?.slug === d.slug, top = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (p && s && here) { openPart(d, s.part); walk(p.id, i + 1); top.current?.focus({ preventScroll: true }) } }, [q, d]) // 換館後焦點回到路徑卡
  if (!p || !s || !here) return null
  const nx = p.stops[i + 1], leave = () => go('/industry/' + d.slug), where = (k: number) => { const e = entryOf(p.stops[k].slug)!; return p.stops[k].slug === d.slug ? '' : t(`：${e.name.zh}館`, `: ${e.name.en}`) }
  return <div className="tour"><p className="small" ref={top} tabIndex={-1}>{b(p.title)}{t('　', ' · ')}{t(`第 ${i + 1} 站，共 ${p.stops.length} 站`, `stop ${i + 1} of ${p.stops.length}`)}</p>
    {part === s.part ? <p className="say"><Rich x={s.text} /></p> : <button type="button" className="link" onClick={() => openPart(d, s.part)}>{t('回到這一站', 'Back to this stop')}</button>}
    <div className="row"><button type="button" className="btn" disabled={!i} onClick={() => toStop(p, i - 1)}>{t('上一站', 'Back')}</button>{nx ? <button type="button" className="btn pri" onClick={() => toStop(p, i + 1)}>{t('下一站', 'Next stop')}{where(i + 1)}</button> : <button type="button" className="btn pri" onClick={() => go('/learn')}>{t('走完了，回學習頁', 'Finished. Back to Learn')}</button>}<button type="button" className="link" onClick={leave}>{t('離開路徑', 'Leave the path')}</button></div></div>
}
