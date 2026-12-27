import { useMemo } from 'react'
import { useT } from '../../../store'
import { LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { cmax, conc, half, ke, multi, steadyState, tmax } from './pk'

/* 虛構的示範藥：生體可用率與兩條界線都是為了看懂曲線而設定，不對應任何真實藥品 */
const F = .8, LOW = 5, HIGH = 12
export default function Lab() {
  const { t } = useT(), slim = useNarrow()
  const [dose, setDose] = useLab('dose', 300), [tau, setTau] = useLab('tau', 8), [ka, setKa] = useLab('ka', 1), [cl, setCl] = useLab('cl', 4), [v, setV] = useLab('v', 40)
  const p = { dose, f: F, ka, cl, v }, h = half(p), ss = steadyState(p, tau), n = (x: number) => x.toFixed(x < 10 ? 1 : 0)
  const over = ss.max > HIGH, under = ss.min < LOW
  const verdict = (ss.max < LOW ? t('連濃度最高的時候，都沒進到示範的有效範圍。', 'Even at its peak, the level never reaches the demo target range.')
    : over && under ? t('起伏太大：吃完衝過上面那條線，下一次吃之前又掉到下面那條線以下。', 'The swing is too wide: it shoots past the upper line after a dose, then falls below the lower line before the next.')
      : over ? t('濃度超過了示範的過高界線。', 'The level goes above the demo upper line.') + (ss.ratio > 1.2 ? t('前一次的藥還沒清完又補進來，愈疊愈高。', ' Each new dose arrives before the last one is cleared, so it piles up.') : '')
        : under ? t('濃度撐不住：下一次吃之前，就掉到示範的有效範圍以下。', 'The level does not hold. It drops below the demo target range before the next dose.')
          : t('吃很多次、穩定下來之後，濃度一直留在示範的有效範圍內。', 'After many doses the level settles and stays inside the demo target range.'))
    + (ka < ke(p) ? t(' 這組設定是藥進血液比身體清掉還慢，濃度下降的快慢主要由吸收決定。', ' Here the drug gets in more slowly than it is cleared, so absorption mainly sets how fast the level falls.') : '')
  const W = slim ? 320 : 540, H = slim ? 308 : 330, L = slim ? 30 : 46, T = 26, B = H - 38, days = Math.min(14, Math.max(3, Math.ceil(h * 6 / 24))), span = days * 24
  const { path, one, ymax, step } = useMemo(() => {
    const raw = Math.max(16, ss.max * 1.12), step = [2, 4, 5, 10, 20, 25, 50, 100].find(s => raw / s <= 6) ?? 200, ymax = Math.ceil(raw / step) * step
    const X = (h: number) => L + h / span * (W - L), Y = (c: number) => B - c / ymax * (B - T), N = 900
    const line = (f: (h: number) => number) => Array.from({ length: N + 1 }, (_, i) => `${X(i / N * span).toFixed(1)},${Y(f(i / N * span)).toFixed(1)}`).join(' ')
    return { path: line(h => multi(p, tau, h)), one: line(h => conc(p, h)), ymax, step }
  }, [dose, tau, ka, cl, v, W])
  const Y = (c: number) => B - c / ymax * (B - T), X = (h: number) => L + h / span * (W - L), every = Math.ceil(days / (slim ? 4 : 8)), halo = { paintOrder: 'stroke', stroke: 'var(--sheet)', strokeWidth: 4, fontWeight: 700 } as const
  return <LabFrame title={t('一顆藥吃下去，血裡的濃度怎麼變？', 'You swallow a dose. What happens in the blood?')}
    intro={t('吃下去的藥一邊進到血液，一邊被身體清掉。調整吃多少、幾小時吃一次和身體處理的快慢，看血裡的濃度怎麼變。這裡用的是虛構的口服小藥丸；前面機器做的抗體藥多半用注射，進出身體慢得多，不能套這條曲線。教學用，不是醫療建議。', 'A swallowed drug moves into the blood while the body clears it. Change the dose, the hours between doses and how the body handles it, then watch the level in the blood. This is a made-up drug taken as a pill. The antibody drugs made in the bioreactor are mostly injected and move through the body far more slowly, so this curve does not apply to them. For teaching only, not medical advice.')}
    controls={<>
      <Slider label={t('每次吃多少（劑量）', 'Amount per dose')} min={50} max={800} step={10} value={dose} onChange={setDose} show={`${dose} mg`} />
      <Slider label={t('幾小時吃一次（給藥間隔）', 'Hours between doses (interval)')} min={4} max={24} step={1} value={tau} onChange={setTau} show={t(`${tau} 小時`, `${tau} h`)} />
      <Slider label={t('藥進血液有多快（吸收速率 ka）', 'How fast it gets into the blood (ka)')} min={.05} max={3} step={.05} value={ka} onChange={setKa} show={t(`${ka.toFixed(2)}／小時`, `${ka.toFixed(2)} /h`)} />
      <Slider label={t('身體清藥的能力（清除率 CL）', 'How well the body clears it (clearance CL)')} min={1} max={20} step={.5} value={cl} onChange={setCl} show={t(`${cl.toFixed(1)} 公升／小時`, `${cl.toFixed(1)} L/h`)} />
      <Slider label={t('藥在身體裡散開的空間（分布體積 V）', 'Space the drug spreads into (volume V)')} min={10} max={100} step={1} value={v} onChange={setV} show={t(`${v} 公升`, `${v} L`)} />
    </>}
    readouts={<>
      <Readout label={t('只吃一次的最高濃度', 'Peak after one dose')} value={n(cmax(p))} unit="mg/L" />
      <Readout label={t('吃下後多久濃度最高（Tmax）', 'Time to the peak (Tmax)')} value={n(tmax(p))} unit={t('小時', 'h')} />
      <Readout label={t('身體清掉一半要多久（排除半衰期）', 'Time to clear half (elimination half-life)')} value={n(h)} unit={t('小時', 'h')} />
      <Readout label={t('吃很多次後的最高／最低（穩態）', 'High / low after many doses (steady state)')} value={t(`${n(ss.max)}／${n(ss.min)}`, `${n(ss.max)} / ${n(ss.min)}`)} unit="mg/L" alert={over || under} />
      <Readout label={t('最高濃度是第一次的幾倍（累積）', 'Peak compared with the first dose (build-up)')} value={ss.ratio.toFixed(ss.ratio < 10 ? 2 : 1)} unit={t('倍', '×')} />
    </>}
    verdict={verdict}
    note={t('計算式：C(t) = F·D·ka ÷ [V·(ka − ke)] ×（e^(−ke·t) − e^(−ka·t)），ke = CL ÷ V，排除半衰期 = ln2 ÷ ke（只描述身體清除的快慢；ka 小於 ke 時，曲線下降速度由吸收決定）。假設整個身體是一個混合均勻的空間（一室模型）。重複給藥把每一次的曲線疊加，ka 與 ke 相等時改用極限式。穩態累積＝穩態最高濃度 ÷ 第一次給藥間隔內的最高濃度。這是虛構的示範藥（F 固定 0.8），界線 5 與 12 mg/L 也是示範值，不對應任何真實藥品，不能用來決定用藥。真人還會受年齡、肝腎功能、食物與其他藥物影響，用藥請問醫師或藥師。', 'Formula: C(t) = F·D·ka ÷ [V·(ka − ke)] × (e^(−ke·t) − e^(−ka·t)), ke = CL ÷ V, elimination half-life = ln2 ÷ ke (it describes clearance only; when ka is below ke, absorption sets how fast the curve falls). The whole body is treated as one evenly mixed space (one-compartment model). Repeated doses are added together, and the limiting form is used when ka equals ke. Accumulation = steady-state peak ÷ peak within the first interval. The drug is invented (F fixed at 0.8), and so are the 5 and 12 mg/L lines. They match no real medicine and cannot guide treatment. Age, liver and kidney function, food and other drugs all matter in real people. Ask a doctor or pharmacist.')}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`${days} 天的血中濃度曲線，穩態在 ${n(ss.min)} 到 ${n(ss.max)} mg/L 之間`, `Blood level over ${days} days, settling between ${n(ss.min)} and ${n(ss.max)} mg/L`)}>
      <rect x={L} width={W - L} y={T} height={Math.max(0, Y(HIGH) - T)} style={{ fill: 'var(--cut)', opacity: .1 }} />
      <rect x={L} width={W - L} y={Y(HIGH)} height={Y(LOW) - Y(HIGH)} style={{ fill: 'var(--enamel)', opacity: .2 }} />
      {Array.from({ length: Math.round(ymax / step) + 1 }, (_, i) => i * step).map(c => <g key={c}><line x1={L} x2={W} y1={Y(c)} y2={Y(c)} className="svg-axis" /><text x={L - 8} y={Y(c) + 5} textAnchor="end" className="svg-t">{c}</text></g>)}
      {Array.from({ length: Math.ceil(days / every) }, (_, i) => i * every).map(d => <text key={d} x={X(d * 24) + 2} y={B + 20} className="svg-t">{t(`第 ${d + 1} 天`, `Day ${d + 1}`)}</text>)}
      <polyline points={one} style={{ fill: 'none', stroke: 'var(--mute)', strokeWidth: 2, strokeDasharray: '5 5' }} />
      <polyline points={path} className="svg-line" />
      <text x={L} y={16} className="svg-t">{t('血中濃度 mg/L', 'Blood level, mg/L')}</text>
      <text x={L + 8} y={Y(HIGH) - 7} className="svg-t" style={{ fill: 'var(--cut)', ...halo }}>{t('過高（示範）', 'Too high (demo)')}</text>
      <text x={L + 8} y={Y(HIGH) + 18} className="svg-t" style={{ fill: 'var(--enamel)', ...halo }}>{t('有效範圍（示範）', 'Target range (demo)')}</text>
      <text x={W} y={H - 2} textAnchor="end" className="svg-t">{t('實線：重複給藥　虛線：只給一次', 'Solid: repeated doses   Dashed: one dose')}</text>
    </svg>
  </LabFrame>
}
