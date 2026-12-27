import { useState } from 'react'
import type { Pavilion } from '../data/schema'
import { usePrefs, useT } from '../store'
export function Quiz({ d }: { d: Pavilion }) {
  const { t, b } = useT(), { best, setBest } = usePrefs(), [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), [ok, setOk] = useState(0)
  const q = d.quiz[i], n = d.quiz.length
  if (!q) return <div className="quiz"><p className="price"><b>{ok}</b> / {n}</p><p>{t(`最佳紀錄 ${best[d.slug] ?? ok} 分`, `Best score ${best[d.slug] ?? ok}`)}</p><button type="button" className="btn" onClick={() => { setI(0); setOk(0); setPick(null) }}>{t('再試一次', 'Try again')}</button></div>
  const choose = (k: number) => { if (pick != null) return; setPick(k); if (k === q.answer) setOk(ok + 1) }
  return <div className="quiz"><p className="small">{t(`第 ${i + 1} 題，共 ${n} 題`, `Question ${i + 1} of ${n}`)}</p><h3>{b(q.q)}</h3>
    <ul>{q.options.map((o, k) => <li key={k}><button type="button" onClick={() => choose(k)} aria-disabled={pick != null} data-r={pick == null ? undefined : k === q.answer ? 'yes' : k === pick ? 'no' : undefined}>{b(o)}</button></li>)}</ul>
    {pick != null && <div role="status"><p><b>{pick === q.answer ? t('答對了。', 'Correct.') : t('不對。', 'Not quite.')}</b>{b(q.why)}</p><button type="button" className="btn" onClick={() => { if (i + 1 === n) setBest(d.slug, ok); setI(i + 1); setPick(null) }}>{i + 1 === n ? t('看成績', 'See score') : t('下一題', 'Next')}</button></div>}</div>
}
export function Glossary({ d }: { d: Pavilion }) {
  const { lang, b } = useT()
  return <dl className="gloss">{d.glossary.map((g, i) => <div key={i}><dt>{b(g.term)}{lang === 'zh' && g.term.en !== g.term.zh && <span lang="en">{g.term.en}</span>}</dt><dd>{b(g.def)}</dd></div>)}</dl>
}
