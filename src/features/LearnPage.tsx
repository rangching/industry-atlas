import { PAVILIONS } from '../data/pavilions/registry'
import { Link, go } from '../router'
import { doneOf, usePrefs, useStage, useT } from '../store'
import { PATHS, toStop } from './PathCard'
import { entryOf } from '../data/pavilions/registry'
import { PASS, useSteps } from './Steps'

/** 連續在同一館的站合併顯示 */
const legs = (a: { slug: string }[]) => a.reduce<{ slug: string; i: number; n: number }[]>((r, s, i) => { const l = r[r.length - 1]; if (l?.slug === s.slug) l.n++; else r.push({ slug: s.slug, i, n: 1 }); return r }, [])
const ready = PAVILIONS.filter(p => p.ready)
function Row({ slug }: { slug: string }) {
  const { t, b } = useT(), { done, best } = usePrefs(), e = entryOf(slug)!, d = doneOf(done, slug), ok = useSteps(slug)
  const cell = (k: number, s: string) => <td data-ok={ok[k] || undefined}>{ok[k] && <b aria-hidden="true">✓ </b>}{s}</td>
  return <tr><th scope="row"><Link to={'/industry/' + slug}>{b(e.name)}</Link></th>{cell(0, ok[0] ? t('走完', 'Done') : '–')}{cell(1, `${d.parts.length}`)}{cell(2, `${d.guess.length}/${PASS.guess}`)}{cell(3, best[slug] == null ? '–' : `${best[slug]}/10`)}<td><Link to={'/worksheet/' + slug}>{t('學習單', 'Worksheet')}</Link></td></tr>
}
export default function LearnPage() {
  const { t, b } = useT(), { paths, clearProgress } = usePrefs()
  const jump = (slug: string) => useStage.setState({ jump: { slug, mode: 'lab' } })
  return <main className="page learn"><h1>{t('怎麼學', 'How to learn here')}</h1>
    <p className="lead">{t('每一館都是同樣的四個步驟：跟導覽、看零件、先猜再做實驗、用測驗確認。第一次來，建議先走一條跨館路徑，再挑有興趣的館看深一點。', 'Every pavilion follows the same four steps: take the tour, explore the parts, guess and run the experiment, then check with the quiz. New here? Walk one path across pavilions first, then go deeper where you are curious.')}</p>
    <h2>{t('跨館學習路徑', 'Paths across pavilions')}</h2>
    <ul className="paths">{PATHS.map(p => { const at = paths[p.id] ?? 0, fin = at >= p.stops.length; return <li key={p.id}><h3>{b(p.title)}</h3><p>{b(p.question)}</p>
      <ol>{legs(p.stops).map(x => <li key={x.i} data-ok={x.i + x.n <= at || undefined}>{b(entryOf(x.slug)!.name)}{x.n > 1 && t(` ${x.n} 站`, ` ×${x.n}`)}</li>)}</ol>
      <p className="row"><button type="button" className="btn pri" onClick={() => toStop(p, fin ? 0 : at)}>{fin ? t('再走一次', 'Walk it again') : at ? t(`從第 ${at + 1} 站繼續`, `Continue from stop ${at + 1}`) : t('出發', 'Start')}</button><span className="small">{t(`${p.stops.length} 站，約 ${p.minutes} 分鐘`, `${p.stops.length} stops, about ${p.minutes} minutes`)}{fin && t('，已走完', ', completed')}</span></p></li> })}</ul>
    <h2>{t('學習進度與學習單', 'Progress and worksheets')}</h2>
    <div className="scroll" tabIndex={0} role="region" aria-label={t('學習進度', 'Progress')}><table className="tbl prog"><thead><tr><th scope="col">{t('產業館', 'Pavilion')}</th><th scope="col">{t('導覽', 'Tour')}</th><th scope="col">{t('看過零件', 'Parts seen')}</th><th scope="col">{t('先猜再驗證', 'Guesses')}</th><th scope="col">{t('測驗最佳', 'Best quiz')}</th><th scope="col">{t('列印', 'Print')}</th></tr></thead><tbody>{ready.map(p => <Row key={p.slug} slug={p.slug} />)}</tbody></table></div>
    <p className="small">{t('進度只存在這個瀏覽器，不會上傳。換裝置或清除瀏覽資料就會消失。', 'Progress is stored only in this browser and never uploaded. It is lost if you switch devices or clear browsing data.')} <button type="button" className="link" onClick={() => { if (confirm(t('確定要清除全部學習進度？無法復原。', 'Clear all progress? This cannot be undone.'))) clearProgress() }}>{t('清除進度', 'Clear progress')}</button></p>
    <h2>{t('給老師', 'For teachers')}</h2>
    <p className="lead">{t('每館都有一份可列印的學習單，以及一節 45 分鐘的教案與解答。學習單不需要登入，也不收集學生資料；教室沒有電腦時，可以用投影機帶全班一起猜、一起做實驗。', 'Each pavilion has a printable worksheet plus a 45-minute lesson plan with answers. No login, no student data. Without student devices, project the site and have the class guess and run the experiment together.')}</p>
    <ul className="dir">{ready.map(p => <li key={p.slug} data-ready><div><b>{b(p.name)}</b><span className="row"><Link to={'/worksheet/' + p.slug}>{t('學習單', 'Worksheet')}</Link><Link to={'/worksheet/' + p.slug} q="?for=teacher">{t('教案與解答', 'Lesson plan and answers')}</Link><a href="#" onClick={e => { e.preventDefault(); jump(p.slug); go('/industry/' + p.slug) }}>{t('直接開實驗', 'Open the experiment')}</a></span></div></li>)}</ul></main>
}
