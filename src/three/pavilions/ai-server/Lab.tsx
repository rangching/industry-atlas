import { useEffect, useRef, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { AIR, PIPES, V_MAX, airM3h, heaters, judge, velocity, waterLpm } from './cooling'

const COLD = '#2c8fbf', HOT = '#e0762a', T_IN = 35 // 進水溫度僅為舉例
const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d })

/** 一段水管：粗細只跟管徑有關，水珠數量跟流量、速度跟流速 */
function WaterPipe({ y, color, n, dur, width, back = false }: { y: number; color: string; n: number; dur: number; width: number; back?: boolean }) {
  const x0 = 205, x1 = 548, from = back ? x0 : x1, to = back ? x1 : x0
  return <g>
    <line x1={x0 - 55} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={width} strokeOpacity=".3" />
    {Array.from({ length: n }, (_, i) => { const x = from + (to - from) * (i + .5) / n
      return <circle key={`${n}-${dur.toFixed(1)}-${i}`} cx={still ? x : from} cy={y} r={width * .32} fill={color}>
        {!still && <animate attributeName="cx" from={from} to={to} dur={`${dur}s`} begin={`-${(i / n) * dur}s`} repeatCount="indefinite" />}</circle> })}
  </g>
}
/** 圖內字級：依實際顯示寬度回推，手機也讀得到 */
function useFontSize() {
  const ref = useRef<SVGSVGElement>(null), [fs, setFs] = useState(14)
  useEffect(() => { const ro = new ResizeObserver(([e]) => e.contentRect.width && setFs(Math.min(20, Math.max(13, 12 * 560 / e.contentRect.width)))); ro.observe(ref.current!); return () => ro.disconnect() }, [])
  return { ref, font: { fontSize: fs } }
}
export default function Lab() {
  const { t } = useT(), { ref, font } = useFontSize()
  const [kw, setKw] = useState(120), [pct, setPct] = useState(80), [dT, setDT] = useState(10), [pid, setPid] = useState('dn40')
  const share = pct / 100, d = PIPES.find(p => p.id === pid)!.d
  const lpm = waterLpm(kw, share, dT), air = airM3h(kw, share), v = velocity(lpm, d), liquid = kw * share, rest = kw - liquid, j = judge(kw, share, dT, d)
  const verdict = j === 'air' ? t(`還有約 ${fmt(rest)} kW 的熱要靠風帶走，一般氣冷機房會很吃力。把液冷比例拉高。`, `About ${fmt(rest)} kW is still left to the air, which is hard for a typical air-cooled room. Raise the liquid share.`)
    : j === 'pipe' ? t(`水流約 ${fmt(v, 1)} m/s，偏快（一般設計約 ${V_MAX} m/s 以內），噪音、壓損和沖蝕都會增加。換粗一點的管，或放大進出水溫差。`, `Water moves at about ${fmt(v, 1)} m/s, which is fast (designs usually stay under about ${V_MAX} m/s). Noise, pressure loss and erosion rise. Use a wider pipe or a larger temperature rise.`)
      : t('這個組合說得過去：剩給風的熱不多，水管裡的流速也在常見範圍內。', 'This combination works: little heat is left for the air, and the water speed is in the usual range.')
  const n = lpm > 0 ? Math.min(34, Math.max(2, Math.round(lpm / 12))) : 0, dur = Math.min(14, Math.max(1, 7 / Math.max(v, .1))), width = d * .55
  const arrows = air > 0 ? Math.min(24, Math.max(1, Math.round(air / 2500))) : 0
  const yLiquid = 70 + 230 * (1 - share) // 機櫃內液冷與氣冷的分界
  return <LabFrame title={t('一櫃 AI 伺服器，每分鐘要流多少水？', 'How much water does one AI rack need each minute?')}
    intro={t('機櫃吃進多少電，幾乎就放出多少熱。調整功率、液冷比例和水溫差，看水和風各要搬多少。', 'Nearly all the power a rack draws comes out as heat. Change the power, the liquid share and the water temperature rise to see how much water and air must carry it away.')}
    controls={<>
      <Slider label={t('機櫃功率', 'Rack power')} min={10} max={200} step={5} value={kw} onChange={setKw} show={`${kw} kW`} />
      <Slider label={t('液冷帶走的比例', 'Share removed by liquid')} min={0} max={100} step={5} value={pct} onChange={setPct} show={`${pct}%`} />
      <Slider label={t('進出水溫差', 'Water temperature rise')} min={4} max={15} step={1} value={dT} onChange={setDT} show={`${dT} K`} />
      <Choice label={t('水管內徑（約）', 'Pipe bore (approx.)')} value={pid} onChange={setPid} options={PIPES.map(p => [p.id, t(`DN${p.d}（約 ${p.d} mm）`, `DN${p.d} (about ${p.d} mm)`)])} />
    </>}
    readouts={<>
      <Readout label={t('冷卻水流量', 'Water flow')} value={fmt(lpm)} unit="L/min" />
      <Readout label={t('剩餘熱所需風量', 'Air needed for the rest')} value={fmt(air)} unit="m³/h" alert={j === 'air'} />
      <Readout label={t('管內流速', 'Speed in the pipe')} value={fmt(v, 1)} unit="m/s" alert={v > V_MAX} />
      <Readout label={t('發熱量相當於', 'Heat equals about')} value={fmt(heaters(kw))} unit={t('台 2 kW 電暖器', '2 kW heaters')} />
    </>}
    verdict={verdict}
    note={t(`計算式：熱量 Q = 質量流率 × 比熱 × 溫差。水的比熱取 4186 J/(kg·K)、密度 997 kg/m³；空氣密度 1.2 kg/m³、比熱 1005 J/(kg·K)，進出風溫差固定 ${AIR.dT} K。管徑以公稱尺寸近似內徑，流速上限約 ${V_MAX} m/s 與進水 ${T_IN} °C 都是舉例用的一般值，實際以設備規格為準。`, `Formula: heat Q = mass flow × specific heat × temperature rise. Water: 4186 J/(kg·K) and 997 kg/m³. Air: 1.2 kg/m³ and 1005 J/(kg·K) with a fixed ${AIR.dT} K rise. Pipe bore is approximated by nominal size. The speed limit of about ${V_MAX} m/s and the ${T_IN} °C inlet are typical example values; equipment specifications govern real designs.`)}>
    <svg ref={ref} viewBox="0 0 560 350" role="img" aria-label={t(`${kw} kW 機櫃，液冷 ${fmt(liquid)} kW，水流量每分鐘 ${fmt(lpm)} 公升，風量每小時 ${fmt(air)} 立方公尺`, `${kw} kW rack, ${fmt(liquid)} kW to liquid, ${fmt(lpm)} litres of water per minute, ${fmt(air)} cubic metres of air per hour`)}>
      <text x="14" y="22" className="svg-t" style={font}>{t(`機櫃 ${kw} kW`, `Rack ${kw} kW`)}</text>
      {/* 機櫃：上段是交給風的熱，下段是交給水的熱 */}
      <rect x="14" y="70" width="136" height={Math.max(0, yLiquid - 70)} className="svg-fill" />
      <rect x="14" y={yLiquid} width="136" height={Math.max(0, 300 - yLiquid)} fill={COLD} opacity=".22" />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x="26" y={76 + i * 16} width="112" height="11" rx="2" className="svg-wafer" />)}
      <rect x="14" y="70" width="136" height="230" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="3" />
      {share < 1 && share > 0 && <line x1="8" x2="158" y1={yLiquid} y2={yLiquid} className="svg-line" strokeDasharray="6 4" />}
      <text x="14" y="322" className="svg-t" style={font}>{t(`液冷 ${fmt(liquid)} kW`, `Liquid ${fmt(liquid)} kW`)}</text>
      <text x="14" y="344" className="svg-t" style={font}>{t(`氣冷 ${fmt(rest)} kW`, `Air ${fmt(rest)} kW`)}</text>
      {/* 風：每個箭頭約 2,500 m³/h */}
      {Array.from({ length: arrows }, (_, i) => { const x = 180 + (i % 8) * 46, y = 68 + Math.floor(i / 8) * 26
        return <path key={i} d={`M${x} ${y}h28m-9 -7l10 7l-10 7`} fill="none" stroke={HOT} strokeWidth="3" strokeLinecap="round" /> })}
      <text x="180" y="44" className="svg-t" style={font}>{arrows ? t(`熱風 ${fmt(air)} m³/h`, `Warm air ${fmt(air)} m³/h`) : t('不需要靠風帶熱', 'No air needed')}</text>
      {arrows > 0 && <text x="548" y="22" textAnchor="end" className="svg-t" style={font}>{t('一個箭頭約 2,500', 'one arrow ≈ 2,500')}</text>}
      <text x="548" y="168" textAnchor="end" className="svg-t" style={font}>{t(`出水約 ${T_IN + dT} °C →`, `Out about ${T_IN + dT} °C →`)}</text>
      <WaterPipe y={190} color={HOT} n={n} dur={dur} width={width} back />
      <WaterPipe y={266} color={COLD} n={n} dur={dur} width={width} />
      <text x="548" y="308" textAnchor="end" className="svg-t" style={font}>{t(`← 進水約 ${T_IN} °C`, `← In about ${T_IN} °C`)}</text>
      <text x="180" y="224" className="svg-t" style={font}>{t(`水每分鐘 ${fmt(lpm)} 公升`, `${fmt(lpm)} L of water per minute`)}</text>
      <text x="180" y="244" className="svg-t" style={font}>{t(`約 ${fmt(lpm / 20, 1)} 桶 20 公升的水`, `about ${fmt(lpm / 20, 1)} jugs of 20 L`)}</text>
    </svg>
  </LabFrame>
}
