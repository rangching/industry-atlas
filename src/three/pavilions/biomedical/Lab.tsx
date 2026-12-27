import { useEffect, useMemo, useState } from 'react'
import { useT } from '../../../store'
import { LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { cmax, conc, half, multi, steadyState, tmax } from './pk'

/* 虛構的示範藥：生體可用率與兩條界線都是為了看懂曲線而設定，不對應任何真實藥品 */
const F = .8, LOW = 5, HIGH = 12
/** 手機寬度時改用較窄的畫布，圖上的字才不會縮得太小 */
function useNarrow() {
  const q = '(max-width:560px)', [on, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return on
}
export default function Lab() {
  const { t } = useT(), slim = useNarrow()
  const [dose, setDose] = useState(300), [tau, setTau] = useState(8), [ka, setKa] = useState(1), [cl, setCl] = useState(4), [v, setV] = useState(40)
  const p = { dose, f: F, ka, cl, v }, h = half(p), ss = steadyState(p, tau), n = (x: number) => x.toFixed(x < 10 ? 1 : 0)
  const over = ss.max > HIGH, under = ss.min < LOW
  const verdict = over && under ? t('起伏太大：給藥後衝過上緣，下一次之前又掉到下緣以下。', 'The swing is too wide: it overshoots after each dose, then falls below the lower line before the next.')
    : over ? t('藥來不及排除就又補進來，濃度一路墊高，越過示範的過高界線。', 'New doses arrive before the old ones clear, so the level climbs past the demo upper line.')
      : under ? t('濃度撐不住，下一次給藥前就掉到示範的有效範圍以下。', 'The level does not hold. It drops below the demo target range before the next dose.')
        : t('穩定之後，濃度一直留在示範的有效範圍內。', 'Once steady, the level stays inside the demo target range.')
  const W = slim ? 380 : 720, L = slim ? 34 : 46, T = 26, B = 292, days = Math.min(14, Math.max(3, Math.ceil(h * 6 / 24))), span = days * 24
  const { path, one, ymax, step } = useMemo(() => {
    const raw = Math.max(16, ss.max * 1.12), step = [2, 4, 5, 10, 20, 25, 50, 100].find(s => raw / s <= 6) ?? 200, ymax = Math.ceil(raw / step) * step
    const X = (h: number) => L + h / span * (W - L), Y = (c: number) => B - c / ymax * (B - T), N = 900
    const line = (f: (h: number) => number) => Array.from({ length: N + 1 }, (_, i) => `${X(i / N * span).toFixed(1)},${Y(f(i / N * span)).toFixed(1)}`).join(' ')
    return { path: line(h => multi(p, tau, h)), one: line(h => conc(p, h)), ymax, step }
  }, [dose, tau, ka, cl, v, W])
  const Y = (c: number) => B - c / ymax * (B - T), X = (h: number) => L + h / span * (W - L), every = Math.ceil(days / (slim ? 4 : 8)), halo = { paintOrder: 'stroke', stroke: 'var(--sheet)', strokeWidth: 4, fontWeight: 700 } as const
  return <LabFrame title={t('一顆藥吃下去，血裡的濃度怎麼變？', 'You swallow a dose. What happens in the blood?')}
    intro={t('藥一邊被吸收、一邊被排除。調整劑量、間隔和身體的處理速度，看重複給藥之後濃度會停在哪裡。教學用，不是醫療建議。', 'The body absorbs a drug and clears it at the same time. Change the dose, the interval and how the body handles it, then see where repeated doses settle. For teaching only, not medical advice.')}
    controls={<>
      <Slider label={t('每次劑量', 'Dose')} min={50} max={800} step={10} value={dose} onChange={setDose} show={`${dose} mg`} />
      <Slider label={t('給藥間隔', 'Dosing interval')} min={4} max={24} step={1} value={tau} onChange={setTau} show={t(`${tau} 小時`, `${tau} h`)} />
      <Slider label={t('吸收速率 ka', 'Absorption rate ka')} min={.05} max={3} step={.05} value={ka} onChange={setKa} show={t(`${ka.toFixed(2)}／小時`, `${ka.toFixed(2)} /h`)} />
      <Slider label={t('清除率 CL', 'Clearance CL')} min={1} max={20} step={.5} value={cl} onChange={setCl} show={t(`${cl.toFixed(1)} 公升／小時`, `${cl.toFixed(1)} L/h`)} />
      <Slider label={t('分布體積 V', 'Volume of distribution V')} min={10} max={100} step={1} value={v} onChange={setV} show={t(`${v} 公升`, `${v} L`)} />
    </>}
    readouts={<>
      <Readout label={t('單次最高濃度', 'Single-dose peak')} value={n(cmax(p))} unit="mg/L" />
      <Readout label={t('達峰時間', 'Time to peak')} value={n(tmax(p))} unit={t('小時', 'h')} />
      <Readout label={t('半衰期', 'Half-life')} value={n(h)} unit={t('小時', 'h')} />
      <Readout label={t('穩態最高／最低', 'Steady high / low')} value={`${n(ss.max)}／${n(ss.min)}`} unit="mg/L" alert={over || under} />
      <Readout label={t('穩態累積', 'Accumulation')} value={ss.ratio.toFixed(ss.ratio < 10 ? 2 : 1)} unit={t('倍', '×')} />
    </>}
    verdict={verdict}
    note={t('計算式：C(t) = F·D·ka ÷ [V·(ka − ke)] ×（e^(−ke·t) − e^(−ka·t)），ke = CL ÷ V，半衰期 = ln2 ÷ ke；重複給藥把每一次的曲線疊加，ka 與 ke 相等時改用極限式。穩態累積＝穩態最高濃度 ÷ 第一次給藥間隔內的最高濃度。這是虛構的示範藥（F 固定 0.8），界線 5 與 12 mg/L 也是示範值，不對應任何真實藥品，不能用來決定用藥。真人還會受年齡、肝腎功能、食物與其他藥物影響，用藥請問醫師或藥師。', 'Formula: C(t) = F·D·ka ÷ [V·(ka − ke)] × (e^(−ke·t) − e^(−ka·t)), ke = CL ÷ V, half-life = ln2 ÷ ke. Repeated doses are added together, and the limiting form is used when ka equals ke. Accumulation = steady-state peak ÷ peak within the first interval. The drug is invented (F fixed at 0.8), and so are the 5 and 12 mg/L lines. They match no real medicine and cannot guide treatment. Age, liver and kidney function, food and other drugs all matter in real people. Ask a doctor or pharmacist.')}>
    <svg viewBox={`0 0 ${W} 330`} role="img" aria-label={t(`${days} 天的血中濃度曲線，穩態在 ${n(ss.min)} 到 ${n(ss.max)} mg/L 之間`, `Blood level over ${days} days, settling between ${n(ss.min)} and ${n(ss.max)} mg/L`)}>
      <rect x={L} width={W - L} y={T} height={Math.max(0, Y(HIGH) - T)} style={{ fill: 'var(--cut)', opacity: .1 }} />
      <rect x={L} width={W - L} y={Y(HIGH)} height={Y(LOW) - Y(HIGH)} style={{ fill: 'var(--enamel)', opacity: .2 }} />
      {Array.from({ length: Math.round(ymax / step) + 1 }, (_, i) => i * step).map(c => <g key={c}><line x1={L} x2={W} y1={Y(c)} y2={Y(c)} className="svg-axis" /><text x={L - 8} y={Y(c) + 5} textAnchor="end" className="svg-t">{c}</text></g>)}
      {Array.from({ length: Math.ceil(days / every) }, (_, i) => i * every).map(d => <text key={d} x={X(d * 24) + 2} y={B + 20} className="svg-t">{t(`第 ${d + 1} 天`, `Day ${d + 1}`)}</text>)}
      <polyline points={one} style={{ fill: 'none', stroke: 'var(--mute)', strokeWidth: 2, strokeDasharray: '5 5' }} />
      <polyline points={path} className="svg-line" />
      <text x={L} y={16} className="svg-t">{t('血中濃度 mg/L', 'Blood level, mg/L')}</text>
      <text x={L + 8} y={Y(HIGH) - 7} className="svg-t" style={{ fill: 'var(--cut)', ...halo }}>{t('過高（示範）', 'Too high (demo)')}</text>
      <text x={L + 8} y={Y(HIGH) + 18} className="svg-t" style={{ fill: 'var(--enamel)', ...halo }}>{t('有效範圍（示範）', 'Target range (demo)')}</text>
      <text x={W} y={B + 38} textAnchor="end" className="svg-t">{t('實線：重複給藥　虛線：只給一次', 'Solid: repeated doses   Dashed: one dose')}</text>
    </svg>
  </LabFrame>
}
