/* 人形機器人組裝測試廠（概念示意）。後排：齒輪加工 → 馬達繞線 → 關節模組線 → 耐久測試；前排：動作示範 → 總裝線 → 校正 → 步行測試 */
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Many, Mesh, Mover, Part, Person, Pipe, Prism, Ring, Slab, Spin, reduced, type MatName, type V3 } from '../../kit'
import { Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Arm, Bot, Walker } from './Bot'
import { Lean, Merge } from './bits'
import { TAU, box, cyl, range, spurGeo, type Item } from './geom'

/** 依時間擺動（往復關節、操作員與遙操作手臂同相位） */
function Swing({ p, axis = 'x', amp, w = 2, ph = 0, base = 0, children }: { p?: V3; axis?: 'x' | 'y' | 'z'; amp: number; w?: number; ph?: number; base?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { g.current!.rotation[axis] = base + (reduced ? 0 : amp * Math.sin(clock.elapsedTime * w + ph)) })
  return <group ref={g} position={p}>{children}</group>
}
/** 區域地坪：色框與淺色鋪面 */
function Zone({ x, z, w, d, m }: { x: number; z: number; w: number; d: number; m: MatName }) {
  return <group position={[x, 0, z]}><Box a={[w, .012, d]} p={[0, .006, 0]} m="shell" shadow={false} />
    {[-1, 1].map(s => <Box key={s} a={[w, .03, .1]} p={[0, .015, s * (d / 2 - .05)]} m={m} shadow={false} />)}
    {[-1, 1].map(s => <Box key={'x' + s} a={[.1, .03, d]} p={[s * (w / 2 - .05), .015, 0]} m={m} shadow={false} />)}</group>
}
const Screen = ({ p, r = 0, w = .7 }: { p: V3; r?: number; w?: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[w, w * .6, .06]} m="graphite" bevel={.02} /><Box a={[w * .9, w * .48, .02]} p={[0, 0, .035]} m="ink" shadow={false} />
  <Many a={[w * .09, w * .03, .01]} at={range(9).map(i => [-w * .3 + (i % 3) * w * .14 + (i > 5 ? w * .2 : 0), w * .12 - Math.floor(i / 3) * w * .1, .05] as V3)} m="cyan" /><Cyl a={[.03, .03, p[1] - w * .3]} p={[0, -(p[1] + w * .3) / 2, -.02]} m="grey" seg={10} /></group>
/** 工作桌 */
const Bench = ({ p, w = 1.6, d = .8 }: { p: V3; w?: number; d?: number }) => <group position={p}><Box a={[w, .07, d]} p={[0, .9, 0]} m="alu" bevel={.02} /><Many a={[.07, .87, .07]} at={[-1, 1].flatMap(i => [-1, 1].map(j => [i * (w / 2 - .08), .435, j * (d / 2 - .08)] as V3))} m="grey" shadow /><Box a={[w - .2, .04, d - .15]} p={[0, .35, 0]} m="grey" /></group>
/** 小型六軸手臂，前臂往復 */
function Cobot({ p, r = 0, ph = 0 }: { p: V3; r?: number; ph?: number }) {
  return <group position={p} rotation={[0, r, 0]}><Cyl a={[.16, .19, .14]} p={[0, .07, 0]} m="darksteel" />
    <Swing axis="y" amp={.6} w={.8} ph={ph} p={[0, .14, 0]}><Cyl a={[.11, .13, .18]} p={[0, .09, 0]} m="white" />
      <Swing amp={.18} w={1.6} ph={ph} base={.45} p={[0, .2, 0]}><Cyl a={[.1, .1, .22]} axis="x" m="enamel" /><Cyl a={[.065, .065, .6]} p={[0, .3, 0]} m="white" />
        <Swing amp={.25} w={1.6} ph={ph + 1.4} base={1.35} p={[0, .6, 0]}><Cyl a={[.085, .085, .2]} axis="x" m="enamel" /><Cyl a={[.05, .05, .46]} p={[0, .23, 0]} m="white" /><Cyl a={[.06, .06, .12]} p={[0, .5, 0]} m="darksteel" /><Cyl a={[.014, .014, .16]} p={[0, .63, 0]} m="chrome" seg={8} /></Swing></Swing></Swing></group>
}

function GearMachining() {
  const shelf = useMemo(() => range(24).map(i => [-.66 + (i % 4) * .44, .42 + Math.floor(i / 8) * .55, (Math.floor(i / 4) % 2) * .4 - .2] as V3), [])
  return <Part id="gear-machining" explode={[-2, .6, -1]} label={[-10.8, 3.5, -4.2]} view={[.2, .5, 1]} dist={9.5}>
    <Zone x={-10.8} z={-4} w={6.2} d={6} m="yellow" />
    {/* 滾齒機：床身、立柱、轉台上的齒胚與橫置滾刀 */}
    <group position={[-12, 0, -4.6]}>
      <Box a={[2.4, .8, 1.6]} p={[0, .4, 0]} m="enamel" bevel={.06} /><Box a={[2.2, .06, 1.4]} p={[0, .83, 0]} m="darksteel" />
      <Box a={[.7, 1.9, 1.2]} p={[-.75, 1.75, -.1]} m="white" bevel={.08} /><Box a={[1.5, .28, .6]} p={[-.55, 2.8, -.3]} m="white" bevel={.05} />
      <group position={[.45, .86, .15]}><Turn pts={disc(.45, .12)} p={[0, .06, 0]} m="steel" /><Spin speed={.9}><Mesh g={spurGeo(.42, 34, .26)} r={[Math.PI / 2, 0, 0]} p={[0, .28, 0]} m="turned" /><Cyl a={[.08, .08, .5]} p={[0, .36, 0]} m="chrome" /><Box a={[.2, .02, .04]} p={[.2, .42, 0]} m="yellow" /></Spin></group>
      <Box a={[.34, .5, .5]} p={[-.3, 1.45, .15]} m="darksteel" bevel={.05} /><group position={[-.02, 1.2, .5]}><Spin speed={7} axis="x"><Cyl a={[.16, .16, .5]} axis="x" m="steel" />{range(5).map(i => <Ring key={i} a={[.17, .022]} r={[0, Math.PI / 2, 0]} p={[-.18 + i * .09, 0, 0]} m="chrome" seg={16} />)}<Many a={[.46, .03, .03]} at={range(6).map(i => [0, .17 * Math.cos(i / 6 * TAU), .17 * Math.sin(i / 6 * TAU)] as V3)} m="darksteel" /></Spin></group>
      <Pipe pts={[[-.15, 2.66, -.15], [.1, 2.3, .3], [.2, 1.6, .55]]} d={.035} m="blue" />
      <Box a={[.5, .5, .1]} p={[1.35, 1.6, .5]} m="white" bevel={.03} /><Box a={[.36, .24, .02]} p={[1.35, 1.66, .56]} m="cyan" shadow={false} /><Cyl a={[.04, .04, .6]} p={[1.35, 1.1, .5]} m="grey" /><Cyl a={[.05, .05, .02]} axis="z" p={[1.45, 1.45, .56]} m="red" />
    </group>
    {/* 磨齒機：砂輪與齒胚 */}
    <group position={[-9.3, 0, -5.2]}><Box a={[1.7, .9, 1.2]} p={[0, .45, 0]} m="white" bevel={.06} /><Box a={[1.5, .08, .04]} p={[0, .55, .62]} m="enamel" />
      <Box a={[.5, 1.2, .5]} p={[-.45, 1.5, -.2]} m="enamel" bevel={.06} />
      <group position={[-.05, 1.55, .2]}><Spin speed={8} axis="x"><Cyl a={[.34, .34, .12]} axis="x" m="concrete" /><Cyl a={[.1, .1, .18]} axis="x" m="darksteel" /><Box a={[.13, .28, .03]} p={[0, .17, 0]} m="grey" /></Spin></group>
      <Spin speed={1.4} p={[.45, 1.3, .2]}><Mesh g={spurGeo(.3, 26, .18)} r={[Math.PI / 2, 0, 0]} m="steel" /></Spin><Cyl a={[.06, .06, .4]} p={[.45, 1.05, .2]} m="chrome" />
      <Box a={[1.7, .9, .05]} p={[0, 1.65, -.58]} m="glass" /></group>
    {/* 齒輪料盤架 */}
    <group position={[-9.2, 0, -2.6]}>{[.3, .85, 1.4].map(y => <Box key={y} a={[1.9, .06, .9]} p={[0, y, 0]} m="alu" />)}<Many a={[.06, 1.7, .06]} at={[[-.92, .85, -.4], [.92, .85, -.4], [-.92, .85, .4], [.92, .85, .4]]} m="darksteel" shadow />
      <Merge k="gear-tray" items={() => shelf.map(q => [spurGeo(.17, 16, .09), [q[0], q[1] - .07, q[2]], [Math.PI / 2, 0, 0]] as Item)} m="steel" /></group>
    <Person p={[-11.3, 0, -2.5]} r={Math.PI} suit="blue" helmet="yellow" />
  </Part>
}
function Winding({ x, ph }: { x: number; ph: number }) {
  return <group position={[x, 0, -4.4]}>
    <Bench p={[0, 0, 0]} w={1.7} d={1.1} />
    <Box a={[.6, .3, .5]} p={[-.2, 1.09, 0]} m="enamel" bevel={.04} />
    {/* 定子：環形矽鋼片與線圈 */}
    <group position={[-.2, 1.34, 0]}><Turn pts={tube(.36, .27, .18)} m="darksteel" seg={36} /><Merge k="wd-coil" items={() => range(12).map(i => { const a = i / 12 * TAU; return [box(.1, .24, .09), [.25 * Math.cos(a), .01, .25 * Math.sin(a)], [0, -a, 0]] as Item })} m="copper" />
      <Turn pts={tube(.12, .07, .16)} m="alu" seg={20} />
      <group rotation={[0, ph, 0]}><Spin speed={5}><Box a={[.05, .04, .5]} p={[0, .32, .22]} m="chrome" /><Cyl a={[.022, .022, .18]} p={[0, .24, .45]} m="chrome" seg={8} /></Spin><Cyl a={[.035, .035, .5]} p={[0, .55, 0]} m="steel" /></group></group>
    <Box a={[.14, 1.1, .14]} p={[-.2, 1.5, -.48]} m="white" bevel={.03} /><Box a={[.14, .14, .56]} p={[-.2, 2.1, -.24]} m="white" bevel={.03} />
    {/* 銅線軸與導輪 */}
    <group position={[.55, 1.22, -.15]}><Spin speed={1.5} axis="x"><Cyl a={[.2, .2, .34]} axis="x" m="copper" />{[-.19, .19].map(q => <Cyl key={q} a={[.27, .27, .04]} axis="x" p={[q, 0, 0]} m="grey" />)}<Box a={[.02, .46, .05]} p={[.21, 0, 0]} m="graphite" /></Spin><Box a={[.07, .24, .1]} p={[.26, -.18, 0]} m="darksteel" /></group>
    <Ring a={[.06, .016]} p={[.3, 2.0, -.1]} m="brass" /><Beam from={[.55, 1.42, -.15]} to={[.3, 2.0, -.1]} d={.008} m="copper" /><Beam from={[.3, 2.0, -.1]} to={[-.2, 2.12, 0]} d={.008} m="copper" />
    <Screen p={[.6, 1.55, -.45]} w={.45} />
  </group>
}
function MotorWinding() {
  return <Part id="motor-winding" explode={[-.8, .8, -2]} label={[-3.8, 3.3, -4.4]} view={[.1, .55, 1]} dist={9}>
    <Zone x={-3.8} z={-4} w={6.6} d={6} m="copper" />
    {[-5.7, -3.8, -1.9].map((x, i) => <Winding key={x} x={x} ph={i * 1.7} />)}
    {/* 已繞好的定子與線軸料架 */}
    <Bench p={[-4.6, 0, -2.1]} w={2.4} d={.8} />
    <Merge k="wd-stock" items={() => range(8).map(i => [new THREE.TorusGeometry(.17, .055, 8, 20), [-.9 + (i % 4) * .6, 1.0, (i > 3 ? .2 : -.2)], [Math.PI / 2, 0, 0]] as Item)} m="copper" p={[-4.6, 0, -2.1]} />
    {[-2.7, -2.1, -1.5].map(x => <group key={x} position={[x, .3, -2]}><Cyl a={[.19, .19, .4]} p={[0, 0, 0]} m="copper" />{[-.22, .22].map(y => <Cyl key={y} a={[.25, .25, .05]} p={[0, y, 0]} m="grey" />)}</group>)}
    <Person p={[-2.9, 0, -3.1]} r={Math.PI + .3} suit="white" />
  </Part>
}
/** 關節模組：鼓身、淺綠端環、鋼法蘭 */
const Joint = () => <group><Cyl a={[.24, .24, .26]} p={[0, .2, 0]} m="white" /><Cyl a={[.25, .25, .05]} p={[0, .2, 0]} m="enamel" /><Cyl a={[.2, .2, .05]} p={[0, .35, 0]} m="steel" /><Cyl a={[.07, .07, .06]} p={[0, .39, 0]} m="darksteel" /><Box a={[.54, .06, .54]} p={[0, .03, 0]} m="graphite" /></group>
function JointLine() {
  const path = useMemo<V3[]>(() => [[.3, .96, -4.2], [6.9, .96, -4.2]], [])
  return <Part id="joint-line" explode={[.6, .8, -2]} label={[3.6, 3.2, -4.4]} view={[0, .6, 1]} dist={9.5}>
    <Zone x={3.6} z={-4} w={7.4} d={6} m="teal" />
    <Box a={[7, .14, .75]} p={[3.6, .86, -4.2]} m="graphite" bevel={.03} />{[-1, 1].map(s => <Box key={s} a={[7, .1, .06]} p={[3.6, .97, -4.2 + s * .41]} m="alu" />)}
    <Many a={[.1, .8, .6]} at={range(7).map(i => [.5 + i * 1.04, .4, -4.2] as V3)} m="grey" shadow />
    {[.14, 7.06].map(x => <Cyl key={x} a={[.11, .11, .82]} axis="z" p={[x, .86, -4.2]} m="steel" />)}
    {range(6).map(i => <Mover key={i} path={path} speed={.45} offset={i / 6} face={false}><Joint /></Mover>)}
    {[1.4, 3.6].map((x, i) => <group key={x}><Box a={[.8, .9, .7]} p={[x, .45, -5.4]} m="white" bevel={.05} /><Box a={[.7, .06, .02]} p={[x, .6, -5.04]} m="enamel" /><Cobot p={[x, .9, -5.3]} ph={i * 2.1} /></group>)}
    {/* 終端檢測站：龍門架、相機與扭力量測 */}
    {[-.62, .62].map(s => <Box key={s} a={[.12, 2.2, .12]} p={[5.7, 1.1, -4.2 + s]} m="white" />)}<Box a={[.2, .16, 1.4]} p={[5.7, 2.2, -4.2]} m="white" bevel={.03} />
    <Cyl a={[.12, .12, .3]} p={[5.7, 1.96, -4.2]} m="anod" /><Cyl a={[.07, .07, .04]} p={[5.7, 1.79, -4.2]} m="lens" /><Screen p={[6.5, 1.7, -5.1]} w={.8} />
    <Bench p={[2.4, 0, -2.3]} w={2} /><Merge k="jl-parts" items={() => range(5).map(i => [cyl(.15, .16, 20), [-.7 + i * .35, 1.02, i % 2 ? .12 : -.12]] as Item)} m="turned" p={[2.4, 0, -2.3]} />
    <Person p={[2.2, 0, -3.1]} r={.2} suit="white" /><Person p={[6.4, 0, -3.1]} r={-.4} suit="white" />
  </Part>
}
/** 往復測試架：固定端夾住關節，活動臂帶配重 */
function Rig({ x, z, ph, leg = false }: { x: number; z: number; ph: number; leg?: boolean }) {
  return <group position={[x, 0, z]}>
    <Box a={[1.4, .2, 1]} p={[0, .1, 0]} m="darksteel" bevel={.04} />
    {[-.34, .34].map(s => <Box key={s} a={[.1, 1.6, .2]} p={[-.3, 1, s]} m="enamel" bevel={.03} />)}<Box a={[.2, .1, .8]} p={[-.3, 1.82, 0]} m="enamel" bevel={.03} />
    <group position={[-.3, 1.4, 0]}><Cyl a={[.2, .2, .5]} axis="z" m="white" /><Cyl a={[.21, .21, .08]} axis="z" p={[0, 0, .27]} m="steel" /><Cyl a={[.03, .03, .72]} axis="z" m="chrome" />
      <Swing axis="z" amp={leg ? .55 : .7} w={2.6} ph={ph} base={leg ? 0 : 1.2}>
        <Box a={[.13, .7, .12]} p={[0, -.42, .36]} m="white" bevel={.05} /><Cyl a={[.11, .11, .2]} axis="z" p={[0, -.78, .36]} m="darksteel" />
        {leg && <Box a={[.1, .46, .1]} p={[.06, -1.0, .36]} r={[0, 0, .25]} m="white" bevel={.04} />}
        {!leg && [.0, .09].map(q => <Cyl key={q} a={[.19, .19, .07]} axis="z" p={[0, -.78, .5 + q]} m="graphite" />)}</Swing></group>
    <Box a={[.34, .42, .2]} p={[.48, .42, .34]} m="white" bevel={.03} /><Box a={[.24, .14, .02]} p={[.48, .5, .45]} m="cyan" shadow={false} />
  </group>
}
function Endurance() {
  return <Part id="endurance-rig" explode={[2.2, .6, -1]} label={[10.8, 3.3, -4.4]} view={[-.25, .5, 1]} dist={9.5}>
    <Zone x={10.8} z={-4} w={5.8} d={6} m="orange" />
    <Rig x={9.2} z={-5.2} ph={0} /><Rig x={11.2} z={-5.2} ph={2.1} leg /><Rig x={9.4} z={-3.1} ph={4} leg /><Rig x={11.9} z={-3.1} ph={1} />
    {/* 安全圍籬 */}
    <Many a={[.07, 1.2, .07]} at={range(9).map(i => [8.1 + i * .66, .6, -1.35] as V3).concat(range(6).map(i => [13.45, .6, -6.6 + i * 1.04] as V3))} m="yellow" shadow />
    {[.5, 1.15].map(y => <group key={y}><Box a={[5.3, .05, .04]} p={[10.74, y, -1.35]} m="yellow" /><Box a={[.04, .05, 5.25]} p={[13.45, y, -3.98]} m="yellow" /></group>)}
    <Cyl a={[.05, .05, .9]} p={[13.2, 1.6, -6.4]} m="darksteel" /><Cyl a={[.1, .1, .14]} p={[13.2, 2.1, -6.4]} m="red" /><Cyl a={[.1, .1, .14]} p={[13.2, 2.26, -6.4]} m="lime" />
    <Screen p={[10.4, 2.3, -6.5]} w={1.3} />
  </Part>
}
function Teleop() {
  const Hands = ({ s }: { s: number }) => <Swing p={[s * .27, 1.4, 0]} amp={.35} w={1.5} ph={s > 0 ? 1.3 : 0} base={-.75}><Cyl a={[.05, .055, .36]} p={[0, -.18, 0]} m="teal" seg={10} />
    <Swing p={[0, -.36, 0]} amp={.3} w={1.5} ph={s > 0 ? 2.2 : .9} base={-.8}><Cyl a={[.04, .045, .32]} p={[0, -.16, 0]} m="teal" seg={10} /><Ring a={[.07, .014]} p={[0, -.36, 0]} m="graphite" seg={20} /><Box a={[.05, .1, .05]} p={[0, -.38, 0]} m="graphite" bevel={.015} /></Swing></Swing>
  return <Part id="teleop-room" explode={[-2, .6, 1.4]} label={[-11, 3.2, 2.6]} view={[.35, .55, 1]} dist={8.5}>
    <Zone x={-10.9} z={3.6} w={5.8} d={6.4} m="blue" />
    {/* 隔間：低牆與玻璃 */}
    <Box a={[5.6, .5, .1]} p={[-10.9, .25, .55]} m="white" bevel={.03} /><Box a={[5.6, 1.5, .03]} p={[-10.9, 1.25, .55]} m="glass" /><Box a={[.1, .5, 6]} p={[-8.15, .25, 3.55]} m="white" bevel={.03} /><Box a={[.03, 1.5, 6]} p={[-8.15, 1.25, 3.55]} m="glass" />
    <Many a={[.08, 2, .08]} at={[[-13.65, 1, .55], [-10.9, 1, .55], [-8.15, 1, .55], [-8.15, 1, 3.55], [-8.15, 1, 6.5]]} m="alu" shadow />
    {/* 操作員：頭戴顯示器與手把 */}
    <group position={[-12.3, 0, 4.2]} rotation={[0, Math.PI / 2, 0]}>
      <Cyl a={[.17, .2, .62]} p={[0, 1.08, 0]} m="teal" seg={14} />{[-.1, .1].map(x => <Cyl key={x} a={[.08, .09, .78]} p={[x, .39, 0]} m="graphite" seg={10} />)}
      <Ball a={.145} p={[0, 1.56, 0]} m="skin" /><Box a={[.25, .13, .14]} p={[0, 1.58, .14]} m="white" bevel={.04} /><Box a={[.2, .08, .02]} p={[0, 1.58, .22]} m="ink" /><Ring a={[.15, .022]} r={[Math.PI / 2, 0, 0]} p={[0, 1.6, 0]} m="graphite" seg={24} />
      <Hands s={-1} /><Hands s={1} />
      <Ring a={[.55, .02]} r={[Math.PI / 2, 0, 0]} p={[0, .03, 0]} m="blue" />
    </group>
    {/* 雙臂機器人：與操作員同相位動作 */}
    <group position={[-10.3, 0, 4.2]} rotation={[0, Math.PI / 2, 0]}>
      <Merge k="tl-torso" items={() => [[box(.42, .46, .26), [0, 1.33, 0]], [new THREE.SphereGeometry(.13, 18, 12), [0, 1.74, 0]]]} m="white" /><Box a={[.18, .07, .06]} p={[0, 1.75, .11]} m="graphite" bevel={.02} />
      <Cyl a={[.07, .09, 1.1]} p={[0, .55, 0]} m="darksteel" /><Cyl a={[.34, .36, .08]} p={[0, .04, 0]} m="graphite" />
      {[-1, 1].map(s => <group key={s} position={[s * .3, 1.45, 0]}><Cyl a={[.075, .075, .15]} axis="x" m="enamel" /><Swing amp={.35} w={1.5} ph={s > 0 ? 1.3 : 0} base={-.75}><Cyl a={[.05, .05, .3]} p={[0, -.16, 0]} m="white" /><Swing p={[0, -.32, 0]} amp={.3} w={1.5} ph={s > 0 ? 2.2 : .9} base={-.8}><Cyl a={[.055, .055, .11]} axis="x" m="darksteel" /><Cyl a={[.042, .042, .28]} p={[0, -.15, 0]} m="white" /><Box a={[.09, .09, .05]} p={[0, -.33, 0]} m="graphite" bevel={.02} />{[-.03, .03].map(x => <Box key={x} a={[.018, .09, .03]} p={[x, -.41, 0]} m="graphite" />)}</Swing></Swing></group>)}
    </group>
    <Bench p={[-9.45, 0, 4.2]} w={.8} d={1.6} />
    {([[-9.55, 3.75, 'orange'], [-9.4, 4.2, 'teal'], [-9.5, 4.65, 'yellow']] as [number, number, MatName][]).map(([x, z, m]) => <Box key={m} a={[.16, .16, .16]} p={[x, 1.02, z]} m={m} bevel={.02} />)}
    {/* 資料收集：螢幕牆、三腳架相機 */}
    {[-12.6, -11.3, -10, -8.9].map((x, i) => <Screen key={x} p={[x, 1.55, 1]} w={i === 3 ? .9 : 1.1} />)}
    {[[-11.4, 6.2], [-9.2, 6.2]].map(([x, z]) => <group key={x} position={[x, 0, z]}>{range(3).map(i => <Beam key={i} from={[.3 * Math.cos(i * 2.1), 0, .3 * Math.sin(i * 2.1)]} to={[0, 1.5, 0]} d={.025} m="darksteel" />)}<Box a={[.24, .18, .3]} p={[0, 1.6, 0]} m="graphite" bevel={.04} /><Cyl a={[.06, .07, .12]} axis="z" p={[0, 1.6, -.2]} m="lens" /></group>)}
  </Part>
}
/** 總裝線：四個工位由骨架到整機，上方天車吊運軀幹 */
function Assembly() {
  const X = [-6.3, -4.2, -2.1, 0], crane = useMemo<V3[]>(() => [[-6.6, 3.5, 3.4], [.3, 3.5, 3.4], [-6.6, 3.5, 3.4]], [])
  return <Part id="final-assembly" explode={[-.4, 1.2, 2.4]} label={[-3.2, 4.2, 3.4]} view={[0, .5, 1]} dist={11}>
    <Zone x={-3.2} z={3.6} w={9.2} d={6.4} m="green" />
    <Box a={[8.8, .06, 1.6]} p={[-3.2, .04, 3.4]} m="graphite" />
    {X.map((x, i) => <group key={x}>
      <Box a={[1.1, .26, 1]} p={[x, .2, 3.4]} m="yellow" bevel={.04} /><Box a={[1, .03, .9]} p={[x, .345, 3.4]} m="darksteel" />
      {/* 背後支撐架夾住骨盆 */}
      <Box a={[.09, 1.5, .09]} p={[x, 1.1, 2.95]} m="grey" /><Box a={[.1, .08, .42]} p={[x, 1.34, 3.14]} m="grey" />
      <Bot p={[x, .36, 3.4]} stage={i} arms={[[.1, .2], [.1, .2]]} />
      {/* 零件車 */}
      <group position={[x + .72, 0, 4.9]}><Box a={[.9, .06, .6]} p={[0, .75, 0]} m="alu" /><Box a={[.9, .05, .6]} p={[0, .35, 0]} m="alu" /><Many a={[.04, .75, .04]} at={[[-.42, .4, -.27], [.42, .4, -.27], [-.42, .4, .27], [.42, .4, .27]]} m="darksteel" shadow />
        {i < 3 && <Merge k={'kit' + i} items={() => i === 0 ? [-1, 1].flatMap(s => [[new THREE.CapsuleGeometry(.07, .32, 4, 8), [s * .2, .87, 0], [Math.PI / 2, 0, 0]] as Item]) : i === 1 ? [[new THREE.BoxGeometry(.4, .24, .3), [0, .9, 0]], [new THREE.CapsuleGeometry(.05, .3, 4, 8), [.34, .84, 0], [Math.PI / 2, 0, 0]]] : [[new THREE.SphereGeometry(.13, 16, 12), [-.15, .91, 0]], [new THREE.BoxGeometry(.2, .1, .2), [.2, .83, 0]]]} m="white" />}</group>
    </group>)}
    <Person p={[-5.2, 0, 4.1]} r={-2.4} suit="blue" helmet="white" /><Person p={[-3.1, 0, 2.7]} r={1.1} suit="blue" helmet="white" /><Person p={[-.95, 0, 4.2]} r={-2} suit="blue" helmet="white" />
    <Cobot p={[1, 0, 2.6]} r={1} ph={.8} />
    {/* 天車：軌道、立柱、移動小車與吊掛中的軀幹 */}
    <Many a={[.14, 4, .14]} at={[[-7.6, 2, 2], [1.35, 2, 2], [-7.6, 2, 4.8], [1.35, 2, 4.8]]} m="grey" shadow />
    {[2, 4.8].map(z => <Box key={z} a={[9.1, .16, .14]} p={[-3.12, 3.98, z]} m="darksteel" />)}
    <Mover path={crane} speed={.6} face={false}><Box a={[.3, .14, 2.9]} p={[0, .5, 0]} m="yellow" bevel={.03} /><Box a={[.3, .22, .3]} p={[0, .34, 0]} m="graphite" bevel={.03} />
      {[-.14, .14].map(x => <Cyl key={x} a={[.008, .008, .55]} p={[x, 0, 0]} m="steel" seg={6} />)}<Box a={[.42, .05, .1]} p={[0, -.3, 0]} m="yellow" />
      <group position={[0, -1.86, 0]}><Merge k="hang-torso" items={() => [[new THREE.BoxGeometry(.44, .36, .27), [0, 1.33, 0]]]} m="white" /><Arm s={-1} /><Arm s={1} /></group></Mover>
  </Part>
}
function Calibration() {
  const board = useMemo(() => range(48).filter(i => (i % 8 + Math.floor(i / 8)) % 2).map(i => [-.42 + (i % 8) * .12, -.3 + Math.floor(i / 8) * .12, .032] as V3), [])
  const Board = ({ p, r }: { p: V3; r: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[1.04, .8, .05]} m="white" bevel={.01} /><Many a={[.12, .12, .008]} at={board} m="ink" /><Box a={[.07, p[1] - .4, .07]} p={[0, -(p[1] + .4) / 2, 0]} m="darksteel" /><Box a={[.6, .05, .45]} p={[0, .025 - p[1], 0]} m="darksteel" /></group>
  return <Part id="calibration" explode={[.4, 1.2, 2.4]} label={[3.6, 3.1, 3.2]} view={[0, .55, 1]} dist={8}>
    <Zone x={3.7} z={3.6} w={4} d={6.4} m="teal" />
    <Cyl a={[.62, .66, .14]} p={[3.7, .08, 3.8]} m="darksteel" /><Ring a={[.56, .02]} r={[Math.PI / 2, 0, 0]} p={[3.7, .16, 3.8]} m="cyan" />
    <Swing p={[3.7, .15, 3.8]} axis="y" amp={.7} w={.5}><Bot p={[0, 0, 0]} arms={[[1.45, .15], [.2, 1.2]]} /></Swing>
    <Board p={[2.5, 1.45, 1.6]} r={.5} /><Board p={[3.8, 1.75, 1.2]} r={0} /><Board p={[5, 1.45, 1.8]} r={-.55} />
    {/* 雷射追蹤儀 */}
    <group position={[2.4, 0, 5.6]}>{range(3).map(i => <Beam key={i} from={[.32 * Math.cos(i * 2.1), 0, .32 * Math.sin(i * 2.1)]} to={[0, 1, 0]} d={.028} m="darksteel" />)}<Cyl a={[.14, .16, .14]} p={[0, 1.06, 0]} m="yellow" /><Ball a={.13} p={[0, 1.24, 0]} m="graphite" /></group>
    <Beam from={[2.4, 1.24, 5.6]} to={[3.55, 1.5, 3.95]} d={.008} />
    {[[2, 1.1], [5.4, 1.1], [5.4, 6.2]].map(([x, z]) => <group key={`${x}${z}`}><Cyl a={[.04, .04, 2.4]} p={[x, 1.2, z]} m="alu" seg={10} /><Box a={[.22, .14, .16]} p={[x, 2.45, z]} m="graphite" bevel={.03} /><Ball a={.05} p={[x, 2.45, z + (z > 3 ? -.1 : .1)]} m="red" /></group>)}
    <Screen p={[5.1, 1.35, 5]} r={-.7} w={.9} /><Person p={[5, 0, 5.8]} r={-2.6} suit="white" />
  </Part>
}
function WalkTest() {
  const path = useMemo<V3[]>(() => [[7, .02, 2.2], [12.6, .02, 2.2], [12.6, .02, 3.1], [7, .02, 3.1], [7, .02, 2.2]], [])
  const tiles = useMemo(() => range(48).map(i => [7 + (i % 12) * .5, .03 + ((i * 37) % 5) * .018, 3.9 + Math.floor(i / 12) * .34] as V3), [])
  return <Part id="walk-test" explode={[2.2, 1, 2]} label={[10.2, 4.3, 2.8]} view={[-.15, .62, 1]} dist={13}>
    <Zone x={9.9} z={3.6} w={7.6} d={6.4} m="yellow" />
    {/* 安全吊架與滑車 */}
    <Many a={[.16, 3.6, .16]} at={[[6.4, 1.8, 1.4], [13.4, 1.8, 1.4], [6.4, 1.8, 3.6], [13.4, 1.8, 3.6]]} m="enamel" shadow />
    {[1.4, 3.6].map(z => <Box key={z} a={[7.2, .2, .16]} p={[9.9, 3.62, z]} m="enamel" bevel={.03} />)}
    <Many a={[.14, .14, 2.2]} at={[[6.4, 3.62, 2.5], [13.4, 3.62, 2.5], [9.9, 3.76, 2.5]]} m="darksteel" />
    <Mover path={path} speed={.55}><Walker rate={3.2} /><Box a={[.3, .16, .4]} p={[0, 3.45, 0]} m="yellow" bevel={.03} /><Cyl a={[.012, .012, 1.9]} p={[0, 2.45, -.06]} m="graphite" seg={6} /><Ring a={[.09, .018]} p={[0, 1.5, -.1]} m="orange" seg={20} /><Box a={[.1, .06, .1]} p={[0, 1.47, -.1]} m="orange" /></Mover>
    {/* 不平路面 */}
    <Many a={[.46, .07, .3]} at={tiles} m="concrete" shadow />
    {/* 階梯、平台與斜坡 */}
    <group position={[7.2, 0, 5.9]}>{range(5).map(i => <Box key={i} a={[.34, .18 * (i + 1), 1.1]} p={[i * .34, .09 * (i + 1), 0]} m="alu" bevel={.015} />)}<Many a={[.05, .012, 1.1]} at={range(5).map(i => [i * .34 - .14, .18 * (i + 1) + .007, 0] as V3)} m="yellow" />
      <Box a={[1.3, .9, 1.1]} p={[2.18, .45, 0]} m="alu" bevel={.02} /><Prism pts={[[0, 0], [2.6, 0], [0, .9]]} depth={1.1} p={[2.83, 0, 0]} m="grey" />
      <Many a={[.04, .9, .04]} at={[[1.6, 1.35, -.5], [2.2, 1.35, -.5], [2.8, 1.35, -.5]]} m="yellow" /><Box a={[1.3, .05, .05]} p={[2.2, 1.8, -.5]} m="yellow" />
      <Bot p={[1.02, .72, 0]} r={Math.PI / 2} bend={.6} arms={[[.5, .5], [-.3, .4]]} /><Bot p={[3.7, .5, 0]} r={-Math.PI / 2} bend={.35} /></group>
    <Person p={[13.2, 0, 4.4]} r={-2.4} suit="blue" helmet="yellow" /><Screen p={[13.4, 1.4, 5]} r={-1.2} w={.8} />
  </Part>
}
function Shellwork() { // 地坪、後牆、窗與柱，不可點
  return <group raycast={() => null}>
    <Slab a={[28.4, .3, 14.4]} p={[-.05, -.16, -.1]} grid={1.2} /><Box a={[28.4, .3, .02]} p={[-.05, -.16, 7.11]} m="cut" />
    <Box a={[28.4, 3.4, .16]} p={[-.05, 1.7, -7.22]} m="shell" /><Box a={[.16, 3.4, 14.4]} p={[-14.33, 1.7, -.1]} m="shell" />
    <Box a={[28.4, .14, .18]} p={[-.05, 3.47, -7.22]} m="cut" shadow={false} /><Box a={[.18, .14, 14.4]} p={[-14.33, 3.47, -.1]} m="cut" shadow={false} />
    <Many a={[2.6, 1.2, .04]} at={range(8).map(i => [-12 + i * 3.45, 2.3, -7.12] as V3)} m="glass" /><Many a={[2.7, .06, .08]} at={range(8).flatMap(i => [1.68, 2.92].map(y => [-12 + i * 3.45, y, -7.12] as V3))} m="alu" />
    <Many a={[.3, 3.4, .3]} at={range(9).map(i => [-13.9 + i * 3.45, 1.7, -7.05] as V3)} m="grey" shadow />
    {/* 中央走道與搬運車 */}
    {[-.75, .15].map(z => <Box key={z} a={[27.6, .014, .08]} p={[0, .012, z]} m="yellow" shadow={false} />)}
    <Mover path={[[-13, 0, -.3], [13, 0, -.3], [-13, 0, -.3]]} speed={1.3}><Box a={[.6, .22, .9]} p={[0, .18, 0]} m="teal" bevel={.05} /><Cyl a={[.09, .09, .68]} axis="x" p={[0, .09, -.3]} m="rubber" /><Cyl a={[.09, .09, .68]} axis="x" p={[0, .09, .3]} m="rubber" /><Box a={[.5, .3, .6]} p={[0, .45, 0]} m="alu" bevel={.03} /><Ball a={.05} p={[0, .34, .46]} m="amber" /></Mover>
  </group>
}
const Scene = () => <Lean min={.3}><Shellwork /><GearMachining /><MotorWinding /><JointLine /><Endurance /><Teleop /><Assembly /><Calibration /><WalkTest /></Lean>
const def: SceneDef = { Scene, pos: [6.6, 21.4, 30.6], target: [-.1, 0, .2], radius: 19, ground: -.32, aspect: 1.7 }
export default def
