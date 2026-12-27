import { Choice, LabFrame, useLab, useNarrow, Readout, Slider } from '../../../features/LabFrame'
import { doneOf, usePrefs, useT } from '../../../store'
import { PF, VOLTS, pct, solve, type Metal } from './line'

const HEAT = { fill: 'var(--cut)' }, INK = { stroke: 'var(--ink)', fill: 'none' }
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const num = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

export default function Lab() {
  const { t } = useT()
  const [kv, setKv] = useLab('kv', 161), [mw, setMw] = useLab('mw', 100), [km, setKm] = useLab('km', 50), [mm2, setMm2] = useLab('mm2', 400), [metal, setMetal] = useLab<Metal>('metal', 'al')
  const s = solve({ mw, kv, km, mm2, metal }), narrow = useNarrow()
  const guessed = usePrefs(p => doneOf(p.done, 'grid-power').guess.length > 0) // 猜過之後才把規律寫出來
  const rule = guessed ? t(' 記住這一條：同樣的電量，電壓變 2 倍，電流減半，損失變 1/4。', ' Remember: for the same power, doubling the voltage halves the current and cuts the loss to a quarter.') : ''
  const hot = t('電流太大：這條導線承受不住，會過熱下垂。實際要提高電壓，或用多回線、多股導線分擔。', 'Too much current: this conductor would overheat and sag. Real grids raise the voltage or split the current across more circuits or conductors.')
  const verdict = (s.over ? hot + (s.reach ? '' : t(' 而且算出來的線損比送出的電還多，根本送不到。', ' The computed loss even exceeds the power sent, so it cannot get there.'))
    : !s.reach ? t('送不到：算出來的線損比送出的電還多。這個距離和電量要改用更高的電壓。', 'It cannot get there: the computed loss exceeds the power sent. This distance and load need a higher voltage.')
      : s.ratio < .03 ? t('很划算：路上只有一小部分變成熱。', 'Efficient: only a small part turns into heat on the way.')
        : s.ratio < .1 ? t('偏高：不少電在路上變成熱，可以提高電壓或把電線加粗。', 'On the high side: a fair amount turns into heat. Raise the voltage or use a thicker wire.')
          : t('不合理：太多電耗在路上，實際工程不會這樣送。', 'Unreasonable: too much is lost on the way. Real grids would not do this.')) + rule

  const heat = Math.min(1, Math.sqrt(s.share / .2)) // 線路發紅程度（示意）
  const wire = 1.5 + mm2 / 120, waves = s.share <= .002 ? 0 : Math.min(14, Math.ceil(s.share * 90))
  const Y = 96, X0 = 96, X1 = 624, towers = [200, 360, 520]
  const span = (a: number, b: number) => `Q${(a + b) / 2} ${Y + 16} ${b} ${Y}`
  const path = `M${X0} ${Y} ${[X0, ...towers].map((a, i) => span(a, [...towers, X1][i])).join(' ')}`
  // 版面：手機用窄版 viewBox，各區塊上下排
  const g = narrow
    ? { W: 320, H: 340, top: 15, scene: 'translate(0,-20) scale(.4444,.72)', ends: 98, head: 120, bar: 127, barH: 20, keyY: [164, 164], cmp: 188, BY: 298, BH: 76, x: 5, step: 63, bw: 56 }
    : { W: 720, H: 500, top: 28, scene: undefined, ends: 164, head: 198, bar: 210, barH: 30, keyY: [266, 266], cmp: 304, BY: 446, BH: 108, x: 40, step: 136, bw: 96 }
  const W = g.W, okW = (1 - s.share) * W
  // 各電壓等級比較：對數尺度 0.001%～100%
  const level = (r: number) => Math.max(.015, Math.min(1, (Math.log10(Math.max(r, 1e-9) * 100) + 3) / 5))
  const sent = num(mw - s.loss, mw - s.loss < 10 ? 2 : 1), bold = { fill: 'var(--ink)', fontWeight: 700 }

  return <LabFrame title={t('為什麼長途送電要用超高壓？', 'Why send power over long distances at very high voltage?')}
    intro={t('選電壓、要送多少電、送多遠和用什麼電線，看有多少電在半路變成熱。', 'Pick the voltage, how much power to send, how far and which wire, then see how much turns into heat on the way.')}
    controls={<>
      <Choice label={t('用多高的電壓送（V）', 'Voltage on the line (V)')} value={String(kv)} onChange={v => setKv(+v)} options={VOLTS.map(v => [String(v), `${v} kV`])} />
      <Slider label={t('要送多少電（功率 P）', 'How much power to send (P)')} min={1} max={300} step={1} value={mw} onChange={setMw} show={`${mw} MW`} />
      <Slider label={t('送多遠', 'How far')} min={1} max={200} step={1} value={km} onChange={setKm} show={`${km} km`} />
      <Slider label={t('電線多粗（截面積 A）', 'How thick the wire is (cross-section A)')} min={50} max={800} step={10} value={mm2} onChange={setMm2} show={`${mm2} mm²`} />
      <Choice label={t('電線用什麼金屬', 'What the wire is made of')} value={metal} onChange={v => setMetal(v as Metal)} options={[['al', t('鋁', 'Aluminum')], ['cu', t('銅', 'Copper')]]} />
    </>}
    readouts={<>
      <Readout label={t('電線裡的電流（I）', 'Current in the wire (I)')} value={num(s.i, s.i < 10 ? 1 : 0)} unit="A" alert={s.over} />
      <Readout label={t('一條電線的電阻（每相 R）', 'Resistance of one wire (R per phase)')} value={num(s.r, s.r < 10 ? 3 : 1)} unit="Ω" />
      <Readout label={t('路上變成熱的電（線損）', 'Power lost as heat (line loss)')} value={!s.reach ? `>${mw}` : s.loss < .001 ? '<0.001' : num(s.loss, s.loss < 1 ? 3 : s.loss < 10 ? 2 : 1)} unit="MW" alert={s.ratio >= .1 || s.over} />
      <Readout label={t('損失比例', 'Share lost')} value={s.reach ? pct(s.ratio) : t('送不到', 'Fails')} unit={s.reach ? '%' : undefined} alert={s.ratio >= .1} />
    </>}
    verdict={verdict}
    note={t(`計算式：I = P ÷（√3 × V × pf）；R = ρ × L ÷ A（鋁 2.82×10⁻⁸、銅 1.72×10⁻⁸ Ω·m，20 °C）；線損 = 3 × I² × R；損失率以送端功率為基準。功率因數固定 ${PF}。只算單回線、每相一條導線的電阻，沒有計入電感與電容、集膚效應和導線溫度上升。導線能不能承受，用電流密度概估（鋁 2、銅 2.5 A/mm²）；這是示意門檻，實際容許電流看導線型式、氣溫與風速。`, `Formulas: I = P ÷ (√3 × V × pf); R = ρ × L ÷ A (aluminum 2.82×10⁻⁸, copper 1.72×10⁻⁸ Ω·m at 20 °C); loss = 3 × I² × R; the share is relative to the power sent. Power factor is fixed at ${PF}. Only the resistance of a single circuit with one conductor per phase is counted, not inductance, capacitance, skin effect or conductor heating. Whether the wire can carry the current is estimated by current density (aluminum 2, copper 2.5 A/mm²); these are illustrative limits, and real ratings depend on the conductor type, air temperature and wind.`)}>
    <svg className="gp-line" viewBox={`0 0 ${W} ${g.H}`} role="img" aria-label={t(`${kv} kV 送 ${mw} MW、${km} km，${s.reach ? `損失 ${pct(s.ratio)}%` : '送不到'}${s.over ? '，電流超過導線承受範圍' : ''}`, `${mw} MW over ${km} km at ${kv} kV: ${s.reach ? `${pct(s.ratio)}% lost` : 'cannot be delivered'}${s.over ? ', current above what the wire can carry' : ''}`)}>
      <style>{narrow ? '.gp-line .svg-t{font-size:14px}' : '.gp-line .svg-t{font-size:18px}'}</style>
      {/* 發電端 → 線路 → 用戶端 */}
      <g transform={g.scene}>
        <g style={INK} strokeWidth="2">
          <path d="M14 140 V92 L38 108 V92 L62 108 V140 Z" /><path d="M70 140 L73 66 H83 L86 140" />
          <path d="M642 140 V76 H706 V140 Z" />{range(3).map(r => <path key={r} d={`M652 ${90 + r * 16} h44`} strokeDasharray="8 4" />)}
          {towers.map(x => <path key={x} d={`M${x - 14} 140 L${x - 4} ${Y - 12} H${x + 4} L${x + 14} 140 M${x - 10} ${Y} H${x + 10} M${x - 11} 126 L${x + 7} 108 M${x + 11} 126 L${x - 7} 108`} />)}
          <path d="M0 140 H720" />
        </g>
        <path d={path} style={INK} strokeWidth={wire} strokeLinecap="round" />
        <path d={path} style={{ stroke: 'var(--cut)', fill: 'none' }} strokeWidth={wire} strokeLinecap="round" opacity={heat} />
        {range(waves).map(i => { const x = X0 + 26 + (i + .5) * (X1 - X0 - 52) / waves; return <path key={i} d={`M${x} ${Y - 10} q-6 -6 0 -12 t0 -12`} style={{ stroke: 'var(--cut)', fill: 'none' }} strokeWidth="2.5" strokeLinecap="round" /> })}
      </g>
      <text x="2" y={g.ends} className="svg-t">{t('發電端', 'Generation')}</text><text x={W - 2} y={g.ends} textAnchor="end" className="svg-t">{t('用戶端', 'Customer')}</text>
      <text x={W / 2} y={g.top} textAnchor="middle" className="svg-t">{`${kv} kV　·　${km} km　·　${num(s.i, s.i < 10 ? 1 : 0)} A`}</text>
      {/* 送達與變成熱 */}
      <text x="0" y={g.head} className="svg-t">{t(`送出的 ${mw} MW 去了哪裡`, `Where the ${mw} MW goes`)}</text>
      <rect x="0" y={g.bar} width={okW} height={g.barH} className="svg-resist" />
      <rect x={okW} y={g.bar} width={W - okW} height={g.barH} style={HEAT} />
      <rect x="0" y={g.keyY[0] - 12} width="12" height="12" className="svg-resist" /><text x="18" y={g.keyY[0]} className="svg-t">{s.reach ? t(`送達 ${sent} MW`, `Delivered ${sent} MW`) : t('送達 0 MW（送不到）', narrow ? 'Delivered 0 MW' : 'Delivered 0 MW (cannot be done)')}</text>
      <rect x={W - 12} y={g.keyY[1] - 12} width="12" height="12" style={HEAT} /><text x={W - 18} y={g.keyY[1]} textAnchor="end" className="svg-t">{s.reach ? t(`在線上變成熱 ${pct(s.ratio)}%`, `Turned into heat ${pct(s.ratio)}%`) : t('全部耗在線上也不夠', narrow ? 'Still not enough' : 'Even all of it is not enough')}</text>
      {/* 換電壓會怎樣 */}
      <text x="0" y={g.cmp} className="svg-t">{narrow ? t('只換電壓的損失比例（對數尺度）', 'Loss share by voltage (log scale)') : t('其他條件不變，只換電壓的損失比例（對數尺度）', 'Share lost at each voltage, all else equal (log scale)')}</text>
      <line x1="0" x2={W} y1={g.BY} y2={g.BY} className="svg-axis" />
      <line x1="0" x2={W} y1={g.BY - g.BH} y2={g.BY - g.BH} className="svg-axis" strokeDasharray="4 4" />{level(solve({ mw, kv: VOLTS[VOLTS.length - 1], km, mm2, metal }).ratio) < .8 && <text x={W} y={g.BY - g.BH - 4} textAnchor="end" className="svg-t">100%</text>}
      {VOLTS.map((v, i) => { const q = solve({ mw, kv: v, km, mm2, metal }), h = level(q.ratio) * g.BH, x = g.x + i * g.step, mid = x + g.bw / 2, on = v === kv
        return <g key={v} className={on ? undefined : 'after'}><rect x={x} y={g.BY - h} width={g.bw} height={h} className={on ? undefined : 'svg-wafer'} style={on ? HEAT : undefined} />
          <text x={mid} y={g.BY - h - 6} textAnchor="middle" className="svg-t" style={on ? bold : undefined}>{q.reach ? `${pct(q.ratio)}%` : t('送不到', 'can’t deliver')}</text>
          <text x={mid} y={g.BY + 18} textAnchor="middle" className="svg-t" style={on ? bold : undefined}>{v} kV</text>
          {q.over && <text x={mid} y={g.BY + 36} textAnchor="middle" className="svg-t" style={{ fill: 'var(--cut)', fontWeight: 700 }}>{t('會過熱', 'too hot')}</text>}</g> })}
    </svg>
  </LabFrame>
}
