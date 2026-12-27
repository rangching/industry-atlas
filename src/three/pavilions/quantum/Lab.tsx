import { useMemo, useState } from 'react'
import { useT } from '../../../store'
import { LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { decoherence, gateError, halfDepth, success, t2Limit } from './gate'

const sig = (x: number) => x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toPrecision(2)
const pct = (x: number) => x >= .0995 ? (x * 100).toFixed(0) : x >= .001 ? (x * 100).toFixed(2) : x < 1e-6 ? '< 0.0001' : (x * 100).toFixed(4)
export default function Lab() {
  const { t } = useT()
  const [a, setA] = useState(2), [b, setB] = useState(1.9), [g, setG] = useState(1.7), [c, setC] = useState(-3), [n, setN] = useState(20), [d, setD] = useState(30)
  const t1 = 10 ** a, want = 10 ** b, t2 = t2Limit(t1, want), ns = 10 ** g, ctl = 10 ** c // 對數滑桿
  const dec = decoherence(ns / 1000, t1, t2), p = gateError(ns / 1000, t1, t2, ctl), ok = success(p, n, d), half = halfDepth(p, n)
  const W = 720, H = 190, max = 200, px = W / max
  const curve = useMemo(() => Array.from({ length: 201 }, (_, i) => `${(i * px).toFixed(1)},${(24 + (H - 24) * (1 - success(p, n, i))).toFixed(1)}`).join(' '), [p, n])
  const parts = [[-Math.expm1(-ns / 1000 / t1) / 6, t('能量流失（T₁）', 'Energy loss (T₁)'), 'svg-resist'], [-Math.expm1(-ns / 1000 / t2) / 3, t('相位變亂（T₂）', 'Phase scramble (T₂)'), 'svg-fill'], [ctl, t('控制誤差', 'Control error'), 'svg-wafer']] as const
  const sum = parts.reduce((s, q) => s + q[0], 0); let x = 0
  const verdict = ok > .5 ? t(`這段電路多半能跑完。深度加到約 ${sig(half)} 層，成功率才會掉到一半。`, `Most runs finish without an error. The success rate falls to one half at about ${sig(half)} layers.`)
    : ok > .05 ? t('錯誤已經蓋過一半以上的結果，要靠多次重複、錯誤緩解才讀得出答案。', 'More than half of the runs contain an error. You need many repeats and error mitigation to read the answer.')
      : t('幾乎每次都會出錯。電路太深或位元太多，需要更好的閘或量子錯誤更正。', 'Nearly every run fails. The circuit is too deep or too wide, so it needs better gates or quantum error correction.')
  const y = 24 + (H - 24) * (1 - ok)
  return <LabFrame title={t('量子電路能撐多深？', 'How deep can a quantum circuit go?')}
    intro={t('量子位元會隨時間忘記自己的狀態。調整相干時間、閘的速度與誤差，看整段電路全部不出錯的機率怎麼掉。', 'Qubits forget their state over time. Change the coherence times, gate speed and gate error, then watch how the chance of an error-free circuit drops.')}
    controls={<>
      <Slider label={t('能量壽命 T₁', 'Energy lifetime T₁')} min={1} max={3} step={.02} value={a} onChange={setA} show={`${sig(t1)} µs`} />
      <Slider label={t('相位壽命 T₂', 'Phase lifetime T₂')} min={1} max={3} step={.02} value={b} onChange={setB} show={want > t2 ? t(`${sig(t2)} µs（上限 2·T₁）`, `${sig(t2)} µs (limit 2·T₁)`) : `${sig(t2)} µs`} />
      <Slider label={t('每個閘的時間', 'Time per gate')} min={1} max={3} step={.02} value={g} onChange={setG} show={`${sig(ns)} ns`} />
      <Slider label={t('控制造成的閘錯誤', 'Gate error from control')} min={-5} max={-1} step={.05} value={c} onChange={setC} show={`${pct(ctl)} %`} />
      <Slider label={t('量子位元數 n', 'Number of qubits n')} min={1} max={100} step={1} value={n} onChange={setN} show={`${n}`} />
      <Slider label={t('電路深度 d（層）', 'Circuit depth d (layers)')} min={1} max={max} step={1} value={d} onChange={setD} show={`${d}`} />
    </>}
    readouts={<>
      <Readout label={t('退相干錯誤／閘', 'Decoherence error per gate')} value={pct(dec)} unit="%" />
      <Readout label={t('總錯誤 p／閘', 'Total error p per gate')} value={pct(p)} unit="%" alert={p > .01} />
      <Readout label={t('整段電路成功率', 'Whole-circuit success')} value={pct(ok)} unit="%" alert={ok < .5} />
      <Readout label={t('成功率剩一半的深度', 'Depth at 50% success')} value={half > 1e5 ? '> 100000' : sig(half)} unit={t('層', 'layers')} />
    </>}
    verdict={verdict}
    note={t('計算式：退相干平均錯誤 = 1/2 − e^(−t/T₁)/6 − e^(−t/T₂)/3；總錯誤 p 再併入控制誤差；成功率 ≈ (1 − p)^(n·d)。這是近似：假設每層每個位元各做一個單位元閘、錯誤彼此獨立，沒有計入雙位元閘、串擾、讀取錯誤與錯誤更正。這裡把平均錯誤直接當成每步出錯的機率，沒有換算成包立錯誤率（單位元約大 1.5 倍），所以會略為高估成功率。滑桿起始值為示範，不代表特定機型。', 'Formulas: average decoherence error = 1/2 − e^(−t/T₁)/6 − e^(−t/T₂)/3; the total error p adds control error; success ≈ (1 − p)^(n·d). This is an approximation. It assumes one single-qubit gate per qubit per layer and independent errors, and leaves out two-qubit gates, crosstalk, readout error and error correction. It also uses the average error directly as the chance of failure per step, without converting to the Pauli error rate (about 1.5 times larger for one qubit), so it slightly overstates success. Starting values are examples, not a specific machine.')}>
    <svg viewBox={`0 0 ${W} 330`} role="img" aria-label={t(`深度 ${d} 時成功率 ${pct(ok)}%`, `Success ${pct(ok)}% at depth ${d}`)}>
      <text x="0" y="14" className="svg-t">{t('全部不出錯的機率', 'Chance of no error at all')}</text>
      <polygon points={`0,${H} ${curve} ${W},${H}`} className="svg-fill" /><polyline points={curve} className="svg-line" /><line x1="0" x2={W} y1={H} y2={H} className="svg-axis" />
      <line x1="0" x2={W} y1={24 + (H - 24) / 2} y2={24 + (H - 24) / 2} className="svg-axis" strokeDasharray="4 5" /><text x={W} y={24 + (H - 24) / 2 - 5} textAnchor="end" className="svg-t">50%</text>
      <line x1={d * px} x2={d * px} y1={y} y2={H} className="svg-axis" /><circle cx={d * px} cy={y} r="7" className="svg-resist" />
      <text x="0" y={H + 18} className="svg-t">{t('深度 0', 'Depth 0')}</text><text x={W} y={H + 18} textAnchor="end" className="svg-t">{max}</text>
      <text x="0" y="244" className="svg-t">{t('每個閘的錯誤從哪裡來', 'Where each gate error comes from')}</text>
      {parts.map(([v, name, cls], i) => { const w = v / sum * W, at = x; x += w; return <g key={i}><rect x={at} y="254" width={w} height="30" className={cls} /><rect x={i * 236} y="300" width="14" height="14" className={cls} /><text x={i * 236 + 20} y="312" className="svg-t">{name} {(v / sum * 100).toFixed(0)}%</text></g> })}
    </svg>
  </LabFrame>
}
