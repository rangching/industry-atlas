import type { ReactNode } from 'react'
import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Many, Mover, Part, Person, Pipe, Ring, Shell, Slab, Spin, Tool, reduced, type MatName, type V3 } from '../../kit'
import { Bolts, Cabinet, Cut, Flange, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Screen, Sign, Swarm, range, rnd, text, trend } from './shared'

/* 生技園區（概念示意）：五棟掀開屋頂的建築，單位公尺。後排：研發臨床、醫材影像；中排：CDMO；前排：再生醫療、智慧醫療。
   人物是簡化外形，畫面上的曲線都是示意，不是真實病人資料。 */
const H = 3.1, D = 7.2, HALF = Math.PI / 2
const grid = (nx: number, nz: number, dx: number, dz: number, y: number, x0 = 0, z0 = 0): V3[] => range(nx * nz).map(i => [x0 + (i % nx - (nx - 1) / 2) * dx, y, z0 + (Math.floor(i / nx) - (nz - 1) / 2) * dz])

/** 各場景的零件；進入一個場景後，別棟的招牌先收起來，免得前排招牌擋住畫面 */
const OWN: Record<number, string[]> = { 1: ['screening-lab', 'clinical-ward'], 2: ['bioreactor-hall', 'chromatography', 'fill-line'], 3: ['mri-room', 'implant-machining'], 4: ['cell-cleanroom', 'cryo-storage'], 5: ['or-room', 'data-center'] }
/** 掀開屋頂的建築：地板、後牆與左牆，剖開的邊緣漆紅；點招牌會進入第一個零件 */
function Building({ p, w, n, zh, en, go, splits, children }: { p: V3; w: number; n: number; zh: string; en: string; go: string; splits: number[]; children: ReactNode }) {
  const e = .012, sign = useStage(s => s.part == null || OWN[n].includes(s.part))
  return <group position={p}><group raycast={() => null}>
    <Slab a={[w, .24, D]} p={[0, .12, 0]} grid={.6} /><Box a={[w, .24, e]} p={[0, .12, D / 2 + e / 2]} m="cut" /><Box a={[e, .24, D]} p={[w / 2 + e / 2, .12, 0]} m="cut" />
    <Box a={[w, H, .16]} p={[0, .24 + H / 2, -D / 2 + .08]} m="shell" /><Box a={[.16, H, D]} p={[-w / 2 + .08, .24 + H / 2, 0]} m="shell" />
    <Box a={[w, e, .16]} p={[0, .24 + H + e / 2, -D / 2 + .08]} m="cut" /><Box a={[.16, e, D]} p={[-w / 2 + .08, .24 + H + e / 2, 0]} m="cut" /><Box a={[.16, H, e]} p={[-w / 2 + .08, .24 + H / 2, D / 2 + e / 2]} m="cut" /><Box a={[e, H, .16]} p={[w / 2 + e / 2, .24 + H / 2, -D / 2 + .08]} m="cut" />
    <Box a={[w - .3, .1, .03]} p={[0, 1.15, -D / 2 + .175]} m="enamel" /><Box a={[.03, .1, D - .3]} p={[-w / 2 + .175, 1.15, 0]} m="enamel" />
    {/* 玻璃隔間 */}
    {splits.map(x => <group key={x} position={[x, .24, -.5]}><Box a={[.04, 2.1, D - 1.4]} p={[0, 1.1, 0]} m="glass" shadow={false} />{[.04, 2.17].map(y => <Box key={y} a={[.09, .08, D - 1.4]} p={[0, y, 0]} m="alu" />)}<Many a={[.09, 2.1, .07]} at={range(4).map(i => [0, 1.1, -(D - 1.47) / 2 + i * (D - 1.47) / 3] as V3)} m="alu" /></group>)}
  </group>
    <group position={[0, .24, 0]}>{children}</group>
    <group visible={sign} position={[-w / 2 + 3.25, .24 + H, -D / 2 + .08]} onClick={ev => { if (sign && ev.delta < 6) { ev.stopPropagation(); useStage.getState().select(go) } }}><Box a={[6.1, .92, .1]} p={[0, .62, 0]} m="enamelDark" bevel={.03} /><Sign n={n} zh={zh} en={en} a={[5.96, .8]} p={[0, .62, .054]} /><Many a={[.08, .2, .08]} at={[[-2.6, .1, 0], [2.6, .1, 0]]} m="graphite" /></group>
  </group>
}
/** 床上的人：毯子蓋住身體，只露出頭 */
const Patient = ({ p, r = 0 }: { p: V3; r?: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[.5, .09, .34]} p={[0, .05, -.78]} m="white" bevel={.04} /><Ball a={.125} p={[0, .18, -.76]} m="skin" /><Box a={[.52, .2, 1.42]} p={[0, .11, .12]} m="enamel" bevel={.09} /><Box a={[.56, .06, .3]} p={[0, .2, -.48]} m="white" bevel={.025} /></group>
const Bench = ({ p, w, d = .75, r = 0 }: { p: V3; w: number; d?: number; r?: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[w, .05, d]} p={[0, .92, 0]} m="white" bevel={.015} /><Box a={[w - .12, .72, d - .12]} p={[0, .5, 0]} m="shell" bevel={.02} /><Box a={[w - .16, .12, d - .18]} p={[0, .08, 0]} m="graphite" /><Many a={[.012, .6, .012]} at={range(Math.max(1, Math.round(w / .6)) - 1).map(i => [-w / 2 + (i + 1) * w / Math.round(w / .6), .52, d / 2 - .055] as V3)} m="grey" /><Many a={[.18, .02, .03]} at={range(Math.round(w / .6)).map(i => [-w / 2 + (i + .5) * w / Math.round(w / .6), .76, d / 2 - .045] as V3)} m="chrome" /></group>
const Monitor = ({ p, r = 0, id, a = [.62, .4], stand = true, title = ['監測（示意）', 'Monitor (demo)'] }: { p: V3; r?: number; id: string; a?: [number, number]; stand?: boolean; title?: [string, string] }) => <group position={p} rotation={[0, r, 0]}><Box a={[a[0] + .05, a[1] + .05, .04]} m="graphite" bevel={.012} /><Screen id={'c-' + id} a={a} p={[0, 0, .022]} draw={trend(title, [['ECG', '#8ff0a4'], ['SpO₂', '#57d6e0'], ['RESP', '#ffb45c']])} />{stand && <><Box a={[.05, .2, .04]} p={[0, -a[1] / 2 - .1, -.03]} m="graphite" /><Box a={[.26, .02, .16]} p={[0, -a[1] / 2 - .2, 0]} m="graphite" /></>}</group>
/** 六軸機械手臂，慢慢左右轉動 */
function Robot({ p, s = 1, c = 'enamel', phase = 0, children }: { p: V3; s?: number; c?: MatName; phase?: number; children?: ReactNode }) {
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime * .55 + phase; a.current!.rotation.y = Math.sin(t) * 1.1; b.current!.rotation.x = .95 + Math.sin(t * 1.6) * .22 })
  return <group position={p} scale={s}><Turn pts={[[0, 0], [.24, 0], [.24, .06], [.16, .12], [.16, .24], [0, .24]]} m="graphite" seg={32} /><group ref={a} position={[0, .24, 0]}><Turn pts={disc(.17, .2)} p={[0, .1, 0]} m="white" seg={32} /><Cyl a={[.11, .11, .32]} axis="x" p={[0, .28, 0]} m={c} /><Box a={[.15, .72, .17]} p={[0, .62, 0]} m="white" bevel={.06} />
    <group ref={b} position={[0, .96, 0]}><Cyl a={[.1, .1, .3]} axis="x" m={c} /><Box a={[.12, .56, .13]} p={[0, .3, 0]} m="white" bevel={.05} /><Cyl a={[.07, .07, .2]} axis="x" p={[0, .6, 0]} m={c} /><Cyl a={[.045, .045, .16]} p={[0, .7, 0]} m="chrome" />{children ?? <><Box a={[.2, .03, .08]} p={[0, .79, 0]} m="graphite" /><Many a={[.02, .1, .06]} at={[[-.08, .84, 0], [.08, .84, 0]]} m="alu" /></>}</group></group></group>
}

/* ---------- 1 新藥研發與臨床 ---------- */
const PLATE = grid(5, 3, .034, .034, 0)
const Micro = ({ p, m = 'teal' }: { p: V3; m?: MatName }) => <group position={p}><Box a={[.24, .035, .17]} m="white" bevel={.008} /><Many shape="cyl" a={[.012, .012, .01]} at={PLATE.map(q => [q[0], .02, q[2]] as V3)} m={m} /></group>
function Screening() {
  return <Part id="screening-lab" p={[-3.15, 0, 0]} explode={[-.6, 1.2, 1.6]} label={[.1, 2.35, -.5]} view={[.15, .62, 1]} dist={10.5}>
    {/* 自動化平台：中央手臂沿滑軌移動微孔盤 */}
    <Box a={[4.7, .86, 2.1]} p={[0, .43, -.7]} m="white" bevel={.03} /><Box a={[4.74, .05, 2.14]} p={[0, .88, -.7]} m="steel" bevel={.01} /><Many a={[.9, .56, .02]} at={range(5).map(i => [-1.86 + i * .93, .42, .36] as V3)} m="shell" /><Many a={[.2, .025, .03]} at={range(5).map(i => [-1.86 + i * .93, .62, .38] as V3)} m="chrome" />
    <Box a={[4.2, .05, .22]} p={[0, .93, -.55]} m="darksteel" /><Robot p={[.1, .95, -.55]} s={.82}><Box a={[.24, .035, .17]} p={[0, .84, 0]} m="teal" /></Robot>
    {/* 液體分注機：八道注射頭 */}
    <group position={[-1.65, .9, -.95]}><Shell a={[1.1, 1, .95]} p={[0, .5, 0]} open={['z+', 'y+']} m="glass" th={.03} /><Box a={[1, .1, .1]} p={[0, .8, -.1]} m="enamel" bevel={.02} /><Many a={[.028, .3, .05]} at={range(8).map(i => [-.18 + i * .05, .62, 0] as V3)} m="alu" /><Many a={[.01, .16, .01]} at={range(8).map(i => [-.18 + i * .05, .4, 0] as V3)} m="amberglass" />{[-.3, 0, .3].map((x, i) => <Micro key={x} p={[x, .06, .1]} m={(['orange', 'teal', 'blue'] as const)[i]} />)}{[-.3, 0, .3].map(x => <Micro key={x} p={[x, .06, -.2]} m="yellow" />)}</group>
    {/* 微孔盤架與判讀儀 */}
    {[1.35, 1.75].map(x => <group key={x} position={[x, .9, -1.35]}><Box a={[.34, 1.4, .3]} p={[0, .7, -.02]} m="grey" bevel={.01} /><Many a={[.26, .04, .2]} at={range(12).map(i => [0, .12 + i * .11, .08] as V3)} m="white" /><Many a={[.2, .012, .1]} at={range(12).map(i => [0, .145 + i * .11, .1] as V3)} m="teal" /></group>)}
    <Box a={[.8, .46, .7]} p={[1.6, 1.14, -.3]} m="white" bevel={.05} /><Box a={[.36, .05, .02]} p={[1.6, 1.06, .055]} m="graphite" /><Box a={[.2, .1, .02]} p={[1.75, 1.24, .055]} m="cyan" shadow={false} />
    {/* 前方：人工檢視區 */}
    <Bench p={[-.7, 0, 2.05]} w={2.6} /><group position={[-1.4, .95, 2.0]}><Box a={[.24, .05, .3]} p={[0, .03, 0]} m="white" bevel={.015} /><Box a={[.07, .38, .09]} p={[0, .22, -.1]} m="white" bevel={.02} /><Cyl a={[.035, .035, .22]} p={[0, .3, .04]} r={[.5, 0, 0]} m="graphite" /><Box a={[.18, .02, .16]} p={[0, .16, .04]} m="graphite" /></group><Monitor id="scr" p={[-.55, 1.36, 1.95]} title={['訊號強度（示意）', 'Assay signal (demo)']} />{[0, .32].map(x => <Micro key={x} p={[x + .05, .97, 2.05]} m="orange" />)}
    <Cabinet a={[1, 2.05, .75]} p={[2.1, 0, 2.0]} m="white" /><Person p={[-1.1, 0, 2.95]} r={Math.PI} /><Person p={[1.05, 0, 1.25]} r={2.9} />
  </Part>
}
function Bed({ x, id }: { x: number; id: string }) {
  return <group position={[x, 0, -1.75]}><Box a={[.86, .1, 2.05]} p={[0, .52, 0]} m="white" bevel={.03} /><Box a={[.8, .13, 1.98]} p={[0, .63, 0]} m="shell" bevel={.05} /><Box a={[.5, .3, 1.2]} p={[0, .3, 0]} m="grey" bevel={.03} /><Many shape="cyl" a={[.06, .06, .05]} at={[[-.36, .06, .85], [.36, .06, .85], [-.36, .06, -.85], [.36, .06, -.85]]} m="rubber" />
    <Box a={[.86, .55, .05]} p={[0, .8, -1.02]} m="enamel" bevel={.02} /><Box a={[.86, .36, .05]} p={[0, .7, 1.02]} m="enamel" bevel={.02} />{[-.45, .45].map(k => <Box key={k} a={[.025, .2, .8]} p={[k, .8, -.35]} m="alu" bevel={.01} />)}<Patient p={[0, .69, .05]} />
    <Cyl a={[.016, .016, 1.9]} p={[.62, .97, -.7]} m="chrome" /><Turn pts={disc(.2, .04)} p={[.62, .04, -.7]} m="darksteel" seg={20} /><Box a={[.15, .26, .05]} p={[.7, 1.75, -.7]} m="lens" bevel={.02} /><Box a={[.16, .24, .14]} p={[.62, 1.2, -.66]} m="white" bevel={.02} /><Pipe pts={[[.7, 1.62, -.7], [.7, 1.3, -.62], [.42, .92, -.4]]} d={.008} m="lens" />
    <Monitor id={id} p={[-.42, 1.72, -1.55]} a={[.5, .36]} stand={false} /><Box a={[1.6, .16, .06]} p={[0, 1.34, -1.72]} m="alu" bevel={.015} /><Many shape="cyl" a={[.03, .03, .04]} at={range(4).map(i => [.1 + i * .15, 1.34, -1.68] as V3)} m="blue" /></group>
}
function Ward() {
  return <Part id="clinical-ward" p={[3.15, 0, 0]} explode={[.6, 1.2, 1.6]} label={[0, 2.35, -1.6]} view={[.2, .62, 1]} dist={10.5}>
    {[-1.95, 0, 1.95].map((x, i) => <Bed key={x} x={x} id={'bed' + i} />)}
    {[-.98, .98].map(x => <group key={x}><Box a={[.03, .03, 2.6]} p={[x, 2.2, -2.1]} m="alu" />{range(9).map(i => <Cyl key={i} a={[.07, .07, 1.75]} seg={8} p={[x + (i % 2 ? .03 : -.03), 1.32, -3.2 + i * .11]} m="skin" />)}</group>)}
    {/* 護理站與採樣車 */}
    <group position={[-.7, 0, 1.9]}><Box a={[3, 1.05, .16]} p={[0, .53, .42]} m="enamel" bevel={.03} /><Box a={[3.1, .06, .4]} p={[0, 1.07, .38]} m="white" bevel={.02} /><Box a={[2.9, .05, .7]} p={[0, .75, -.02]} m="white" bevel={.015} /><Many a={[.05, .72, .6]} at={[[-1.4, .37, 0], [0, .37, 0], [1.4, .37, 0]]} m="shell" /><Monitor id="ns1" p={[-.7, 1.18, 0]} r={Math.PI} a={[.56, .36]} /><Monitor id="ns2" p={[.6, 1.18, 0]} r={Math.PI} a={[.56, .36]} /></group>
    <Person p={[-.8, 0, 1.0]} r={0} /><Person p={[1.1, 0, -.35]} r={2.6} suit="enamel" />
    <group position={[1.95, 0, 1.6]}><Box a={[.55, .75, .42]} p={[0, .52, 0]} m="white" bevel={.03} /><Many a={[.48, .015, .02]} at={range(4).map(i => [0, .28 + i * .17, .215] as V3)} m="grey" /><Many shape="cyl" a={[.018, .018, .13]} at={grid(6, 3, .07, .08, .95)} m="cut" /><Many shape="cyl" a={[.02, .02, .03]} at={grid(6, 3, .07, .08, 1.03)} m="magnetN" /><Many shape="cyl" a={[.05, .05, .05]} at={[[-.2, .06, .14], [.2, .06, .14], [-.2, .06, -.14], [.2, .06, -.14]]} m="rubber" /></group>
  </Part>
}

/* ---------- 2 CDMO ---------- */
function Tank({ p, r, h, cut = false }: { p: V3; r: number; h: number; cut?: boolean }) {
  const wall: [number, number][] = [[0, 0], [r * .55, .03], [r * .9, .14], [r, .32], [r, h - .3], [r * .9, h - .12], [r * .55, h - .03], [0, h], [0, h - .05], [r * .54, h - .08], [r * .86, h - .16], [r - .05, h - .32], [r - .05, .33], [r * .86, .18], [r * .54, .08], [0, .05]]
  const body = <><Turn pts={wall} m="steel" seg={64} />{[.5, h - .5].map(y => <Turn key={y} pts={tube(r + .035, r - .01, .07)} p={[0, y, 0]} m="enamel" seg={64} />)}</>
  return <group position={p}><Many shape="cyl" a={[.05, .05, .75]} at={[[r * .7, -.3, r * .7], [-r * .7, -.3, r * .7], [r * .7, -.3, -r * .7], [-r * .7, -.3, -r * .7]]} m="steel" />{cut ? <Cut at={[0, 0, .02]}>{body}</Cut> : body}
    <Turn pts={disc(.2, .5)} p={[0, h + .25, 0]} m="enamel" seg={32} /><Flange r={.27} h={.06} n={10} p={[0, h + .02, 0]} />{[40, 130, 220, 310].map(d => <Cyl key={d} a={[.045, .045, .2]} p={[Math.cos(d / 57.3) * r * .6, h + .04, Math.sin(d / 57.3) * r * .6]} m="chrome" />)}
    <Turn pts={disc(.12, .03)} axis="z" p={[r * .3, h * .55, r * .97]} m="chrome" seg={28} />
    {cut && <><Spin speed={1.4}><Cyl a={[.03, .03, h - .3]} p={[0, h / 2 + .1, 0]} m="chrome" />{[.75, 1.45].map(y => <group key={y} position={[0, y, 0]}><Turn pts={disc(.2, .03)} m="chrome" seg={32} />{range(6).map(i => <Box key={i} a={[.14, .13, .02]} p={[Math.cos(i * 1.047) * .24, 0, Math.sin(i * 1.047) * .24]} r={[0, -i * 1.047, 0]} m="chrome" />)}</group>)}</Spin><Many a={[.09, h - .9, .025]} at={[[r - .13, h / 2, -.05], [-r + .13, h / 2, -.05]]} m="steel" /></>}</group>
}
function Hall() {
  return <Part id="bioreactor-hall" p={[-6.4, 0, 0]} explode={[-.8, 1.2, 1.6]} label={[0, 4.05, -1.2]} view={[.2, .5, 1]} dist={12.5}>
    {[-1.95, 0, 1.95].map((x, i) => <Tank key={x} p={[x, .72, -1.5]} r={.78} h={2.5} cut={i === 1} />)}
    {/* 操作平台、欄杆與樓梯 */}
    <Box a={[5.7, .07, .95]} p={[0, 1.5, -.05]} m="alu" /><Many a={[.02, .012, .93]} at={range(46).map(i => [-2.8 + i * .125, 1.54, -.05] as V3)} m="grey" /><Many a={[.07, 1.48, .07]} at={range(4).map(i => [-2.75 + i * 1.83, .74, .36] as V3)} m="enamelDark" />
    <Many a={[.035, .95, .035]} at={range(7).map(i => [-2.8 + i * .93, 2, .4] as V3)} m="yellow" /><Many a={[5.65, .035, .035]} at={[[0, 2.47, .4], [0, 2.05, .4]]} m="yellow" />
    {[2.66, 3.34].map(x => <Beam key={x} from={[x, .05, 2.1]} to={[x, 1.52, .42]} d={.03} m="enamelDark" />)}
    <Many a={[.7, .04, .2]} at={range(6).map(i => [3, .24 + i * .24, 1.95 - i * .28] as V3)} m="grey" />
    {/* 管架 */}
    {([['blue', 3.0], ['orange', 3.16], ['green', 3.32]] as const).map(([m, y]) => <Pipe key={m} pts={[[-3.05, y - .15, -2.95], [2.9, y - .15, -2.95]]} d={.05} m={m} />)}{[-1.95, 0, 1.95].map(x => <Pipe key={x} pts={[[x - .4, 3.0, -2.95], [x - .4, 3.55, -2.95], [x - .4, 3.55, -1.8], [x - .4, 3.2, -1.8]]} d={.04} bend={.12} m="steel" />)}
    {/* 前方：一次性反應器與種子培養 */}
    {[-2.3, -1.05].map((x, i) => <group key={x} position={[x, 0, 1.9]}><Many a={[.05, .5, .05]} at={[[-.3, .25, .3], [.3, .25, .3], [-.3, .25, -.3], [.3, .25, -.3]]} m="steel" /><Turn pts={tube(.43, .39, .95)} p={[0, .95, 0]} m="steel" seg={48} /><Turn pts={disc(.385, .72)} p={[0, .9, 0]} m="amberglass" seg={40} shadow={false} /><Turn pts={[[0, 1.42], [.38, 1.38], [.34, 1.5], [.1, 1.58], [0, 1.58]]} m="glass" seg={40} shadow={false} /><Cyl a={[.09, .09, .26]} p={[0, 1.7, 0]} m={i ? 'enamel' : 'blue'} /></group>)}
    <Cabinet a={[.6, 1.5, .5]} p={[-.15, 0, 1.9]} m="white" /><Monitor id="hall" p={[-.15, 1.28, 2.17]} a={[.46, .32]} stand={false} title={['培養監控（示意）', 'Culture (demo)']} /><Person p={[1.05, 0, 1.9]} r={-1.2} helmet="yellow" /><Person p={[-1.0, 1.54, .02]} r={Math.PI} helmet="yellow" />
  </Part>
}
function Chroma() {
  const C: [number, number, MatName][] = [[-1.55, .46, 'shell'], [-.15, .36, 'gold'], [.95, .27, 'enamel']]
  return <Part id="chromatography" p={[.1, 0, 0]} explode={[0, 1.6, 2.2]} label={[-.2, 3.0, -1]} view={[.2, .5, 1]} dist={10.5}>
    <Box a={[4.4, .16, 1.35]} p={[-.1, .16, -1.3]} m="steel" bevel={.02} />
    {/* 三道層析管柱：樹脂床、可調柱頭、分配板 */}
    {C.map(([x, r, m], i) => <group key={x} position={[x, .3, -1.3]}><Turn pts={tube(r, r - .025, 1.7)} p={[0, 1.05, 0]} m="glass" seg={48} shadow={false} /><Turn pts={disc(r - .03, 1.02 - i * .1)} p={[0, .74 - i * .05, 0]} m={m} seg={48} /><Turn pts={disc(r + .1, .1)} p={[0, .18, 0]} m="steel" seg={48} /><Turn pts={disc(r + .1, .1)} p={[0, 1.93, 0]} m="steel" seg={48} /><Bolts n={12} R={r + .055} size={.018} h={.03} p={[0, 1.98, 0]} /><Turn pts={disc(r - .03, .07)} p={[0, 1.4 - i * .05, 0]} m="white" seg={48} /><Cyl a={[.025, .025, .8]} p={[0, 1.82, 0]} m="chrome" />{range(4).map(k => <Cyl key={k} a={[.018, .018, 1.8]} p={[Math.cos(k * HALF + .78) * (r + .06), 1.05, Math.sin(k * HALF + .78) * (r + .06)]} m="chrome" />)}</group>)}
    {C.slice(0, 2).map(([x], i) => <Pipe key={x} pts={[[x, 2.5, -1.3], [x, 2.7, -1.3], [C[i + 1][0] - .5, 2.7, -1.3], [C[i + 1][0] - .5, .36, -1.0], [C[i + 1][0], .36, -1.3]]} d={.025} bend={.1} m="blue" />)}<Pipe pts={[[.95, 2.5, -1.3], [.95, 2.7, -1.3], [1.75, 2.7, -1.3], [1.75, 1.5, -1.3]]} d={.025} bend={.1} m="blue" />
    <Box a={[.7, 1.3, .8]} p={[1.75, .85, -1.3]} m="white" bevel={.04} /><Box a={[.4, .26, .02]} p={[1.75, 1.2, -.89]} m="ink" /><Many a={[.05, .02, .01]} at={range(5).map(i => [1.61 + i * .07, 1.14 + [0, .05, .11, .04, .01][i], -.876] as V3)} m="lime" />
    {/* 緩衝液桶與收集瓶 */}
    {range(3).map(i => <group key={i} position={[-1.8 + i * 1.02, 0, 1.55]}><Box a={[.84, .13, .84]} p={[0, .08, 0]} m="graphite" /><Box a={[.78, .72, .78]} p={[0, .52, 0]} m={(['lens', 'glass', 'fluid'] as const)[i]} bevel={.05} shadow={false} /><Box a={[.72, .5, .72]} p={[0, .42, 0]} m={(['blue', 'teal', 'yellow'] as const)[i]} bevel={.05} /><Many a={[.03, .84, .03]} at={[[-.41, .5, .41], [.41, .5, .41], [-.41, .5, -.41], [.41, .5, -.41]]} m="steel" /><Turn pts={disc(.1, .05)} p={[0, .9, 0]} m="white" seg={24} /></group>)}
    <Bench p={[1.75, 0, 1.6]} w={1.3} d={.7} /><Many shape="cyl" a={[.035, .035, .16]} at={grid(6, 3, .15, .15, 1.03, 1.75, 1.6)} m="lens" /><Person p={[.75, 0, .35]} r={2.7} />
  </Part>
}
const VIALS: V3[] = [[-2.5, 1.0, .1], [2.5, 1.0, .1]]
const Vial = ({ cap = true }: { cap?: boolean }) => <><Cyl a={[.05, .05, .13]} m="glass" shadow={false} seg={14} /><Cyl a={[.042, .042, .07]} p={[0, -.025, 0]} m="lens" shadow={false} seg={14} />{cap && <Cyl a={[.034, .034, .04]} p={[0, .085, 0]} m="cut" seg={14} />}</>
function Fill() {
  return <Part id="fill-line" p={[6.5, 0, 0]} explode={[.8, 1.2, 1.6]} label={[-.2, 2.95, 0]} view={[.05, .5, 1]} dist={10}>
    {/* 隔離器：上方層流過濾、正面手套口，操作的人不進到無菌區 */}
    <Box a={[5.4, .82, 1.5]} p={[0, .43, 0]} m="white" bevel={.03} /><Many a={[.98, .54, .02]} at={range(5).map(i => [-2.12 + i * 1.06, .42, .755] as V3)} m="shell" /><Many a={[.025, .16, .03]} at={range(5).map(i => [-1.74 + i * 1.06, .46, .775] as V3)} m="chrome" />
    <Shell a={[5.4, 1.35, 1.5]} p={[0, 1.52, 0]} open={['z+', 'y+']} m="glass" th={.05} />
    <Box a={[5.4, .36, .62]} p={[0, 2.4, -.44]} m="white" bevel={.03} /><Many a={[.9, .02, .5]} at={range(5).map(i => [-2.12 + i * 1.06, 2.21, -.44] as V3)} m="grey" /><Many shape="cyl" a={[.16, .16, .16]} at={range(4).map(i => [-1.8 + i * 1.2, 2.64, -.44] as V3)} m="alu" />
    <Box a={[5.2, .06, .2]} p={[0, .9, .1]} m="steel" /><Many shape="cyl" a={[.05, .05, .02]} at={range(28).map(i => [-2.5 + i * .185, .935, .1] as V3)} m="graphite" />
    {range(14).map(i => <Mover key={i} path={VIALS} speed={.22} offset={i / 14} face={false}><Vial cap={i > 7} /></Mover>)}
    {/* 充填針、加塞盤、軋蓋頭 */}
    <Box a={[.75, .08, .16]} p={[-.9, 1.62, .02]} m="alu" bevel={.02} /><Many shape="cyl" a={[.01, .01, .34]} at={range(6).map(i => [-1.18 + i * .11, 1.42, .1] as V3)} m="chrome" />{range(6).map(i => <Pipe key={i} pts={[[-1.18 + i * .11, 1.6, .1], [-1.18 + i * .11, 1.95, -.1], [-1.18 + i * .11, 1.95, -.6]]} d={.009} bend={.08} m="amberglass" />)}<Box a={[.12, .75, .12]} p={[-.9, 1.27, -.35]} m="alu" /><Box a={[.1, .1, .4]} p={[-.9, 1.62, -.17]} m="alu" />
    <Spin speed={.8} p={[.55, 1.3, -.05]}><Turn pts={disc(.26, .05)} m="steel" seg={36} /><Many shape="cyl" a={[.028, .028, .05]} at={range(10).map(i => [Math.cos(i * .628) * .2, .04, Math.sin(i * .628) * .2] as V3)} m="grey" /></Spin><Cyl a={[.05, .05, .4]} p={[.55, 1.08, -.05]} m="steel" />
    <Spin speed={-1.2} p={[1.65, 1.38, -.05]}><Turn pts={disc(.22, .1)} m="darksteel" seg={36} /><Many shape="cyl" a={[.035, .035, .22]} at={range(6).map(i => [Math.cos(i * 1.047) * .16, -.12, Math.sin(i * 1.047) * .16] as V3)} m="chrome" /></Spin><Cyl a={[.06, .06, .55]} p={[1.65, 1.12, -.05]} m="steel" />
    {/* 冷凍乾燥機、出料托盤 */}
    <Turn pts={[[0, -.6], [.62, -.6], [.66, -.55], [.66, .55], [.62, .6], [0, .6]]} axis="z" p={[-1.8, .95, -2.45]} m="steel" seg={48} /><Turn pts={disc(.7, .08)} axis="z" p={[-1.8, .95, -1.8]} m="white" seg={48} /><Turn pts={disc(.2, .04)} axis="z" p={[-1.8, .95, -1.74]} m="ink" seg={32} /><Box a={[1.1, .4, 1]} p={[-1.8, .2, -2.45]} m="enamelDark" bevel={.03} />
    <Bench p={[1.5, 0, -2.5]} w={2.2} /><Many shape="cyl" a={[.035, .035, .1]} at={grid(16, 6, .11, .11, 1.0, 1.5, -2.5)} m="lens" /><Many shape="cyl" a={[.03, .03, .03]} at={grid(16, 6, .11, .11, 1.06, 1.5, -2.5)} m="cut" />
    <Person p={[-1.2, 0, 1.35]} r={Math.PI} /><Person p={[1.2, 0, 1.4]} r={Math.PI} />
  </Part>
}

/* ---------- 3 醫材與影像 ---------- */
function Mri() {
  return <Part id="mri-room" p={[-3.15, 0, 0]} explode={[-.6, 1.2, 1.6]} label={[.2, 2.75, -1.2]} view={[.55, .5, 1]} dist={9.6}>
    {/* 射頻遮蔽：貼滿銅箔的房間內襯 */}
    <Box a={[5.6, 2.6, .05]} p={[0, 1.42, -3.36]} m="copper" /><Many a={[.03, 2.6, .02]} at={range(8).map(i => [-2.45 + i * .7, 1.42, -3.325] as V3)} m="brass" /><Box a={[5.6, .025, 5.2]} p={[0, .015, -.75]} m="enamel" />
    {/* 掃描儀剖面：由外到內為真空外殼、超導線圈、梯度線圈、射頻線圈 */}
    <group position={[0, 1.32, -1.7]}><Cut at={[0, .16, 0]} a={[0, 1, 0]} b={[1, 0, 0]} reach={1.4}>
      <Turn pts={[[.42, -.95], [1.08, -.95], [1.2, -.82], [1.2, .82], [1.08, .95], [.42, .95], [.36, .86], [.36, .8], [1.02, .8], [1.02, -.8], [.36, -.8], [.36, -.86]]} axis="z" m="white" seg={96} /><Turn pts={tube(.43, .36, 1.62)} axis="z" m="white" seg={72} /><Turn pts={tube(.62, .52, 1.4)} axis="z" m="enamel" seg={72} />
      </Cut><Cut at={[0, .16, 0]} a={[0, 1, 0]} b={[1, 0, 0]} reach={1.4}>{[-.62, -.36, -.1, .16, .42, .64].map((z, i) => <group key={z} position={[0, 0, z]}><Turn pts={tube(.9, .76, i % 5 ? .15 : .2)} axis="z" m="copper" seg={72} /></group>)}<Turn pts={tube(.98, .95, 1.5)} axis="z" m="steel" seg={72} /></Cut>
      <Box a={[1.7, .5, 1.5]} p={[0, -1.08, 0]} m="white" bevel={.06} /><Ring a={[.44, .02]} p={[0, 0, .955]} m="cyan" seg={56} /><Box a={[.24, .16, .03]} p={[.82, .2, .95]} m="ink" bevel={.01} /><Box a={[.24, .16, .03]} p={[-.82, .2, .95]} m="ink" bevel={.01} /></group>
    {/* 病床滑軌：人躺著慢慢送進掃描孔 */}
    <Box a={[.62, .72, 1.9]} p={[0, .4, .55]} m="white" bevel={.06} /><Box a={[.5, .06, 2.9]} p={[0, .84, .1]} m="grey" bevel={.02} /><Box a={[.54, .06, 2.1]} p={[0, .92, .5]} m="enamel" bevel={.025} /><Patient p={[0, .95, .45]} />
    {/* 控制室 */}
    <Box a={[.05, 1.9, 1.7]} p={[1.65, 1.1, 1.95]} m="glass" shadow={false} /><Box a={[.09, .07, 1.7]} p={[1.65, 2.06, 1.95]} m="alu" /><Box a={[.09, .16, 1.7]} p={[1.65, .1, 1.95]} m="alu" /><Bench p={[2.2, 0, 1.95]} w={1.6} d={.6} r={-HALF} />
    <group position={[2.12, 1.38, 1.6]} rotation={[0, HALF, 0]}><Box a={[.7, .48, .04]} m="graphite" bevel={.012} /><Screen id="mri-slice" a={[.64, .42]} p={[0, 0, .022]} draw={(g, w, h) => { g.fillStyle = '#05090a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2; k++) { const x = w * (.27 + k * .46), R = h * .38; for (let i = 8; i > 0; i--) { g.fillStyle = `rgb(${40 + i * 14},${44 + i * 14},${46 + i * 14})`; g.beginPath(); g.ellipse(x, h / 2, R * i / 8 * (k ? 1 : .8), R * i / 8, 0, 0, 7); g.fill() } } }} /></group>
    <Person p={[2.62, 0, 2.55]} r={-2.4} /><Cabinet a={[.9, 1.9, .6]} p={[-2.3, 0, 1.6]} m="enamel" />
  </Part>
}
function Implant() {
  return <Part id="implant-machining" p={[3.15, 0, 0]} explode={[.6, 1.2, 1.6]} label={[-.6, 2.75, -1.4]} view={[.1, .55, 1]} dist={10}>
    {/* 五軸加工機 */}
    <group position={[-1.3, 0, -1.6]}><Box a={[2.5, .8, 2.1]} p={[0, .42, 0]} m="white" bevel={.05} /><Shell a={[2.5, 1.55, 2.1]} p={[0, 1.6, 0]} open={['z+', 'y+']} m="white" th={.08} /><Box a={[2.2, .06, 1.8]} p={[0, .86, 0]} m="steel" />
      <Box a={[.5, .6, .5]} p={[0, 2.0, -.55]} m="enamel" bevel={.04} /><Turn pts={[[0, -.42], [.05, -.42], [.13, -.2], [.16, 0], [.16, .35], [0, .35]]} p={[0, 1.88, 0]} m="turned" seg={36} /><Box a={[.32, .3, .5]} p={[0, 2.05, -.2]} m="enamel" bevel={.03} /><Spin speed={9} p={[0, 1.38, 0]}><Cyl a={[.02, .02, .24]} m="chrome" /><Box a={[.05, .16, .008]} p={[0, -.03, 0]} m="brass" /></Spin>
      <Box a={[.18, .4, .5]} p={[-.55, 1.08, 0]} m="enamelDark" bevel={.03} /><Box a={[.18, .4, .5]} p={[.55, 1.08, 0]} m="enamelDark" bevel={.03} /><Box a={[.95, .08, .42]} p={[0, 1.02, 0]} m="steel" bevel={.015} /><Turn pts={disc(.18, .06)} p={[0, 1.09, 0]} m="darksteel" seg={36} /><Turn pts={[[0, 0], [.05, 0], [.075, .05], [.06, .11], [0, .13]]} p={[0, 1.12, 0]} m="chrome" seg={28} />
      <Box a={[.42, 1, .1]} p={[1.42, 1.5, .85]} m="graphite" bevel={.02} /><Box a={[.34, .3, .02]} p={[1.42, 1.75, .91]} m="cyan" shadow={false} /><Many a={[.05, .05, .02]} at={grid(4, 1, .08, 0, 1.42, 1.42, .905)} m="grey" /></group>
    {/* 積層製造：雷射逐層燒熔金屬粉 */}
    <group position={[1.6, 0, -1.9]}><Box a={[1.5, .75, 1.3]} p={[0, .4, 0]} m="white" bevel={.04} /><Shell a={[1.5, 1.2, 1.3]} p={[0, 1.38, 0]} open={['z+']} m="white" th={.07} /><Box a={[1.2, .05, .9]} p={[0, .82, 0]} m="grey" /><Many a={[.1, .12, .1]} at={grid(5, 3, .18, .2, .9)} m="alu" /><Beam from={[0, 1.9, 0]} to={[.18, .96, 0]} d={.012} m="laser" /><Cyl a={[.12, .1, .18]} p={[0, 1.85, 0]} m="graphite" /></group>
    {/* 檢驗台：放大的人工髖關節與骨板，方便看外形 */}
    <Bench p={[-.4, 0, 1.75]} w={3.6} d={.95} />
    <group position={[-1.35, .97, 1.75]}><Box a={[.75, .05, .6]} m="graphite" bevel={.015} /><group position={[0, .1, 0]} rotation={[0, .4, 0]}><Turn pts={[[0, 0], [.045, .02], [.075, .5], [.09, .62], [0, .66]]} m="alu" seg={28} /><Cyl a={[.04, .05, .24]} p={[.08, .7, 0]} r={[0, 0, -.85]} m="chrome" /><Ball a={.12} p={[.2, .82, 0]} m="chrome" /></group></group>
    <group position={[-.25, .97, 1.75]}><Box a={[.95, .05, .6]} m="graphite" bevel={.015} /><Box a={[.75, .035, .13]} p={[0, .07, .08]} m="alu" bevel={.015} /><Many shape="cyl" a={[.03, .03, .04]} at={range(6).map(i => [-.3 + i * .12, .072, .08] as V3)} m="graphite" /><Many shape="cyl" a={[.018, .018, .2]} at={range(6).map(i => [-.3 + i * .12, .14, -.14] as V3)} m="gold" /><Many shape="cyl" a={[.035, .035, .03]} at={range(6).map(i => [-.3 + i * .12, .24, -.14] as V3)} m="gold" /></group>
    <group position={[.85, .95, 1.7]}><Box a={[.5, .06, .5]} p={[0, .03, 0]} m="steel" /><Many a={[.05, .75, .05]} at={[[-.22, .4, -.15], [.22, .4, -.15]]} m="white" /><Box a={[.55, .09, .1]} p={[0, .78, -.15]} m="white" bevel={.02} /><Cyl a={[.03, .03, .4]} p={[0, .6, -.08]} m="white" /><Ball a={.02} p={[0, .38, -.08]} m="cut" /></group>
    <Person p={[-.9, 0, 2.8]} r={Math.PI} suit="blue" helmet="yellow" /><Person p={[2.4, 0, .5]} r={-2.4} suit="blue" helmet="yellow" />
  </Part>
}

/* ---------- 4 再生醫療 ---------- */
const Hood = ({ p }: { p: V3 }) => <group position={p}><Box a={[1.5, .1, .8]} p={[0, .78, 0]} m="steel" bevel={.02} /><Many a={[.07, .74, .07]} at={[[-.68, .37, .3], [.68, .37, .3], [-.68, .37, -.3], [.68, .37, -.3]]} m="grey" /><Box a={[1.5, 1.3, .1]} p={[0, 1.45, -.36]} m="white" bevel={.02} /><Box a={[.08, .85, .75]} p={[-.71, 1.24, 0]} m="glass" shadow={false} /><Box a={[.08, .85, .75]} p={[.71, 1.24, 0]} m="glass" shadow={false} /><Box a={[1.5, .5, .82]} p={[0, 1.9, 0]} m="white" bevel={.04} /><Box a={[1.36, .5, .02]} p={[0, 1.42, .38]} m="glass" shadow={false} /><Box a={[1.1, .03, .05]} p={[0, 1.63, .1]} m="warm" shadow={false} /><Box a={[.3, .09, .02]} p={[.45, 1.9, .415]} m="cyan" shadow={false} />
  <Many shape="cyl" a={[.07, .07, .02]} at={[[-.35, .85, .1], [-.17, .85, .1], [-.26, .85, -.06]]} m="amberglass" /><Many a={[.13, .2, .06]} at={[[.2, .94, -.05], [.38, .94, -.05]]} m="lens" /><Many shape="cyl" a={[.02, .02, .16]} at={grid(3, 2, .05, .05, .92, .05, .12)} m="orange" /></group>
function Cell() {
  return <Part id="cell-cleanroom" p={[-3.25, 0, 0]} explode={[-.6, 1.2, 1.6]} label={[-.4, 2.5, -1.7]} view={[.2, .58, 1]} dist={10}>
    <Hood p={[-1.75, 0, -2.4]} /><Hood p={[0, 0, -2.4]} />
    {/* 二氧化碳培養箱：上下兩台，下面那台門打開 */}
    <group position={[1.85, 0, -2.5]}><Box a={[1.1, .12, .85]} p={[0, .07, 0]} m="graphite" /><Shell a={[1.1, 1, .85]} p={[0, .63, 0]} open={['z+']} m="white" th={.08} /><Many a={[.92, .02, .68]} at={[[0, .4, 0], [0, .65, 0], [0, .9, 0]]} m="copper" /><Many a={[.2, .035, .14]} at={[.42, .67].flatMap(y => grid(4, 2, .22, .2, y + .01))} m="amberglass" /><Box a={[1.1, 1, .85]} p={[0, 1.66, 0]} m="white" bevel={.03} /><Box a={[1.0, .88, .03]} p={[0, 1.66, .435]} m="shell" bevel={.02} /><Box a={[.04, .4, .05]} p={[-.42, 1.66, .47]} m="chrome" /><Box a={[.3, .1, .02]} p={[.25, 1.98, .455]} m="cyan" shadow={false} /></group>
    {/* 封閉式自動化製備機：卡匣、管路、旋轉分離腔 */}
    <Bench p={[-.6, 0, .75]} w={3.1} d={.95} /><group position={[-1.3, .95, .75]}><Box a={[1, .5, .72]} p={[0, .27, 0]} m="white" bevel={.05} /><Spin speed={3} p={[-.25, .56, .05]}><Turn pts={disc(.15, .1)} m="glass" seg={36} shadow={false} /><Many a={[.05, .08, .05]} at={[[.08, 0, 0], [-.08, 0, 0], [0, 0, .08], [0, 0, -.08]]} m="amberglass" /></Spin><Box a={[.35, .24, .03]} p={[.28, .72, -.05]} r={[-.3, 0, 0]} m="ink" bevel={.01} /><Cyl a={[.012, .012, .85]} p={[-.45, .92, -.3]} m="chrome" /><Cyl a={[.012, .012, .85]} p={[.05, .92, -.3]} m="chrome" /><Box a={[.62, .02, .02]} p={[-.2, 1.34, -.3]} m="chrome" />{([['amberglass', -.4], ['lens', -.2], ['cut', 0]] as const).map(([m, x]) => <group key={x}><Box a={[.15, .24, .05]} p={[x, 1.18, -.3]} m={m} bevel={.02} /><Pipe pts={[[x, 1.06, -.3], [x, .8, -.2], [-.25, .66, .05]]} d={.008} bend={.08} m={m === 'cut' ? 'cut' : 'lens'} /></group>)}</group>
    <Many a={[.22, .05, .16]} at={grid(3, 2, .28, .24, .98, .1, .75)} m="amberglass" />
    {/* 傳遞箱、更衣緩衝與風淋門 */}
    <group position={[2.15, 0, 1.6]}><Person p={[.1, 0, .25]} r={.2} /><Shell a={[1.4, 2.1, 1.5]} p={[0, 1.06, 0]} open={['z+', 'y+']} m="white" th={.07} /><Many shape="cyl" a={[.05, .05, .03]} at={range(4).map(i => [-.62, .6 + i * .4, 0] as V3)} m="chrome" /><Box a={[.9, .42, .32]} p={[.05, .22, -.4]} m="steel" bevel={.02} /></group>
    <Many a={[1.1, .1, 1.1]} at={[[-1.75, 2.95, -2.75], [-.45, 2.95, -2.75], [.85, 2.95, -2.75], [2.15, 2.95, -2.75]]} m="alu" /><Many a={[1, .02, 1]} at={[[-1.75, 2.89, -2.75], [-.45, 2.89, -2.75], [.85, 2.89, -2.75], [2.15, 2.89, -2.75]]} m="skin" />
    <Person p={[-1.75, 0, -1.45]} r={Math.PI} /><Person p={[.1, 0, -1.45]} r={Math.PI} /><Person p={[-.6, 0, 1.75]} r={Math.PI} />
  </Part>
}
function Dewar({ p, open = false }: { p: V3; open?: boolean }) {
  return <group position={p}>{open ? <Cut at={[0, 0, .02]}><Turn pts={[[0, .14], [.6, .14], [.66, .2], [.66, 1.2], [.6, 1.3], [.42, 1.34], [.42, 1.28], [.5, 1.2], [.5, .32], [.45, .28], [0, .28]]} m="steel" seg={64} /></Cut> : <><Turn pts={[[0, .14], [.6, .14], [.66, .2], [.66, 1.2], [.6, 1.3], [.42, 1.36], [0, 1.36]]} m="steel" seg={64} />{[.34, 1.08].map(y => <Turn key={y} pts={tube(.675, .65, .05)} p={[0, y, 0]} m="enamel" seg={64} />)}</>}
    <Many shape="cyl" a={[.06, .06, .09]} at={[[.42, .07, .42], [-.42, .07, .42], [.42, .07, -.42], [-.42, .07, -.42]]} m="rubber" />
    {open ? <><Turn pts={disc(.42, .12)} p={[.55, 1.62, -.35]} r={[.2, 0, -1.1]} m="white" seg={40} /><Box a={[.1, .3, .08]} p={[.3, 1.46, -.42]} m="darksteel" />{range(4).map(i => { const x = Math.cos(i * HALF + .78) * .24, z = Math.sin(i * HALF + .78) * .24; return <group key={i} position={[x, 0, z]}><Many a={[.2, .11, .2]} at={range(6).map(k => [0, .38 + k * .13, 0] as V3)} m="white" /><Many a={[.206, .02, .206]} at={range(6).map(k => [0, .4 + k * .13, 0] as V3)} m={(['blue', 'green', 'yellow', 'orange'] as const)[i]} /><Many a={[.012, .95, .012]} at={[[-.106, .83, .106], [.106, .83, .106]]} m="chrome" /></group> })}
      <Swarm n={44} size={.09} m="glass" place={(i, t, o) => { const s = (rnd(i) + t * .09) % 1, a = rnd(i, 2) * 6.283; o.set(Math.cos(a) * (.3 + s * .75), 1.33 + Math.sin(s * 3.1) * .13 - s * s * .75, Math.sin(a) * (.3 + s * .75)); return Math.sin(s * 3.1) * 1.1 + .05 }} /></>
      : <><Turn pts={disc(.44, .1)} p={[0, 1.41, 0]} m="white" seg={48} /><Box a={[.3, .05, .06]} p={[0, 1.49, .2]} m="chrome" bevel={.015} /></>}
    <Box a={[.26, .2, .05]} p={[.3, 1.0, .62]} r={[0, .44, 0]} m="white" bevel={.02} /><Box a={[.18, .08, .02]} p={[.312, 1.02, .652]} r={[0, .44, 0]} m="cyan" shadow={false} /></group>
}
function Cryo() {
  return <Part id="cryo-storage" p={[3.25, 0, 0]} explode={[.6, 1.2, 1.6]} label={[.2, 2.55, -1.2]} view={[.1, .55, 1]} dist={10}>
    {[[-1.9, -2.3], [-.3, -2.3], [1.3, -2.3]].map(([x, z]) => <Dewar key={x} p={[x, 0, z]} />)}<Dewar p={[-1.4, 0, .5]} open /><Dewar p={[.6, 0, .5]} />
    {/* 液態氮供應：外部儲槽、真空夾層管 */}
    <group position={[2.55, 0, .2]}><Turn pts={[[0, .5], [.3, .52], [.46, .68], [.46, 2.4], [.3, 2.56], [0, 2.6]]} m="white" seg={56} /><Many shape="cyl" a={[.045, .045, .6]} at={[[.3, .28, .3], [-.3, .28, .3], [.3, .28, -.3], [-.3, .28, -.3]]} m="steel" /><Box a={[.3, .4, .16]} p={[0, .95, .5]} m="enamel" bevel={.02} /><Turn pts={disc(.09, .03)} axis="z" p={[0, 1.03, .59]} m="chrome" seg={28} /></group>
    <Pipe pts={[[2.55, 2.55, .2], [2.55, 2.8, .2], [2.55, 2.8, -3.1], [-2.6, 2.8, -3.1]]} d={.06} bend={.2} m="steel" />{[-1.9, -.3, 1.3].map(x => <Pipe key={x} pts={[[x, 2.8, -3.1], [x, 2.8, -2.75], [x, 1.42, -2.75]]} d={.03} bend={.12} m="steel" />)}{[-1.9, -.3, 1.3].map(x => <group key={x}><Box a={[.12, .12, .12]} p={[x, 2.2, -2.75]} m="brass" bevel={.02} /></group>)}
    {/* 追溯：每一管都有條碼，出入都要登錄 */}
    <Bench p={[-.7, 0, 2.35]} w={2.4} d={.7} /><Monitor id="cryo" p={[-1.35, 1.35, 2.3]} title={['庫存溫度（示意）', 'Tank levels (demo)']} /><Box a={[.36, .09, .36]} p={[-.4, .99, 2.35]} m="white" bevel={.01} /><Many shape="cyl" a={[.016, .016, .07]} at={grid(6, 6, .052, .052, 1.05, -.4, 2.35)} m="shell" /><Many shape="cyl" a={[.018, .018, .02]} at={grid(6, 6, .052, .052, 1.09, -.4, 2.35)} m="blue" />
    <Person p={[-.35, 0, 1.45]} r={-2.4} suit="blue" /><Person p={[1.6, 0, 1.9]} r={-2.2} />
  </Part>
}

/* ---------- 5 智慧醫療 ---------- */
function SurgArm({ p, r, phase }: { p: V3; r: number; phase: number }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.rotation.x = .62 + Math.sin(clock.elapsedTime * .8 + phase) * .07 })
  return <group position={p} rotation={[0, r, 0]}><Cyl a={[.07, .07, .3]} p={[0, -.12, 0]} m="graphite" /><Box a={[.13, .13, .78]} p={[0, -.26, .33]} m="white" bevel={.05} /><group ref={g} position={[0, -.28, .7]}><Cyl a={[.08, .08, .2]} axis="x" m="enamel" /><Box a={[.1, .1, .5]} p={[0, -.02, .26]} m="white" bevel={.04} /><Box a={[.08, .28, .08]} p={[0, -.12, .5]} m="graphite" bevel={.02} /><Cyl a={[.012, .012, .5]} p={[0, -.42, .5]} m="chrome" /></group></group>
}
const Lamp = ({ p }: { p: V3 }) => <group position={p}><Turn pts={[[0, 0], [.34, 0], [.38, .04], [.3, .12], [0, .16]]} m="white" seg={48} /><Turn pts={disc(.33, .02)} p={[0, -.005, 0]} m="grey" seg={48} /><Many shape="cyl" a={[.045, .045, .02]} at={range(8).map(i => [Math.cos(i * .785) * .22, -.02, Math.sin(i * .785) * .22] as V3)} m="warm" /><Cyl a={[.02, .02, .16]} p={[0, -.09, 0]} m="graphite" /></group>
function OR() {
  return <Part id="or-room" p={[-3.35, 0, 0]} explode={[-.6, 1.2, 1.6]} label={[0, 3.0, -.6]} view={[.35, .55, 1]} dist={10.2}>
    <Box a={[5.4, .02, 5.6]} p={[0, .014, -.3]} m="enamel" />
    {/* 手術台與鋪巾；人體只用外形表示 */}
    <Cyl a={[.17, .2, .6]} p={[0, .34, -.6]} m="steel" /><Turn pts={disc(.42, .08)} p={[0, .06, -.6]} m="darksteel" seg={40} /><Box a={[.62, .1, 2.1]} p={[0, .72, -.6]} m="graphite" bevel={.03} /><Box a={[.92, .26, 1.55]} p={[0, .88, -.35]} m="blue" bevel={.1} /><Box a={[.5, .08, .34]} p={[0, .81, -1.42]} m="white" bevel={.03} /><Ball a={.125} p={[0, .93, -1.4]} m="skin" /><Box a={[.3, .02, .3]} p={[0, 1.02, -.45]} m="white" bevel={.008} />
    {/* 手術機器人：底座推車、立柱、橫樑與四支手臂 */}
    <group position={[-1.5, 0, -.6]}><Box a={[.75, .42, 1]} p={[0, .24, 0]} m="white" bevel={.08} /><Box a={[.3, 1.75, .34]} p={[-.05, 1.25, 0]} m="white" bevel={.06} /><Box a={[1.5, .2, .3]} p={[.6, 2.1, 0]} m="white" bevel={.07} /><Box a={[.7, .06, .03]} p={[.4, 2.1, .16]} m="cyan" shadow={false} /><Turn pts={disc(.42, .12)} p={[1.4, 2.0, 0]} m="white" seg={48} />{[-.7, .4, 1.6, 2.7].map((r, i) => <SurgArm key={r} p={[1.4 + Math.sin(r) * .3, 1.95, Math.cos(r) * .3]} r={r + Math.PI * 0} phase={i * 1.4} />)}</group>
    {/* 吊臂：無影燈與螢幕，掛在天花橫樑上 */}
    <Box a={[.14, .16, 3.2]} p={[1.35, 3.0, -1.86]} m="white" bevel={.03} /><Box a={[.34, .5, .08]} p={[1.35, 2.85, -3.4]} m="steel" bevel={.015} /><Cyl a={[.05, .05, .3]} p={[1.35, 2.85, -1.3]} m="white" /><Beam from={[1.35, 2.72, -1.3]} to={[.72, 2.62, -1.5]} d={.035} m="white" /><Lamp p={[.72, 2.42, -1.5]} /><Beam from={[1.35, 2.72, -.5]} to={[.85, 2.62, .2]} d={.035} m="white" /><Lamp p={[.85, 2.42, .2]} />
    <Beam from={[1.35, 2.9, -2.4]} to={[1.35, 2.3, -2.4]} d={.03} m="white" /><Monitor id="or1" p={[1.35, 2.05, -2.34]} r={-.35} a={[.86, .52]} stand={false} />
    {/* 麻醉機、器械桌、醫師操控台 */}
    <group position={[.35, 0, -2.75]}><Box a={[.7, .95, .55]} p={[0, .55, 0]} m="white" bevel={.03} /><Many a={[.6, .015, .02]} at={[[0, .35, .28], [0, .6, .28]]} m="grey" /><Turn pts={tube(.09, .08, .26)} p={[-.2, 1.18, .1]} m="glass" seg={28} shadow={false} /><Turn pts={disc(.075, .12)} p={[-.2, 1.12, .1]} m="graphite" seg={28} /><Box a={[.34, .26, .04]} p={[.15, 1.24, .1]} m="cyan" shadow={false} /><Many shape="cyl" a={[.06, .06, .6]} at={[[-.42, .38, -.1], [-.42, .38, .08]]} m="green" /></group>
    <group position={[1.75, 0, .55]} rotation={[0, HALF, 0]}><Box a={[1, .03, .5]} p={[0, .9, 0]} m="steel" /><Many a={[.03, .9, .03]} at={[[-.46, .45, .2], [.46, .45, .2], [-.46, .45, -.2], [.46, .45, -.2]]} m="steel" /><Many a={[.02, .015, .3]} at={range(10).map(i => [-.38 + i * .08, .925, 0] as V3)} m="chrome" /></group>
    <group position={[-1.9, 0, 1.9]}><Box a={[1.05, .1, .8]} p={[0, .06, 0]} m="graphite" bevel={.02} /><Box a={[.28, 1, .3]} p={[0, .6, -.2]} m="white" bevel={.05} /><Box a={[.85, .5, .55]} p={[0, 1.3, -.05]} m="white" bevel={.1} /><Box a={[.5, .16, .03]} p={[0, 1.3, .23]} m="ink" bevel={.02} /><Box a={[.9, .07, .3]} p={[0, .84, .2]} m="enamel" bevel={.03} /></group>
    <Person p={[.75, 0, -.55]} r={-HALF} suit="enamel" /><Person p={[.4, 0, .75]} r={2.9} suit="enamel" /><Person p={[-1.9, 0, 2.75]} r={Math.PI} suit="enamel" />
  </Part>
}
function DataCenter() {
  const lights = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) lights.current!.children.forEach((c, i) => (c.visible = Math.sin(clock.elapsedTime * (2.2 + i * .7) + i * 1.7) > -.5)) })
  const X = range(5).map(i => -2.1 + i * .78)
  return <Part id="data-center" p={[3.35, 0, 0]} explode={[.6, 1.2, 1.6]} label={[-.2, 2.9, -2.4]} view={[.05, .5, 1]} dist={10.4}>
    {X.map((x, i) => <group key={x} position={[x, 0, -2.7]}><Box a={[.72, 2.05, .95]} p={[0, 1.05, 0]} m="graphite" bevel={.03} /><Many a={[.6, .075, .02]} at={range(16).map(k => [0, .24 + k * .108, .478] as V3)} m={i % 2 ? 'grey' : 'anod'} /><Box a={[.7, .06, .02]} p={[0, 2.0, .48]} m="enamel" /></group>)}
    <group ref={lights}>{range(4).map(k => <Many key={k} a={[.022, .022, .01]} at={X.flatMap((x, i) => range(16).filter(j => (i * 5 + j * 3) % 4 === k).map(j => [x + .22 - k * .05, .24 + j * .108, -2.21] as V3))} m={k === 2 ? 'amber' : 'lime'} />)}</group>
    <Box a={[4, .1, .4]} p={[-.54, 2.45, -2.9]} m="alu" /><Many a={[.03, .4, .03]} at={X.map(x => [x, 2.25, -2.9] as V3)} m="alu" /><Many a={[4, .025, .025]} at={[[-.54, 2.52, -2.98], [-.54, 2.52, -2.9], [-.54, 2.52, -2.82]]} m="blue" />
    <Cabinet a={[.9, 2.05, .95]} p={[2.15, 0, -2.7]} m="white" />
    {/* 監看牆：判讀結果由人確認 */}
    <Box a={[3.9, 1.3, .1]} p={[-.3, 1.75, -.55]} m="graphite" bevel={.03} /><Many a={[.09, 1.15, .09]} at={[[-1.9, .56, -.55], [1.3, .56, -.55]]} m="alu" />
    <Screen id="wall" a={[3.74, 1.16]} p={[-.3, 1.75, -.495]} draw={(g, w, h, zh) => { trend(zh ? ['資訊中心（示意資料）', ''] : ['', 'Information hub (demo data)'], [['ECG', '#8ff0a4'], ['SpO₂', '#57d6e0'], ['TEMP', '#ff8d78']])(g, w * .56, h, zh); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = w * (.6 + i * .13), y = h * (.12 + j * .44); g.fillStyle = '#05090a'; g.fillRect(x, y, w * .12, h * .38); for (let k = 6; k > 0; k--) { g.fillStyle = `rgba(200,225,225,${.09 + k * .02})`; g.beginPath(); g.ellipse(x + w * .06, y + h * .19, w * .05 * k / 6, h * .16 * k / 6, 0, 0, 7); g.fill() } if ((i + j) % 2) { g.strokeStyle = '#ffb45c'; g.lineWidth = 3; g.strokeRect(x + w * .055, y + h * .1, w * .035, h * .12) } } }} />
    {[-1.55, .55].map((x, i) => <group key={x}><Bench p={[x, 0, 1.4]} w={1.7} d={.7} /><Monitor id={'dc' + i} p={[x - .35, 1.38, 1.32]} r={Math.PI} a={[.58, .38]} /><Monitor id={'dd' + i} p={[x + .35, 1.38, 1.32]} r={Math.PI} a={[.58, .38]} /><Person p={[x, 0, .62]} r={0} /></group>)}
    <Tool a={[.75, 1.1, .6]} p={[2.3, 0, 1.3]} accent="enamel" tower={false} /><Person p={[2.0, 0, 2.5]} r={-2.4} suit="enamel" />
  </Part>
}

/* ---------- 園區 ---------- */
const ROUTE: V3[] = [[-14.9, .1, 5.35], [14.9, .1, 5.35], [14.9, .1, -5.3], [-14.9, .1, -5.3], [-14.9, .1, 5.35]]
const Tree = ({ p, s = 1 }: { p: V3; s?: number }) => <group position={p} scale={s}><Cyl a={[.08, .11, 1]} p={[0, .5, 0]} m="wood" seg={10} /><Ball a={.75} p={[0, 1.55, 0]} s={[1, 1.05, 1]} m="grass" /><Ball a={.5} p={[.35, 1.2, .2]} m="grass" /></group>
function Grounds() {
  return <group raycast={() => null}><Box a={[33.4, .2, 34.4]} p={[0, -.1, 0]} m="concrete" bevel={.05} /><Many a={[31, .02, 1.7]} at={[[0, .012, 5.35], [0, .012, -5.3]]} m="slab" /><Many a={[1.7, .02, 12.35]} at={[[-14.9, .012, .02], [14.9, .012, .02]]} m="slab" /><Many a={[.7, .012, .09]} at={range(20).flatMap(i => [[-14.3 + i * 1.5, .03, 5.35], [-14.3 + i * 1.5, .03, -5.3]] as V3[])} m="white" />
    {[-12.1, 12.1].map(x => <Box key={x} a={[2.9, .06, 7.2]} p={[x, .03, 0]} m="grass" bevel={.02} />)}{([[-12.2, -2.4], [-11.6, .3], [-12.6, 2.6], [12.1, -2.5], [12.6, .2], [11.7, 2.5]] as const).map(([x, z], i) => <Tree key={i} p={[x, .05, z]} s={.95 + rnd(i) * .35} />)}{range(6).map(i => <Tree key={'b' + i} p={[-15.9, 0, -14.5 + i * 1.7]} s={.7 + rnd(i, 3) * .2} />)}
    {/* 物流車：在五棟之間送檢體與藥品 */}
    {range(5).map(i => <Mover key={i} path={ROUTE} speed={1.3} offset={i / 5}><Box a={[.62, .2, .95]} p={[0, .16, 0]} m="graphite" bevel={.05} /><Box a={[.56, .42, .82]} p={[0, .48, 0]} m="white" bevel={.05} /><Box a={[.58, .07, .84]} p={[0, .5, 0]} m={i % 2 ? 'enamel' : 'blue'} /><Box a={[.3, .05, .02]} p={[0, .2, .48]} m="cyan" shadow={false} /></Mover>)}
  </group>
}
const Scene = () => <group><Grounds />
  <Building p={[-7.0, 0, -10.6]} w={12.7} n={1} zh="新藥研發與臨床" en="Discovery and trials" go="screening-lab" splits={[0]}><Screening /><Ward /></Building>
  <Building p={[7.0, 0, -10.6]} w={12.7} n={3} zh="醫療器材與影像" en="Devices and imaging" go="mri-room" splits={[0]}><Mri /><Implant /></Building>
  <Building p={[0, 0, 0]} w={19.8} n={2} zh="CDMO 生產與充填" en="CDMO production" go="bioreactor-hall" splits={[-3.05, 3.35]}><Hall /><Chroma /><Fill /></Building>
  <Building p={[-7.1, 0, 10.7]} w={13} n={4} zh="再生醫療細胞製備" en="Cell processing" go="cell-cleanroom" splits={[0]}><Cell /><Cryo /></Building>
  <Building p={[7.1, 0, 10.7]} w={13.4} n={5} zh="智慧醫療" en="Smart hospital" go="or-room" splits={[0]}><OR /><DataCenter /></Building>
</group>
const def: SceneDef = { Scene, pos: [10, 28.5, 39.6], target: [-.7, .2, 1.1], radius: 27, aspect: 1.32, ground: -.21 }
export default def
