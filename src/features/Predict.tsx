import { useEffect, useRef, useState, type RefObject } from 'react'
import { usePrefs, useT, doneOf } from '../store'
import { usePack } from './pack'
import { Rich } from './Rich'

type Out = { n: string; v: string }
const read = (d: HTMLElement | null): Out[] => [...(d?.children ?? [])].map(e => ({ n: e.querySelector('dt')?.textContent ?? '', v: e.querySelector('dd')?.textContent ?? '' }))
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
const apply = async (v: Record<string, unknown>) => { dispatchEvent(new CustomEvent('lab-set', { detail: v })); await frame(); await frame() }
/** 先猜再驗證：先選答案，再由頁面把滑桿調到兩組設定，比較前後讀數 */
export function Predict({ out, onHold }: { out: RefObject<HTMLDListElement | null>; onHold: (h: boolean) => void }) {
  const c = usePack(), { t, b } = useT(), { done, guessed } = usePrefs(), [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), [res, setRes] = useState<[Out, Out] | null>(null), [off, setOff] = useState(false), top = useRef<HTMLElement>(null), moved = useRef(false)
  const list = c?.pack.predict ?? [], q = list[i], had = c ? doneOf(done, c.d.slug).guess : []
  useEffect(() => { if (q) void apply(q.from) }, [i, off]) // 每題從同一組起點開始
  const hold = !!q && !off && !res
  useEffect(() => onHold(hold), [hold])
  useEffect(() => { if (moved.current) top.current?.querySelector<HTMLElement>(res ? '.guess-r' : 'h3,.link')?.focus({ preventScroll: true }) }, [i, off, res]) // 按過的鈕會消失，焦點跟著移到結果或下一題
  if (!c || !list.length) return null
  const reset = (n: number) => { moved.current = true; setI(n); setPick(null); setRes(null) }
  if (off || !q) return <section className="guess guess-off" ref={top}><p><b>{!q ? t('三題都驗證過了，換你自己調。', 'All checked. Now try your own settings.') : t('自由調整中。', 'Free play.')}</b></p><button type="button" className="link" onClick={() => { setOff(false); reset(0) }}>{t('回到先猜再驗證', 'Back to guess and check')}</button></section>
  const run = async () => {
    moved.current = true
    await apply(q.from); const a = read(out.current)[q.watch]; await apply(q.to); const z = read(out.current)[q.watch]
    out.current?.querySelectorAll('[data-watch]').forEach(e => e.removeAttribute('data-watch')); out.current?.children[q.watch]?.setAttribute('data-watch', ''); setRes([a, z]); guessed(c.d.slug, i)
  }
  return <section className="guess" ref={top} aria-label={t('先猜再驗證', 'Guess, then check')} data-i={i}>
    <p className="guess-h"><b>{t(`先猜再驗證　${i + 1}／${list.length}`, `Guess, then check  ${i + 1}/${list.length}`)}</b>{had.length > 0 && <span className="small">{t(`做過 ${had.length} 題`, `${had.length} done`)}</span>}<button type="button" className="link" onClick={() => { moved.current = true; setOff(true) }}>{t('略過，直接調', 'Skip to free play')}</button></p>
    <h3 tabIndex={-1}>{b(q.q)}</h3>
    <p className="sr" role="status">{res && `${res[0].n}${t('：', ': ')}${res[0].v} → ${res[1].v}${t('。', '. ')}${b(q.why)}`}</p>
    <ul className="opts">{q.options.map((o, k) => <li key={k}><button type="button" aria-pressed={pick === k} aria-disabled={!!res || undefined} data-r={!res ? undefined : k === q.answer ? 'yes' : k === pick ? 'no' : undefined} onClick={() => !res && setPick(k)}>{b(o)}{res && (k === q.answer ? <em>{t('✓ 實驗結果', '✓ What happened')}</em> : k === pick && <em>{t('✕ 你猜的', '✕ Your guess')}</em>)}</button></li>)}</ul>
    {!res ? <button type="button" className="btn pri" disabled={pick == null} onClick={run}>{pick == null ? t('先選一個答案', 'Pick an answer first') : t('做實驗看結果', 'Run the experiment')}</button>
      : <div className="guess-r" tabIndex={-1}><p className="guess-v"><span>{b(q.change)}</span><span>{res[0].n}</span><b>{res[0].v}</b><i aria-label={t('變成', 'becomes')}>→</i><b>{res[1].v}</b></p>
        <p><b>{pick === q.answer ? t('猜對了。', 'You guessed right. ') : t('和你猜的不一樣。', 'Not what you guessed. ')}</b><Rich x={q.why} /></p>
        <button type="button" className="btn" onClick={() => reset(i + 1)}>{i + 1 < list.length ? t('猜下一題', 'Next guess') : t('自己調調看', 'Try your own settings')}</button></div>}
  </section>
}
