import { useState } from 'react'
import { useT } from '../../../store'
import { LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { degPerSec, holdTorque, maxPayload, minRatio, outputRpm, outputTorque, safety } from './joint'

const N_MAX = 160
const narrow = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 560px)').matches // 手機：曲線圖改窄，字才夠大
const fix = (n: number) => n.toFixed(n > 0 && n < 1 ? 2 : n < 10 ? 1 : 0)

export default function Lab() {
  const { t } = useT()
  const [motor, setMotor] = useState(1.2), [rpm, setRpm] = useState(3000), [ratio, setRatio] = useState(50), [eff, setEff] = useState(75)
  const [len, setLen] = useState(.55), [load, setLoad] = useState(5), [arm, setArm] = useState(2.5)
  const e = eff / 100, out = outputTorque(motor, ratio, e), need = holdTorque(load, len, arm), k = safety(out, need)
  const w = outputRpm(rpm, ratio), dps = degPerSec(w), spare = out - need, nMin = minRatio(need, motor, e)
  const ok = out >= need, tight = ok && k !== null && k < 1.5
  const fixIt = nMin > N_MAX ? t(`就算減速比拉到 ${N_MAX} 也不夠，要換扭力更大的馬達或拿輕一點。`, `Even a ratio of ${N_MAX} is not enough: use a stronger motor or a lighter load.`)
    : t(`減速比至少要 ${Math.ceil(nMin)}，或換扭力更大的馬達、拿輕一點。`, `It needs a ratio of at least ${Math.ceil(nMin)}, a stronger motor or a lighter load.`)
  const verdict = !ok ? t(`撐不住：少了 ${fix(-spare)} N·m，手臂會往下掉。`, `It cannot hold the load: ${fix(-spare)} N·m short, so the arm sags. `) + fixIt
    : tight ? t('撐得住，但餘裕不到 1.5 倍。手臂要加速、揮動或遇到碰撞時，扭力很快就不夠用。', 'It holds, but with less than 1.5× margin. Accelerating, swinging or an impact would quickly exceed it.')
      : dps < 90 ? t('力氣很夠，但減速比太高讓關節變慢，反應遲鈍、也比較不容易被外力推得動。', 'Plenty of torque, but the high ratio makes the joint slow and hard to back-drive.')
        : t('扭力有充足餘裕，轉速也夠快，這個組合適合做手臂關節。', 'Comfortable torque margin and a useful speed: a sensible arm-joint combination.')

  /* ---------- 圖：左手臂、右扭力長條、下減速比曲線 ---------- */
  const J = { x: 56, y: 92 }, droop = ok ? 0 : Math.min(34, 8 + (1 - out / Math.max(need, 1e-9)) * 30)
  const armPx = 130 + len * 280, rad = Math.min(droop * Math.PI / 180, Math.asin(52 / armPx)), end = { x: J.x + armPx * Math.cos(rad), y: J.y + armPx * Math.sin(rad) }
  const block = load > 0 ? 18 + Math.sqrt(load / 20) * 34 : 0
  const scale = Math.max(out, need, 1), bar = (v: number) => Math.max(1, v / scale * 140)
  const gx = 56, gw = narrow ? 310 : 600, W = gw + 120, gy = 262, gh = 112, top = Math.max(outputTorque(motor, N_MAX, e), need * 1.15, 1), sMax = degPerSec(outputRpm(rpm, 10))
  const X = (n: number) => gx + (n - 1) / (N_MAX - 1) * gw, Y = (v: number) => gy + gh - Math.min(1, v / top) * gh
  const tq = `${X(1)},${Y(outputTorque(motor, 1, e))} ${X(N_MAX)},${Y(outputTorque(motor, N_MAX, e))}`
  const sp = Array.from({ length: 76 }, (_, i) => { const n = 10 + i * 2; return `${X(n).toFixed(1)},${(gy + gh - degPerSec(outputRpm(rpm, n)) / sMax * gh).toFixed(1)}` }).join(' ')
  const ink = { fill: 'var(--ink)' }, mid = { textAnchor: 'middle' as const }

  return <LabFrame title={t('減速比越大，力氣越大嗎？', 'Does a bigger gear ratio make a stronger joint?')}
    intro={t('關節裡的小馬達轉得快、力氣小，靠減速機換成慢而有力。調整減速比和負重，看水平伸直的手臂撐不撐得住。', 'A small joint motor spins fast with little torque; the reducer trades speed for torque. Change the ratio and load to see whether an outstretched arm holds.')}
    controls={<>
      <Slider label={t('減速比 N', 'Gear ratio N')} min={1} max={N_MAX} step={1} value={ratio} onChange={setRatio} show={`${ratio} : 1`} />
      <Slider label={t('馬達扭力', 'Motor torque')} min={.1} max={4} step={.1} value={motor} onChange={setMotor} show={`${motor.toFixed(1)} N·m`} />
      <Slider label={t('馬達轉速', 'Motor speed')} min={500} max={6000} step={100} value={rpm} onChange={setRpm} show={`${rpm} rpm`} />
      <Slider label={t('傳動效率 η', 'Efficiency η')} min={40} max={95} step={1} value={eff} onChange={setEff} show={`${eff}%`} />
      <Slider label={t('手臂長度', 'Arm length')} min={.2} max={.8} step={.01} value={len} onChange={setLen} show={`${len.toFixed(2)} m`} />
      <Slider label={t('手上負重', 'Payload')} min={0} max={20} step={.5} value={load} onChange={setLoad} show={`${load} kg`} />
      <Slider label={t('手臂自重', 'Arm mass')} min={0} max={6} step={.1} value={arm} onChange={setArm} show={`${arm.toFixed(1)} kg`} />
    </>}
    readouts={<>
      <Readout label={t('關節輸出扭力', 'Joint output torque')} value={fix(out)} unit="N·m" />
      <Readout label={t('關節轉速', 'Joint speed')} value={fix(w)} unit={`rpm（${Math.round(dps)}°/s）`} />
      <Readout label={t('撐住負重所需扭力', 'Torque needed to hold')} value={fix(need)} unit="N·m" />
      <Readout label={t('扭力餘裕', 'Torque margin')} value={(spare >= 0 ? '+' : '−') + fix(Math.abs(spare))} unit={k === null ? 'N·m' : `N·m（${k > 99 ? '>99' : k.toFixed(1)}×）`} alert={!ok} />
    </>}
    verdict={verdict}
    note={t('計算式：輸出扭力 = 馬達扭力 × 減速比 × 效率；輸出轉速 = 馬達轉速 ÷ 減速比；所需扭力 = g × 臂長 ×（負重＋手臂自重 ÷ 2），g = 9.81 m/s²。只算手臂水平靜止，手臂自重視為集中在中點；未計加速度、碰撞、馬達發熱與扭力—轉速曲線，也未檢查減速機的額定扭力。效率實際會隨轉速與負載改變。', 'Formulas: output torque = motor torque × ratio × efficiency; output speed = motor speed ÷ ratio; needed torque = g × arm length × (payload + arm mass ÷ 2), g = 9.81 m/s². Static horizontal arm only, with arm mass at mid-length. It ignores acceleration, impacts, motor heating, the torque–speed curve and the reducer’s rated torque. Real efficiency varies with speed and load.')}>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
    <svg style={{ flex: '46 1 16rem', minWidth: 0 }} viewBox="0 0 460 225" role="img" aria-label={t(`減速比 ${ratio}，輸出 ${fix(out)} 牛頓公尺，需要 ${fix(need)} 牛頓公尺，${ok ? '撐得住' : '撐不住'}`, `Ratio ${ratio}, output ${fix(out)} newton metres, ${fix(need)} needed, ${ok ? 'holds' : 'does not hold'}`)}>
      <text x="0" y="16" className="svg-t">{t('手臂水平舉重（下垂＝撐不住）', 'Outstretched arm (sagging = overloaded)')}</text>
      <rect x="24" y={J.y - 26} width="30" height="120" rx="6" className="svg-wafer" />
      <line x1={J.x} y1={J.y} x2={J.x + armPx} y2={J.y} className="svg-axis" strokeDasharray="5 5" />
      <line x1={J.x} y1={J.y} x2={end.x} y2={end.y} stroke="var(--enamel)" strokeWidth={8 + arm * 2} strokeLinecap="round" />
      <circle cx={J.x} cy={J.y} r="24" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="3" /><circle cx={J.x} cy={J.y} r="9" style={ink} />
      {/* 馬達扭力（向上抬） */}
      <path d={`M ${J.x + 40} ${J.y + 12} A 42 42 0 0 0 ${J.x + 30} ${J.y - 30}`} fill="none" stroke="var(--enamel)" strokeWidth={Math.max(1.5, Math.min(7, out / scale * 7))} />
      <path d={`M ${J.x + 23} ${J.y - 37} l 14 2 l -8 11 z`} fill="var(--enamel)" />
      {block > 0 && <><rect x={end.x - block / 2} y={end.y + 6} width={block} height={block} rx="4" className="svg-resist" />
        <line x1={end.x + block / 2 + 12} y1={end.y} x2={end.x + block / 2 + 12} y2={end.y + 44} className="svg-line" /><path d={`M ${end.x + block / 2 + 6} ${end.y + 40} h 12 l -6 10 z`} fill="var(--cut)" /></>}
      <text x={J.x + 60} y={J.y - 38} className="svg-t">{t(`${load} kg，力臂 ${len.toFixed(2)} m`, `${load} kg at ${len.toFixed(2)} m`)}</text>
      <text x="0" y="216" className="svg-t">{t(`最多舉約 ${fix(maxPayload(out, len, arm))} kg`, `Can hold about ${fix(maxPayload(out, len, arm))} kg`)}</text>
    </svg>
    <svg style={{ flex: '25 1 9rem', minWidth: 0, maxWidth: narrow ? '15rem' : undefined, margin: '0 auto' }} viewBox="470 0 250 225" aria-hidden="true">
      <text x="478" y="16" className="svg-t">{t('扭力比較（N·m）', 'Torque (N·m)')}</text>
      <line x1="478" x2="710" y1="180" y2="180" className="svg-axis" />
      <rect x="505" y={180 - bar(out)} width="66" height={bar(out)} rx="3" fill="var(--enamel)" />
      <rect x="615" y={180 - bar(need)} width="66" height={bar(need)} rx="3" fill="var(--cut)" />
      <text x="538" y={173 - bar(out)} className="svg-t" style={{ ...mid, ...ink, fontWeight: 700 }}>{fix(out)}</text><text x="648" y={173 - bar(need)} className="svg-t" style={{ ...mid, ...ink, fontWeight: 700 }}>{fix(need)}</text>
      <text x="538" y="198" className="svg-t" style={mid}>{t('能輸出', 'Available')}</text><text x="648" y="198" className="svg-t" style={mid}>{t('需要', 'Needed')}</text>
    </svg>
    <svg style={{ flex: '1 1 100%', minWidth: 0 }} viewBox={narrow ? `0 192 ${W} 226` : `0 228 ${W} 190`} role="img" aria-label={t('減速比對輸出扭力與關節轉速的曲線', 'Output torque and joint speed against gear ratio')}>
      <text x="0" y={narrow ? 208 : 246} className="svg-t" style={{ fill: 'var(--enamel)', fontWeight: 700 }}>{t('實線：輸出扭力', 'Solid: torque')}</text>
      <text x={narrow ? 0 : 150} y={narrow ? 230 : 246} className="svg-t" style={ink}>{t('點線：關節轉速（減速比 10 起）', 'Dotted: joint speed (from ratio 10)')}</text>
      <text x={W} y={narrow ? 208 : 246} textAnchor="end" className="svg-t" style={{ fill: 'var(--cut)' }}>{t('虛線：所需扭力', 'Dashed: needed')}</text>
      <line x1={gx} x2={gx + gw} y1={gy + gh} y2={gy + gh} className="svg-axis" /><line x1={gx} x2={gx} y1={gy} y2={gy + gh} className="svg-axis" /><line x1={gx + gw} x2={gx + gw} y1={gy} y2={gy + gh} className="svg-axis" />
      {nMin < N_MAX && need > 0 && <rect x={X(Math.max(1, nMin))} y={gy} width={gx + gw - X(Math.max(1, nMin))} height={gh} fill="var(--enamel)" opacity=".1" />}
      <polyline points={tq} fill="none" stroke="var(--enamel)" strokeWidth="3" /><polyline points={sp} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
      <line x1={gx} x2={gx + gw} y1={Y(need)} y2={Y(need)} stroke="var(--cut)" strokeWidth="2" strokeDasharray="8 6" />
      <line x1={X(ratio)} x2={X(ratio)} y1={gy} y2={gy + gh} className="svg-axis" /><circle cx={X(ratio)} cy={Y(out)} r="6" fill="var(--enamel)" stroke="var(--sheet)" strokeWidth="2" />
      {ratio >= 10 && <circle cx={X(ratio)} cy={gy + gh - dps / sMax * gh} r="5" style={ink} />}
      <text x={gx - 6} y={gy + 6} textAnchor="end" className="svg-t">{fix(top)}</text><text x={gx - 6} y={gy + gh} textAnchor="end" className="svg-t">0</text>
      <text x={gx + gw + 6} y={gy + 6} className="svg-t">{Math.round(sMax)}</text><text x={gx + gw + 6} y={gy + 22} className="svg-t">°/s</text><text x={gx - 6} y={gy + 22} textAnchor="end" className="svg-t">N·m</text>
      {(narrow ? [1, 80, 160] : [1, 40, 80, 120, 160]).map(n => <text key={n} x={X(n)} y={gy + gh + 18} className="svg-t" style={mid}>{n}</text>)}
      <text x={gx + gw / 2} y={gy + gh + 36} className="svg-t" style={mid}>{nMin < N_MAX && need > 0 ? t(`減速比（淺色區＝撐得住，至少 ${Math.max(1, Math.ceil(nMin))}）`, `Gear ratio (shaded = holds, at least ${Math.max(1, Math.ceil(nMin))})`) : need > 0 ? t('減速比（這顆馬達到 160 仍撐不住）', 'Gear ratio (still too weak at 160)') : t('減速比', 'Gear ratio')}</text>
    </svg>
    </div>
  </LabFrame>
}
