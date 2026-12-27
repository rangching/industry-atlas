import { createContext, useContext } from 'react'
import type { LearnPack, Pavilion } from '../data/schema'
import { usePrefs, useStage } from '../store'
import { focusAt, glide } from '../router'
/** 目前這一館的資料與教學包，給實驗、測驗、名詞解釋共用 */
export const PackCtx = createContext<{ d: Pavilion; pack: LearnPack } | null>(null)
export const usePack = () => useContext(PackCtx)
/** 在 3D 裡打開某個零件，並捲回舞台 */
export function openPart(d: Pavilion, id: string, back: 'quiz' | null = null) {
  const p = d.parts.find(x => x.id === id); if (!p) return
  const s = useStage.getState(); if (s.mode !== p.view) s.setMode(p.view)
  s.select(id); useStage.setState({ tour: null, back }); scrollTo({ top: 0, behavior: glide() })
  if (back) focusAt('.panel .info h2') // 從測驗來：焦點放在零件名稱，下一個就是「回到測驗」
}
export const toQuiz = () => { document.getElementById('quiz')?.scrollIntoView({ behavior: glide() }); focusAt('#quiz h3') }
export const toLab = () => { useStage.getState().setMode('lab'); scrollTo({ top: 0, behavior: glide() }); focusAt('.guess h3,.guess-off .link') }
/** 導覽換站；null＝走完，顯示三句重點 */
export function tourTo(d: Pavilion, i: number | null) {
  const s = useStage.getState(); if (i == null) { s.select(null); useStage.setState({ tour: null, ended: true }); usePrefs.getState().endTour(d.slug); return }
  const p = d.parts.find(x => x.id === d.tour[i].part)!; if (s.mode !== p.view) s.setMode(p.view)
  useStage.setState({ tour: i, part: p.id, lit: [], company: null, explode: 0, back: null, ended: false, wide: false })
}
