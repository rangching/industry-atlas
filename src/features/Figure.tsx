import figures from '../data/figures.json'
import type { PartInfo, View } from '../data/schema'
import { useStage, useT } from '../store'
type Fig = { w: number; h: number; pins: Record<string, [number, number]> }
/** 主機與園區的靜態圖（scripts/figures.mjs 由本站 3D 模型拍攝），編號位置同 3D；用於學習單與無法顯示 3D 時 */
export function Figure({ slug, view, parts, print }: { slug: string; view: View; parts: PartInfo[]; print?: boolean }) {
  const { t, b } = useT(), part = useStage(s => s.part), lit = useStage(s => s.lit), f = (figures as unknown as Record<string, Record<View, Fig>>)[slug]?.[view]
  if (!f) return null
  const pin = (p: PartInfo, i: number) => { const at = f.pins[p.id]; if (!at) return null; const st = { left: at[0] + '%', top: at[1] + '%' }
    return print ? <i key={p.id} style={st}>{i + 1}</i> : <button key={p.id} type="button" style={st} aria-label={b(p.name)} aria-pressed={part === p.id || lit.includes(p.id)} onClick={() => useStage.getState().select(p.id)}>{i + 1}</button> }
  return <figure className="fig"><div><img src={`${import.meta.env.BASE_URL}figures/${slug}-${view}.webp`} width={f.w} height={f.h} alt={t(`${view === 'machine' ? '主機剖面' : '園區'}圖，標出 ${parts.length} 個零件`, `${view === 'machine' ? 'Cutaway' : 'Site'} picture with ${parts.length} numbered parts`)} />{parts.map(pin)}</div>
    {!print && <ol>{parts.map((p, i) => <li key={p.id}><button type="button" className="link" aria-current={part === p.id || undefined} onClick={() => useStage.getState().select(p.id)}>{i + 1}. {b(p.name)}</button></li>)}</ol>}</figure>
}
