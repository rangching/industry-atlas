import { useMemo, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { AVIONICS, DENSITY, FM, USABLE, batteryMass, bestWh, diskArea, endurance, hoverPower, margin, totalMass } from './flight'

const WMAX = 3000, W = 440, H = 300, L = 40, R = 10, T = 26, B = 40 // 曲線圖版面
const sx = (wh: number) => L + (W - L - R) * wh / WMAX
const PX = 66 // 俯視圖比例尺：每公尺 66 px（8 槳、槳徑 1 m 剛好放得下）

export default function Lab() {
  const { t } = useT()
  const [base, setBase] = useState(6), [d, setD] = useState(.7), [n, setN] = useState(4), [wh, setWh] = useState(500)
  const mb = batteryMass(wh), m = totalMass(base, wh), time = endurance(base, wh, n, d), power = hoverPower(m, n, d) + AVIONICS
  const load = m / diskArea(n, d), frac = mb / m, best = bestWh(base, n, d), { gain, ratio } = margin(base, wh, n, d)
  const verdict = gain <= 0 ? t(`電池已經超過最佳點（約 ${Math.round(best)} Wh）：多帶的電大多花在抬電池本身，再加反而飛更短。`, `Past the best battery size (about ${Math.round(best)} Wh): the extra energy goes into lifting the battery itself, so adding more now shortens the flight.`)
    : ratio < .45 ? t('報酬明顯遞減：電池變大，重量也變大，需要的功率跟著暴增。想飛更久，可改用更大的槳或減輕機體。', 'Returns are shrinking fast: a bigger pack is also heavier, so the power needed climbs. A larger propeller or a lighter airframe helps more.')
      : t('電池還小，加大很划算：大部分新增能量真的變成滯空時間。', 'The pack is still small, so adding capacity pays off: most of the extra energy turns into flight time.')

  const { curve, ref, top, ticks } = useMemo(() => {
    const xs = Array.from({ length: 60 }, (_, i) => 100 + i * (WMAX - 100) / 59), ys = xs.map(x => endurance(base, x, n, d))
    const peak = Math.max(...ys), step = peak > 60 ? 30 : peak > 30 ? 15 : peak > 12 ? 5 : peak > 5 ? 2 : 1, top = Math.ceil(peak * 1.3 / step) * step
    const sy = (v: number) => H - B - (H - B - T) * v / top, p0 = hoverPower(base, n, d) + AVIONICS
    const curve = xs.map((x, i) => `${sx(x).toFixed(1)},${sy(ys[i]).toFixed(1)}`).join(' ')
    const end = Math.min(WMAX, top * p0 / (60 * USABLE)) // 參考線：假如電池沒有重量
    return { curve, top, ref: `${sx(0)},${sy(0)} ${sx(end).toFixed(1)},${sy(60 * USABLE * end / p0).toFixed(1)}`, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }
  }, [base, n, d])
  const sy = (v: number) => H - B - (H - B - T) * v / top

  // 俯視圖：槳盤半徑依槳徑、中心距依槳盤不重疊
  const rc = Math.max(d / (2 * Math.sin(Math.PI / n)) * 1.08, .36) * PX, rd = d / 2 * PX
  const rotors = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2 - Math.PI / 2; return [130 + rc * Math.cos(a), 135 + rc * Math.sin(a)] })

  return <LabFrame title={t('電池加大，就能飛更久嗎？', 'Does a bigger battery mean a longer flight?')}
    intro={t('改變機體與酬載重量、槳徑、槳數和電池容量，看懸停功率與滯空時間怎麼變。電池本身有重量，所以加大電池並不等比例地多飛。', 'Change the airframe-plus-payload weight, propeller size, rotor count and battery capacity. The battery has weight of its own, so a bigger pack does not add flight time in proportion.')}
    controls={<>
      <Slider label={t('機體＋酬載重量（不含電池）', 'Airframe and payload (no battery)')} min={2} max={20} step={.5} value={base} onChange={setBase} show={`${base.toFixed(1)} kg`} />
      <Slider label={t('槳徑', 'Propeller diameter')} min={.3} max={1} step={.02} value={d} onChange={setD} show={`${d.toFixed(2)} m`} />
      <Choice label={t('槳的數量', 'Number of rotors')} value={String(n)} onChange={s => setN(+s)} options={[['4', t('4 槳', '4 rotors')], ['6', t('6 槳', '6 rotors')], ['8', t('8 槳', '8 rotors')]]} />
      <Slider label={t('電池容量', 'Battery capacity')} min={100} max={WMAX} step={50} value={wh} onChange={setWh} show={`${wh} Wh`} />
    </>}
    readouts={<>
      <Readout label={t('滯空時間（懸停）', 'Hover endurance')} value={time.toFixed(1)} unit="min" />
      <Readout label={t('懸停總功率', 'Total hover power')} value={power.toFixed(0)} unit="W" />
      <Readout label={t('總重（含電池）', 'All-up weight')} value={m.toFixed(1)} unit="kg" />
      <Readout label={t('電池占總重', 'Battery share of weight')} value={(frac * 100).toFixed(0)} unit="%" alert={frac > .5} />
      <Readout label={t('槳盤負載', 'Disk loading')} value={load.toFixed(1)} unit="kg/m²" alert={load > 25} />
      <Readout label={t('再加 100 Wh 多飛', 'Extra time per +100 Wh')} value={(gain >= 0 ? '+' : '') + gain.toFixed(1)} unit="min" alert={gain <= 0} />
    </>}
    verdict={verdict + (load > 25 ? t('另外，槳盤負載偏高，小槳撐重機時馬達與電變容易過熱，實務上應加大槳徑。', ' Disk loading is also high; small propellers under a heavy aircraft overheat motors and speed controllers, so use larger ones.') : '')}
    note={t(`計算式（動量理論）：懸停功率 P＝(mg)^1.5／√(2ρA)／FM，A 為全部槳盤總面積，ρ＝1.225 kg/m³；滯空時間＝可用電池能量／（P＋航電）。假設：FM＝${FM}（含槳、馬達與電變效率）、能量密度 ${DENSITY} Wh/kg、可用容量 ${USABLE * 100}%、航電耗電 ${AVIONICS} W。忽略風、爬升、低溫與放電壓降，實際時間通常更短。`, `Momentum theory: hover power P = (mg)^1.5 / √(2ρA) / FM, where A is the total disk area and ρ = 1.225 kg/m³; endurance = usable battery energy / (P + avionics). Assumptions: FM = ${FM} (propeller, motor and controller combined), ${DENSITY} Wh/kg, ${USABLE * 100}% usable capacity, ${AVIONICS} W avionics. Wind, climbing, cold and voltage sag are ignored, so real flights are usually shorter.`)}>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
      <svg style={{ flex: '2 1 20rem', minWidth: 0 }} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`滯空時間對電池容量曲線，目前 ${wh} Wh 可懸停 ${time.toFixed(0)} 分鐘`, `Endurance against battery capacity: ${time.toFixed(0)} minutes at ${wh} Wh`)}>
        <text x="0" y="14" className="svg-t">{t('滯空時間（分鐘）', 'Endurance (minutes)')}</text>
        {ticks.map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} className="svg-axis" /><text x={L - 6} y={sy(v) + 5} textAnchor="end" className="svg-t">{v}</text></g>)}
        {[0, 1000, 2000, 3000].map(v => <text key={v} x={sx(v)} y={H - B + 18} textAnchor={v === WMAX ? 'end' : 'middle'} className="svg-t">{v}</text>)}
        <text x={(L + W) / 2} y={H - 4} textAnchor="middle" className="svg-t">{t('電池容量（Wh）', 'Battery capacity (Wh)')}</text>
        <polyline points={ref} fill="none" stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="6 5" />
        <polygon points={`${sx(100)},${H - B} ${curve} ${sx(WMAX)},${H - B}`} className="svg-fill" /><polyline points={curve} className="svg-line" />
        {best <= WMAX && <g><line x1={sx(best)} x2={sx(best)} y1={sy(endurance(base, best, n, d))} y2={H - B} stroke="var(--enamel)" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x={Math.min(sx(best), W - 70)} y={H - B - 8} textAnchor="middle" className="svg-t" style={{ fill: 'var(--enamel)' }}>{t('最佳點', 'Best')} {Math.round(best)}</text></g>}
        <line x1={sx(wh)} x2={sx(wh)} y1={sy(time)} y2={H - B} stroke="var(--cut)" strokeWidth="1.5" />
        <circle cx={sx(wh)} cy={sy(time)} r="6" fill="var(--cut)" stroke="var(--sheet)" strokeWidth="2" />
        <text x={Math.min(Math.max(sx(wh), L + 46), W - 56)} y={Math.max(30, sy(time) - 12)} textAnchor="middle" className="svg-t" style={{ fill: 'var(--ink)', fontWeight: 700 }}>{t(`${time.toFixed(0)} 分鐘`, `${time.toFixed(0)} min`)}</text>
        <line x1={W - 172} x2={W - 146} y1="9" y2="9" stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="6 5" />
        <text x={W - 140} y="14" className="svg-t">{t('假如電池沒重量', 'If weightless')}</text>
      </svg>
      <svg style={{ flex: '1 1 14rem', minWidth: 0, maxWidth: '20rem', margin: '0 auto' }} viewBox="0 0 260 290" role="img" aria-label={t(`${n} 槳無人機俯視圖，槳徑 ${d.toFixed(2)} 公尺`, `Top view: ${n} rotors, ${d.toFixed(2)} m propellers`)}>
        <text x="0" y="14" className="svg-t">{t('俯視圖（槳盤大小）', 'Top view (disk size)')}</text>
        {rotors.map(([x, y], i) => <line key={'a' + i} x1="130" y1="135" x2={x} y2={y} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />)}
        {rotors.map(([x, y], i) => <g key={'r' + i}><circle cx={x} cy={y} r={rd} className="svg-fill" /><circle cx={x} cy={y} r={rd} fill="none" stroke="var(--cut)" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1={x - rd * .92} y1={y} x2={x + rd * .92} y2={y} stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${i * 47 + 20} ${x} ${y})`} /><circle cx={x} cy={y} r="4.5" fill="var(--enamel)" /></g>)}
        <rect x={130 - 11} y={135 - 16} width="22" height={32} rx="7" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="2.5" />
        <rect x="124" y={135 - 2} width="12" height={Math.min(14, 4 + mb * 1.2)} rx="2" fill="var(--enamel)" />
        <path d={`M123 ${135 - 22} L130 ${135 - 32} L137 ${135 - 22} Z`} fill="var(--cut)" />
        <line x1="20" x2={20 + PX} y1="266" y2="266" stroke="var(--ink)" strokeWidth="2" /><line x1="20" x2="20" y1="261" y2="271" stroke="var(--ink)" strokeWidth="2" /><line x1={20 + PX} x2={20 + PX} y1="261" y2="271" stroke="var(--ink)" strokeWidth="2" />
        <text x={20 + PX + 8} y="271" className="svg-t">1 m</text>
        <text x="260" y="271" textAnchor="end" className="svg-t">{t('總槳盤', 'Disk area')} {diskArea(n, d).toFixed(2)} m²</text>
      </svg>
    </div>
  </LabFrame>
}
