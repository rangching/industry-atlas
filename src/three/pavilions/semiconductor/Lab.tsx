import { useMemo, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { SOURCES, dof, k1, limit, mtf } from './optics'

export default function Lab() {
  const { t, b } = useT()
  const [sid, setSid] = useState('euv'), src = SOURCES.find(s => s.id === sid)!
  const [na, setNa] = useState(.33), [hp, setHp] = useState(16)
  const pick = (id: string) => { const s = SOURCES.find(x => x.id === id)!; setSid(id); setNa(s.na) }
  const k = k1(hp, src.wl, na), c = mtf(hp, src.wl, na), lim = limit(src.wl, na), depth = dof(src.wl, na)
  const verdict = k < .25 ? t('這個組合無法單次曝光做出來，線條會糊成一片。', 'This cannot be printed in one exposure. The lines blur into one.')
    : k < .4 ? t('做得出來，但很吃力，需要離軸照明、光學鄰近修正等輔助。', 'Printable but hard. It needs help such as off-axis illumination and optical proximity correction.')
      : t('對比充足，單次曝光就能清楚成像。', 'Contrast is comfortable. One exposure prints it cleanly.')
  const W = 720, base = 250, amp = 92, view = 8 * 2 * 16 // 固定視窗寬 256 nm，換線寬時看得到疏密變化
  const { curve, bars, n } = useMemo(() => {
    const span = Math.max(view, hp * 6), px = W / span
    const pts = Array.from({ length: 361 }, (_, i) => { const x = i * 2, nm = x / px; return `${x},${(130 - amp * .5 * (1 + c * Math.cos(Math.PI * nm / hp))).toFixed(1)}` })
    const n = Math.floor(span / (2 * hp)), bars = Array.from({ length: n + 1 }, (_, i) => [(i * 2 * hp + hp / 2) * px, hp * px] as const)
    return { curve: pts.join(' '), bars, n }
  }, [hp, c])
  const soft = Math.max(0, Math.min(1, (c - .02) / .25)) // 光阻高度隨對比下降而塌陷（示意）
  return <LabFrame title={t('線要多細才印得出來？', 'How fine a line can light print?')}
    intro={t('換光源、調鏡頭開口（數值孔徑 NA）和線寬，看晶圓表面的光強度還分不分得出一條一條。', 'Change the light source, the lens opening (numerical aperture, NA) and the line width, then see whether separate lines survive at the wafer.')}
    controls={<>
      <Choice label={t('光源波長', 'Light source')} value={sid} onChange={pick} options={SOURCES.map(s => [s.id, b(s.name)])} />
      <Slider label={t('數值孔徑 NA', 'Numerical aperture NA')} min={src.naMin} max={src.naMax} step={.01} value={na} onChange={setNa} show={na.toFixed(2)} />
      <Slider label={t('目標線寬（半週距）', 'Target line width (half pitch)')} min={6} max={200} step={1} value={hp} onChange={setHp} show={`${hp} nm`} />
    </>}
    readouts={<>
      <Readout label={t('單次曝光極限', 'Single-exposure limit')} value={lim.toFixed(1)} unit="nm" />
      <Readout label={t('製程係數 k₁', 'Process factor k₁')} value={k.toFixed(2)} alert={k < .25} />
      <Readout label={t('成像對比', 'Image contrast')} value={(c * 100).toFixed(0)} unit="%" alert={c < .05} />
      <Readout label={t('景深（約）', 'Depth of focus (approx.)')} value={depth.toFixed(0)} unit="nm" />
    </>}
    verdict={verdict}
    note={t('計算式：極限 = 0.25 × λ ÷ NA；k₁ = 線寬 × NA ÷ λ；景深 ≈ λ ÷（2 × NA²）。對比採非同調照明的理想鏡頭模型，光阻形狀為示意。量產常用多重曝光突破單次曝光極限。', 'Formulas: limit = 0.25 × λ ÷ NA; k₁ = half pitch × NA ÷ λ; depth of focus ≈ λ ÷ (2 × NA²). Contrast uses an ideal lens with incoherent light, and the resist shape is illustrative. Volume production often uses multiple patterning to go beyond the single-exposure limit.')}>
    <svg viewBox={`0 0 ${W} 330`} role="img" aria-label={t(`${n} 條線，對比 ${(c * 100).toFixed(0)}%`, `${n} lines, contrast ${(c * 100).toFixed(0)}%`)}>
      <text x="0" y="16" className="svg-t">{t('光強度', 'Light intensity')}</text>
      <line x1="0" x2={W} y1="130" y2="130" className="svg-axis" /><polygon points={`0,130 ${curve} ${W},130`} className="svg-fill" /><polyline points={curve} className="svg-line" />
      <text x="0" y="164" className="svg-t">{t('顯影後的光阻', 'Resist after development')}</text>
      <rect x="0" y={base} width={W} height="46" className="svg-wafer" />
      {bars.map(([x, w], i) => { const h = 12 + 56 * soft; return <rect key={i} x={x} y={base - h} width={Math.max(.5, w * (1 + (1 - soft) * .96))} height={h} rx={Math.min(w / 3, (1 - soft) * 8)} className="svg-resist" /> })}
      <text x="0" y={base + 68} className="svg-t">{t('矽晶圓', 'Silicon wafer')}</text>
      <text x={W} y={base + 68} textAnchor="end" className="svg-t">{t(`畫面寬 ${Math.round(Math.max(view, hp * 6))} nm`, `Width shown ${Math.round(Math.max(view, hp * 6))} nm`)}</text>
    </svg>
  </LabFrame>
}
