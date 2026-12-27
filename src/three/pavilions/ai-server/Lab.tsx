import { useEffect, useRef, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { AIR, PIPES, V_MAX, airM3h, heaters, judge, velocity, waterLpm } from './cooling'

const COLD = '#2c8fbf', HOT = '#e0762a', T_IN = 35 // 進水溫度僅為舉例
const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d })

/** 一段水管：粗細只跟管徑有關，水珠數量跟流量、速度跟流速 */
function WaterPipe({ x0, x1, y, color, n, dur, width, back = false }: { x0: number; x1: number; y: number; color: string; n: number; dur: number; width: number; back?: boolean }) {
  const from = back ? x0 : x1, to = back ? x1 : x0
  return <g>
    <line x1={x0 - (x0 > 100 ? 55 : 0)} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={width} strokeOpacity=".3" />
    {Array.from({ length: n }, (_, i) => { const x = from + (to - from) * (i + .5) / n
      return <circle key={`${n}-${dur.toFixed(1)}-${i}-${x1}`} cx={still ? x : from} cy={y} r={width * .32} fill={color}>
        {!still && <animate attributeName="cx" from={from} to={to} dur={`${dur}s`} begin={`-${(i / n) * dur}s`} repeatCount="indefinite" />}</circle> })}
  </g>
}
/** 圖內字級：依實際顯示寬度回推，換算後約 12 px */
function useFontSize(w: number) {
  const ref = useRef<SVGSVGElement>(null), [fs, setFs] = useState(14)
  useEffect(() => { const ro = new ResizeObserver(([e]) => e.contentRect.width && setFs(Math.min(20, Math.max(13, 12 * w / e.contentRect.width)))); ro.observe(ref.current!); return () => ro.disconnect() }, [w])
  return { ref, font: { fontSize: fs } }
}
/** 版面：桌機左機櫃右水風；窄版上機櫃與風、下水管 */
const WIDE = { W: 560, H: 350, rack: { y: 70, w: 136, h: 230, n: 14, x: 14 }, air: { x: 180, y: 68, per: 8, dx: 46, dy: 26 }, pipe: { x0: 205, x1: 548, hot: 190, cold: 266 } }
const NARROW = { W: 320, H: 332, rack: { y: 30, w: 80, h: 118, n: 7, x: 8 }, air: { x: 108, y: 58, per: 6, dx: 34, dy: 22 }, pipe: { x0: 8, x1: 312, hot: 226, cold: 290 } }
export default function Lab() {
  const { t } = useT(), narrow = useNarrow(), L = narrow ? NARROW : WIDE, { ref, font } = useFontSize(L.W)
  const [kw, setKw] = useLab('kw', 120), [pct, setPct] = useLab('pct', 80), [dT, setDT] = useLab('dT', 10), [pid, setPid] = useLab('pid', 'dn40')
  const share = pct / 100, d = PIPES.find(p => p.id === pid)!.d
  const lpm = waterLpm(kw, share, dT), air = airM3h(kw, share), v = velocity(lpm, d), liquid = kw * share, rest = kw - liquid, j = judge(kw, share, dT, d)
  const widest = d >= PIPES[PIPES.length - 1].d
  const verdict = j === 'air' ? t(`還有約 ${fmt(rest)} kW 的熱要靠風吹走，一般靠冷氣降溫的機房會很吃力。把交給水的比例拉高。`, `About ${fmt(rest)} kW is still left to the air, which is hard for a typical air-cooled room. Give the water a larger share.`)
    : j === 'pipe' ? t(`水在管裡跑太快（約 ${fmt(v, 1)} m/s，一般設計約 ${V_MAX} m/s 以內），會更吵、更耗抽水力氣，管壁也磨得快。${widest ? '讓水多升幾度（放大進出水溫差），或分成多條管路。' : '換粗一點的管，或讓水多升幾度（放大進出水溫差）。'}`, `Water rushes through at about ${fmt(v, 1)} m/s (designs usually stay under about ${V_MAX} m/s): more noise, more pumping effort and faster pipe wear. ${widest ? 'Use a larger temperature rise or split the flow across several pipes.' : 'Use a wider pipe or a larger temperature rise.'}`)
      : t('這個組合說得過去：剩給風的熱不多，水在管裡的速度也在常見範圍內。', 'This combination works: little heat is left for the air, and the water speed is in the usual range.')
  const n = lpm > 0 ? Math.min(34, Math.max(2, Math.round(lpm / 12))) : 0, dur = Math.min(14, Math.max(1, 7 / Math.max(v, .1))), width = d * .55
  const arrows = air > 0 ? Math.min(24, Math.max(1, Math.round(air / 2500))) : 0
  const R = L.rack, bottom = R.y + R.h, yLiquid = R.y + R.h * (1 - share) // 機櫃內液冷與氣冷的分界
  const txt = (x: number, y: number, s: string, end = false) => <text x={x} y={y} textAnchor={end ? 'end' : 'start'} className="svg-t" style={font}>{s}</text>
  const P = L.pipe, A = L.air
  return <LabFrame title={t('一櫃 AI 伺服器，每分鐘要流多少水？', 'How much water does one AI rack need each minute?')}
    intro={t('機櫃吃進多少電，幾乎就放出多少熱。調整下面的設定，看水和風各要搬多少。', 'Nearly all the power a rack draws comes out as heat. Change the settings below and see how much water and air must carry it away.')}
    controls={<>
      <Slider label={t('這櫃用多少電（機櫃功率）', 'Power the rack draws')} min={10} max={200} step={5} value={kw} onChange={setKw} show={`${kw} kW`} />
      <Slider label={t('熱有幾成交給水帶走（液冷比例）', 'Share of heat carried by water (liquid share)')} min={0} max={100} step={5} value={pct} onChange={setPct} show={`${pct}%`} />
      <Slider label={t('水流過後升高幾度（進出水溫差）', 'How much the water warms (temperature rise)')} min={4} max={15} step={1} value={dT} onChange={setDT} show={`${dT} °C`} />
      <Choice label={t('水管多粗（內徑，約）', 'Pipe width (bore, approx.)')} value={pid} onChange={setPid} options={PIPES.map(p => [p.id, t(`約 ${p.d} mm（DN${p.d}）`, `About ${p.d} mm (DN${p.d})`)])} />
    </>}
    readouts={<>
      <Readout label={t('每分鐘要流多少水（冷卻水流量）', 'Water needed each minute (flow)')} value={fmt(lpm)} unit="L/min" />
      <Readout label={t('剩下的熱要吹多少風（風量）', 'Air needed for the rest of the heat')} value={fmt(air)} unit="m³/h" alert={j === 'air'} />
      <Readout label={t('水在管裡跑多快（流速）', 'Water speed in the pipe')} value={fmt(v, 1)} unit="m/s" alert={v > V_MAX} />
      <Readout label={t('和幾台 2 kW 電暖器一樣熱', 'Same heat as this many 2 kW room heaters')} value={fmt(heaters(kw))} unit={t('台', 'heaters')} />
    </>}
    verdict={verdict}
    note={t(`計算式：熱量 Q = 質量流率 × 比熱 × 溫差。水的比熱取 4186 J/(kg·K)、密度 997 kg/m³；空氣密度 1.2 kg/m³、比熱 1005 J/(kg·K)，進出風溫差固定 ${AIR.dT} K（溫差 1 K 就是 1 °C）。以純水估算；機櫃端常用的 PG25 冷卻液（水加 25% 丙二醇）在相同條件下流量約多 5%。管徑以公稱尺寸近似內徑，流速上限約 ${V_MAX} m/s 與進水 ${T_IN} °C 都是舉例用的一般值，實際以設備規格為準。`, `Formula: heat Q = mass flow × specific heat × temperature rise. Water: 4186 J/(kg·K) and 997 kg/m³. Air: 1.2 kg/m³ and 1005 J/(kg·K) with a fixed ${AIR.dT} K rise (a 1 K difference equals 1 °C). Estimated with pure water; PG25 coolant (25% propylene glycol), common on the rack side, needs about 5% more flow. Pipe bore is approximated by nominal size. The speed limit of about ${V_MAX} m/s and the ${T_IN} °C inlet are typical example values; equipment specifications govern real designs.`)}>
    <svg ref={ref} viewBox={`0 0 ${L.W} ${L.H}`} role="img" aria-label={t(`${kw} kW 機櫃，液冷 ${fmt(liquid)} kW、氣冷 ${fmt(rest)} kW，水流量每分鐘 ${fmt(lpm)} 公升，風量每小時 ${fmt(air)} 立方公尺`, `${kw} kW rack, ${fmt(liquid)} kW to water and ${fmt(rest)} kW to air, ${fmt(lpm)} liters of water per minute, ${fmt(air)} cubic meters of air per hour`)}>
      {txt(R.x, narrow ? 18 : 22, t(`機櫃 ${kw} kW`, `Rack ${kw} kW`))}
      {/* 機櫃：上段是交給風的熱，下段是交給水的熱 */}
      <rect x={R.x} y={R.y} width={R.w} height={Math.max(0, yLiquid - R.y)} className="svg-fill" />
      <rect x={R.x} y={yLiquid} width={R.w} height={Math.max(0, bottom - yLiquid)} fill={COLD} opacity=".22" />
      {Array.from({ length: R.n }, (_, i) => <rect key={i} x={R.x + 12} y={R.y + 6 + i * 16} width={R.w - 24} height="11" rx="2" className="svg-wafer" />)}
      <rect x={R.x} y={R.y} width={R.w} height={R.h} fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="3" />
      {share < 1 && share > 0 && <line x1={R.x - 6} x2={R.x + R.w + 8} y1={yLiquid} y2={yLiquid} className="svg-line" strokeDasharray="6 4" />}
      {txt(R.x, bottom + 22, t(`液冷 ${fmt(liquid)} kW`, `Water ${fmt(liquid)} kW`))}
      {txt(R.x, bottom + 42, t(`氣冷 ${fmt(rest)} kW`, `Air ${fmt(rest)} kW`))}
      {/* 風：每個箭頭約 2,500 m³/h */}
      {Array.from({ length: arrows }, (_, i) => { const x = A.x + (i % A.per) * A.dx, y = A.y + Math.floor(i / A.per) * A.dy
        return <path key={i} d={`M${x} ${y}h${narrow ? 20 : 28}m-9 -7l10 7l-10 7`} fill="none" stroke={HOT} strokeWidth="3" strokeLinecap="round" /> })}
      {txt(A.x, narrow ? 40 : 44, arrows ? t(`熱風 ${fmt(air)} m³/h`, `Warm air ${fmt(air)} m³/h`) : t('不需要靠風帶熱', 'No air needed'))}
      {arrows > 0 && txt(narrow ? A.x : L.W - 12, narrow ? A.y + 4 * A.dy + 10 : 22, t('一個箭頭約 2,500 m³/h', 'One arrow ≈ 2,500 m³/h of air'), !narrow)}
      {txt(narrow ? P.x1 : 548, narrow ? P.hot - 20 : 168, t(`出水約 ${T_IN + dT} °C →`, `Water out: about ${T_IN + dT} °C →`), true)}
      <WaterPipe x0={P.x0} x1={P.x1} y={P.hot} color={HOT} n={n} dur={dur} width={width} back />
      <WaterPipe x0={P.x0} x1={P.x1} y={P.cold} color={COLD} n={n} dur={dur} width={width} />
      {txt(narrow ? P.x1 : 548, narrow ? P.cold + 36 : 308, t(`← 進水約 ${T_IN} °C`, `← Water in: about ${T_IN} °C`), true)}
      {txt(narrow ? P.x0 : 180, P.hot + (narrow ? 30 : 34), t(`水每分鐘 ${fmt(lpm)} 公升`, `${fmt(lpm)} L of water per minute`))}
      {txt(narrow ? P.x0 : 180, P.hot + (narrow ? 46 : 54), t(`約 ${fmt(lpm / 20, 1)} 桶 20 公升的水`, `about ${fmt(lpm / 20, 1)} jugs of 20 L`))}
    </svg>
  </LabFrame>
}
