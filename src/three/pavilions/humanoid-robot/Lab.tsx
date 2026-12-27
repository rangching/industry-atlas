import { useT } from '../../../store'
import { LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { degPerSec, holdTorque, maxPayload, minRatio, outputRpm, outputTorque, safety } from './joint'

const N_MAX = 160
const fix = (n: number) => n.toFixed(n > 0 && n < 1 ? 2 : n < 10 ? 1 : 0)

export default function Lab() {
  const { t } = useT(), narrow = useNarrow() // 手機：圖改窄版（1 單位約 1 px），字才夠大
  const [motor, setMotor] = useLab('motor', 1.2), [rpm, setRpm] = useLab('rpm', 3000), [ratio, setRatio] = useLab('ratio', 50), [eff, setEff] = useLab('eff', 75)
  const [len, setLen] = useLab('len', .55), [load, setLoad] = useLab('load', 5), [arm, setArm] = useLab('arm', 2.5)
  const e = eff / 100, out = outputTorque(motor, ratio, e), need = holdTorque(load, len, arm), k = safety(out, need)
  const w = outputRpm(rpm, ratio), dps = degPerSec(w), spare = out - need, nMin = minRatio(need, motor, e)
  const ok = out >= need, tight = ok && k !== null && k < 1.5
  const fixIt = nMin > N_MAX ? t(`就算倍數拉到 ${N_MAX} 也不夠，要換力氣更大的馬達，或拿輕一點。`, `Even ${N_MAX}:1 is not enough. Use a stronger motor or a lighter load.`)
    : t(`減速機倍數至少要調到 ${Math.ceil(nMin)}，或換力氣更大的馬達、拿輕一點。`, `Raise the gear ratio to at least ${Math.ceil(nMin)}, use a stronger motor, or lift less.`)
  const verdict = !ok ? t(`撐不住：力氣少了 ${fix(-spare)} N·m，手臂會往下掉。`, `It cannot hold the load: ${fix(-spare)} N·m short, so the arm sags. `) + fixIt
    : tight ? t('撐得住，但多出來的力氣不到一半。手臂一揮動、加速或撞到東西，力氣很快就不夠。', 'It holds, but with less than half again to spare. Swinging, speeding up or a bump would quickly be too much.')
      : dps < 90 ? t('力氣很夠，但關節轉得慢。可以把減速機倍數調低，或讓馬達轉快一點。', 'Plenty of force, but the joint is slow. Lower the gear ratio or use a faster motor.')
        : k === null || k > 5 ? t('力氣遠遠超過需要。實際設計還要確認減速機本身受不受得了，通常可以換更小的馬達，或把倍數調低。', 'Far more force than needed. A real design must check that the reducer can take it, and could use a smaller motor or a lower ratio.')
          : t('力氣有充足餘裕，轉得也夠快，這個組合適合做手臂關節。', 'Enough force to spare and a useful speed: a sensible combination for an arm joint.')

  /* ---------- 圖：手臂、力氣長條、減速比曲線，由上到下 ---------- */
  const J = { x: 56, y: 92 }, droop = ok ? 0 : Math.min(34, 8 + (1 - out / Math.max(need, 1e-9)) * 30)
  const armPx = narrow ? 70 + len * 190 : 130 + len * 280, rad = Math.min(droop * Math.PI / 180, Math.asin((narrow ? 28 : 52) / armPx)), end = { x: J.x + armPx * Math.cos(rad), y: J.y + armPx * Math.sin(rad) }
  const block = load > 0 ? (18 + Math.sqrt(load / 20) * 34) * (narrow ? .8 : 1) : 0
  const scale = Math.max(out, need, 1), bar = (v: number) => Math.max(1, v / scale * 140)
  const gx = narrow ? 34 : 56, gw = narrow ? 234 : 460, W = narrow ? 310 : gw + 120, gy = narrow ? 48 : 262, gh = narrow ? 70 : 112, top = Math.max(outputTorque(motor, N_MAX, e), need * 1.15, 1), sMax = degPerSec(outputRpm(rpm, 10))
  const X = (n: number) => gx + (n - 1) / (N_MAX - 1) * gw, Y = (v: number) => gy + gh - Math.min(1, v / top) * gh
  const tq = `${X(1)},${Y(outputTorque(motor, 1, e))} ${X(N_MAX)},${Y(outputTorque(motor, N_MAX, e))}`
  const sp = Array.from({ length: 76 }, (_, i) => { const n = 10 + i * 2; return `${X(n).toFixed(1)},${(gy + gh - degPerSec(outputRpm(rpm, n)) / sMax * gh).toFixed(1)}` }).join(' ')
  const ink = { fill: 'var(--ink)' }, mid = { textAnchor: 'middle' as const }

  return <LabFrame title={t('齒輪倍數調大，關節會怎樣？', 'What happens when the gear ratio goes up?')}
    intro={t('機器人的關節是一顆小馬達接上一組齒輪（減速機）。調整齒輪倍數和手上的重量，看伸直的手臂撐不撐得住、轉得多快。', 'A robot joint is a small motor driving a set of gears, called a reducer. Change the gear ratio and the weight in the hand to see whether an outstretched arm holds and how fast it turns.')}
    controls={<>
      <Slider label={t('減速機的倍數（減速比 N）', 'Gear ratio of the reducer (N)')} min={1} max={N_MAX} step={1} value={ratio} onChange={setRatio} show={`${ratio} : 1`} />
      <Slider label={t('小馬達的力氣（馬達扭力）', 'Turning force of the motor (torque)')} min={.1} max={4} step={.1} value={motor} onChange={setMotor} show={`${motor.toFixed(1)} N·m`} />
      <Slider label={t('小馬達轉多快（每分鐘轉數）', 'Motor speed (turns per minute)')} min={500} max={6000} step={100} value={rpm} onChange={setRpm} show={`${rpm} rpm`} />
      <Slider label={t('力氣傳過齒輪剩幾成（效率 η）', 'Share that gets through the gears (efficiency η)')} min={40} max={95} step={1} value={eff} onChange={setEff} show={`${eff}%`} />
      <Slider label={t('手臂多長', 'Arm length')} min={.2} max={.8} step={.01} value={len} onChange={setLen} show={`${len.toFixed(2)} m`} />
      <Slider label={t('手上拿多重', 'Weight in the hand')} min={0} max={20} step={.5} value={load} onChange={setLoad} show={`${load} kg`} />
      <Slider label={t('手臂自己多重', 'Weight of the arm')} min={0} max={6} step={.1} value={arm} onChange={setArm} show={`${arm.toFixed(1)} kg`} />
    </>}
    readouts={<>
      <Readout label={t('關節使得出的力氣（輸出扭力）', 'Turning force at the joint (output torque)')} value={fix(out)} unit="N·m" />
      <Readout label={t('關節轉多快（每分鐘轉數）', 'How fast the joint turns')} value={fix(w)} unit={t(`rpm（${Math.round(dps)}°/s）`, `rpm (${Math.round(dps)}°/s)`)} />
      <Readout label={t('撐住需要的力氣（所需扭力）', 'Turning force needed to hold')} value={fix(need)} unit="N·m" />
      <Readout label={t('多出或不夠的力氣（扭力餘裕）', 'Force to spare or short (torque margin)')} value={(spare >= 0 ? '+' : '−') + fix(Math.abs(spare))} unit={k === null ? 'N·m' : t(`N·m（${k > 99 ? '>99' : k.toFixed(1)}×）`, `N·m (${k > 99 ? '>99' : k.toFixed(1)}×)`)} alert={!ok} />
    </>}
    verdict={verdict}
    note={t('計算式：輸出扭力 = 馬達扭力 × 減速比 × 效率；輸出轉速 = 馬達轉速 ÷ 減速比；所需扭力 = g × 臂長 ×（負重＋手臂自重 ÷ 2），g = 9.81 m/s²。只算手臂水平靜止，手臂自重視為集中在中點；未計加速度、碰撞、馬達發熱與扭力—轉速曲線，也未檢查減速機的額定扭力。效率實際會隨轉速與負載改變。', 'Formulas: output torque = motor torque × ratio × efficiency; output speed = motor speed ÷ ratio; needed torque = g × arm length × (payload + arm mass ÷ 2), g = 9.81 m/s². Static horizontal arm only, with arm mass at mid-length. It ignores acceleration, impacts, motor heating, the torque–speed curve and the reducer’s rated torque. Real efficiency varies with speed and load.')}>
    <div style={{ display: 'grid', gap: narrow ? 4 : '.5rem', justifyItems: 'center' }}>
    <svg style={{ width: '100%', maxWidth: 460 }} viewBox={narrow ? '0 0 310 158' : '0 0 460 225'} role="img" aria-label={t(`減速比 ${ratio}，輸出 ${fix(out)} 牛頓公尺，需要 ${fix(need)} 牛頓公尺，${ok ? '撐得住' : '撐不住'}`, `Ratio ${ratio}, output ${fix(out)} newton meters, ${fix(need)} needed, ${ok ? 'holds' : 'does not hold'}`)}>
      <text x="0" y="16" className="svg-t">{t('伸直手臂舉重（下垂＝撐不住）', 'Arm held out (sagging = too heavy)')}</text>
      <g transform={narrow ? 'translate(-14 -18)' : undefined}>
        <rect x="24" y={J.y - 26} width="30" height={narrow ? 100 : 120} rx="6" className="svg-wafer" />
        <line x1={J.x} y1={J.y} x2={J.x + armPx} y2={J.y} className="svg-axis" strokeDasharray="5 5" />
        <line x1={J.x} y1={J.y} x2={end.x} y2={end.y} stroke="var(--enamel)" strokeWidth={8 + arm * 2} strokeLinecap="round" />
        <circle cx={J.x} cy={J.y} r="24" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="3" /><circle cx={J.x} cy={J.y} r="9" style={ink} />
        {/* 馬達扭力（向上抬） */}
        <path d={`M ${J.x + 40} ${J.y + 12} A 42 42 0 0 0 ${J.x + 30} ${J.y - 30}`} fill="none" stroke="var(--enamel)" strokeWidth={Math.max(1.5, Math.min(7, out / scale * 7))} />
        <path d={`M ${J.x + 23} ${J.y - 37} l 14 2 l -8 11 z`} fill="var(--enamel)" />
        {block > 0 && <><rect x={end.x - block / 2} y={end.y + 6} width={block} height={block} rx="4" className="svg-resist" />
          <line x1={end.x + block / 2 + 12} y1={end.y} x2={end.x + block / 2 + 12} y2={end.y + 44} className="svg-line" /><path d={`M ${end.x + block / 2 + 6} ${end.y + 40} h 12 l -6 10 z`} fill="var(--cut)" /></>}
        <text x={J.x + 60} y={J.y - 38} className="svg-t">{t(`${load} kg，離關節 ${len.toFixed(2)} m`, `${load} kg, ${len.toFixed(2)} m out`)}</text>
      </g>
      <text x="0" y={narrow ? 154 : 216} className="svg-t">{t(`最多舉約 ${fix(maxPayload(out, len, arm))} kg`, `Can hold about ${fix(maxPayload(out, len, arm))} kg`)}</text>
    </svg>
    <svg style={{ width: '100%', maxWidth: '24rem' }} viewBox="0 0 310 44" aria-hidden="true">
      {([[t('能出力', 'Has'), out, 'var(--enamel)', 4], [t('需要', 'Needs'), need, 'var(--cut)', 24]] as const).map(([n, v, c, y]) => <g key={n}>
        <text x="0" y={y + 13} className="svg-t">{n}</text><rect x="54" y={y} width={bar(v) * 1.3} height="16" rx="3" fill={c} />
        <text x={60 + bar(v) * 1.3} y={y + 13} className="svg-t" style={{ ...ink, fontWeight: 700 }}>{fix(v)} N·m</text></g>)}
    </svg>
    <svg style={{ width: '100%' }} viewBox={narrow ? `0 0 ${W} 156` : `0 228 ${W} 190`} role="img" aria-label={t('減速比對輸出扭力與關節轉速的曲線', 'Output torque and joint speed against gear ratio')}>
      <text x="0" y={narrow ? 13 : 246} className="svg-t" style={{ fill: 'var(--enamel)', fontWeight: 700 }}>{t('實線：力氣', 'Solid: torque')}</text>
      <text x={narrow ? 0 : 150} y={narrow ? 31 : 246} className="svg-t" style={ink}>{t('點線：轉速（倍數 10 起）', 'Dotted: speed (from ratio 10)')}</text>
      <text x={W} y={narrow ? 13 : 246} textAnchor="end" className="svg-t" style={{ fill: 'var(--cut)' }}>{t('虛線：需要的力氣', 'Dashed: needed')}</text>
      <line x1={gx} x2={gx + gw} y1={gy + gh} y2={gy + gh} className="svg-axis" /><line x1={gx} x2={gx} y1={gy} y2={gy + gh} className="svg-axis" /><line x1={gx + gw} x2={gx + gw} y1={gy} y2={gy + gh} className="svg-axis" />
      {nMin < N_MAX && need > 0 && <rect x={X(Math.max(1, nMin))} y={gy} width={gx + gw - X(Math.max(1, nMin))} height={gh} fill="var(--enamel)" opacity=".1" />}
      <polyline points={tq} fill="none" stroke="var(--enamel)" strokeWidth="3" /><polyline points={sp} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
      <line x1={gx} x2={gx + gw} y1={Y(need)} y2={Y(need)} stroke="var(--cut)" strokeWidth="2" strokeDasharray="8 6" />
      <line x1={X(ratio)} x2={X(ratio)} y1={gy} y2={gy + gh} className="svg-axis" /><circle cx={X(ratio)} cy={Y(out)} r="6" fill="var(--enamel)" stroke="var(--sheet)" strokeWidth="2" />
      {ratio >= 10 && <circle cx={X(ratio)} cy={gy + gh - dps / sMax * gh} r="5" style={ink} />}
      <text x={gx - 6} y={gy + 6} textAnchor="end" className="svg-t">{fix(top)}</text><text x={gx - 6} y={gy + gh} textAnchor="end" className="svg-t">0</text>
      <text x={gx + gw + 6} y={gy + 6} className="svg-t">{Math.round(sMax)}</text><text x={gx + gw + 6} y={gy + 22} className="svg-t">°/s</text><text x={gx - 6} y={gy + 22} textAnchor="end" className="svg-t">N·m</text>
      {(narrow ? [1, 80, 160] : [1, 40, 80, 120, 160]).map(n => <text key={n} x={X(n)} y={gy + gh + 18} className="svg-t" style={mid}>{n}</text>)}
      <text x={gx + gw / 2} y={gy + gh + 36} className="svg-t" style={mid}>{nMin < N_MAX && need > 0 ? t(`齒輪倍數（淺色區＝撐得住，至少 ${Math.max(1, Math.ceil(nMin))}）`, `Gear ratio (shaded = holds, from ${Math.max(1, Math.ceil(nMin))}:1)`) : need > 0 ? t('齒輪倍數（調到 160 仍撐不住）', 'Gear ratio (still too weak at 160)') : t('齒輪倍數', 'Gear ratio')}</text>
    </svg>
    </div>
  </LabFrame>
}
