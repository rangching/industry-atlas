import { arrows } from '../../router'
import { useState } from 'react'
import type { Bi, Source } from '../../data/schema'
import { useT } from '../../store'
import { pubName, useAtlas } from '../../data/useData'
import raw from '../../data/biomedical/extra.json'
import './extra.css'

type Rate = 'phase1' | 'phase2' | 'phase3' | 'nda' | 'overall'
type Status = 'in-force' | 'partial' | 'not-yet' | 'unverified'
export type ExtraData = {
  pipeline: { intro: Bi; stages: { id: string; name: Bi; purpose: Bi; facts: { kind: string; label: Bi; value: Bi; note: Bi; year: string; src: string[] }[] }[]; studies: { id: string; name: Bi; year: string; period: string; scope: Bi; rates: Record<Rate, number | null>; src: string[] }[] }
  regulation: { intro: Bi; checked: string; routes: { id: string; name: Bi; summary: Bi; steps: { name: Bi; text: Bi; law: Bi; src: string[] }[]; laws: { name: Bi; status: Status; date: string | null; effective: Bi; note: Bi; src: string[] }[] }[] }
  market: { intro: Bi; rows: { id: string; metric: string; label: Bi; value: Bi; year: string; publisher: Bi; definition: Bi; src: string[] }[] }
  sources: Record<string, Source>
}
const X = raw as unknown as ExtraData
/** 同一出處連續出現時改顯示文件名稱，免得兩個連結看起來一樣 */
const Cite = ({ ids }: { ids: string[] }) => {
  const { t, lang } = useT(), atlas = useAtlas(), src = ids.map(i => X.sources[i]).filter(Boolean), same = new Set(src.map(s => s.publisher)).size < src.length
  const say = (s: Source, i: number) => !same ? pubName(s, lang, atlas) : lang === 'zh' || !/[\u4e00-\u9fff]/.test(s.title) ? s.title : `${pubName(s, lang, atlas)} ${i + 1}` // 中文文件名在英文版只放 title 屬性
  return <p className="small bx-cite">{t('來源：', 'Source: ')}{src.map((s, i) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" title={s.title}>{say(s, i)}</a>)}{t(`（查證 ${src[0]?.checked}）`, ` (checked ${src[0]?.checked})`)}</p>
}

export default function Extra() {
  const { t } = useT()
  return <div className="bx"><p className="bx-warn">{t('以下整理公開資料，只供學習，不是醫療建議，也不是法律或申請文件的依據。', 'Compiled from public sources for learning only. This is not medical advice, and not a basis for legal or regulatory filings.')}</p>
    <Pipeline /><Regulation /><Market /></div>
}

function Pipeline() {
  const { t, b } = useT(), P = X.pipeline, [id, setId] = useState(P.stages[0].id), i = P.stages.findIndex(s => s.id === id), s = P.stages[i]
  const KIND: Record<string, string> = { scale: t('規模', 'Scale'), time: t('時間', 'Time'), success: t('成功率', 'Success'), rule: t('規定', 'Rule') }
  const COL: [Rate, string][] = [['phase1', t('第一期→第二期', 'Phase 1 → 2')], ['phase2', t('第二期→第三期', 'Phase 2 → 3')], ['phase3', t('第三期→送審', 'Phase 3 → filing')], ['nda', t('送審→核准', 'Filing → approval')], ['overall', t('第一期→核准', 'Phase 1 → approval')]]
  return <article><h3>{t('新藥從實驗室到上市', 'A drug’s path from lab to market')}</h3><p className="lead">{b(P.intro)}</p>
    <div className="bx-path" role="tablist" onKeyDown={arrows} aria-label={t('新藥開發階段', 'Development stages')}>{P.stages.map((x, k) => <button key={x.id} type="button" role="tab" tabIndex={x.id === id ? 0 : -1} aria-selected={x.id === id} data-done={k < i || undefined} onClick={() => setId(x.id)}><i>{k + 1}</i><b>{b(x.name)}</b></button>)}</div>
    <div role="tabpanel" className="bx-stage"><div><h4>{b(s.name)}</h4><p>{b(s.purpose)}</p></div>
      <ul>{s.facts.map((f, k) => <li key={k}><span>{KIND[f.kind] ?? f.kind}</span><div><p><b>{b(f.value)}</b></p><p>{b(f.label)}{t(`（${f.year}）`, ` (${f.year})`)}</p><p className="bx-note">{b(f.note)}</p><Cite ids={f.src} /></div></li>)}</ul></div>
    <h4>{t('每 100 個進入臨床試驗的候選藥，有幾個能走到下一關？', 'Out of 100 drugs entering clinical trials, how many reach the next stage?')}</h4>
    <p className="lead">{t('每份研究的年代、樣本和算法不同，所以分開列，不能互相平均。', 'Each study covers different years, samples and methods, so they are listed separately and should not be averaged.')}</p>
    <div className="scroll"><table className="tbl bx-rates"><thead><tr><th>{t('研究', 'Study')}</th>{COL.map(([k, n]) => <th key={k} data-all={k === 'overall' || undefined}>{n}</th>)}</tr></thead><tbody>{P.studies.map(y => <tr key={y.id}><th><b>{b(y.name)}</b><span>{t(`${y.year} 年發表，涵蓋 ${y.period}`, `Published ${y.year}, covers ${y.period}`)}</span></th>{COL.map(([k, n]) => { const v = y.rates[k], merged = k === 'phase3' && y.rates.nda == null; return v == null ? null : <td key={k} data-n={merged ? t('第三期→核准', 'Phase 3 → approval') : n} colSpan={merged ? 2 : undefined} data-all={k === 'overall' || undefined}><b>{v}%</b>{merged && <span>{t('第三期直接算到核准', 'Phase 3 through approval')}</span>}<i><i style={{ width: `${v}%` }} /></i></td> })}</tr>)}</tbody></table></div>
    <ul className="bx-scope">{P.studies.map(y => <li key={y.id}><b>{b(y.name)}</b><p>{b(y.scope)}</p><Cite ids={y.src} /></li>)}</ul>
  </article>
}
function Regulation() {
  const { t, b } = useT(), R = X.regulation, [id, setId] = useState(R.routes[0].id), r = R.routes.find(x => x.id === id)!
  const ST: Record<Status, string> = { 'in-force': t('已施行', 'In force'), partial: t('部分施行', 'Partly in force'), 'not-yet': t('尚未施行', 'Not yet in force'), unverified: t('未查證', 'Unverified') }
  return <article><h3>{t('臺灣的三條法規路線', 'Three regulatory routes in Taiwan')}</h3><p className="lead">{b(R.intro)}</p>
    <div className="seg-ctl bx-seg" role="radiogroup" onKeyDown={arrows} aria-label={t('法規路線', 'Route')}>{R.routes.map(x => <button key={x.id} type="button" role="radio" tabIndex={x.id === id ? 0 : -1} aria-checked={x.id === id} onClick={() => setId(x.id)}>{b(x.name)}</button>)}</div>
    <p className="lead">{b(r.summary)}</p>
    <ol className="bx-steps">{r.steps.map((s, i) => <li key={i}><i>{i + 1}</i><h4>{b(s.name)}</h4><p>{b(s.text)}</p><p className="bx-note">{b(s.law)}</p><Cite ids={s.src} /></li>)}</ol>
    <h4>{t(`相關法規與狀態（${R.checked} 查證）`, `Laws and status (checked ${R.checked})`)}</h4>
    <ul className="bx-laws">{r.laws.map((l, i) => <li key={i}><span data-s={l.status}>{ST[l.status]}</span><div><b>{b(l.name)}</b><p>{b(l.note)}</p></div><div><p>{b(l.effective)}</p>{l.date && <p className="bx-note">{t(`最近公布或修正：${l.date}`, `Last issued or amended: ${l.date}`)}</p>}<Cite ids={l.src} /></div></li>)}</ul>
  </article>
}
function Market() {
  const { t, b } = useT(), M = X.market
  return <article><h3>{t('產值與公司家數，為什麼每份報告不一樣', 'Why output and company counts differ between reports')}</h3><p className="lead">{b(M.intro)}</p>
    <ul className="bx-mkt">{M.rows.map(r => <li key={r.id}><div><p className="bx-big">{b(r.value)}</p><p>{b(r.label)}</p></div><div><p><b>{b(r.publisher)}</b>{t(`，${r.year} 年資料`, `, ${r.year} data`)}</p><p>{b(r.definition)}</p><Cite ids={r.src} /></div></li>)}</ul>
  </article>
}
