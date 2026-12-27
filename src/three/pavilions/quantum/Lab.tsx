import { useMemo } from 'react'
import { useT } from '../../../store'
import { LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { decoherence, gateError, halfDepth, success, t2Limit } from './gate'

const sig = (x: number) => x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toPrecision(2)
const pct = (x: number) => x >= .0995 ? (x * 100).toFixed(0) : x >= .001 ? (x * 100).toFixed(2) : x < 1e-6 ? '< 0.0001' : (x * 100).toFixed(4)
export default function Lab() {
  const { t } = useT()
  const [a, setA] = useLab('a', 2), [b, setB] = useLab('b', 1.9), [g, setG] = useLab('g', 1.7), [c, setC] = useLab('c', -3), [n, setN] = useLab('n', 20), [d, setD] = useLab('d', 30)
  const t1 = 10 ** a, want = 10 ** b, t2 = t2Limit(t1, want), ns = 10 ** g, ctl = 10 ** c // 對數滑桿
  const dec = decoherence(ns / 1000, t1, t2), p = gateError(ns / 1000, t1, t2, ctl), ok = success(p, n, d), half = halfDepth(p, n)
  const narrow = useNarrow(), W = narrow ? 320 : 720, H = narrow ? 150 : 190, max = 200, px = W / max
  const curve = useMemo(() => Array.from({ length: 201 }, (_, i) => `${(i * px).toFixed(1)},${(24 + (H - 24) * (1 - success(p, n, i))).toFixed(1)}`).join(' '), [p, n, px, H])
  const parts = [[-Math.expm1(-ns / 1000 / t1) / 6, t('能量流失（T₁）', 'Energy loss (T₁)'), 'svg-resist'], [-Math.expm1(-ns / 1000 / t2) / 3, t('忘記狀態（T₂）', 'Forgetting (T₂)'), 'svg-fill'], [ctl, t('操作誤差', 'Control error'), 'svg-wafer']] as const
  const sum = parts.reduce((s, q) => s + q[0], 0); let x = 0
  const chance = ok < 1e-6 ? t('不到 0.0001%', 'below 0.0001%') : `${pct(ok)}%`
  const verdict = ok > .5 ? t(`做 ${d} 步後，全部做對的機會是 ${chance}，多半能從頭到尾不出錯。`, `After ${d} steps the chance that everything is right is ${chance}, so most runs finish without a mistake.`)
    : ok > .05 ? t(`做 ${d} 步後，全部做對的機會是 ${chance}，錯的時候多過對的，要重複很多次才能找出答案。`, `After ${d} steps the chance that everything is right is ${chance}, so you must repeat many times to find the answer.`)
      : t(`做 ${d} 步後，全部做對的機會是 ${chance}，幾乎每次都會出錯。步數或一起算的位元太多了，需要更準的操作，或能一邊算一邊改錯的技術（量子錯誤更正）。`, `After ${d} steps the chance that everything is right is ${chance}, so nearly every run fails. There are too many steps or qubits: it needs more precise operations, or a way to fix mistakes while computing (quantum error correction).`)
  const y = 24 + (H - 24) * (1 - ok)
  return <LabFrame title={t('量子電腦能連做幾步不出錯？', 'How many steps can a quantum computer take without a mistake?')}
    intro={t('量子位元是量子電腦記資料的最小單位，放久了會忘記自己原本的狀態。改改看下面的條件，看「從頭到尾全部做對」的機會怎麼變。', 'A qubit is the smallest piece of memory in a quantum computer, and it forgets its state as time passes. Change the settings below and watch the chance of getting everything right.')}
    controls={<>
      <Slider label={t('位元的能量能留多久（T₁）', 'How long a qubit keeps its energy (T₁)')} min={1} max={3} step={.02} value={a} onChange={setA} show={`${sig(t1)} µs`} />
      <Slider label={t('位元能記多久（T₂）', 'How long a qubit remembers (T₂)')} min={1} max={3} step={.02} value={b} onChange={setB} show={want > t2 ? t(`${sig(t2)} µs（最多是 T₁ 的 2 倍）`, `${sig(t2)} µs (capped at 2 × T₁)`) : `${sig(t2)} µs`} />
      <Slider label={t('每一步花多久（閘時間）', 'How long each step takes (gate time)')} min={1} max={3} step={.02} value={g} onChange={setG} show={`${sig(ns)} ns`} />
      <Slider label={t('操作本身失誤的機會（控制誤差）', 'Chance the operation itself slips (control error)')} min={-5} max={-1} step={.05} value={c} onChange={setC} show={`${pct(ctl)} %`} />
      <Slider label={t('幾個位元一起算（n）', 'How many qubits work together (n)')} min={1} max={100} step={1} value={n} onChange={setN} show={`${n}`} />
      <Slider label={t('要做幾步（電路深度 d）', 'How many steps (circuit depth d)')} min={1} max={max} step={1} value={d} onChange={setD} show={`${d}`} />
    </>}
    readouts={<>
      <Readout label={t('每一步因為「忘記」而出錯的機會', 'Chance per step of a forgetting error')} value={pct(dec)} unit="%" />
      <Readout label={t('每一步出錯的總機會（p）', 'Total chance of error per step (p)')} value={pct(p)} unit="%" alert={p > .01} />
      <Readout label={t('從頭到尾全部做對的機會', 'Chance everything is right')} value={pct(ok)} unit="%" alert={ok < .5} />
      <Readout label={t('做對機會剩一半時的步數', 'Steps until the chance is one half')} value={half > 1e5 ? '> 100000' : sig(half)} unit={t('步', 'steps')} />
    </>}
    verdict={verdict}
    note={t('計算式：退相干（位元忘記狀態）平均錯誤 = 1/2 − e^(−t/T₁)/6 − e^(−t/T₂)/3；總錯誤 p 再併入控制誤差；成功率 ≈ (1 − p)^(n·d)。這是近似：假設每層每個位元各做一個單位元閘、錯誤彼此獨立，沒有計入雙位元閘、串擾、讀取錯誤與錯誤更正。這裡把平均錯誤直接當成每步出錯的機率，沒有換算成包立錯誤率（單位元約大 1.5 倍），所以會略為高估成功率。滑桿起始值為示範，不代表特定機型。', 'Formulas: average decoherence error = 1/2 − e^(−t/T₁)/6 − e^(−t/T₂)/3; the total error p adds control error; success ≈ (1 − p)^(n·d). This is an approximation. It assumes one single-qubit gate per qubit per layer and independent errors, and leaves out two-qubit gates, crosstalk, readout error and error correction. It also uses the average error directly as the chance of failure per step, without converting to the Pauli error rate (about 1.5 times larger for one qubit), so it slightly overstates success. Starting values are examples, not a specific machine.')}>
    <svg className="qc-fig" viewBox={`0 0 ${W} ${narrow ? 300 : 330}`} role="img" aria-label={t(`做 ${d} 步時，全部做對的機會 ${chance}`, `After ${d} steps the chance everything is right is ${chance}`)}>
      <style>{narrow ? '.qc-fig .svg-t{font-size:14px}' : '.qc-fig .svg-t{font-size:17px}'}</style>
      <text x="0" y="15" className="svg-t">{t('從頭到尾全部做對的機會', 'Chance everything is right')}</text>
      <polygon points={`0,${H} ${curve} ${W},${H}`} className="svg-fill" /><polyline points={curve} className="svg-line" /><line x1="0" x2={W} y1={H} y2={H} className="svg-axis" />
      <line x1="0" x2={W} y1={24 + (H - 24) / 2} y2={24 + (H - 24) / 2} className="svg-axis" strokeDasharray="4 5" /><text x={W} y={24 + (H - 24) / 2 - 5} textAnchor="end" className="svg-t">50%</text>
      <line x1={d * px} x2={d * px} y1={y} y2={H} className="svg-axis" /><circle cx={d * px} cy={y} r="7" className="svg-resist" />
      <text x="0" y={H + 19} className="svg-t">{t('0 步', '0 steps')}</text><text x={W} y={H + 19} textAnchor="end" className="svg-t">{t(`${max} 步`, `${max} steps`)}</text>
      <text x="0" y={narrow ? 196 : 240} className="svg-t">{t('每一步的錯誤從哪裡來', 'Where each step’s error comes from')}</text>
      {parts.map(([v, name, cls], i) => { const w = v / sum * W, at = x; x += w; const lx = narrow ? 0 : i * 244, ly = narrow ? 248 + i * 22 : 312
        return <g key={i}><rect x={at} y={narrow ? 204 : 250} width={w} height={narrow ? 22 : 30} className={cls} /><rect x={lx} y={ly - 12} width="14" height="14" className={cls} /><text x={lx + 20} y={ly} className="svg-t">{name} {(v / sum * 100).toFixed(0)}%</text></g> })}
    </svg>
  </LabFrame>
}
