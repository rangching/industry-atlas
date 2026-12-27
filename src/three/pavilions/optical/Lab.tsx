import { useId } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { BANDS, CONN_DB, MM_LIMIT_KM, SPLICE_DB, SPLICE_KM, TIGHT_DB, loss, mW, maxKm, modalLimited, profile, splices, type Pt } from './link'

const nice = (span: number) => { const p = 10 ** Math.floor(Math.log10(span / 5)); return [1, 2, 5, 10].find(k => k * p >= span / 5)! * p }
const ticks = (a: number, b: number) => { const s = nice(b - a), out: number[] = []; for (let v = Math.ceil(a / s - 1e-6) * s; v <= b + 1e-9; v += s) out.push(Math.round(v * 1000) / 1000); return out }
const power = (dbm: number) => { const m = mW(dbm); return m >= 1 ? `${m.toFixed(2)} mW` : m * 1000 >= .1 ? `${(m * 1000).toFixed(m < .01 ? 2 : 0)} µW` : `${(m * 1e6).toFixed(m * 1e6 < 10 ? 2 : 0)} nW` }
const signed = (v: number, d = 1) => v.toFixed(d).replace('-', '−')

export default function Lab() {
  const { t, b } = useT(), uid = useId().replace(/:/g, ''), narrow = useNarrow()
  const W = narrow ? 320 : 560, H = 320, L = narrow ? 36 : 46, R = narrow ? 10 : 16, T = 28, B = 44
  const [bid, setBid] = useLab('bid', '1310'), band = BANDS.find(x => x.id === bid)!
  const [tx, setTx] = useLab('tx', 0), [km, setKm] = useLab('km', 10), [conns, setConns] = useLab('conns', 2), [sens, setSens] = useLab('sens', -14)
  const pick = (id: string) => { const next = BANDS.find(x => x.id === id)!; setBid(id); setKm(v => Math.min(v, next.maxKm)) }
  const total = loss(band.loss, km, conns), rx = tx - total, margin = rx - sens, reach = maxKm(tx, sens, band.loss, conns), ns = splices(km)
  const short = band.id === '850'
  const dist = (v: number) => short ? `${Math.round(v * 1000)} m` : `${Number.isInteger(v) ? v : v.toFixed(1)} km`
  const modal = modalLimited(bid, km)
  const verdict = margin < 0 ? t('收不到：光傳到另一端時已經太弱，接收器讀不出來。要縮短距離、少接幾個接頭，或換更靈敏的接收器。', 'Link fails: the light is too weak for the receiver to read at the far end. Shorten the fiber, remove connectors or use a more sensitive receiver.')
    : modal ? t('光的強度還夠，但高速模組在 OM4 上超過約 100 m，常因不同路徑的光到達時間不同而讀不清楚，實際多半不能通。', 'There is enough light, but beyond about 100 m on OM4 high-speed links usually fail because light taking different paths arrives at different times.')
      : margin < TIGHT_DB ? t(`勉強可以通：多出來的不到 ${TIGHT_DB} dB，光纖老化、折得太彎或接頭髒了就可能斷線。`, `It works, barely: less than ${TIGHT_DB} dB to spare. Aging, a tight bend or a dirty connector could break it.`)
        : t('收得到，而且多出不少：就算接頭弄髒、日後修補幾次，這條線路仍然能用。', 'It works with plenty to spare: a dirty connector or a few repairs later would still be fine.')

  const xMax = Math.max(km * 1.18, band.maxKm * .12), yMax = tx + 2, yMin = Math.min(rx, sens) - 3
  const X = (v: number) => L + (v / xMax) * (W - L - R), Y = (v: number) => T + ((yMax - v) / (yMax - yMin)) * (H - T - B)
  const pts = profile(tx, band.loss, km, conns), line = pts.map(([x, p]) => `${X(x).toFixed(1)},${Y(p).toFixed(1)}`).join(' ')
  // 第一次掉到靈敏度以下的位置
  let cross: Pt | null = tx < sens ? [0, tx] : null
  for (let i = 1; !cross && i < pts.length; i++) if (pts[i][1] < sens) { const [a, c] = [pts[i - 1], pts[i]]; cross = [a[0] + (c[0] - a[0]) * ((a[1] - sens) / (a[1] - c[1] || 1)), sens] }
  const conAt = Array.from({ length: conns }, (_, i) => conns > 1 ? (km * i) / (conns - 1) : 0)
  const endLeft = X(km) > W * .62

  const from = X(MM_LIMIT_KM)
  return <LabFrame title={t('光在光纖裡走這麼遠，還看得到嗎？', 'After that much fiber, can the receiver still see the light?')}
    intro={t('光每走一段、每過一個接頭都會變弱一些。dB 是「變弱多少」的單位，每少 3 dB，光大約剩一半；dBm 是光的強度（0 dBm＝1 mW）。調整下面的設定，看另一端還收不收得到。', 'Light gets weaker along the fiber and at every connector. dB measures fading: every 3 dB lost is about half the light. dBm is the light level (0 dBm = 1 mW). Change the settings and see whether the far end still gets it.')}
    controls={<>
      <Choice label={t('哪一種光與光纖（波長）', 'Kind of light and fiber (wavelength)')} value={bid} onChange={pick} options={BANDS.map(x => [x.id, b(x.name)])} />
      <Slider label={t('送出的光多強（發射功率）', 'How strong the light starts (launch power)')} min={-5} max={5} step={.5} value={tx} onChange={setTx} show={`${tx > 0 ? '+' : ''}${signed(tx)} dBm`} />
      <Slider label={t('光纖多長', 'Fiber length')} min={0} max={band.maxKm} step={band.step} value={km} onChange={v => setKm(Math.round(v * 100) / 100)} show={dist(km)} />
      <Slider label={t('中途接幾個接頭', 'Connectors along the way')} min={0} max={8} step={1} value={conns} onChange={setConns} show={`${conns}`} />
      <Slider label={t('接收器最弱讀得到多少（靈敏度，越負越厲害）', 'Weakest light it can read (sensitivity, lower is better)')} min={-28} max={-5} step={1} value={sens} onChange={setSens} show={`${signed(sens, 0)} dBm`} />
    </>}
    readouts={<>
      <Readout label={t('路上總共變弱多少（總損耗）', 'Total fading on the way (loss)')} value={total.toFixed(1)} unit="dB" />
      <Readout label={t(`另一端收到多強（接收功率，${power(rx)}）`, `Light arriving (received power, ${power(rx)})`)} value={signed(rx)} unit="dBm" alert={margin < 0} />
      <Readout label={t('比最低要求多出多少（餘裕）', 'Spare above the minimum (margin)')} value={signed(margin)} unit="dB" alert={margin < TIGHT_DB} />
      <Readout label={short ? t('最遠可到（受到達時間差限制）', 'Farthest reach (limited by arrival spread)') : t('照這樣最遠可到', 'Farthest reach with these settings')} value={short ? (reach > MM_LIMIT_KM ? t(`約 ${MM_LIMIT_KM * 1000}`, `about ${MM_LIMIT_KM * 1000}`) : `${Math.round(reach * 1000)}`) : reach.toFixed(1)} unit={short ? 'm' : 'km'} alert={modal} />
    </>}
    verdict={verdict}
    note={t(`接收功率 = 發射功率 − 光纖衰減 × 長度 − 接頭數 × ${CONN_DB} dB − 熔接點 × ${SPLICE_DB} dB（每 ${SPLICE_KM} km 一點，目前 ${ns} 點）。本例衰減 ${band.loss} dB/km；mW = 10^(dBm ÷ 10)；dB 每少 3 約剩一半。簡化假設：只計算功率損耗，未計色散、雜訊等代價；多模光纖還受模態頻寬限制：高速模組在 OM4 上常只規範 50–100 m，比功率算出來的短得多，本頁超過 ${MM_LIMIT_KM * 1000} m 就提醒。單模光纖採 G.652D 規格。圖上把接頭平均分布在沿線；「最遠可到」則是把所有接頭與熔接都算進去。衰減取光纖原廠規格上限，接頭與熔接取常用估算值，實際以規格書為準。`, `Received = launch − fiber loss × length − connectors × ${CONN_DB} dB − splices × ${SPLICE_DB} dB (one every ${SPLICE_KM} km, ${ns} here). Fiber loss here is ${band.loss} dB/km; mW = 10^(dBm ÷ 10); every 3 dB lost leaves about half. Simplifications: power loss only, without dispersion or noise penalties. Multimode reach is also capped by modal bandwidth: high-speed modules on OM4 are often specified for only 50–100 m, so this page warns beyond ${MM_LIMIT_KM * 1000} m. Single-mode values are for G.652D fiber. The plot spreads the connectors along the fiber; the furthest reach counts all of them. Fiber loss uses manufacturer maximums; connector and splice losses are common budgeting values. Check the datasheet for real designs.`)}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`沿光纖的功率下降圖：起點 ${signed(tx)} dBm，終點 ${signed(rx)} dBm，靈敏度 ${signed(sens, 0)} dBm，${margin < 0 ? '收不到' : modal ? '功率夠，但超過多模光纖常見距離' : '收得到'}`, `Power along the fiber: starts at ${signed(tx)} dBm, ends at ${signed(rx)} dBm, sensitivity ${signed(sens, 0)} dBm, ${margin < 0 ? 'link fails' : modal ? 'enough power but beyond the usual multimode reach' : 'link works'}`)}>
      <defs>
        <clipPath id={uid + 'ok'}><rect x="0" y="0" width={W} height={Y(sens)} /></clipPath>
        <clipPath id={uid + 'no'}><rect x="0" y={Y(sens)} width={W} height={H} /></clipPath>
      </defs>
      <rect x={L} y={Y(sens)} width={W - L - R} height={Math.max(0, H - B - Y(sens))} className="svg-fill" />
      {short && xMax > MM_LIMIT_KM && <rect x={from} y={T} width={Math.max(0, W - R - from)} height={H - B - T} style={{ fill: 'var(--cut)', opacity: .07 }} />}
      {ticks(yMin, yMax).map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="svg-axis" /><text x={L - 6} y={Y(v) + 5} textAnchor="end" className="svg-t">{signed(v, 0)}</text></g>)}
      {ticks(0, short ? xMax * 1000 : xMax).map(v => <text key={v} x={X(short ? v / 1000 : v)} y={H - B + 18} textAnchor="middle" className="svg-t">{v}</text>)}
      <text x="4" y="14" className="svg-t">{t('光的強度 dBm', 'Light level, dBm')}</text>
      <text x={W - R} y={H - 6} textAnchor="end" className="svg-t">{t(`沿光纖的距離（${short ? 'm' : 'km'}）`, `Distance along the fiber (${short ? 'm' : 'km'})`)}</text>
      <line x1={L} x2={W - R} y1={Y(sens)} y2={Y(sens)} style={{ stroke: 'var(--ink)', strokeWidth: 1.5, strokeDasharray: '7 5' }} />
      <text x={L + 8} y={Y(sens) - 7} className="svg-t" style={{ fill: 'var(--ink)', fontWeight: 700 }}>{narrow ? t(`靈敏度 ${signed(sens, 0)} dBm（線下收不到）`, `Sensitivity ${signed(sens, 0)} dBm (lost below)`) : t(`靈敏度 ${signed(sens, 0)} dBm，低於這條線就收不到`, `Sensitivity ${signed(sens, 0)} dBm. Below this line it is lost`)}</text>
      <polyline points={line} fill="none" clipPath={`url(#${uid}ok)`} style={{ stroke: 'var(--enamel)', strokeWidth: 3, strokeLinejoin: 'round' }} />
      <polyline points={line} fill="none" clipPath={`url(#${uid}no)`} className="svg-line" style={{ strokeWidth: 3.5 }} />
      {conAt.map((x, i) => <rect key={i} x={X(x) - 3} y={H - B - 9} width="6" height="9" style={{ fill: 'var(--ink)' }} />)}
      {conns > 0 && <text x={W - R} y="14" textAnchor="end" className="svg-t">{t('▮ 接頭位置', '▮ connector positions')}</text>}
      {short && xMax > MM_LIMIT_KM && <><line x1={from} x2={from} y1={T} y2={H - B} style={{ stroke: 'var(--cut)', strokeDasharray: '2 4' }} />
        <text x={W - R - 4} y={T + 14} textAnchor="end" className="svg-t" style={{ fill: 'var(--cut)', fontWeight: 700 }}>{t('超過 100 m 常讀不清楚', 'Past 100 m: often unreadable')}</text></>}
      {cross && <g><line x1={X(cross[0])} x2={X(cross[0])} y1={Y(sens)} y2={H - B} style={{ stroke: 'var(--cut)', strokeWidth: 1.5, strokeDasharray: '3 3' }} />
        <circle cx={X(cross[0])} cy={Y(sens)} r="5.5" style={{ fill: 'var(--cut)', stroke: 'var(--sheet)', strokeWidth: 2 }} />
        <text x={X(cross[0]) + (X(cross[0]) > 190 ? -8 : 8)} y={Y(sens) + 18} textAnchor={X(cross[0]) > 190 ? 'end' : 'start'} className="svg-t" style={{ fill: 'var(--cut)', fontWeight: 700 }}>{t('在這裡掉到線下', 'drops below here')}</text></g>}
      <circle cx={X(0)} cy={Y(tx)} r="5" style={{ fill: 'var(--ink)' }} />
      <text x={X(0) + 8} y={Y(tx) - 7} className="svg-t">{t('發射端', 'Transmitter')}</text>
      <circle cx={X(km)} cy={Y(rx)} r="5.5" style={{ fill: margin < 0 ? 'var(--cut)' : 'var(--enamel)', stroke: 'var(--sheet)', strokeWidth: 2 }} />
      <text x={X(km) + (endLeft ? -6 : 6)} y={Y(rx) + 22} textAnchor={endLeft ? 'end' : 'start'} className="svg-t" style={{ fill: 'var(--ink)', fontWeight: 700 }}>{t(`接收端 ${signed(rx)} dBm`, `Receiver ${signed(rx)} dBm`)}</text>
    </svg>
  </LabFrame>
}
