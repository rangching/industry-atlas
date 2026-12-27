import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { db, dbm, range, roundTrip } from './radar'

const BANDS = [['s', 'S', .1], ['c', 'C', .055], ['x', 'X', .032]] as const
const REF = range(20e3, db(32), .1, 1, dbm(-105)) // 原本設定：20 kW、32 dBi、S 頻段、1 m²、−105 dBm，比較的基準固定不變
const KMAX = 240 // 圓圖固定比例尺的最外圈（km）
const km = (m: number) => m >= 1e5 ? (m / 1e3).toFixed(0) : (m / 1e3).toFixed(1)
export default function Lab() {
  const { t } = useT()
  const [k, setK] = useLab('k', 1), [pt, setPt] = useLab('pt', 20), [g, setG] = useLab('g', 32), [band, setBand] = useLab('band', 's'), [sg, setSg] = useLab('sg', 0), [pm, setPm] = useLab('pm', -105)
  const wl = BANDS.find(b => b[0] === band)![2], R = (m: number) => range(pt * 1e3 * m, db(g), wl, 10 ** sg, dbm(pm)), r0 = REF, r = R(k), same = Math.abs(r / r0 - 1) < 1e-9
  const narrow = useNarrow()
  const L = narrow
    ? { W: 320, H: 340, x0: 34, w: 274, base: 106, top: 26, cx: 160, cy: 234, R: 80, cap: 334 }
    : { W: 720, H: 344, x0: 46, w: 300, base: 250, top: 40, cx: 546, cy: 168, R: 138, cap: 334 }
  const X = (m: number) => L.x0 + (m - 1) / 15 * L.w, Y = (q: number) => L.base - (q - 1) / 3 * (L.base - L.top)
  // 曲線只畫到目前的倍數：往上推才看得到走向
  const curve = Array.from({ length: (k - 1) * 5 + 1 }, (_, i) => { const m = 1 + i / 5; return `${X(m).toFixed(1)},${Y(m ** .25).toFixed(1)}` }).join(' ')
  const rad = (m: number) => Math.min(1, m / 1e3 / KMAX) * L.R, sigma = 10 ** sg, out = r / 1e3 > KMAX
  const verdict = k === 1 && !same ? t(`和原本設定相比，距離變成 ${(r / r0).toFixed(2)} 倍。這些因素在公式裡都被開了根號，所以改很多，距離只多一些。`, `Compared with the starting settings, range is now ${(r / r0).toFixed(2)}×. Each factor sits under a root in the formula, so a large change gives a much smaller gain in range.`)
    : k === 1 ? t('現在是原本的聲量。先猜猜看：把功率倍數往上推，看得到的距離會變幾倍？', 'This is the starting loudness. Guess first: if you push the power up, how many times farther can the radar see?')
    : t(`只把功率變成 ${k} 倍，距離只變成 ${(k ** .25).toFixed(2)} 倍。電波去的路上越散越開，回來的路上又散一次，所以回波弱得非常快。`, `Raising only the power ${k}× makes range just ${(k ** .25).toFixed(2)}×. The wave spreads out on the way there and again on the way back, so the echo gets weak very quickly.`) + (Math.abs(r / r0 - k ** .25) > .005 ? t(`加上其他改動，和原本設定相比是 ${(r / r0).toFixed(2)} 倍。`, ` With your other changes, range is ${(r / r0).toFixed(2)}× the starting settings.`) : '')
  return <LabFrame title={t('功率變成 16 倍，雷達能看多遠？', 'With 16× the power, how far can radar see?')}
    intro={t('機鼻裡的雷達天線做的事，很像在山谷喊話聽回音：送出電波，再聽很微弱的回波。改改看喊多大聲、天線和目標，看最遠能發現多遠的東西。', 'The radar antenna in the nose works much like shouting in a valley and listening for the echo: it sends a radio wave and waits for a faint return. Change how loud it shouts, the antenna and the target to see how far it can detect things.')}
    controls={<>
      <Slider label={t('聲量放大幾倍（功率倍數）', 'Times louder (power multiplier)')} min={1} max={16} step={1} value={k} onChange={setK} show={`× ${k}`} />
      <Slider label={t('雷達原本喊多大聲（發射功率 Pt）', 'How loud the radar shouts (transmit power Pt)')} min={1} max={100} step={1} value={pt} onChange={setPt} show={`${pt} kW`} />
      <Slider label={t('天線聚光能力（增益 G）', 'How tightly the antenna focuses (gain G)')} min={20} max={45} step={.5} value={g} onChange={setG} show={`${g.toFixed(1)} dBi`} />
      <Choice label={t('用哪種電波（頻段與波長）', 'Which radio wave (band and wavelength)')} value={band} onChange={setBand} options={BANDS.map(([id, n, l]) => [id, t(`${n} 頻段（約 ${(l * 100).toFixed(1)} cm）`, `${n} band (about ${(l * 100).toFixed(1)} cm)`)])} />
      <Slider label={t('目標在雷達眼中多大（反射截面積 σ）', 'How big the target looks to radar (cross-section σ)')} min={-1} max={2} step={.05} value={sg} onChange={setSg} show={`${sigma >= 10 ? sigma.toFixed(0) : sigma.toFixed(2)} m²`} />
      <Slider label={t('耳朵多靈：聽得到的最弱回波（Pmin）', 'How sharp the ears are: faintest echo heard (Pmin)')} min={-120} max={-90} step={1} value={pm} onChange={setPm} show={`${pm} dBm`} />
    </>}
    readouts={<>
      <Readout label={t('最遠能發現多遠', 'Farthest it can detect')} value={km(r)} unit="km" />
      <Readout label={t('原本設定能發現多遠', 'Range with starting settings')} value={km(r0)} unit="km" />
      <Readout label={t('距離變成幾倍', 'Range multiplier')} value={(r / r0).toFixed(2)} unit="×" />
      <Readout label={t('電波一去一回要多久', 'Round-trip time')} value={(roundTrip(r) * 1e3).toFixed(2)} unit="ms" />
    </>}
    verdict={verdict}
    note={t('計算式：R = [Pt·G²·λ²·σ ÷ ((4π)³·Pmin)]^(1/4)。這是教科書的簡化版本，假設自由空間與單一脈衝，沒有計入大氣衰減、雜波、地球曲率與系統損耗，所以實際距離會短得多。所有數值都是通用示範值，不對應任何現役裝備。圓圖用固定的公里比例尺，最外圈 240 km。分貝單位（dBi、dBm）是把很大或很小的倍數縮寫成好讀的數字。', 'Formula: R = [Pt·G²·λ²·σ ÷ ((4π)³·Pmin)]^(1/4). This simplified textbook form assumes free space and a single pulse. It ignores atmospheric loss, clutter, Earth curvature and system losses, so real ranges are much shorter. All values are generic examples and do not describe any equipment in service. The circle chart uses a fixed kilometer scale with an outer ring of 240 km. Decibel units (dBi, dBm) are a short way to write very large or very small ratios.')}>
    <svg className="df-radar" viewBox={`0 0 ${L.W} ${L.H}`} role="img" aria-label={t(`功率 ${k} 倍，最遠 ${km(r)} km，是原本 ${km(r0)} km 的 ${(r / r0).toFixed(2)} 倍`, `Power ${k}×: range ${km(r)} km, ${(r / r0).toFixed(2)}× the starting ${km(r0)} km`)}>
      <style>{narrow ? '.df-radar .svg-t{font-size:14px}' : '.df-radar .svg-t{font-size:17px}'}</style>
      {/* 功率倍數 → 距離倍數 */}
      <text x="0" y="16" className="svg-t">{narrow ? t('距離幾倍（橫軸是功率倍數）', 'Range multiplier vs. power') : t('距離變成幾倍', 'Range multiplier')}</text>
      <line x1={L.x0} x2={L.x0 + L.w} y1={L.base} y2={L.base} className="svg-axis" />
      {[1, 2, 3, 4].map(q => <g key={q}><line x1={L.x0} x2={L.x0 + L.w} y1={Y(q)} y2={Y(q)} className="svg-axis" strokeDasharray="4 5" opacity=".5" /><text x={L.x0 - 6} y={Y(q) + 5} textAnchor="end" className="svg-t">{q}×</text></g>)}
      {[1, 4, 8, 12, 16].map(m => <text key={m} x={X(m)} y={L.base + 19} textAnchor="middle" className="svg-t">{m}</text>)}{!narrow && <text x={L.x0 + L.w / 2} y={L.base + 39} textAnchor="middle" className="svg-t">{t('功率倍數', 'Power multiplier')}</text>}
      {k > 1 && <polyline points={curve} className="svg-line" />}<circle cx={X(k)} cy={Y(k ** .25)} r="7" className="svg-resist" />
      {/* 偵測範圍：固定公里比例尺，虛線是功率 1 倍 */}
      <circle cx={L.cx} cy={L.cy} r={rad(r)} className="svg-fill" /><circle cx={L.cx} cy={L.cy} r={rad(r)} className="svg-line" />
      {[80, 160, 240].map(v => <circle key={v} cx={L.cx} cy={L.cy} r={v / KMAX * L.R} fill="none" className="svg-axis" opacity=".7" />)}
      <circle cx={L.cx} cy={L.cy} r={rad(r0)} fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth="2" strokeDasharray="6 5" /><circle cx={L.cx} cy={L.cy} r="5" className="svg-resist" />
      {[80, 160, 240].map(v => <text key={v} x={L.cx} y={L.cy - v / KMAX * L.R + 4} textAnchor="middle" className="svg-t" style={{ stroke: 'var(--sheet)', strokeWidth: 5, paintOrder: 'stroke' }}>{v === KMAX ? `${KMAX} km` : v}</text>)}
      {out && <text x={L.cx} y={L.cy + 26} textAnchor="middle" className="svg-t" style={{ fill: 'var(--ink)', fontWeight: 700 }}>{t('超出圖外', 'Off the chart')}</text>}
      <text x={L.cx} y={L.cap} textAnchor="middle" className="svg-t">{t(`實線 ${km(r)} km　虛線（原本）${km(r0)} km`, `Solid ${km(r)} km · Dashed (start) ${km(r0)} km`)}</text>
    </svg>
  </LabFrame>
}
