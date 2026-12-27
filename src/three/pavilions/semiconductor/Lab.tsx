import { useMemo } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { SOURCES, dof, grade, k1, limit, mtf } from './optics'

export default function Lab() {
  const { t, b } = useT()
  const [sid, setSid] = useLab('sid', 'euv'), src = SOURCES.find(s => s.id === sid)!
  const [na, setNa] = useLab('na', .33), [hp, setHp] = useLab('hp', 16)
  const pick = (id: string) => { const s = SOURCES.find(x => x.id === id)!; setSid(id); setNa(s.na) }
  const k = k1(hp, src.wl, na), c = mtf(hp, src.wl, na), lim = limit(src.wl, na), depth = dof(src.wl, na)
  const g = grade(k), verdict = g === 'no' ? t('這樣一次曝光印不出來：亮和暗混在一起，線條糊成一片。', 'This cannot be printed in one exposure: light and dark mix, and the lines blur into one.')
    : c < .05 ? t('用這個模型裡最普通的打光幾乎分不出亮暗；工廠要靠特殊打光和光罩技巧才印得出來。', 'With the plain lighting in this model there is almost no contrast. Fabs need special illumination and mask tricks to print it.')
    : g === 'hard' ? t('做得出來，但很勉強，工廠得用額外的技巧補救。', 'Possible but tough: the fab needs extra tricks.')
      : t('亮和暗分得很清楚，曝光一次就能印出來。', 'Light and dark are clearly separated. One exposure prints it.')
  const narrow = useNarrow()
  const W = narrow ? 320 : 560, base = narrow ? 236 : 250, H = base + 80, amp = 92, view = 8 * 2 * 16 // 固定視窗寬 256 nm，換線寬時看得到疏密變化
  const { curve, bars, n } = useMemo(() => {
    const span = Math.max(view, hp * 6), px = W / span
    const pts = Array.from({ length: 361 }, (_, i) => { const x = i * W / 360, nm = x / px; return `${x.toFixed(1)},${(130 - amp * .5 * (1 + c * Math.cos(Math.PI * nm / hp))).toFixed(1)}` })
    const n = Math.floor(span / (2 * hp)), bars = Array.from({ length: n + 1 }, (_, i) => [(i * 2 * hp + hp / 2) * px, hp * px] as const)
    return { curve: pts.join(' '), bars, n }
  }, [hp, c, W])
  const soft = Math.max(0, Math.min(1, (c - .02) / .25)) // 光阻高度隨對比下降而塌陷（示意）
  const wide = Math.round(Math.max(view, hp * 6))
  return <LabFrame title={t('線要多細才印得出來？', 'How fine a line can light print?')}
    intro={t('晶片上的電路是用光「印」上去的。換一種光、調鏡頭開口大小（數值孔徑 NA）和線的粗細，看晶圓表面還分不分得出一條一條。', 'Chip circuits are printed with light. Change the kind of light, the size of the lens opening (numerical aperture, NA) and the line width, then see whether separate lines survive at the wafer.')}
    controls={<>
      <Choice label={t('用哪一種光（光源波長）', 'Kind of light (wavelength)')} value={sid} onChange={pick} options={SOURCES.map(s => [s.id, b(s.name)])} />
      <Slider label={t('鏡頭開口大小（數值孔徑 NA）', 'Lens opening size (numerical aperture, NA)')} min={src.naMin} max={src.naMax} step={.01} value={na} onChange={setNa} show={na.toFixed(2)} />
      <Slider label={t('想印多細的線（半週距）', 'Line width to print (half pitch)')} min={6} max={200} step={1} value={hp} onChange={setHp} show={`${hp} nm`} />
    </>}
    readouts={<>
      <Readout label={t('理論極限（k₁＝0.25）', 'Theoretical limit (k₁ = 0.25)')} value={lim.toFixed(1)} unit="nm" />
      <Readout label={t('印製難度係數（k₁，越小越難）', 'Difficulty factor (k₁, lower is harder)')} value={k.toFixed(2)} alert={g === 'no'} />
      <Readout label={t('亮暗分得多清楚（成像對比）', 'How distinct light and dark are (image contrast)')} value={(c * 100).toFixed(0)} unit="%" alert={c < .05} />
      <Readout label={t('對焦容許的高低差（景深，約）', 'Focus error it can tolerate (depth of focus, approx.)')} value={depth.toFixed(0)} unit="nm" />
    </>}
    verdict={verdict}
    note={t('計算式：理論極限 = 0.25 × λ ÷ NA（λ 是光的波長）；k₁ = 半週距 × NA ÷ λ；景深 ≈ λ ÷（2 × NA²）。量產機型標示的 13 奈米、8 奈米約相當於 k₁＝0.32 左右，要留餘裕給光阻與製程變動。簡化假設：對比採非同調照明的理想鏡頭模型，光阻形狀為示意，難易分段（0.25、0.5）是本頁的粗略分法。量產常用多重曝光突破單次曝光極限。', 'Formulas: theoretical limit = 0.25 × λ ÷ NA (λ is the wavelength of the light); k₁ = half pitch × NA ÷ λ; depth of focus ≈ λ ÷ (2 × NA²). The 13 nm and 8 nm quoted for production scanners correspond to k₁ of about 0.32, leaving margin for resist and process variation. Simplifications: contrast uses an ideal lens with incoherent light, the resist shape is illustrative, and the difficulty steps (0.25 and 0.5) are rough bands used on this page. Volume production often uses multiple patterning to go beyond the single-exposure limit.')}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`晶圓表面的光強度與光阻：線寬 ${hp} 奈米，畫面內 ${n} 條線，成像對比 ${(c * 100).toFixed(0)}%`, `Light intensity and resist on the wafer: ${hp} nm lines, ${n} lines shown, image contrast ${(c * 100).toFixed(0)}%`)}>
      <text x="0" y="16" className="svg-t">{t('光打到晶圓上的強弱', 'Light intensity on the wafer')}</text>
      <line x1="0" x2={W} y1="130" y2="130" className="svg-axis" /><polygon points={`0,130 ${curve} ${W},130`} className="svg-fill" /><polyline points={curve} className="svg-line" />
      <text x="0" y={base - 76} className="svg-t">{t('顯影後留下的感光膠（光阻）', 'Resist left after development')}</text>
      <rect x="0" y={base} width={W} height="46" className="svg-wafer" />
      {bars.filter(([x]) => x < W).map(([x, w], i) => { const h = 12 + 56 * soft; return <rect key={i} x={x} y={base - h} width={Math.max(.5, Math.min(W - x, w * (1 + (1 - soft) * .96)))} height={h} rx={Math.min(w / 3, (1 - soft) * 8)} className="svg-resist" /> })}
      <text x="0" y={base + 68} className="svg-t">{t('矽晶圓', 'Silicon wafer')}</text>
      <text x={W} y={base + 68} textAnchor="end" className="svg-t">{t(`畫面寬 ${wide} nm`, `Width shown ${wide} nm`)}</text>
    </svg>
  </LabFrame>
}
