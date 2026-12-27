import { useId } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { GEO_H, RE, capFraction, centralAngle, coverage, delay, period, slant } from './orbit'

const num = (v: number, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
// 主圖與 GEO 對照圖分成兩張 SVG 上下排。手機的主圖用窄版（1 單位約 1 px）
const WIDE = { W: 460, H: 340, satY: 44, halfW: 185, drop: 232, font: 16 }
const SLIM = { W: 310, H: 220, satY: 40, halfW: 128, drop: 124, font: 13 }

export default function Lab() {
  const { t } = useT(), clip = useId(), slim = useNarrow()
  const { W: GW, H: GH, satY, halfW, drop, font } = slim ? SLIM : WIDE, CX = GW / 2
  const [orbit, setOrbit] = useLab('orbit', 'leo'), [alt, setAlt] = useLab('alt', 550), [elev, setElev] = useLab('elev', 25)
  const geo = orbit === 'geo', h = geo ? GEO_H : alt
  const lam = centralAngle(h, elev), r = coverage(h, elev), d = slant(h, elev), T = period(h) / 60, ms = delay(h) * 1000, geoMs = delay(GEO_H) * 1000
  const share = capFraction(h, elev) * 100, shareText = num(share, share < 10 ? 1 : 0)

  const verdict = geo
    ? t(`GEO：一顆衛星就能一直停在同一大片地區上空（約占地表 ${shareText}%），但訊號走一趟至少要 ${num(ms)} 毫秒，大約是 550 公里低軌的 ${num(ms / (delay(550) * 1000))} 倍。`,
      `GEO: one satellite stays over the same huge region (about ${shareText}% of Earth), but a one-way trip takes at least ${num(ms)} ms, about ${num(ms / (delay(550) * 1000))} times as long as from 550 km.`)
    : h < 800
      ? t(`低軌：訊號走一趟只要 ${num(ms, 1)} 毫秒，但一顆衛星只照顧得到半徑 ${num(r)} 公里的地方，而且約 ${num(T)} 分鐘就繞地球一圈、很快飛過頭頂，要很多顆衛星接力。`,
        `Low orbit: a one-way trip takes only ${num(ms, 1)} ms, but one satellite reaches just ${num(r)} km around the point below it. It circles Earth in about ${num(T)} minutes and soon passes by, so many satellites must take turns.`)
      : t(`較高的低軌：同樣仰角下，一顆衛星照顧的範圍比低處大；現在半徑是 ${num(r)} 公里。代價是訊號走一趟要 ${num(ms, 1)} 毫秒，路愈遠訊號也愈弱。`,
        `Higher low orbit: at the same elevation angle one satellite covers more than a lower one; the radius is now ${num(r)} km. The price is a ${num(ms, 1)} ms one-way trip and a weaker signal over the longer path.`)

  /* 主圖：依比例。比例尺同時容得下高度與覆蓋寬度 */
  const k = Math.min(halfW / Math.max(1, RE * Math.sin(lam) * 1.12), drop / (h + RE * (1 - Math.cos(lam))))
  const Rp = RE * k, gy = satY + h * k, cy = gy + Rp
  const on = (a: number): [number, number] => [CX + Rp * Math.sin(a), cy - Rp * Math.cos(a)]
  const L = on(-lam), R = on(lam), S: [number, number] = [CX, satY]
  const large = lam * 2 > Math.PI ? 1 : 0, arc = `M${L} A${Rp} ${Rp} 0 ${large} 1 ${R}`
  // 邊緣的地平線（切線）與最低仰角
  const tx = Math.cos(lam), ty = Math.sin(lam), e = (elev * Math.PI) / 180
  const tl = slim ? 44 : 62, arcR = slim ? 26 : 34, tangent = [R[0] - tx * tl, R[1] - ty * tl]
  const toSat = Math.atan2(S[1] - R[1], S[0] - R[0]), horiz = Math.atan2(-ty, -tx)
  const ea = (a: number, q: number) => `${R[0] + Math.cos(a) * q},${R[1] + Math.sin(a) * q}`

  /* 小圖：地球、目前軌道、GEO，同一比例尺（圓心在原點，畫的時候再平移） */
  const ik = 84 / (RE + GEO_H), re = RE * ik, ro = (RE + h) * ik
  const bar = (v: number) => Math.max(1.5, (v / geoMs) * 194)

  return <LabFrame title={t('衛星飛多高，差在哪裡？', 'How high should the satellite fly?')}
    intro={t('調整衛星飛多高、地面天線要抬多高才收得到，看繞地球一圈多久、訊號要走多久，以及一顆衛星能服務多大一塊地方。', 'Change how high the satellite flies and how far the ground antenna must tilt up, then compare the time for one orbit, the signal time and the area one satellite can serve.')}
    controls={<>
      <Choice label={t('衛星放在哪種軌道', 'Kind of orbit')} value={orbit} onChange={setOrbit} options={[['leo', t('低軌 LEO（高度自己調）', 'Low Earth orbit (set the height)')], ['geo', t('地球靜止軌道 GEO', 'Geostationary orbit (GEO)')]]} />
      {!geo && <Slider label={t('衛星飛多高（軌道高度 h）', 'How high it flies (altitude h)')} min={300} max={2000} step={10} value={alt} onChange={setAlt} show={`${num(alt)} km`} />}
      <Slider label={t('天線至少抬幾度才收得到（最低仰角 ε）', 'Lowest usable angle above the horizon (elevation ε)')} min={5} max={60} step={1} value={elev} onChange={setElev} show={`${elev}°`} />
    </>}
    readouts={<>
      <Readout label={t('繞地球一圈要多久（週期 T）', 'Time for one orbit (period T)')} value={T > 180 ? num(T / 60, 1) : num(T, 1)} unit={T > 180 ? t('小時', 'h') : t('分鐘', 'min')} />
      <Readout label={t('訊號走一趟最少要多久（單向延遲）', 'Shortest one-way signal time (delay)')} value={num(ms, ms < 10 ? 2 : 1)} unit={t('毫秒', 'ms')} alert={ms > 50} />
      <Readout label={t('一顆衛星照顧多遠（覆蓋半徑）', 'Reach on the ground (footprint radius)')} value={num(r)} unit={t('公里', 'km')} />
      <Readout label={t('訊號最遠要走多遠（最大斜距）', 'Longest signal path (slant range)')} value={num(d)} unit={t('公里', 'km')} />
    </>}
    verdict={verdict}
    note={t('計算式：週期 T＝2π√(a³/μ)，a＝地球半徑＋高度，μ＝398,600 km³/s²；延遲＝高度÷光速；地心角 λ＝acos(Re·cosε÷(Re＋h))−ε；覆蓋半徑＝Re·λ；斜距由餘弦定理求得。假設球形地球（Re＝6,378 km）、圓軌道。GEO（地球靜止軌道）指赤道上空 35,786 km、看起來固定在天上的圓軌道。延遲只算衛星在正上方時一段電波的傳播時間；實際連線還要加上下鏈、轉送到閘道站、地面網路與設備處理時間。GEO 只能服務中低緯度，高緯度仰角會很低。',
      'Formulas: period T = 2π√(a³/μ) with a = Earth radius + altitude and μ = 398,600 km³/s²; delay = altitude ÷ speed of light; Earth central angle λ = acos(Re·cos ε ÷ (Re + h)) − ε; footprint radius = Re·λ; slant range from the law of cosines. Assumes a spherical Earth (Re = 6,378 km) and circular orbits. GEO (geostationary orbit) is the circular orbit 35,786 km above the equator, where a satellite appears fixed in the sky. Delay counts only one radio leg with the satellite overhead. A real connection adds the downlink, the gateway, the ground network and processing time. GEO serves low and middle latitudes; elevation gets very low near the poles.')}>
    <div style={{ display: 'grid', gap: slim ? 6 : 8, justifyItems: 'center' }}>
    <div style={{ width: '100%' }}>
    <svg viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label={t(`高度 ${num(h)} 公里，覆蓋半徑 ${num(r)} 公里，延遲 ${num(ms, 1)} 毫秒`, `Altitude ${num(h)} km, footprint radius ${num(r)} km, delay ${num(ms, 1)} ms`)}>
      <defs><clipPath id={clip}><rect x="0" y="0" width={GW} height={GH} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <circle cx={CX} cy={cy} r={Rp} className="svg-wafer" />
        <path d={`M${S} L${L} A${Rp} ${Rp} 0 ${large} 1 ${R} Z`} className="svg-fill" />
        <path d={arc} className="svg-line" style={{ strokeWidth: 6, strokeLinecap: 'round' }} />
        <path d={`M${L} L${S} L${R}`} className="svg-line" style={{ strokeWidth: 1.5 }} />
        <line x1={CX} y1={S[1]} x2={CX} y2={gy} className="svg-line" style={{ strokeDasharray: '4 4', strokeWidth: 1.2 }} />
        <line x1={R[0]} y1={R[1]} x2={tangent[0]} y2={tangent[1]} stroke="currentColor" strokeWidth="1.2" />
        <path d={`M${ea(horiz, arcR)} A${arcR} ${arcR} 0 0 ${Math.sin(toSat - horiz) > 0 ? 1 : 0} ${ea(horiz + Math.atan2(Math.sin(toSat - horiz), Math.cos(toSat - horiz)), arcR)}`} fill="none" stroke="currentColor" strokeWidth="1.2" />
      </g>
      {/* 衛星 */}
      <g transform={`translate(${S[0]} ${S[1]})`}><rect x="-8" y="-7" width="16" height="12" rx="2" className="svg-resist" /><rect x="-32" y="-5" width="20" height="8" className="svg-resist" /><rect x="12" y="-5" width="20" height="8" className="svg-resist" /><path d="M-12 -1 H12" stroke="currentColor" /></g>
      <text x={slim ? CX : CX + 38} y={slim ? 18 : S[1] + 4} textAnchor={slim ? 'middle' : 'start'} className="svg-t" style={{ fontSize: font }}>{t(`衛星高度 ${num(h)} km`, `Satellite height ${num(h)} km`)}</text>
      <text x={slim ? Math.min(GW - 4, R[0] + 24) : Math.max(4, Math.min(GW - 92, R[0] + 4))} y={slim ? R[1] + 18 : Math.min(GH - 62, R[1] - 22)} textAnchor={slim ? 'end' : 'start'} className="svg-t" style={{ fontSize: font }}>{t(`仰角 ${elev}°`, `Angle ${elev}°`)}</text>
      <text x={CX} y={GH - (slim ? 24 : 30)} textAnchor="middle" className="svg-t" style={{ fontWeight: 700, fontSize: font }}>{t(`紅弧：收得到的範圍，半徑 ${num(r)} km`, `Red arc: in reach, radius ${num(r)} km`)}</text>
      <text x={CX} y={GH - (slim ? 6 : 8)} textAnchor="middle" className="svg-t" style={{ fontSize: font }}>{t(`地球（依比例）　最遠 ${num(d)} km`, `Earth (to scale). Farthest ${num(d)} km`)}</text>
    </svg>
    </div>
    <div style={{ width: '100%', maxWidth: '24rem' }}>
    {/* GEO 對照小圖：左邊高度比例圖、右邊延遲長條 */}
    <svg viewBox="0 0 310 112" role="img" aria-label={t(`軌道高度與 GEO 比較；單向延遲 ${num(ms, 1)} 與 ${num(geoMs)} 毫秒`, `Orbit height against GEO; one-way delay ${num(ms, 1)} versus ${num(geoMs)} ms`)}>
      <text x="50" y="108" textAnchor="middle" className="svg-t" style={{ fontSize: 13 }}>{t('高度比例圖', 'To scale')}</text>
      <g transform={`translate(50 47) scale(.52)`}>
        <circle r={84} fill="none" className={geo ? 'svg-line' : 'svg-axis'} style={{ strokeDasharray: geo ? undefined : '4 4', strokeWidth: 3 }} />
        <circle r={re} className="svg-wafer" />
        {!geo && <circle r={ro} className="svg-line" style={{ strokeWidth: 2.4 }} />}
        <circle cy={-84} r={6} className="svg-resist" />{!geo && <circle cy={-ro} r={5} className="svg-resist" />}
      </g>
      <text x="112" y="14" className="svg-t" style={{ fontSize: 13, fontWeight: 700 }}>{t('訊號走一趟要多久', 'One-way signal time')}</text>
      <text x="112" y="38" className="svg-t" style={{ fontSize: 13 }}>{geo ? t(`目前（GEO）：${num(ms)} 毫秒`, `Now (GEO): ${num(ms)} ms`) : t(`目前 ${num(h)} km：${num(ms, ms < 10 ? 2 : 0)} 毫秒`, `Now ${num(h)} km: ${num(ms, ms < 10 ? 2 : 0)} ms`)}</text>
      <rect x="112" y="46" width={bar(ms)} height="12" className="svg-resist" />
      <text x="112" y="82" className="svg-t" style={{ fontSize: 13 }}>{t(`外圈 GEO：${num(geoMs)} 毫秒`, `Outer ring GEO: ${num(geoMs)} ms`)}</text>
      <rect x="112" y="90" width={bar(geoMs)} height="12" className="svg-wafer" />
    </svg>
    </div>
    </div>
  </LabFrame>
}
