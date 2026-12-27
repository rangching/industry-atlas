import { useEffect, useMemo, useRef, useState } from 'react'
import type { Pavilion } from '../data/schema'
import { usePrefs, useStage, useT } from '../store'
import { openPart, usePack } from './pack'
import { Rich } from './Rich'

/** 測驗：答完可回 3D 看相關零件；結束後列出錯題對應的零件，並能只練錯題 */
export function Quiz({ d }: { d: Pavilion }) {
  const { t, b } = useT(), { best, setBest } = usePrefs(), pack = usePack()?.pack
  const [set, setSet] = useState(() => d.quiz.map((_, k) => k)), [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), [miss, setMiss] = useState<number[]>([])
  const n = set.length, qi = set[i], q = d.quiz[qi], full = n === d.quiz.length, part = (k: number) => d.parts.find(p => p.id === pack?.review[k])
  const [seed, setSeed] = useState(() => Math.random()), order = useMemo(() => { let r = Math.floor(seed * 1e6) + (qi ?? 0) * 7919 + 1; const o = [0, 1, 2, 3]; for (let k = 3; k > 0; k--) { r = (r * 48271) % 2147483647; const j = r % (k + 1); [o[k], o[j]] = [o[j], o[k]] } return o }, [seed, qi]) // 選項每次重排，答案位置沒有規律
  const start = (s: number[]) => { moved.current = true; setSeed(Math.random()); setSet(s); setI(0); setMiss([]); setPick(null) }
  const head = useRef<HTMLHeadingElement>(null), moved = useRef(false)
  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }) }, [i, set]) // 換題後焦點移到題目，鍵盤與報讀不會跑到頁面別處
  useEffect(() => () => { if (useStage.getState().back) useStage.setState({ back: null }) }, [])
  if (!q) return <div className="quiz"><h3 className="price" ref={head} tabIndex={-1} aria-label={t(`答對 ${n - miss.length} 題，共 ${n} 題`, `${n - miss.length} of ${n} correct`)}><b>{n - miss.length}</b> / {n}</h3>{full && <p>{t(`最佳紀錄 ${best[d.slug] ?? 0} 分`, `Best score ${best[d.slug] ?? 0}`)}</p>}
    {miss.length > 0 ? <><h3>{t('這幾題再看一次零件，會更清楚', 'Revisit these parts to fill the gaps')}</h3><ul className="miss">{miss.map(k => <li key={k}><span>{b(d.quiz[k].q)}</span>{part(k) && <button type="button" className="link" onClick={() => openPart(d, part(k)!.id, 'quiz')}>{t('看零件：', 'See part: ')}{b(part(k)!.name)}</button>}</li>)}</ul></> : <p>{t('全部答對。', 'All correct.')}</p>}
    <div className="row">{miss.length > 0 && <button type="button" className="btn pri" onClick={() => start(miss)}>{t('只練錯題', 'Retry missed questions')}</button>}<button type="button" className="btn" onClick={() => start(d.quiz.map((_, k) => k))}>{t('全部重做', 'Start over')}</button></div></div>
  const choose = (k: number) => { if (pick != null) return; setPick(k); if (k !== q.answer) setMiss([...miss, qi]) }
  const next = () => { moved.current = true; if (i + 1 === n && full) setBest(d.slug, n - miss.length); setI(i + 1); setPick(null) }
  return <div className="quiz"><p className="small">{t(`第 ${i + 1} 題，共 ${n} 題`, `Question ${i + 1} of ${n}`)}</p><h3 ref={head} tabIndex={-1}>{b(q.q)}</h3>
    <p className="sr" role="status">{pick == null ? '' : (pick === q.answer ? t('答對了。', 'Correct. ') : t(`正確答案是「${b(q.options[q.answer])}」。`, `The answer is “${b(q.options[q.answer])}”. `)) + b(q.why)}</p>
    <ul className="opts">{order.map(k => [q.options[k], k] as const).map(([o, k]) => <li key={k}><button type="button" onClick={() => choose(k)} aria-disabled={pick != null} data-r={pick == null ? undefined : k === q.answer ? 'yes' : k === pick ? 'no' : undefined}>{b(o)}{pick != null && (k === q.answer ? <em>{t('✓ 正確答案', '✓ Correct answer')}</em> : k === pick && <em>{t('✕ 你的選擇', '✕ Your pick')}</em>)}</button></li>)}</ul>
    {pick != null && <div className="quiz-r"><p><b>{pick === q.answer ? t('答對了。', 'Correct. ') : t(`正確答案是「${b(q.options[q.answer])}」。`, `The answer is “${b(q.options[q.answer])}”. `)}</b><Rich x={q.why} /></p>
      <div className="row"><button type="button" className="btn" onClick={next}>{i + 1 === n ? t('看成績', 'See score') : t('下一題', 'Next')}</button>{part(qi) && <button type="button" className="link" onClick={() => openPart(d, part(qi)!.id, 'quiz')}>{t('回 3D 看：', 'See it in 3D: ')}{b(part(qi)!.name)}</button>}</div></div>}</div>
}
export function Glossary({ d }: { d: Pavilion }) {
  const { lang, b } = useT()
  return <dl className="gloss">{d.glossary.map((g, i) => <div key={i}><dt>{b(g.term)}{lang === 'zh' && g.term.en !== g.term.zh && <span lang="en">{g.term.en}</span>}</dt><dd>{b(g.def)}</dd></div>)}</dl>
}
