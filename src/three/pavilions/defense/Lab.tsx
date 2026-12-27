import { useMemo, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { db, dbm, range, roundTrip } from './radar'

const BANDS = [['s', 'S', .1], ['c', 'C', .055], ['x', 'X', .032]] as const
const km = (m: number) => m >= 1e5 ? (m / 1e3).toFixed(0) : (m / 1e3).toFixed(1)
export default function Lab() {
  const { t } = useT()
  const [k, setK] = useState(4), [pt, setPt] = useState(20), [g, setG] = useState(32), [band, setBand] = useState('s'), [sg, setSg] = useState(1), [pm, setPm] = useState(-105)
  const wl = BANDS.find(b => b[0] === band)![2], R = (m: number) => range(pt * 1e3 * m, db(g), wl, 10 ** sg, dbm(pm)), r0 = R(1), r = R(k)
  const W = 720, x0 = 40, w = 330, H = 220, X = (m: number) => x0 + (m - 1) / 15 * w, Y = (q: number) => H - (q - 1) * 170
  const curve = useMemo(() => Array.from({ length: 76 }, (_, i) => { const m = 1 + i / 5; return `${X(m).toFixed(1)},${Y(m ** .25).toFixed(1)}` }).join(' '), [])
  const cx = 570, cy = 158, big = 142, rad = (q: number) => q / 2 * big, sigma = 10 ** sg
  const verdict = k === 1 ? t('先記住這個距離，再把功率倍數往上推，看距離多了多少。', 'Note this range, then push the power multiplier up and see how much range you gain.')
    : t(`功率變成 ${k} 倍，距離只變成 ${(k ** .25).toFixed(2)} 倍。電波去程與回程各會攤開一次，所以回波按距離的四次方變弱。`, `Power is ${k}× but range is only ${(k ** .25).toFixed(2)}×. The wave spreads out on the way there and again on the way back, so the echo fades with the fourth power of range.`)
  return <LabFrame title={t('功率加 16 倍，看得多遠？', 'With 16× the power, how far can radar see?')}
    intro={t('雷達送出電波，再聽微弱的回波。調整發射功率、天線與目標大小，看最遠能偵測到多遠。', 'Radar sends out a radio wave and listens for a faint echo. Change the power, antenna and target size to see the maximum detection range.')}
    controls={<>
      <Slider label={t('功率放大倍數', 'Power multiplier')} min={1} max={16} step={1} value={k} onChange={setK} show={`× ${k}`} />
      <Slider label={t('原始發射功率 Pt', 'Starting transmit power Pt')} min={1} max={100} step={1} value={pt} onChange={setPt} show={`${pt} kW`} />
      <Slider label={t('天線增益 G', 'Antenna gain G')} min={20} max={45} step={.5} value={g} onChange={setG} show={`${g.toFixed(1)} dBi`} />
      <Choice label={t('頻段（波長）', 'Band (wavelength)')} value={band} onChange={setBand} options={BANDS.map(([id, n, l]) => [id, t(`${n} 頻段（約 ${(l * 100).toFixed(1)} cm）`, `${n} band (about ${(l * 100).toFixed(1)} cm)`)])} />
      <Slider label={t('目標反射截面積 σ', 'Target cross-section σ')} min={-1} max={2} step={.05} value={sg} onChange={setSg} show={`${sigma >= 10 ? sigma.toFixed(0) : sigma.toFixed(2)} m²`} />
      <Slider label={t('接收機最小可偵測功率', 'Smallest detectable echo Pmin')} min={-120} max={-90} step={1} value={pm} onChange={setPm} show={`${pm} dBm`} />
    </>}
    readouts={<>
      <Readout label={t('最大偵測距離', 'Maximum range')} value={km(r)} unit="km" />
      <Readout label={t('原始功率的距離', 'Range at starting power')} value={km(r0)} unit="km" />
      <Readout label={t('距離放大倍數', 'Range multiplier')} value={(r / r0).toFixed(2)} unit="×" />
      <Readout label={t('電波往返時間', 'Round-trip time')} value={(roundTrip(r) * 1e3).toFixed(2)} unit="ms" />
    </>}
    verdict={verdict}
    note={t('計算式：R = [Pt·G²·λ²·σ ÷ ((4π)³·Pmin)]^(1/4)。這是教科書的簡化版本，假設自由空間與單一脈衝，沒有計入大氣衰減、雜波、地球曲率與系統損耗，所以實際距離會短得多。所有數值都是通用示範值，不對應任何現役裝備。', 'Formula: R = [Pt·G²·λ²·σ ÷ ((4π)³·Pmin)]^(1/4). This simplified textbook form assumes free space and a single pulse. It ignores atmospheric loss, clutter, Earth curvature and system losses, so real ranges are much shorter. All values are generic examples and do not describe any equipment in service.')}>
    <svg viewBox={`0 0 ${W} 330`} role="img" aria-label={t(`功率 ${k} 倍，距離 ${(r / r0).toFixed(2)} 倍`, `Power ${k}×, range ${(r / r0).toFixed(2)}×`)}>
      <text x={x0} y="16" className="svg-t">{t('距離倍數', 'Range multiplier')}</text>
      <polygon points={`${X(1)},${H} ${curve} ${X(16)},${H}`} className="svg-fill" /><polyline points={curve} className="svg-line" /><line x1={x0} x2={x0 + w} y1={H} y2={H} className="svg-axis" />
      {[1, 1.5, 2].map(q => <g key={q}><line x1={x0} x2={x0 + w} y1={Y(q)} y2={Y(q)} className="svg-axis" strokeDasharray="4 5" opacity=".5" /><text x={x0 - 8} y={Y(q) + 5} textAnchor="end" className="svg-t">{q}×</text></g>)}
      {[1, 4, 8, 12, 16].map(m => <text key={m} x={X(m)} y={H + 20} textAnchor="middle" className="svg-t">{m}</text>)}<text x={x0 + w / 2} y={H + 42} textAnchor="middle" className="svg-t">{t('功率倍數', 'Power multiplier')}</text>
      <circle cx={X(k)} cy={Y(k ** .25)} r="8" className="svg-resist" />
      <circle cx={cx} cy={cy} r={rad(r / r0)} className="svg-fill" /><circle cx={cx} cy={cy} r={rad(r / r0)} className="svg-line" /><circle cx={cx} cy={cy} r={rad(1)} className="svg-axis" fill="none" strokeDasharray="5 5" /><circle cx={cx} cy={cy} r="6" className="svg-resist" />
      <line x1={cx} x2={cx + rad(r / r0)} y1={cy} y2={cy} className="svg-line" /><text x={cx} y={cy - 14} textAnchor="middle" className="svg-t">{km(r)} km</text>
      <text x={cx} y="322" textAnchor="middle" className="svg-t">{t(`虛線：原始功率 ${km(r0)} km`, `Dashed: starting power ${km(r0)} km`)}</text>
    </svg>
  </LabFrame>
}
