import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Box, Cyl, Many, Part, Pipe, Ring, reduced, type MatName, type V3 } from '../../kit'
import { Bellows, Bolts, Cabinet, Cut, Flange, Plate, Turbo, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Aux, Flow, Helix, Joined, Slide, range } from './extra'

/* 稀釋冷凍機分層（概念示意，非原廠圖）。1 單位約 0.3 公尺，由上到下愈來愈冷。
   簡化：混合室、量子晶片與封裝放大；配線只畫 10 條，實機可達數百條。 */
const TOP = 8.6, P50 = 7.45, P4 = 6.3, ST = 5.15, CP = 4, MX = 2.65
const PT: [number, number] = [-.86, .3]          // 脈衝管冷凍機的 x、z
const CX: [number, number][] = [[-1.0, .48], [-.68, .86]]   // 兩組循環器的 x、z
const LINES: [number, number][] = range(10).map(i => [.42 + (i % 5) * .17, i < 5 ? .5 : .82])

/* 氦三封閉循環。抽出（橘珠）：混合室稀相 → 熱交換器 → 蒸餾室 → 室溫泵浦 → 氦氣處理櫃。
   回送（青珠）：處理櫃 → 頂板 → 50 K 與 4 K 預冷 → 螺旋與階段熱交換器 → 混合室濃相。 */
const GHS: V3 = [-3.7, 0, -3.1]                  // 氦氣處理櫃
const HX = (ST + CP) / 2                          // 螺旋熱交換器中心高度（與 HeatExchanger 一致）
const OUT_PIPE: V3[] = [[1.57, TOP + .42, -1.1], [2.1, TOP + .42, -1.1], [2.1, TOP + .42, -3.3], [-3.95, TOP + .42, -3.3], [-3.95, 2.7, -3.3]]
const BACK_PIPE: V3[] = [[-3.4, 2.7, -2.95], [-3.4, TOP + .66, -2.95], [-.55, TOP + .66, -2.95], [-.55, TOP + .66, -.62], [-.55, TOP + .1, -.62]]
const DOWN: V3[] = [[-.55, TOP + .1, -.62], [-.55, ST - .06, -.62], [0, ST - .06, -.1]]
const INTO_HX: V3[] = [[0, ST - .06, -.1], [.27, ST - .06, .1], ...range(73).map(i => { const u = 1 - i / 72, a = u * 9 * Math.PI * 2; return [-.15 + Math.cos(a) * .42, HX + (u - .5) * .78, .1 + Math.sin(a) * .42] as V3 }), [.27, CP + .02, .1], [-.7, CP - .1, .1]]
const FEED: V3[] = [[-.7, CP - .1, .1], [-.72, CP - .4, .02], [-.5, CP - .4, .02], [-.2, CP - .4, .02], [-.2, MX + .55, .02]]
const DILUTE: V3[] = [[-.35, MX + .21, .12], [-.52, MX + .21, .12], [-.72, MX + .27, .12], [-.72, CP - .14, .12]]
const TO_STILL: V3[] = [[-.72, CP - .14, .12], [-.72, CP + .1, -.12], [-.66, ST - .25, -.32], [-.66, ST + .25, -.32], [-.44, ST + .25, -.32]]
const PUMP_UP: V3[] = [[-.44, ST + .25, -.32], [0, ST + .25, -.32], [0, TOP + .88, -.32], [1.35, TOP + .88, -1.1], [1.35, TOP + .8, -1.1]]

/** 冷盤：鍍金銅板，邊緣螺栓圈、內部安裝孔 */
function Stage({ y, r, m, h = .09 }: { y: number; r: number; m: MatName; h?: number }) {
  const holes = useMemo(() => { const o: V3[] = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = i * .17, z = j * .17; if (Math.hypot(x, z) < r - .2) o.push([x, h / 2 + .001, z]) } return o }, [r, h])
  return <group position={[0, y, 0]}><Turn pts={disc(r, h)} m={m} seg={96} /><Bolts n={36} R={r - .06} size={.02} h={.02} p={[0, h / 2, 0]} m="steel" /><Many shape="cyl" a={[.018, .018, .004]} at={holes} m="graphite" /></group>
}
/** 兩層之間的低導熱支撐桿 */
const Posts = ({ from, to, r, n = 4, off = .4 }: { from: number; to: number; r: number; n?: number; off?: number }) => <>{range(n).map(i => { const a = i / n * Math.PI * 2 + off, x = Math.cos(a) * r, z = Math.sin(a) * r; return <group key={i} position={[x, 0, z]}><Cyl a={[.035, .035, from - to]} p={[0, (from + to) / 2, 0]} m="steel" seg={16} />{[from - .08, to + .08].map(y => <Turn key={y} pts={disc(.075, .07)} p={[0, y, 0]} m="alu" seg={24} />)}</group> })}</>
/** 編織銅散熱帶：讓冷頭降溫、但不傳振動 */
const Braid = ({ from, to }: { from: V3; to: V3 }) => <>{[-.05, 0, .05].map(k => <Pipe key={k} pts={[[from[0], from[1], from[2] + k], [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - .16, from[2] + k], [to[0], to[1], to[2] + k]]} d={.022} bend={.2} m="copper" />)}</>

const can = (R: number, t: number, yb: number, yt: number): [number, number][] => [[0, yb], [R - .16, yb], [R - .05, yb + .05], [R, yb + .16], [R, yt], [R - t, yt], [R - t, yb + .16 + t], [R - .06 - t, yb + .07 + t], [R - .16 - t, yb + t], [0, yb + t]]
function VacuumCan() {
  return <Part id="vacuum-can" explode={[-4.7, 0, 0]} label={[-1.99, 3.4, 0]} view={[-.25, .16, 1]} dist={17}>
    <Cut at={[0, 0, 0]}>
      <Turn pts={can(2, .07, .34, TOP - .1)} m="white" seg={112} />
      {[TOP - .16, 5.72, 5.58].map(y => <Turn key={y} pts={tube(2.14, 1.99, .12)} p={[0, y, 0]} m="alu" seg={112} />)}<Bolts n={40} R={2.075} size={.035} h={.04} p={[0, 5.78, 0]} /><Bolts n={40} R={2.075} size={.035} h={.04} p={[0, TOP - .1, 0]} />
      <Turn pts={tube(2.05, 1.99, .1)} p={[0, 1.2, 0]} m="enamel" seg={112} /><Turn pts={tube(2.05, 1.99, .1)} p={[0, 4.9, 0]} m="enamel" seg={112} />
      {/* 快拆夾與底蓋接縫 */}
      {range(10).map(i => { const a = i / 10 * Math.PI * 2 + .15; return <Box key={i} a={[.16, .34, .1]} p={[Math.cos(a) * 2.14, 5.65, Math.sin(a) * 2.14]} r={[0, Math.PI / 2 - a, 0]} m="steel" bevel={.02} /> })}
      <Turn pts={tube(2.03, 1.99, .04)} p={[0, .62, 0]} m="grey" seg={112} />{[-.75, .75].map(x => <Flange key={x} r={.2} h={.09} n={8} axis="z" p={[x, 6.9, Math.sqrt(4 - x * x) + .03]} />)}<Box a={[.9, .3, .05]} p={[0, 4.35, 2.01]} m="enamelDark" bevel={.015} /><Box a={[.02, 3.4, .012]} p={[1.2, 3, 1.605]} r={[0, .64, 0]} m="grey" />
      {/* 提把與抽真空口蓋：外殼是要拆下來的，一人抬不動 */}
      {[-.9, .9].map(x => <group key={x} position={[x, 3.4, Math.sqrt(4 - x * x) + .02]} rotation={[0, Math.asin(x / 2), 0]}><Box a={[.07, .7, .06]} p={[0, 0, .14]} m="chrome" bevel={.02} />{[-.3, .3].map(y => <Box key={y} a={[.07, .07, .16]} p={[0, y, .06]} m="chrome" bevel={.015} />)}</group>)}
      <Flange r={.3} h={.09} n={8} axis="z" p={[0, 2.1, 2.02]} />
      <Turn pts={can(1.82, .045, .53, P50 - .05)} m="alu" seg={112} /><Turn pts={can(1.64, .045, .72, P4 - .05)} m="copper" seg={112} /><Turn pts={can(1.46, .045, .91, ST - .05)} m="gold" seg={112} />
      {([[1.82, P50 - .1], [1.64, P4 - .1], [1.46, ST - .1]] as const).map(([r, y]) => <Turn key={r} pts={tube(r + .05, r - .06, .06)} p={[0, y, 0]} m="steel" seg={112} />)}
    </Cut>
    <Plate lines={['DILUTION REFRIGERATOR', '300 K  →  10 mK']} a={[1.5, .2]} p={[0, TOP - .19, 2.077]} />
    {/* 機架：四柱、橫樑、減振腳座 */}
    {[-2.5, 2.5].map(x => [-1.95, 1.95].map(z => <group key={`${x}${z}`} position={[x, 0, z]}><Box a={[.24, TOP - .2, .24]} p={[0, (TOP - .2) / 2 + .1, 0]} m="enamel" bevel={.03} /><Turn pts={disc(.26, .1)} p={[0, .05, 0]} m="rubber" seg={36} /><Box a={[.36, .06, .36]} p={[0, .15, 0]} m="steel" bevel={.015} /><Bolts n={4} R={.17} size={.025} p={[0, .18, 0]} /></group>))}
    {[-1.95, 1.95].map(z => <Box key={z} a={[5.24, .26, .24]} p={[0, TOP - .13 - .06, z]} m="enamel" bevel={.03} />)}{[-2.5, 2.5].map(x => <group key={x}><Box a={[.24, .26, 3.7]} p={[x, TOP - .19, 0]} m="enamel" bevel={.03} /><Box a={[.16, .16, 3.7]} p={[x, .9, 0]} m="enamelDark" bevel={.02} /></group>)}
    <Box a={[4.8, .16, .16]} p={[0, .9, -1.95]} m="enamelDark" bevel={.02} />
    {/* 室溫頂板 */}
    <Turn pts={disc(2.34, .16)} p={[0, TOP, 0]} m="alu" seg={112} /><Bolts n={48} R={2.24} size={.03} h={.035} p={[0, TOP + .08, 0]} />
    <Turbo p={[1.35, TOP + .8, -1.1]} r={[Math.PI, 0, 0]} s={.95} /><Turn pts={tube(.32, .26, .2)} p={[1.35, TOP + .16, -1.1]} m="steel" />
    {[[-1.5, -1.0], [.2, 1.55], [-.4, 1.6]].map(([x, z]) => <Flange key={x} r={.24} h={.1} n={8} p={[x, TOP + .12, z]} />)}
  </Part>
}
function PulseTube() {
  const [x, z] = PT
  return <Part id="pulse-tube" explode={[0, 1.95, 0]} label={[x, TOP + 1.1, z + .5]} view={[-.35, .16, 1]} dist={8.2} >
    <Flange r={.52} h={.12} n={12} p={[x, TOP + .14, z]} /><Turn pts={[[0, 0], [.4, 0], [.4, .42], [.34, .48], [0, .48]]} p={[x, TOP + .2, z]} m="alu" />{range(5).map(i => <Turn key={i} pts={disc(.44, .025)} p={[x, TOP + .3 + i * .07, z]} m="alu" seg={48} />)}
    <Box a={[.62, .3, .5]} p={[x, TOP + .83, z]} m="graphite" bevel={.04} /><Cyl a={[.17, .17, .46]} axis="x" p={[x - .5, TOP + .83, z]} m="blue" /><Cyl a={[.18, .18, .05]} axis="x" p={[x - .74, TOP + .83, z]} m="graphite" />
    {[-.24, .24].map(k => <group key={k} position={[x + k, TOP + .98, z - .02]}><Turn pts={[[0, 0], [.17, 0], [.17, .5], [.12, .58], [0, .58]]} m="steel" seg={40} /><Turn pts={tube(.18, .168, .04)} p={[0, .14, 0]} m="enamel" seg={40} /></group>)}
    {[-.12, .12].map(k => <group key={k} position={[x + .36, TOP + .82, z + k]}><Cyl a={[.05, .05, .14]} axis="x" m="brass" /><Turn pts={disc(.075, .06)} axis="x" p={[.06, 0, 0]} m="brass" seg={6} /></group>)}
    <Plate lines={['PULSE TUBE']} a={[.46, .11]} p={[x, TOP + .83, z + .256]} />
    {/* 第一級：再生器與脈衝管，降到約 50 K */}
    <Turn pts={disc(.15, TOP - P50 - .2)} p={[x - .16, (TOP + P50) / 2, z]} m="steel" /><Turn pts={disc(.095, TOP - P50 - .2)} p={[x + .16, (TOP + P50) / 2, z]} m="steel" />
    <Turn pts={disc(.38, .2)} p={[x, P50 + .16, z]} m="copper" /><Bolts n={10} R={.32} size={.022} p={[x, P50 + .26, z]} m="steel" />
    {/* 第二級：降到約 4 K */}
    <Turn pts={disc(.11, P50 - P4 - .12)} p={[x - .14, (P50 + P4) / 2 + .06, z]} m="steel" /><Turn pts={disc(.07, P50 - P4 - .12)} p={[x + .13, (P50 + P4) / 2 + .06, z]} m="steel" />
    <Turn pts={disc(.32, .2)} p={[x, P4 + .24, z]} m="copper" /><Bolts n={8} R={.26} size={.02} p={[x, P4 + .34, z]} m="steel" />
    {[-.24, 0, .24].map(k => <Braid key={k} from={[x + .3, P4 + .24, z + k]} to={[x + .66, P4 + .07, z + k]} />)}
  </Part>
}
function Stage50() {
  return <Part id="stage-50k-4k" explode={[0, 1.75, 0]} label={[-1.4, P50 + .05, 1]} view={[-.2, .3, 1]} dist={7.6}>
    <Posts from={TOP - .08} to={P50 + .04} r={1.55} n={5} off={.9} /><Stage y={P50} r={1.86} m="alu" />
    <Posts from={P50 - .04} to={P4 + .04} r={1.4} n={5} off={.3} /><Stage y={P4} r={1.69} m="gold" />
    {/* 溫度計與加熱片 */}
    {([[1.3, P50, -.6], [-.2, P50, 1.45], [1.25, P4, -.5]] as V3[]).map(([a, y, c], i) => <group key={i} position={[a, y + .07, c]}><Box a={[.2, .06, .14]} m="copper" bevel={.012} /><Cyl a={[.035, .035, .1]} axis="x" p={[0, .05, 0]} m="graphite" /></group>)}
    <Plate lines={['50 K']} a={[.3, .075]} p={[-.55, P50, 1.782]} r={[0, -.3, 0]} /><Plate lines={['4 K']} a={[.24, .075]} p={[-.5, P4, 1.62]} r={[0, -.3, 0]} />
  </Part>
}
function Still() {
  return <Part id="still-plate" explode={[0, 1.15, 0]} label={[.05, ST + .72, -.1]} view={[-.3, .22, 1]} dist={7.6}>
    <Posts from={P4 - .04} to={ST + .04} r={1.2} n={4} off={.75} /><Stage y={ST} r={1.5} m="gold" />
    {/* 蒸餾室：液態混合物在此加熱，蒸發出來的幾乎都是氦三，經粗管抽走 */}
    <Cut at={[0, 0, -.32]}><Turn pts={[[0, 0], [.46, 0], [.46, .58], [.42, .63], [.2, .63], [.2, .58], [.4, .56], [.4, .06], [0, .06]]} p={[0, ST + .05, -.32]} m="steel" /><Turn pts={tube(.52, .45, .06)} p={[0, ST + .6, -.32]} m="copper" /><Bolts n={14} R={.485} size={.018} p={[0, ST + .63, -.32]} m="steel" />
      <Turn pts={tube(.2, .165, TOP - ST - .8)} p={[0, (TOP + ST) / 2 + .3, -.32]} m="steel" />{[P4 + .45, P50 + .45].map(y => <Bellows key={y} r={.26} len={.4} p={[0, y, -.32]} n={6} />)}</Cut>
    <Cyl a={[.385, .385, .26]} p={[0, ST + .25, -.32]} m="lens" shadow={false} /><Ring a={[.42, .02]} r={[Math.PI / 2, 0, 0]} p={[0, ST + .1, -.32]} m="copper" />
    <Flange r={.36} h={.1} n={10} p={[0, TOP + .13, -.32]} /><Turn pts={tube(.22, .17, .5)} p={[0, TOP + .4, -.32]} m="steel" />
    <Pipe pts={[[.36, ST + .1, -.05], [.62, ST + .1, .2], [.62, ST + .1, .3]]} d={.018} m="orange" />
    <Plate lines={['STILL  0.8 K']} a={[.46, .075]} p={[-.5, ST, 1.42]} r={[0, -.34, 0]} />
  </Part>
}
function HeatExchanger() {
  const n = 5
  return <Part id="heat-exchanger" explode={[0, .55, 0]} label={[-.7, CP - .55, .5]} view={[-.35, .14, 1]} dist={4.9}>
    <Posts from={ST - .04} to={CP + .04} r={1.1} n={4} off={.35} /><Stage y={CP} r={1.32} m="gold" />
    {/* 連續式熱交換器：管中管，兩股反向流 */}
    <Helix r={.42} h={.78} n={9} d={.034} p={[-.15, (ST + CP) / 2, .1]} m="chrome" /><Turn pts={disc(.2, .9)} p={[-.15, (ST + CP) / 2, .1]} m="alu" />
    <Pipe pts={[[.27, ST - .18, .1], [.27, ST - .06, .1], [0, ST - .06, -.1]]} d={.03} bend={.06} m="chrome" /><Pipe pts={[[.27, CP + .18, .1], [.27, CP + .02, .1], [-.7, CP - .1, .1]]} d={.03} bend={.06} m="chrome" />
    {/* 階段式熱交換器：燒結銀粉增加接觸面積 */}
    {range(n).map(i => { const y = CP - .2 - i * .17; return <group key={i} position={[-.72, y, .12]}><Cut at={[0, 0, 0]} b={[1, 0, 0]}><Turn pts={tube(.3, .1, .12)} m="copper" /></Cut><Turn pts={tube(.265, .13, .07)} m="chrome" /><Turn pts={disc(.075, .2)} m="steel" seg={20} /></group> })}
    <Bolts n={6} R={.2} size={.02} p={[-.72, CP - .14, .12]} m="steel" />
    <Pipe pts={[[-.72, CP - 1, .12], [-.72, CP - 1.12, .12], [-.35, CP - 1.12, .12]]} d={.03} bend={.06} m="chrome" />
    <Plate lines={['COLD PLATE  0.1 K']} a={[.52, .075]} p={[-.42, CP, 1.256]} r={[0, -.32, 0]} />
  </Part>
}
/** 混合室：上層濃相（富氦三）與下層稀相，氦三穿過界面時吸熱 */
function MixingChamber() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.children.forEach((c, i) => { const k = (clock.elapsedTime * .16 + i / 14) % 1; c.position.y = .56 - k * .5; c.scale.setScalar(k > .46 ? .75 : 1) }) })
  return <Part id="mixing-chamber" explode={[0, .1, 0]} label={[.02, MX + .62, .7]} view={[-.12, .22, 1]} dist={3.7}>
    <Posts from={CP - .04} to={MX + .04} r={1.12} n={4} off={.75} /><Stage y={MX} r={1.32} m="gold" h={.11} />
    <group position={[-.02, MX + .05, .28]}>
      <Cut at={[0, 0, 0]}><Turn pts={[[0, 0], [.4, 0], [.4, .72], [0, .72], [0, .66], [.345, .66], [.345, .06], [0, .06]]} m="copper" seg={72} /><Turn pts={tube(.47, .39, .07)} p={[0, .035, 0]} m="gold" seg={72} /><Turn pts={tube(.46, .39, .06)} p={[0, .67, 0]} m="gold" seg={72} /><Bolts n={14} R={.43} size={.017} p={[0, .7, 0]} m="steel" /></Cut>
      <Cyl a={[.325, .325, .27]} p={[0, .205, 0]} m="lens" shadow={false} /><Cyl a={[.325, .325, .28]} p={[0, .485, 0]} m="amberglass" shadow={false} /><Cyl a={[.33, .33, .012]} p={[0, .342, 0]} m="white" shadow={false} />
      <group ref={g}>{range(14).map(i => <Ball key={i} a={.024} p={[Math.cos(i * 2.4) * (.08 + (i % 4) * .062), .56 - i / 14 * .5, Math.sin(i * 2.4) * (.08 + (i % 4) * .062)]} m="orange" shadow={false} />)}</group>
      <Pipe pts={[[-.33, .16, -.16], [-.5, .16, -.16], [-.7, .22, -.16]]} d={.03} bend={.05} m="chrome" />
    </group>
    <Plate lines={['MIXING CHAMBER', '10 mK']} a={[.6, .1]} p={[-.42, MX, 1.257]} r={[0, -.32, 0]} />
  </Part>
}
function Coax() {
  const jog = (x: number, z: number, a: number, b: number): V3[] => { const m = (a + b) / 2; return [[x, a, z], [x, m + .13, z], [x + .075, m + .13, z], [x + .075, m - .13, z], [x, m - .13, z], [x, b, z]] }
  const Y = [TOP, P50, P4, ST, CP, MX], M: MatName[] = ['steel', 'steel', 'copper', 'copper', 'copper']
  const at = (y: number) => LINES.map(([x, z]) => [x, y, z] as V3)
  const jacks = useMemo(() => Y.flatMap(y => [...at(y + .1), ...at(y - .1)]), [])
  return <Part id="wiring" explode={[3.3, .55, .8]} label={[1.2, ST + .55, .85]} view={[.25, .12, 1]} dist={11.6}>
    {LINES.map(([x, z], i) => <group key={i}>{M.map((m, k) => <Pipe key={k} pts={jog(x, z, Y[k] - .14, Y[k + 1] + .14)} d={.019} bend={.05} m={m} />)}<Pipe pts={[[x, TOP + .1, z], [x, TOP + .38 + (i % 2) * .08, z]]} d={.026} m="blue" /></group>)}
    <Many shape="cyl" a={[.036, .036, .09]} at={jacks} m="gold" />
    {/* 衰減器：在 4 K、冷盤與混合室三層各吃掉一段熱雜訊 */}
    {[P4, CP, MX].map(y => <Many key={y} shape="cyl" a={[.052, .052, .2]} at={at(y - .24)} m={y === MX ? 'brass' : 'turned'} />)}
    {/* 熱錨定夾具：把線材的熱導到冷盤 */}
    {Y.map((y, k) => <group key={y}><Box a={[.92, .05, .5]} p={[.76, y + (k ? .065 : .1), .66]} m={k ? 'copper' : 'steel'} bevel={.012} /><Bolts n={4} R={.3} size={.018} p={[.76, y + (k ? .09 : .125), .66]} m="steel" /></group>)}
  </Part>
}
function Amplifier() {
  const Sma = ({ p, axis = 'y' }: { p: V3; axis?: 'x' | 'y' | 'z' }) => <Cyl a={[.032, .032, .09]} axis={axis} p={p} m="gold" />
  return <Part id="amplifier" explode={[-.4, .9, 3.4]} label={[-.2, P4 + .4, 1.25]} view={[-.25, .22, 1]} dist={11.5}>
    {/* 4 K：低溫高電子遷移率電晶體放大器 */}
    {[-.36, 0].map(x => <group key={x} position={[x, P4 + .05, 1.12]}><Box a={[.3, .04, .42]} p={[0, .02, 0]} m="copper" bevel={.01} /><Box a={[.24, .15, .34]} p={[0, .115, 0]} m="gold" bevel={.015} /><Box a={[.18, .012, .26]} p={[0, .195, 0]} m="blue" bevel={.004} /><Bolts n={4} R={.13} size={.012} h={.012} p={[0, .19, 0]} m="steel" /><Sma axis="z" p={[0, .1, .21]} /><Sma axis="z" p={[0, .1, -.21]} />{[-.06, 0, .06].map(k => <Cyl key={k} a={[.008, .008, .06]} p={[k, .22, -.12]} m="gold" />)}</group>)}
    {[-.36, 0].map((x, i) => <group key={x}>
      <Pipe pts={[[x, P4 + .15, 1.36], [x, P4 + .15, 1.44], [x, P4 - .08, 1.44], [x, ST + .4, 1.25], [x, CP + .7, 1.13], [CX[i][0], CP + .35, CX[i][1]], [CX[i][0], MX + .16, CX[i][1]]]} d={.019} bend={.07} m="darksteel" />
      <Pipe pts={[[x, P4 + .15, .88], [x, P4 + .15, .8], [x, P50 - .1, .8]]} d={.019} bend={.05} m="steel" />{[P50 - .08, P50 + .08].map(y => <Sma key={y} p={[x, y, .8]} />)}<Pipe pts={[[x, P50 + .1, .8], [x, TOP - .12, .8]]} d={.019} m="steel" />
      {[CP, MX].map(y => [-.09, .09].map(k => <Sma key={y + k} p={[CX[i][0], y + k, CX[i][1]]} />))}
      {/* 混合室下方：循環器與隔離器，只讓訊號往上走 */}
      <group position={[CX[i][0] - .04, MX - .1, CX[i][1]]}><Pipe pts={[[.04, 0, 0], [.04, -.12, 0]]} d={.019} m="copper" />{[0, 1].map(k => <group key={k} position={[0, -.26 - k * .36, 0]}><Box a={[.27, .27, .15]} m="anod" bevel={.02} /><Turn pts={disc(.095, .03)} axis="z" p={[0, 0, .085]} m="chrome" seg={32} /><Sma p={[.04, .16, 0]} /><Sma p={[.04, -.16, 0]} /><Sma axis="x" p={[-.17, 0, 0]} /></group>)}
        <Pipe pts={[[.04, -.8, 0], [.04, -.9, 0], [-CX[i][0] * .32, -.9, -CX[i][1] * .3]]} d={.019} bend={.06} m="copper" /></group>
      <Box a={[.1, .8, .04]} p={[CX[i][0], MX - .44, CX[i][1] - .1]} m="gold" bevel={.01} /></group>)}
    {/* 混合室：近量子極限的參數放大器（TWPA），接在循環器和上行線之間 */}
    <group position={[CX[0][0], MX + .34, CX[0][1]]}><Box a={[.34, .24, .14]} m="gold" bevel={.02} /><Box a={[.1, .18, .05]} p={[0, -.2, -.04]} m="copper" bevel={.01} /><Sma p={[0, .16, 0]} /><Sma p={[0, -.16, 0]} /><Plate lines={['TWPA', '參數放大器']} a={[.3, .18]} p={[0, 0, .072]} /></group>
  </Part>
}
function Qpu() {
  const y0 = 1.02, chip = useMemo(() => ({ q: range(25).map(i => [(i % 5 - 2) * .072, (Math.floor(i / 5) - 2) * .072, 0] as V3), r: range(20).map(i => [(i % 5 - 2) * .072, (Math.floor(i / 5) - 1.5) * .072, 0] as V3) }), [])
  const pads = useMemo(() => range(28).map(i => { const s = Math.floor(i / 7), k = (i % 7 - 3) * .062, e = .262; return (s === 0 ? [k, e, 0] : s === 1 ? [k, -e, 0] : s === 2 ? [e, k, 0] : [-e, k, 0]) as V3 }), [])
  return <Part id="qpu" explode={[0, 0, 3.6]} label={[.1, 1.72, .72]} view={[-.12, .1, 1]} dist={3.5}>
    <Cut at={[0, 0, 0]}>{/* 磁屏蔽：外層高導磁合金、內層超導鋁 */}
      <Turn pts={can(.7, .045, y0, MX - .34)} m="darksteel" seg={88} /><Turn pts={can(.61, .035, y0 + .09, MX - .34)} m="alu" seg={88} />
      <Turn pts={disc(.76, .07)} p={[0, MX - .3, 0]} m="gold" seg={88} /><Bolts n={18} R={.7} size={.02} p={[0, MX - .265, 0]} m="steel" />
    </Cut>
    {range(3).map(i => <Cyl key={i} a={[.05, .05, .24]} p={[Math.cos(i * 2.1 + .5) * .5, MX - .16, Math.sin(i * 2.1 + .5) * .5]} m="copper" />)}
    {/* 冷指與封裝 */}
    <Box a={[.5, .06, .3]} p={[0, MX - .37, 0]} m="gold" bevel={.012} /><Box a={[.34, 1.02, .07]} p={[0, MX - .85, -.13]} m="gold" bevel={.012} />
    <group position={[0, 1.66, -.02]}>
      <Box a={[.86, .86, .12]} m="gold" bevel={.025} /><Box a={[.66, .66, .02]} p={[0, 0, .062]} m="pcb" bevel={.006} /><Bolts n={8} R={.52} size={.018} p={[0, 0, .06]} r={[Math.PI / 2, 0, 0]} m="steel" />
      {range(12).map(i => <Box key={i} a={[.012, .1, .004]} p={[...[[(i % 3 - 1) * .13, .27], [(i % 3 - 1) * .13, -.27], [.27, (i % 3 - 1) * .13], [-.27, (i % 3 - 1) * .13]][Math.floor(i / 3)], .074] as V3} r={[0, 0, i < 6 ? 0 : Math.PI / 2]} m="copper" />)}
      <Box a={[.46, .46, .03]} p={[0, 0, .08]} m="ink" bevel={.006} />
      <group position={[0, 0, .097]}><Many a={[.044, .012, .004]} at={chip.q} m="chrome" /><Many a={[.012, .044, .004]} at={chip.q} m="chrome" /><Many a={[.005, .03, .003]} at={chip.r} m="gold" />{[-.18, .18].map(x => <Box key={x} a={[.006, .4, .003]} p={[x + (x > 0 ? .02 : -.02), 0, 0]} m="gold" />)}</group>
      <Many a={[.016, .016, .03]} at={pads} m="chrome" />
      {[-.34, -.17, 0, .17, .34].map(x => <group key={x}><Cyl a={[.034, .034, .1]} p={[x, .47, 0]} m="gold" /><Pipe pts={[[x, .52, 0], [x, .62, 0], [x * 1.15, .66, .12], [x * 1.15, .76, .12]]} d={.018} bend={.04} m="copper" /></group>)}
      <Cyl a={[.034, .034, .1]} axis="x" p={[-.47, .1, 0]} m="gold" /><Cyl a={[.034, .034, .1]} axis="x" p={[-.47, -.12, 0]} m="gold" />
    </group>
    <Joined>{LINES.slice(5).map(([x], i) => <Pipe key={i} pts={[[x, MX - .34, .82], [x, MX - .46, .82], [x * .4 - .1, MX - .46, .5], [x * .4 - .1, MX - .3, .3]]} d={.018} bend={.05} m="copper" />)}</Joined>
  </Part>
}
/** 儀器機櫃：微波源、讀取與控制模組 */
function Rack({ p }: { p: V3 }) {
  const U = [[.62, 'screen'], [.42, 'port'], [.42, 'port'], [.42, 'port'], [.42, 'port'], [.62, 'knob'], [.5, 'vent'], [.42, 'port'], [.62, 'screen'], [.5, 'vent']] as const
  let y = .28
  return <group position={p}><Box a={[2, .2, 2]} p={[0, .12, 0]} m="graphite" bevel={.03} /><Box a={[2, .12, 2]} p={[0, 6.08, 0]} m="enamel" bevel={.03} /><Box a={[1.76, .05, 1.9]} p={[0, 5.98, 0]} m="white" /><Box a={[1.9, 5.8, .05]} p={[0, 3.1, -.95]} m="grey" />
    {[-.94, .94].map(x => <group key={x}>{[-.94, .94].map(z => <Box key={z} a={[.12, 5.86, .12]} p={[x, 3.1, z]} m="enamel" bevel={.015} />)}<Box a={[.04, 5.7, 1.76]} p={[x, 3.1, 0]} m="white" /></group>)}
    <Many a={[.02, .035, .01]} at={range(48).flatMap(i => [-.94, .94].map(x => [x, .4 + i * .115, 1.004] as V3))} m="graphite" />
    {U.map(([h, k], i) => { const c = y + h / 2; y += h + .035; return <group key={i} position={[0, c, .92]}>
      <Box a={[1.74, h, .1]} m={k === 'port' ? 'white' : k === 'vent' ? 'shell' : 'enamelDark'} bevel={.015} /><Box a={[1.6, h - .06, 1.5]} p={[0, 0, -.8]} m="anod" />{[-.81, .81].map(x => <Box key={x} a={[.04, h * .6, .09]} p={[x, 0, .08]} m="chrome" bevel={.012} />)}
      {k === 'port' && <><Many a={[.055, .055, .06]} at={range(16).map(n => [-.62 + (n % 8) * .135, n < 8 ? .07 : -.07, .065] as V3)} m="gold" /><Box a={[.26, .16, .012]} p={[.6, 0, .054]} m="ink" /><Many a={[.03, .03, .012]} at={[[.53, .02, .064], [.6, .02, .064], [.67, .02, .064]]} m="lime" /></>}
      {k === 'screen' && <><Box a={[.9, h - .16, .015]} p={[-.25, 0, .055]} m="ink" bevel={.006} /><Many a={[.012, .1, .006]} at={range(26).map(n => [-.62 + n * .029, Math.sin(n * .55) * .11, .066] as V3)} m="cyan" />{[.4, .56, .7].map(x => <Cyl key={x} a={[.05, .055, .05]} axis="z" p={[x, 0, .07]} m="chrome" />)}</>}
      {k === 'knob' && <>{range(6).map(n => <Cyl key={n} a={[.075, .085, .07]} axis="z" p={[-.6 + n * .24, .08, .08]} m="graphite" />)}<Many a={[.1, .02, .012]} at={range(6).map(n => [-.6 + n * .24, -.14, .055] as V3)} m="yellow" /></>}
      {k === 'vent' && <Many a={[1.3, .02, .012]} at={range(6).map(n => [0, -.14 + n * .055, .054] as V3)} m="graphite" />}</group> })}
    <Plate lines={['MICROWAVE CONTROL & READOUT']} a={[1.5, .08]} p={[0, 6.05, 1.004]} />
  </group>
}
function Compressor({ p }: { p: V3 }) {
  return <group position={p}><Cabinet a={[1.7, 2.5, 1.8]} p={[0, 0, 0]} m="enamel" /><Box a={[.62, .3, .03]} p={[-.35, 2.12, .93]} m="ink" bevel={.01} /><Box a={[.5, .16, .02]} p={[-.35, 2.13, .945]} m="cyan" shadow={false} /><Cyl a={[.09, .09, .04]} axis="z" p={[.3, 2.12, .94]} m="yellow" /><Cyl a={[.06, .06, .06]} axis="z" p={[.3, 2.12, .97]} m="red" />
    <Plate lines={['HELIUM COMPRESSOR']} a={[.95, .11]} p={[0, 1.72, .932]} />{[-.35, .35].map(x => <group key={x}><Turn pts={disc(.12, .08)} p={[x, 2.54, -.3]} m="brass" seg={6} /><Cyl a={[.06, .06, .2]} p={[x, 2.6, -.3]} m="brass" /></group>)}</group>
}
function Outside() {
  return <group>
    <Slide by={[2.7, 0, -.6]}><Aux id="pulse-tube"><Compressor p={[4.05, 0, -.6]} /></Aux><Aux id="wiring"><Rack p={[6.2, 0, -.5]} /></Aux></Slide>
    <Joined>
      <Aux id="pulse-tube"><Pipe pts={[[3.7, 2.68, -.9], [3.7, TOP + 1.05, -.9], [.3, TOP + 1.05, -.9], [.3, TOP + .82, .18], [-.4, TOP + .82, .18]]} d={.06} bend={.28} m="steel" /><Pipe pts={[[4.4, 2.68, -.9], [4.4, TOP + 1.25, -.9], [.5, TOP + 1.25, -.9], [.5, TOP + .82, .42], [-.4, TOP + .82, .42]]} d={.06} bend={.28} m="steel" /></Aux>
      <Aux id="wiring">{LINES.map(([x, z], i) => <Pipe key={i} pts={[[x, TOP + .36, z], [x, TOP + .62 + (i % 5) * .05, z], [5.6 + i * .11, TOP + .62 + (i % 5) * .05, z - .5], [5.6 + i * .11, 6.1, -.2]]} d={.024} bend={.22} m={i % 2 ? 'blue' : 'graphite'} />)}</Aux>
    </Joined>
  </group>
}
/** 氦氣處理櫃：室溫泵浦與淨化冷阱 */
function GasHandling() {
  const [x, , z] = GHS
  return <Aux id="still-plate"><Cabinet a={[1.5, 2.4, 1.1]} p={GHS} doors={2} m="enamel" />
    {/* 櫃頂：抽氣泵浦（左）、淨化冷阱（右） */}
    <Turn pts={disc(.26, .3)} p={[x - .25, 2.55, z - .2]} m="alu" />{range(4).map(i => <Turn key={i} pts={disc(.3, .025)} p={[x - .25, 2.47 + i * .06, z - .2]} m="alu" seg={40} />)}<Turn pts={disc(.14, .2)} p={[x - .25, 2.8, z - .2]} m="blue" seg={36} />
    <Turn pts={[[0, 0], [.16, 0], [.16, .5], [.11, .57], [0, .57]]} p={[x + .3, 2.4, z + .15]} m="steel" seg={40} /><Turn pts={tube(.175, .158, .06)} p={[x + .3, 2.7, z + .15]} m="brass" seg={40} />
    {[-.35, -.05].map(k => <group key={k} position={[x + k, 1.95, z + .59]}><Turn pts={disc(.11, .05)} axis="z" m="chrome" seg={32} /><Cyl a={[.085, .085, .012]} axis="z" p={[0, 0, .03]} m="white" /><Box a={[.012, .075, .008]} p={[.018, .022, .04]} r={[0, 0, -.7]} m="red" /></group>)}
    <Plate lines={['氦氣處理櫃', 'He GAS HANDLING']} a={[1.2, .36]} p={[x, 1.45, z + .582]} /></Aux>
}
/** 氦三循環管路與流向珠（收合時顯示） */
function Helium() {
  return <Joined>
    <Aux id="still-plate">
      {/* 蒸餾室 → 頂板上方 → 渦輪分子泵 → 處理櫃（粗抽氣管） */}
      <Pipe pts={[[0, TOP + .64, -.32], [0, TOP + .88, -.32], [1.35, TOP + .88, -1.1], [1.35, TOP + .78, -1.1]]} d={.08} bend={.12} m="steel" /><Pipe pts={OUT_PIPE} d={.08} bend={.3} m="steel" />
      <Flow pts={PUMP_UP} n={24} r={.085} m="orange" /><Flow pts={OUT_PIPE} n={28} r={.13} m="orange" speed={.7} />
      <Pipe pts={BACK_PIPE} d={.04} bend={.22} m="chrome" /><Flow pts={BACK_PIPE} n={30} r={.09} m="cyan" speed={.7} />
      <Turn pts={disc(.18, .09)} p={[-.55, TOP + .12, -.62]} m="steel" />
    </Aux>
    <Aux id="stage-50k-4k">
      <Pipe pts={DOWN} d={.028} bend={.08} m="chrome" /><Flow pts={DOWN} n={18} r={.06} m="cyan" />
      {[P50 - .35, P4 - .35].map(y => <Helix key={y} r={.11} h={.34} n={5} d={.022} p={[-.55, y, -.62]} m="chrome" />)}
    </Aux>
    <Aux id="heat-exchanger">
      <Flow pts={INTO_HX} n={90} r={.045} m="cyan" /><Pipe pts={TO_STILL} d={.028} bend={.08} m="steel" /><Flow pts={TO_STILL} n={9} r={.06} m="orange" />
    </Aux>
    <Aux id="mixing-chamber">
      <Pipe pts={FEED.slice(2)} d={.028} bend={.08} m="chrome" /><Flow pts={FEED} n={9} r={.055} m="cyan" /><Flow pts={DILUTE} n={8} r={.055} m="orange" />
    </Aux>
  </Joined>
}
const Scene = () => <group><VacuumCan /><PulseTube /><Stage50 /><Still /><HeatExchanger /><MixingChamber /><Coax /><Amplifier /><Qpu /><Outside /><GasHandling /><Helium /></group>
const def: SceneDef = { Scene, pos: [-5.2, 7.6, 20.2], target: [2.05, 5.25, 0], aspect: 1.16, radius: 11, ground: 0 }
export default def
