import { useId, useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { GEO_H, RE, capFraction, centralAngle, coverage, delay, period, slant } from './orbit'

const num = (v: number, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const CX = 230, GW = 460, GH = 360       // 主圖中心與範圍（主圖與右側小圖分成兩張，窄螢幕會上下排）

export default function Lab() {
  const { t } = useT(), clip = useId()
  const [orbit, setOrbit] = useState('leo'), [alt, setAlt] = useState(550), [elev, setElev] = useState(25)
  const geo = orbit === 'geo', h = geo ? GEO_H : alt
  const lam = centralAngle(h, elev), r = coverage(h, elev), d = slant(h, elev), T = period(h) / 60, ms = delay(h) * 1000, geoMs = delay(GEO_H) * 1000
  const share = capFraction(h, elev) * 100, shareText = num(share, share < 10 ? 1 : 0)

  const verdict = geo
    ? t(`高軌（GEO）：一顆就能一直對著同一大片地區（約占地表 ${shareText}%），但訊號單向至少要 ${num(ms)} 毫秒，是 550 公里低軌的約 ${num(ms / (delay(550) * 1000))} 倍。`,
      `High orbit (GEO): one satellite stays over the same huge region (about ${shareText}% of Earth), but a one-way trip takes at least ${num(ms)} ms, about ${num(ms / (delay(550) * 1000))} times a 550 km orbit.`)
    : h < 800
      ? t(`很低的軌道：延遲只要 ${num(ms, 1)} 毫秒，但可見範圍半徑只有 ${num(r)} 公里，而且約 ${num(T)} 分鐘就繞地球一圈，需要很多顆衛星接力。`,
        `Very low orbit: the delay is only ${num(ms, 1)} ms, but the footprint radius is just ${num(r)} km and each orbit takes about ${num(T)} minutes, so many satellites must hand over to each other.`)
      : t(`較高的低軌：覆蓋半徑擴大到 ${num(r)} 公里，需要的衛星比較少；代價是延遲增為 ${num(ms, 1)} 毫秒，距離愈遠訊號也愈弱。`,
        `Higher LEO: the footprint radius grows to ${num(r)} km, so fewer satellites are needed. The price is ${num(ms, 1)} ms of delay and a weaker signal over the longer path.`)

  /* 主圖：依比例。比例尺同時容得下高度與覆蓋寬度 */
  const k = Math.min(185 / Math.max(1, RE * Math.sin(lam) * 1.12), 250 / (h + RE * (1 - Math.cos(lam))))
  const Rp = RE * k, gy = 44 + h * k, cy = gy + Rp
  const on = (a: number): [number, number] => [CX + Rp * Math.sin(a), cy - Rp * Math.cos(a)]
  const L = on(-lam), R = on(lam), S: [number, number] = [CX, 44]
  const large = lam * 2 > Math.PI ? 1 : 0, arc = `M${L} A${Rp} ${Rp} 0 ${large} 1 ${R}`
  // 邊緣的地平線（切線）與最低仰角
  const tx = Math.cos(lam), ty = Math.sin(lam), e = (elev * Math.PI) / 180
  const tangent = [R[0] - tx * 62, R[1] - ty * 62]
  const toSat = Math.atan2(S[1] - R[1], S[0] - R[0]), horiz = Math.atan2(-ty, -tx)
  const ea = (a: number, q: number) => `${R[0] + Math.cos(a) * q},${R[1] + Math.sin(a) * q}`

  /* 小圖：地球、目前軌道、GEO，同一比例尺 */
  const ik = 84 / (RE + GEO_H), IX = 110, IY = 122, re = RE * ik, ro = (RE + h) * ik
  const bar = (v: number) => Math.max(1.5, (v / geoMs) * 176)

  return <LabFrame title={t('衛星飛多高，差在哪裡？', 'How high should the satellite fly?')}
    intro={t('調整軌道高度和地面終端的最低仰角，看繞一圈多久、訊號要跑多久，以及一顆衛星看得到多大範圍。', 'Change the orbit altitude and the minimum elevation angle of a ground terminal, then compare orbit period, signal delay and the area one satellite can serve.')}
    controls={<>
      <Choice label={t('軌道種類', 'Orbit type')} value={orbit} onChange={setOrbit} options={[['leo', t('低軌（自己調高度）', 'Low Earth orbit (set altitude)')], ['geo', t('地球同步軌道 GEO 35,786 km', 'Geostationary 35,786 km')]]} />
      {!geo && <Slider label={t('軌道高度', 'Altitude')} min={300} max={2000} step={10} value={alt} onChange={setAlt} show={`${num(alt)} km`} />}
      <Slider label={t('最低仰角', 'Minimum elevation')} min={5} max={60} step={1} value={elev} onChange={setElev} show={`${elev}°`} />
    </>}
    readouts={<>
      <Readout label={t('繞地球一圈', 'Orbit period')} value={T > 180 ? num(T / 60, 1) : num(T, 1)} unit={T > 180 ? t('小時', 'h') : t('分鐘', 'min')} />
      <Readout label={t('單向最短延遲', 'Minimum one-way delay')} value={num(ms, ms < 10 ? 2 : 1)} unit="ms" alert={ms > 50} />
      <Readout label={t('覆蓋半徑（沿地表）', 'Footprint radius (on ground)')} value={num(r)} unit="km" />
      <Readout label={t('最大斜距', 'Longest slant range')} value={num(d)} unit="km" />
    </>}
    verdict={verdict}
    note={t('計算式：週期 T＝2π√(a³/μ)，a＝地球半徑＋高度，μ＝398,600 km³/s²；延遲＝高度÷光速；地心角 λ＝acos(Re·cosε÷(Re＋h))−ε；覆蓋半徑＝Re·λ；斜距由餘弦定理求得。假設球形地球（Re＝6,378 km）、圓軌道。延遲只算衛星在正上方時一段電波的傳播時間；實際連線還要加上下鏈、轉送到閘道站、地面網路與設備處理時間。GEO 只能服務中低緯度，高緯度仰角會很低。',
      'Formulas: period T = 2π√(a³/μ) with a = Earth radius + altitude and μ = 398,600 km³/s²; delay = altitude ÷ speed of light; Earth central angle λ = acos(Re·cos ε ÷ (Re + h)) − ε; footprint radius = Re·λ; slant range from the law of cosines. Assumes a spherical Earth (Re = 6,378 km) and circular orbits. Delay counts only one radio leg with the satellite overhead. A real connection adds the downlink, the gateway, the ground network and processing time. GEO serves low and middle latitudes; elevation gets very low near the poles.')}>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ flex: '2.1 1 19rem', minWidth: 0 }}>
    <svg viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label={t(`高度 ${num(h)} 公里，覆蓋半徑 ${num(r)} 公里，延遲 ${num(ms, 1)} 毫秒`, `Altitude ${num(h)} km, footprint radius ${num(r)} km, delay ${num(ms, 1)} ms`)}>
      <defs><clipPath id={clip}><rect x="0" y="0" width={GW} height={GH} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <circle cx={CX} cy={cy} r={Rp} className="svg-wafer" />
        <path d={`M${S} L${L} A${Rp} ${Rp} 0 ${large} 1 ${R} Z`} className="svg-fill" />
        <path d={arc} className="svg-line" style={{ strokeWidth: 6, strokeLinecap: 'round' }} />
        <path d={`M${L} L${S} L${R}`} className="svg-line" style={{ strokeWidth: 1.5 }} />
        <line x1={CX} y1={S[1]} x2={CX} y2={gy} className="svg-line" style={{ strokeDasharray: '4 4', strokeWidth: 1.2 }} />
        <line x1={R[0]} y1={R[1]} x2={tangent[0]} y2={tangent[1]} stroke="currentColor" strokeWidth="1.2" />
        <path d={`M${ea(horiz, 34)} A34 34 0 0 ${Math.sin(toSat - horiz) > 0 ? 1 : 0} ${ea(horiz + Math.atan2(Math.sin(toSat - horiz), Math.cos(toSat - horiz)), 34)}`} fill="none" stroke="currentColor" strokeWidth="1.2" />
      </g>
      {/* 衛星 */}
      <g transform={`translate(${S[0]} ${S[1]})`}><rect x="-8" y="-7" width="16" height="12" rx="2" className="svg-resist" /><rect x="-32" y="-5" width="20" height="8" className="svg-resist" /><rect x="12" y="-5" width="20" height="8" className="svg-resist" /><path d="M-12 -1 H12" stroke="currentColor" /></g>
      <text x={CX + 38} y={S[1] + 4} className="svg-t" style={{ fontSize: 16 }}>{t(`衛星　高度 ${num(h)} km`, `Satellite, altitude ${num(h)} km`)}</text>
      <text x={Math.max(4, Math.min(GW - 92, R[0] + 4))} y={Math.min(GH - 62, R[1] - 22)} className="svg-t" style={{ fontSize: 16 }}>{t(`仰角 ${elev}°`, `Elevation ${elev}°`)}</text>
      <text x={CX} y={GH - 30} textAnchor="middle" className="svg-t" style={{ fontWeight: 700, fontSize: 16 }}>{t(`紅弧：看得到衛星的範圍，半徑 ${num(r)} km`, `Red arc: where the satellite is usable, radius ${num(r)} km`)}</text>
      <text x={CX} y={GH - 8} textAnchor="middle" className="svg-t" style={{ fontSize: 16 }}>{t(`地球（依比例繪製）　斜距最遠 ${num(d)} km`, `Earth (to scale). Longest slant range ${num(d)} km`)}</text>
    </svg>
    </div>
    <div style={{ flex: '1 1 12rem', maxWidth: '20rem', minWidth: 0 }}>
    {/* GEO 對照小圖與延遲長條 */}
    <svg viewBox={`0 0 220 ${GH}`} role="img" aria-label={t(`軌道高度與 GEO 比較；單向延遲 ${num(ms, 1)} 與 ${num(geoMs)} 毫秒`, `Orbit height against GEO; one-way delay ${num(ms, 1)} versus ${num(geoMs)} ms`)}>
      <text x={IX} y="20" textAnchor="middle" className="svg-t">{t('同一比例看軌道高度', 'Orbit heights to scale')}</text>
      <circle cx={IX} cy={IY} r={84} fill="none" className={geo ? 'svg-line' : 'svg-axis'} style={{ strokeDasharray: geo ? undefined : '4 4' }} />
      <circle cx={IX} cy={IY} r={re} className="svg-wafer" />
      {!geo && <circle cx={IX} cy={IY} r={ro} className="svg-line" style={{ strokeWidth: 1.2 }} />}
      <circle cx={IX} cy={IY - 84} r="4" className="svg-resist" />{!geo && <circle cx={IX} cy={IY - ro} r="3" className="svg-resist" />}
      <text x={IX} y={IY - 62} textAnchor="middle" className="svg-t">GEO 35,786 km</text>
      {!geo && <><line x1={IX + ro * .7} y1={IY + ro * .7} x2={IX + 26} y2={IY + 38} className="svg-axis" /><text x={IX} y={IY + 52} textAnchor="middle" className="svg-t">{t(`目前 ${num(h)} km`, `Now ${num(h)} km`)}</text></>}
      <text x="22" y="240" className="svg-t">{t('單向延遲比較', 'One-way delay')}</text>
      <text x="22" y="264" className="svg-t">{t(`目前　${num(ms, ms < 10 ? 2 : 0)} ms`, `Now: ${num(ms, ms < 10 ? 2 : 0)} ms`)}</text>
      <rect x="22" y="272" width={bar(ms)} height="14" className="svg-resist" />
      <text x="22" y="312" className="svg-t">GEO　{num(geoMs)} ms</text>
      <rect x="22" y="320" width={bar(geoMs)} height="14" className="svg-wafer" />
    </svg>
    </div>
    </div>
  </LabFrame>
}
