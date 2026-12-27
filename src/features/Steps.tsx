import { glide } from '../router'
import type { LearnPack, Pavilion } from '../data/schema'
import { doneOf, usePrefs, useStage, useT } from '../store'
import { openPart } from './pack'

/** 一館學完的四個步驟；門檻：看過 12 個零件、預測題全做、測驗 8 分 */
export const PASS = { parts: 12, quiz: 8, guess: 3 }
export function useSteps(slug: string) {
  const { done, best } = usePrefs(), d = doneOf(done, slug)
  return [!!d.tour, d.parts.length >= PASS.parts, d.guess.length >= PASS.guess, (best[slug] ?? 0) >= PASS.quiz]
}
type P = { d: Pavilion; pack: LearnPack; tour: () => void }
function useList({ d, pack, tour }: P) {
  const { t } = useT(), { done, best } = usePrefs(), x = doneOf(done, d.slug), ok = useSteps(d.slug), left = d.parts.find(p => !x.parts.includes(p.id)) ?? d.parts[0]
  return [
    { ok: ok[0], n: t('跟著導覽走一圈', 'Take the guided tour'), s: t(`${d.tour.length} 站，約 ${Math.ceil(d.tour.length / 2)} 分鐘`, `${d.tour.length} stops, about ${Math.ceil(d.tour.length / 2)} minutes`), go: tour, cta: t(`開始導覽（${d.tour.length} 站）`, `Start the tour (${d.tour.length} stops)`) },
    { ok: ok[1], n: t('自己點零件看說明', 'Explore the parts'), s: t(`看過 ${x.parts.length}／${d.parts.length} 個，看滿 ${PASS.parts} 個就完成`, `${x.parts.length} of ${d.parts.length} seen; ${PASS.parts} completes this step`), go: () => openPart(d, left.id), cta: t('接著看零件', 'Next: explore the parts') },
    { ok: ok[2], n: t('先猜，再做實驗', 'Guess, then run the experiment'), s: t(`完成 ${x.guess.length}／${pack.predict.length} 題`, `${x.guess.length} of ${pack.predict.length} done`), go: () => { useStage.getState().setMode('lab'); scrollTo({ top: 0, behavior: glide() }) }, cta: t('接著做實驗', 'Next: run the experiment') },
    { ok: ok[3], n: t('用測驗確認看懂了', 'Check yourself with the quiz'), s: best[d.slug] != null ? t(`最佳 ${best[d.slug]}／10，${PASS.quiz} 分完成`, `Best ${best[d.slug]}/10; ${PASS.quiz} completes this step`) : t(`10 題，答對 ${PASS.quiz} 題完成`, `10 questions; ${PASS.quiz} correct completes this step`), go: () => document.getElementById('quiz')?.scrollIntoView({ behavior: glide() }), cta: t('接著做測驗', 'Next: take the quiz') },
  ]
}
export function Next(p: P) {
  const { t } = useT(), l = useList(p), n = l.find(x => !x.ok)
  return n ? <button type="button" className="btn pri" onClick={n.go}>{n.cta}</button> : <p className="allset">{t('這一館的四個步驟都完成了。', 'You have completed all four steps here.')}</p>
}
export function Steps(p: P) {
  const { t } = useT(), l = useList(p), at = l.findIndex(x => !x.ok)
  return <ol className="steps" aria-label={t('學習步驟', 'Learning steps')}>{l.map((x, i) => <li key={i} data-ok={x.ok || undefined} data-at={i === at || undefined}><button type="button" onClick={x.go}><i aria-hidden="true">{x.ok ? '✓' : i + 1}</i><span><b>{x.n}</b><small>{x.ok && t('已完成。', 'Done. ')}{x.s}</small></span></button></li>)}</ol>
}
