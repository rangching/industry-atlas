import { useMemo } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { AVIONICS, DENSITY, FM, USABLE, batteryMass, bestWh, diskArea, endurance, hoverPower, margin, totalMass } from './flight'

const WMAX = 3000, R = 10, T = 26, B = 40 // 曲線圖版面
const WIDE = { W: 440, H: 300, L: 40 }, SLIM = { W: 310, H: 220, L: 32 } // 手機：1 單位約 1 px，字才不會縮小
const PX = 66 // 俯視圖比例尺：每公尺 66 px（8 槳、槳徑 1 m 剛好放得下）

export default function Lab() {
  const { t, lang } = useT(), slim = useNarrow(), { W, H, L } = slim ? SLIM : WIDE
  const sx = (wh: number) => L + (W - L - R) * wh / WMAX
  const [base, setBase] = useLab('base', 6), [d, setD] = useLab('d', .7), [n, setN] = useLab('n', 4), [wh, setWh] = useLab('wh', 500)
  const mb = batteryMass(wh), m = totalMass(base, wh), time = endurance(base, wh, n, d), power = hoverPower(m, n, d) + AVIONICS
  const load = m / diskArea(n, d), frac = mb / m, best = bestWh(base, n, d), { gain, ratio } = margin(base, wh, n, d)
  // 模型沒檢查馬達與槳推不推得動：每平方公尺槳盤扛超過 40 kg，或電池重到機體的 2 倍，就提醒實際可能飛不起來
  const unsure = load > 40 || mb >= 2 * base
  const verdict = (gain <= 0 ? t(`電池大過頭了（超過約 ${Math.round(best)} Wh）：多帶的電大多花在抬電池自己身上，再加反而飛得更短。`, `The battery is too big (past about ${Math.round(best)} Wh): the extra energy mostly goes into lifting the battery, so adding more now shortens the flight.`)
    : ratio < .45 ? t('加電池的好處愈來愈小：電池愈大就愈重，停在空中要花的電也跟著增加。想飛更久，可以改用更大的螺旋槳，或讓飛機變輕。', 'Each added battery block helps less: a bigger pack is heavier, so hovering takes more power. To fly longer, use bigger propellers or a lighter drone.')
      : t('電池還算小，多裝一點很划算：多出來的電大部分真的變成飛行時間。', 'The battery is still small, so adding more pays off: most of the extra energy becomes flight time.'))
    + (load > 25 ? t(' 另外，每個螺旋槳都扛得很重，馬達和控制電路容易過熱，應該換大一點的槳。', ' Each propeller is also carrying a heavy load, so motors and electronics may overheat. Larger propellers would help.') : '')
    + (unsure ? t(' 而且重到這個程度，實際上可能根本飛不起來，上面的分鐘數只是紙上算出來的。', ' At this weight the drone may not be able to take off at all. The minutes shown are only a paper estimate.') : '')

  const { curve, ref, top, ticks } = useMemo(() => {
    const xs = Array.from({ length: 60 }, (_, i) => 100 + i * (WMAX - 100) / 59), ys = xs.map(x => endurance(base, x, n, d))
    const peak = Math.max(...ys), step = peak > 60 ? 30 : peak > 30 ? 15 : peak > 12 ? 5 : peak > 5 ? 2 : 1, top = Math.ceil(peak * 1.3 / step) * step
    const sy = (v: number) => H - B - (H - B - T) * v / top, p0 = hoverPower(base, n, d) + AVIONICS
    const curve = xs.map((x, i) => `${sx(x).toFixed(1)},${sy(ys[i]).toFixed(1)}`).join(' ')
    const end = Math.min(WMAX, top * p0 / (60 * USABLE)) // 參考線：假如電池沒有重量
    return { curve, top, ref: `${sx(0)},${sy(0)} ${sx(end).toFixed(1)},${sy(60 * USABLE * end / p0).toFixed(1)}`, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }
  }, [base, n, d, slim])
  const sy = (v: number) => H - B - (H - B - T) * v / top

  // 俯視圖：槳盤半徑依槳徑、中心距依槳盤不重疊
  const rc = Math.max(d / (2 * Math.sin(Math.PI / n)) * 1.08, .36) * PX, rd = d / 2 * PX
  const rotors = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2 - Math.PI / 2; return [130 + rc * Math.cos(a), 135 + rc * Math.sin(a)] })

  const ticksX = [0, 1000, 2000, 3000]
  return <LabFrame title={t('電池加大，就能飛更久嗎？', 'Does a bigger battery mean a longer flight?')}
    intro={t('改變飛機重量、螺旋槳大小、螺旋槳數量和電池，看停在空中要多少電力、能撐幾分鐘。', 'Change the drone’s weight, propeller size, number of propellers and battery, then see how much power hovering takes and how many minutes it lasts.')}
    controls={<>
      <Slider label={t('飛機加貨物多重（不含電池）', 'Drone and cargo weight (no battery)')} min={2} max={20} step={.5} value={base} onChange={setBase} show={`${base.toFixed(1)} kg`} />
      <Slider label={t('螺旋槳多大（槳徑 D）', 'Propeller size (diameter D)')} min={.3} max={1} step={.02} value={d} onChange={setD} show={`${d.toFixed(2)} m`} />
      <Choice label={t('螺旋槳幾個', 'Number of propellers')} value={String(n)} onChange={s => setN(+s)} options={[['4', t('4 個', '4')], ['6', t('6 個', '6')], ['8', t('8 個', '8')]]} />
      <Slider label={t('電池裝多少電（電池容量）', 'Energy in the battery (capacity)')} min={100} max={WMAX} step={50} value={wh} onChange={setWh} show={`${wh} Wh`} />
    </>}
    readouts={<>
      <Readout label={t('停在空中能飛多久（滯空時間）', 'How long it can hover (endurance)')} value={time.toFixed(1)} unit={t('分鐘', 'min')} alert={unsure} />
      <Readout label={t('停著不動要多少電力（懸停功率）', 'Power needed to hover')} value={power.toFixed(0)} unit="W" />
      <Readout label={t('起飛總重（含電池）', 'Take-off weight (with battery)')} value={m.toFixed(1)} unit="kg" />
      <Readout label={t('電池占總重', 'Battery share of weight')} value={(frac * 100).toFixed(0)} unit="%" alert={frac > .5} />
      <Readout label={t('螺旋槳圓面每平方公尺扛多重（槳盤負載）', 'Weight per m² of spinning propeller area (disk loading)')} value={load.toFixed(1)} unit="kg/m²" alert={load > 25} />
      <Readout label={t('再多裝 100 Wh 可多飛', 'Extra time from 100 Wh more')} value={(gain >= 0 ? '+' : '') + gain.toFixed(1)} unit={t('分鐘', 'min')} alert={gain <= 0} after />
    </>}
    verdict={verdict}
    note={t(`計算式（動量理論）：懸停功率 P＝(mg)^1.5／√(2ρA)／FM，A 為全部槳盤總面積，ρ＝1.225 kg/m³；滯空時間＝可用電池能量／（P＋航電）。假設：FM＝${FM}（含槳、馬達與電變效率）、能量密度 ${DENSITY} Wh/kg、可用容量 ${USABLE * 100}%、航電耗電 ${AVIONICS} W。忽略風、爬升、低溫與放電壓降，實際時間通常更短。本模型沒有檢查馬達與槳的最大拉力，也沒有把換大槳、加槳數所增加的重量算進去，FM 固定不變；槳盤負載很高或電池遠重於機體時，實際上可能根本飛不起來。`, `Momentum theory: hover power P = (mg)^1.5 / √(2ρA) / FM, where A is the total disk area and ρ = 1.225 kg/m³; endurance = usable battery energy / (P + avionics). Assumptions: FM = ${FM} (propeller, motor and controller combined), ${DENSITY} Wh/kg, ${USABLE * 100}% usable capacity, ${AVIONICS} W avionics. Wind, climbing, cold and voltage sag are ignored, so real flights are usually shorter. The model does not check maximum motor and propeller thrust, ignores the extra weight of larger or additional rotors, and keeps FM fixed; with very high disk loading or a battery far heavier than the airframe, the aircraft may not be able to take off at all.`)}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: slim ? 8 : '1rem', alignItems: 'center' }}>
      <svg style={{ width: '100%' }} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`滯空時間對電池容量曲線，目前 ${wh} Wh 可懸停 ${time.toFixed(0)} 分鐘`, `Endurance against battery capacity: ${time.toFixed(0)} minutes at ${wh} Wh`)}>
        <text x="0" y="14" className="svg-t">{t('滯空時間（分鐘）', 'Endurance (minutes)')}</text>
        {ticks.map(v => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} className="svg-axis" /><text x={L - 6} y={sy(v) + 5} textAnchor="end" className="svg-t">{v}</text></g>)}
        {ticksX.map(v => <text key={v} x={sx(v)} y={H - B + 18} textAnchor={v === WMAX ? 'end' : 'middle'} className="svg-t">{v}</text>)}
        <text x={(L + W) / 2} y={H - 4} textAnchor="middle" className="svg-t">{t('電池容量（Wh）', 'Battery capacity (Wh)')}</text>
        <polyline points={ref} fill="none" stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="6 5" />
        <polygon points={`${sx(100)},${H - B} ${curve} ${sx(WMAX)},${H - B}`} className="svg-fill" /><polyline points={curve} className="svg-line" />
        {best <= WMAX && <g className="after"><line x1={sx(best)} x2={sx(best)} y1={sy(endurance(base, best, n, d))} y2={H - B} stroke="var(--enamel)" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x={Math.min(sx(best), W - (lang === 'zh' ? 62 : 90))} y={H - B - 8} textAnchor="middle" className="svg-t" style={{ fill: 'var(--enamel)' }}>{t(`紙上最佳 ${Math.round(best)}`, `Best on paper: ${Math.round(best)} Wh`)}</text></g>}
        <line x1={sx(wh)} x2={sx(wh)} y1={sy(time)} y2={H - B} stroke="var(--cut)" strokeWidth="1.5" />
        <circle cx={sx(wh)} cy={sy(time)} r="6" fill="var(--cut)" stroke="var(--sheet)" strokeWidth="2" />
        <text x={Math.min(Math.max(sx(wh), L + (unsure ? 82 : 46)), W - (unsure ? 82 : 56))} y={Math.max(30, sy(time) - 12)} textAnchor="middle" className="svg-t" style={{ fill: unsure ? 'var(--cut)' : 'var(--ink)', fontWeight: 700, paintOrder: 'stroke', stroke: 'var(--sheet)', strokeWidth: 4 }}>{t(`${time.toFixed(0)} 分鐘`, `${time.toFixed(0)} min`)}{unsure && t('（可能飛不起來）', ' (may not fly)')}</text>
        <line x1={W - 172} x2={W - 146} y1="9" y2="9" stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="6 5" />
        <text x={W - 140} y="14" className="svg-t">{t('假如電池沒重量', 'Weightless battery')}</text>
      </svg>
      {/* 俯視圖：左圖右字，圖整組縮一半 */}
      <svg style={{ width: '100%', maxWidth: '24rem' }} viewBox="0 0 310 134" role="img" aria-label={t(`${n} 個螺旋槳的無人機俯視圖，槳徑 ${d.toFixed(2)} 公尺`, `Top view: ${n} propellers, each ${d.toFixed(2)} m across`)}>
        <g transform="translate(67 67) scale(.5) translate(-130 -135)">
          {rotors.map(([x, y], i) => <line key={'a' + i} x1="130" y1="135" x2={x} y2={y} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />)}
          {rotors.map(([x, y], i) => <g key={'r' + i}><circle cx={x} cy={y} r={rd} className="svg-fill" /><circle cx={x} cy={y} r={rd} fill="none" stroke="var(--cut)" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1={x - rd * .92} y1={y} x2={x + rd * .92} y2={y} stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${i * 47 + 20} ${x} ${y})`} /><circle cx={x} cy={y} r="4.5" fill="var(--enamel)" /></g>)}
          <rect x={130 - 11} y={135 - 16} width="22" height={32} rx="7" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="2.5" />
          <rect x="124" y={135 - 2} width="12" height={Math.min(14, 4 + mb * 1.2)} rx="2" fill="var(--enamel)" />
          <path d={`M123 ${135 - 22} L130 ${135 - 32} L137 ${135 - 22} Z`} fill="var(--cut)" />
        </g>
        <text x="146" y="28" className="svg-t" style={{ fontWeight: 700 }}>{t('從上面看', 'Seen from above')}</text>
        <text x="146" y="56" className="svg-t">{t('紅色虛線：槳轉過的圓', 'Dashed: swept circles')}</text>
        <text x="146" y="80" className="svg-t">{t('圓面合計', 'Total area')} {diskArea(n, d).toFixed(2)} m²</text>
        <line x1="146" x2={146 + PX / 2} y1="108" y2="108" stroke="var(--ink)" strokeWidth="2" /><line x1="146" x2="146" y1="103" y2="113" stroke="var(--ink)" strokeWidth="2" /><line x1={146 + PX / 2} x2={146 + PX / 2} y1="103" y2="113" stroke="var(--ink)" strokeWidth="2" />
        <text x={146 + PX / 2 + 8} y="113" className="svg-t">1 m</text>
      </svg>
    </div>
  </LabFrame>
}
