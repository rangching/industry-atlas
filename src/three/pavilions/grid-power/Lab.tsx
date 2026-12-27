import { useState } from 'react'
import { useT } from '../../../store'
import { Choice, LabFrame, Readout, Slider } from '../../../features/LabFrame'
import { PF, VOLTS, pct, solve, type Metal } from './line'

const W = 720, HEAT = { fill: 'var(--cut)' }, INK = { stroke: 'var(--ink)', fill: 'none' }
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const num = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

export default function Lab() {
  const { t } = useT()
  const [kv, setKv] = useState(161), [mw, setMw] = useState(100), [km, setKm] = useState(50), [mm2, setMm2] = useState(400), [metal, setMetal] = useState<Metal>('al')
  const s = solve({ mw, kv, km, mm2, metal })
  const rule = t('記住這一條：同樣的電量，電壓變 2 倍，電流減半，損失變 1/4。', 'Remember: for the same power, doubling the voltage halves the current and cuts the loss to a quarter.')
  const verdict = (!s.reach ? t('送不到：算出來的線損比送出的電還多。這個距離和電量要改用更高的電壓。', 'It cannot get there: the computed loss exceeds the power sent. This distance and load need a higher voltage.')
    : s.ratio < .03 ? t('很划算：路上只有一小部分變成熱。', 'Efficient: only a small part turns into heat on the way.')
      : s.ratio < .1 ? t('偏高：不少電在路上變成熱，可以提高電壓或加粗導線。', 'On the high side: a fair amount turns into heat. Raise the voltage or use a thicker conductor.')
        : t('不合理：太多電耗在路上，實際工程不會這樣送，導線也可能過熱。', 'Unreasonable: too much is lost on the way. Real grids would not do this, and the wire could overheat.')) + ' ' + rule

  const heat = Math.min(1, Math.sqrt(s.share / .2)) // 線路發紅程度（示意）
  const wire = 1.5 + mm2 / 120, waves = s.share <= .002 ? 0 : Math.min(14, Math.ceil(s.share * 90))
  const Y = 96, X0 = 96, X1 = 624, towers = [200, 360, 520]
  const span = (a: number, b: number) => `Q${(a + b) / 2} ${Y + 16} ${b} ${Y}`
  const path = `M${X0} ${Y} ${[X0, ...towers].map((a, i) => span(a, [...towers, X1][i])).join(' ')}`
  // 各電壓等級比較：對數尺度 0.001%～100%
  const BY = 446, BH = 108, level = (r: number) => Math.max(.015, Math.min(1, (Math.log10(Math.max(r, 1e-9) * 100) + 3) / 5))
  const okW = (1 - s.share) * W

  return <LabFrame title={t('為什麼長途送電要用超高壓？', 'Why send power over long distances at very high voltage?')}
    intro={t('選電壓、送電量、距離和導線，看有多少電在半路變成熱。', 'Pick the voltage, the power, the distance and the wire, then see how much turns into heat on the way.')}
    controls={<>
      <Choice label={t('輸電電壓', 'Line voltage')} value={String(kv)} onChange={v => setKv(+v)} options={VOLTS.map(v => [String(v), `${v} kV`])} />
      <Slider label={t('送電量', 'Power sent')} min={1} max={300} step={1} value={mw} onChange={setMw} show={`${mw} MW`} />
      <Slider label={t('距離', 'Distance')} min={1} max={200} step={1} value={km} onChange={setKm} show={`${km} km`} />
      <Slider label={t('導線截面積', 'Conductor cross-section')} min={50} max={800} step={10} value={mm2} onChange={setMm2} show={`${mm2} mm²`} />
      <Choice label={t('導線材料', 'Conductor metal')} value={metal} onChange={v => setMetal(v as Metal)} options={[['al', t('鋁', 'Aluminium')], ['cu', t('銅', 'Copper')]]} />
    </>}
    readouts={<>
      <Readout label={t('線路電流', 'Line current')} value={num(s.i, s.i < 10 ? 1 : 0)} unit="A" />
      <Readout label={t('每相電阻', 'Resistance per phase')} value={num(s.r, s.r < 10 ? 3 : 1)} unit="Ω" />
      <Readout label={t('線路損耗', 'Line loss')} value={!s.reach ? `>${mw}` : s.loss < .001 ? '<0.001' : num(s.loss, s.loss < 1 ? 3 : s.loss < 10 ? 2 : 1)} unit="MW" alert={s.ratio >= .1} />
      <Readout label={t('損失率', 'Share lost')} value={s.reach ? pct(s.ratio) : t('送不到', 'Fails')} unit={s.reach ? '%' : undefined} alert={s.ratio >= .1} />
    </>}
    verdict={verdict}
    note={t(`計算式：I = P ÷（√3 × V × pf）；R = ρ × L ÷ A（鋁 2.82×10⁻⁸、銅 1.72×10⁻⁸ Ω·m，20 °C）；線損 = 3 × I² × R；損失率以送端功率為基準。功率因數固定 ${PF}。只算單回線的電阻，沒有計入電感與電容、集膚效應和導線溫度上升。`, `Formulas: I = P ÷ (√3 × V × pf); R = ρ × L ÷ A (aluminium 2.82×10⁻⁸, copper 1.72×10⁻⁸ Ω·m at 20 °C); loss = 3 × I² × R; the share is relative to the power sent. Power factor is fixed at ${PF}. Only the resistance of a single circuit is counted, not inductance, capacitance, skin effect or conductor heating.`)}>
    <svg className="gp-line" viewBox={`0 0 ${W} 476`} role="img" aria-label={t(`${kv} kV 送 ${mw} MW、${km} km，${s.reach ? `損失 ${pct(s.ratio)}%` : '送不到'}`, `${mw} MW over ${km} km at ${kv} kV: ${s.reach ? `${pct(s.ratio)}% lost` : 'cannot be delivered'}`)}>
      <style>{'.gp-line .svg-t{font-size:18px}'}</style>
      {/* 發電端 → 線路 → 用戶端 */}
      <g style={INK} strokeWidth="2">
        <path d="M14 140 V92 L38 108 V92 L62 108 V140 Z" /><path d="M70 140 L73 66 H83 L86 140" />
        <path d="M642 140 V76 H706 V140 Z" />{range(3).map(r => <path key={r} d={`M652 ${90 + r * 16} h44`} strokeDasharray="8 4" />)}
        {towers.map(x => <path key={x} d={`M${x - 14} 140 L${x - 4} ${Y - 12} H${x + 4} L${x + 14} 140 M${x - 10} ${Y} H${x + 10} M${x - 11} 126 L${x + 7} 108 M${x + 11} 126 L${x - 7} 108`} />)}
        <path d="M0 140 H720" />
      </g>
      <path d={path} style={INK} strokeWidth={wire} strokeLinecap="round" />
      <path d={path} style={{ stroke: 'var(--cut)', fill: 'none' }} strokeWidth={wire} strokeLinecap="round" opacity={heat} />
      {range(waves).map(i => { const x = X0 + 26 + (i + .5) * (X1 - X0 - 52) / waves; return <path key={i} d={`M${x} ${Y - 10} q-6 -6 0 -12 t0 -12`} style={{ stroke: 'var(--cut)', fill: 'none' }} strokeWidth="2.5" strokeLinecap="round" /> })}
      <text x="12" y="164" className="svg-t">{t('發電端', 'Generation')}</text><text x="708" y="164" textAnchor="end" className="svg-t">{t('用戶端', 'Customer')}</text>
      <text x={W / 2} y="28" textAnchor="middle" className="svg-t">{`${kv} kV　·　${km} km　·　${num(s.i, s.i < 10 ? 1 : 0)} A`}</text>
      {/* 送達與變成熱 */}
      <text x="0" y="198" className="svg-t">{t(`送出的 ${mw} MW 去了哪裡`, `Where the ${mw} MW goes`)}</text>
      <rect x="0" y="210" width={okW} height="30" className="svg-resist" />
      <rect x={okW} y="210" width={W - okW} height="30" style={HEAT} />
      <rect x="0" y="254" width="12" height="12" className="svg-resist" /><text x="18" y="266" className="svg-t">{s.reach ? t(`送達 ${num(mw - s.loss, mw - s.loss < 10 ? 2 : 1)} MW`, `Delivered ${num(mw - s.loss, mw - s.loss < 10 ? 2 : 1)} MW`) : t('送達 0 MW（送不到）', 'Delivered 0 MW (cannot be done)')}</text>
      <rect x={W - 12} y="254" width="12" height="12" style={HEAT} /><text x={W - 18} y="266" textAnchor="end" className="svg-t">{s.reach ? t(`在線上變成熱 ${pct(s.ratio)}%`, `Turned into heat ${pct(s.ratio)}%`) : t('全部耗在線上也不夠', 'Even all of it is not enough')}</text>
      {/* 換電壓會怎樣 */}
      <text x="0" y="304" className="svg-t">{t('其他條件不變，只換電壓的損失率（對數尺度）', 'Share lost at each voltage, all else equal (log scale)')}</text>
      <line x1="0" x2={W} y1={BY} y2={BY} className="svg-axis" />
      <line x1="0" x2={W} y1={BY - BH} y2={BY - BH} className="svg-axis" strokeDasharray="4 4" /><text x={W} y={BY - BH - 4} textAnchor="end" className="svg-t">100%</text>
      {VOLTS.map((v, i) => { const q = solve({ mw, kv: v, km, mm2, metal }), h = level(q.ratio) * BH, x = 40 + i * 136, on = v === kv
        return <g key={v}><rect x={x} y={BY - h} width="96" height={h} className={on ? undefined : 'svg-wafer'} style={on ? HEAT : undefined} />
          <text x={x + 48} y={BY - h - 6} textAnchor="middle" className="svg-t" style={on ? { fill: 'var(--ink)', fontWeight: 700 } : undefined}>{q.reach ? `${pct(q.ratio)}%` : t('送不到', 'fails')}</text>
          <text x={x + 48} y={BY + 24} textAnchor="middle" className="svg-t" style={on ? { fill: 'var(--ink)', fontWeight: 700 } : undefined}>{v} kV</text></g> })}
    </svg>
  </LabFrame>
}
