import { Children, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { usePrefs, useT } from '../store'
import { usePack } from './pack'
import { Predict } from './Predict'
/** 實驗參數：和 useState 一樣用，另外接受「先猜再驗證」送來的設定（lab-set 事件；沒有內容＝回到預設值） */
export function useLab<T>(k: string, init: T) {
  const [v, set] = useState<T>(init)
  useLayoutEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent<Record<string, unknown> | null>).detail; if (!d) set(init); else if (k in d) set(d[k] as T) }; addEventListener('lab-set', f); return () => removeEventListener('lab-set', f) }, [k]) // 用 layout effect：要比第一題的起始設定更早開始聽
  return [v, set] as const
}
/** 手機寬度：實驗圖要改用窄版 viewBox 或上下排，不可靠橫向捲動 */
export function useNarrow(q = '(max-width:560px)') {
  const [on, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return on
}
type FP = { title: string; intro: string; controls: ReactElement<{ children: ReactNode }>; readouts: ReactNode; verdict: string; note: string; children: ReactNode }
/** 實驗版面。controls 用 <>…</> 包住各參數：入門只留教學包 basic 指定的幾個，其餘可展開 */
export function LabFrame({ title, intro, controls, readouts, verdict, note, children }: FP) {
  const { t } = useT(), out = useRef<HTMLDListElement>(null), pack = usePack()?.pack, [hold, setHold] = useState(true), [all, setAll] = useState(false), easy = usePrefs(s => s.depth) === 'easy'
  const list = Children.toArray(controls.props.children), few = easy && !all && pack?.basic?.length ? pack.basic : null
  return <div className="lab" data-hold={hold || undefined}><div className="lab-in">
    <header><h2>{title}</h2><p>{intro}</p></header>
    <Predict out={out} onHold={setHold} />
    <div className="lab-fig">{children}</div>
    <div className="lab-side"><div className="lab-ctl">{few ? list.filter((_, i) => few.includes(i)) : list}</div>
      <p className="row lab-act"><button type="button" className="link" onClick={() => dispatchEvent(new CustomEvent('lab-set', { detail: null }))}>{t('回到預設值', 'Reset')}</button>
      {easy && pack?.basic && pack.basic.length < list.length && <button type="button" className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('只留主要參數', 'Show main settings only') : t(`顯示全部 ${list.length} 個參數`, `Show all ${list.length} settings`)}</button>}</p>
      <dl className="lab-out" ref={out}>{readouts}</dl>
      <p className="lab-verdict" role="status">{hold ? t('先選答案，做完實驗就會顯示結論。', 'Pick an answer first. The conclusion appears after the experiment.') : verdict}</p></div>
    <details className="more"><summary>{t('公式與簡化假設', 'Formulas and simplifications')}</summary><p>{note}</p></details>
  </div></div>
}
export function Slider({ label, min, max, step, value, onChange, show }: { label: string; min: number; max: number; step: number; value: number; onChange: (n: number) => void; show: string }) {
  const id = useId()
  return <div className="slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output><input id={id} type="range" {...{ min, max, step, value }} aria-valuetext={show} onChange={e => onChange(+e.target.value)} /></div>
}
export function Choice({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (s: string) => void }) {
  const id = useId()
  return <div className="slider"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => onChange(e.target.value)}>{options.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
}
/** after：會洩漏預測題答案的讀數，作答後才出現 */
export function Readout({ label, value, unit, alert, after }: { label: string; value: string; unit?: string; alert?: boolean; after?: boolean }) {
  return <div data-alert={alert || undefined} className={after ? 'after' : undefined}><dt>{label}</dt><dd>{value}{unit && <small> {unit}</small>}</dd></div>
}
