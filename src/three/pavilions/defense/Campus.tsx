import type { ReactNode } from 'react'
import { Ball, Box, Ctx, Cyl, Many, Mover, Part, Person, Pipe, Ring, Shell, Slab, Spin, Tool, type MatName, type V3 } from '../../kit'
import { Frame, Strut, Turn, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { range } from '../quantum/extra'
import { FIN, TAIL, WING, canopy, f } from './Machine'
import { Blades, Panel, Skin, Solid, solid, spline, type Surf, type WingDef } from './shape'

/* 航太製造、造船與維修廠（概念示意）。後排左→右：精密加工、複材、飛機總裝、雷達測試場；前排：引擎測試、模擬訓練、維修棚廠、船塢。
   外形皆為通用示意，不含武器，也不對應任何實際設施。 */
/** 廠房：剖開時拿掉前牆與屋頂；合上時前面是大型滑門 */
function Hall({ x, z, w, d, h, m = 'shell', floor = 'floor', children }: { x: number; z: number; w: number; d: number; h: number; m?: MatName; floor?: MatName; children: ReactNode }) {
  const cut = useStage(s => s.cut), n = Math.round(w / 1.6)
  return <group position={[x, 0, z]}><Box a={[w - .1, .04, d - .1]} p={[0, .02, 0]} m={floor} /><Shell a={[w, h, d]} p={[0, h / 2, 0]} open={['z+', 'y+']} th={.12} m={m} />
    <Many a={[w - .3, .5, .03]} at={[[0, h - .75, -d / 2 + .14]]} m="glass" /><Many a={[.1, h - .2, .1]} at={range(n + 1).map(i => [-w / 2 + .17 + i * (w - .34) / n, h / 2, -d / 2 + .17] as V3)} m="grey" />
    {cut ? <Many a={[.12, .22, d - .2]} at={range(Math.max(2, Math.round(w / 3.4))).map((_, i, q) => [-w / 2 + (i + .5) * w / q.length, h - .16, 0] as V3)} m="enamel" shadow />
      : <>{range(n).map(i => <Box key={i} a={[(w - .4) / n - .05, h * .72, .06]} p={[-w / 2 + .2 + (i + .5) * (w - .4) / n, h * .37, d / 2 + .02]} m={i % 2 ? 'white' : 'enamel'} bevel={.02} />)}<Many a={[(w - .4) / n * .7, .3, .02]} at={range(n).map(i => [-w / 2 + .2 + (i + .5) * (w - .4) / n, h * .56, d / 2 + .055] as V3)} m="ink" /><Many a={[w - 1, .06, .5]} at={range(Math.floor(d / 1.4)).map(i => [0, h + .03, -d / 2 + .8 + i * 1.4] as V3)} m="grey" /></>}
    {children}</group>
}
/** 橋式起重機 */
const Crane = ({ w, y, z, hook = 1.2, x = 0 }: { w: number; y: number; z: number; hook?: number; x?: number }) => <group position={[0, y, z]}><Box a={[w - .5, .22, .16]} p={[0, 0, -.14]} m="yellow" /><Box a={[w - .5, .22, .16]} p={[0, 0, .14]} m="yellow" /><Box a={[.6, .26, .55]} p={[x, .16, 0]} m="graphite" bevel={.03} /><Cyl a={[.015, .015, hook]} p={[x, -hook / 2, 0]} m="graphite" seg={6} /><Box a={[.16, .2, .12]} p={[x, -hook - .06, 0]} m="orange" bevel={.03} /></group>
/** 工作平台與階梯 */
const Stairs = ({ p, r = 0, h = 1.1, w = .8 }: { p: V3; r?: number; h?: number; w?: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[w, .06, .8]} p={[0, h, 0]} m="yellow" /><Many a={[.05, h, .05]} at={[[-w / 2 + .04, h / 2, -.36], [w / 2 - .04, h / 2, -.36], [-w / 2 + .04, h / 2, .36], [w / 2 - .04, h / 2, .36]]} m="yellow" /><Many a={[w - .08, .04, .18]} at={range(5).map(i => [0, h * (1 - (i + 1) / 5.4), .5 + i * .17] as V3)} m="steel" /><Many a={[.03, .6, .03]} at={[[-w / 2 + .04, h + .3, -.36], [w / 2 - .04, h + .3, -.36], [-w / 2 + .04, h + .3, .36], [w / 2 - .04, h + .3, .36]]} m="yellow" /><Many a={[w, .03, .03]} at={[[0, h + .6, -.36]]} m="yellow" /></group>
/** 教練機（遠看版，沿用主機外形） */
function Trainer({ p, s = 1, bare = false }: { p: V3; s?: number; bare?: boolean }) {
  const skin: MatName = bare ? 'alu' : 'white', trim: MatName = bare ? 'yellow' : 'enamel'
  return <group position={p} scale={s}><Skin f={f} id="far" x={[-6.4, 5.1]} m={skin} seg={26} t={.05} /><Solid k="farcan" make={canopy(-4.25, -1.25, .01, .02)} m="ink" />{!bare && <><Skin f={f} id="far" x={[-5.2, 5]} off={.006} t={.008} a={[1.3, 1.52]} m="enamel" seg={20} /><Skin f={f} id="far" x={[-6.4, -5.3]} off={.004} t={.006} m="grey" seg={6} /></>}
    {([1, -1] as const).map(k => <group key={k}><Panel w={WING} s={[0, 1]} c={[0, .74]} m={skin} side={k} /><Panel w={WING} s={[.06, .95]} c={[.755, 1]} m={trim} side={k} /><Panel w={TAIL} s={[0, 1]} c={[0, 1]} m={skin} side={k} /><Box a={[2.6, .74, .36]} p={[-.3, 2.42, k * .86]} m={skin} bevel={.12} /><Box a={[.02, .56, .24]} p={[-1.61, 2.42, k * .88]} m="ink" /></group>)}
    <group position={[0, 3.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><Panel w={FIN} s={[0, 1]} c={[0, .7]} m={skin} /><Panel w={FIN} s={[.03, .96]} c={[.71, 1]} m={trim} /></group><Turn pts={tube(.5, .4, .6)} axis="x" p={[5.3, 2.52, 0]} m="darksteel" seg={36} />
    {[[-4.05, 0], [.95, 1.3], [.95, -1.3]].map(([x, z]) => <group key={`${x}${z}`}><Cyl a={[.06, .06, 1.6]} p={[x, 1.1, z]} m="steel" seg={12} /><Cyl a={[.36, .36, .24]} axis="z" p={[x, .36, z]} m="rubber" /><Cyl a={[.2, .2, .26]} axis="z" p={[x, .36, z]} m="alu" /></group>)}</group>
}
function Machining() {
  const Mill = ({ x, z }: { x: number; z: number }) => <group position={[x, 0, z]}><Box a={[1.7, 1.9, 1.4]} p={[0, .98, 0]} m="white" bevel={.05} /><Box a={[1.64, .12, 1.34]} p={[0, .06, 0]} m="graphite" /><Box a={[1.05, 1, .04]} p={[-.18, 1.15, .7]} m="ink" bevel={.02} /><Box a={[.95, .9, .02]} p={[-.18, 1.15, .725]} m="glass" /><Box a={[.05, .5, .05]} p={[.3, 1.15, .75]} m="chrome" /><Box a={[.32, .5, .14]} p={[.66, 1.3, .74]} m="graphite" bevel={.02} /><Box a={[.25, .2, .02]} p={[.66, 1.4, .82]} m="cyan" /><Box a={[1.7, .06, .02]} p={[0, .4, .71]} m="enamel" /><Cyl a={[.04, .04, .1]} p={[-.75, 2.1, .4]} m="lime" /></group>
  return <Part id="machining-hall" explode={[-1.6, 0, -.8]} label={[-12.6, 3.6, -4.6]} view={[-.12, .5, 1]} dist={13.5}><Hall x={-12.6} z={-5} w={7.2} d={7.6} h={4.4}>
    <Mill x={-2.4} z={-2.6} /><Mill x={-.4} z={-2.6} /><Mill x={1.6} z={-2.6} />
    {/* 龍門五軸加工機：正在銑一根整體翼樑 */}
    <Box a={[4.6, .5, 1.6]} p={[-.6, .3, .6]} m="enamelDark" bevel={.04} /><Box a={[4.4, .08, 1.3]} p={[-.6, .58, .6]} m="steel" /><Box a={[3.6, .12, .5]} p={[-.6, .68, .6]} m="alu" /><Many a={[.05, .22, .46]} at={range(10).map(i => [-2.3 + i * .38, .82, .6] as V3)} m="alu" /><Many a={[3.6, .22, .04]} at={[[-.6, .82, .36], [-.6, .82, .84]]} m="alu" />
    <Box a={[.4, 2.1, .4]} p={[.3, 1.2, -.4]} m="white" bevel={.04} /><Box a={[.4, 2.1, .4]} p={[.3, 1.2, 1.6]} m="white" bevel={.04} /><Box a={[.5, .45, 2.5]} p={[.3, 2.4, .6]} m="enamel" bevel={.05} /><Box a={[.45, .9, .45]} p={[.3, 1.9, .6]} m="white" bevel={.04} /><Cyl a={[.12, .16, .35]} p={[.3, 1.35, .6]} m="steel" /><Cyl a={[.025, .025, .25]} p={[.3, 1.06, .6]} m="brass" seg={10} />
    {/* 三次元量測 */}<Box a={[1.2, .7, 1.4]} p={[2.7, .4, 1.2]} m="ink" bevel={.03} /><Box a={[1.3, .12, .16]} p={[2.7, 1.8, 1.1]} m="white" /><Many a={[.12, 1.05, .16]} at={[[2.12, 1.25, 1.1], [3.28, 1.25, 1.1]]} m="white" /><Cyl a={[.03, .03, .8]} p={[2.7, 1.45, 1.1]} m="steel" /><Ball a={.05} p={[2.7, 1.03, 1.1]} m="red" /><Cyl a={[.24, .28, .2]} p={[2.7, .85, 1.1]} m="chrome" />
    <Person p={[-2.4, .04, 2.3]} r={2.6} suit="blue" helmet="yellow" /><Person p={[2.2, .04, 2.6]} r={2.8} suit="blue" /></Hall></Part>
}
function Composite() {
  return <Part id="composite-shop" explode={[-.8, 0, -.8]} label={[-5.6, 3.6, -4.6]} view={[-.05, .5, 1]} dist={13}><Hall x={-5.6} z={-5} w={6} d={7.6} h={4.4}>
    {/* 熱壓罐：加溫加壓固化 */}
    <group position={[.2, 1.45, -2.1]}><Turn pts={tube(1.15, 1, 3.6)} axis="x" p={[.3, 0, 0]} m="enamel" seg={64} /><Ball a={1.13} s={[.45, 1, 1]} p={[2.1, 0, 0]} m="enamel" />{[-1.3, -.2, .9, 1.9].map(x => <Turn key={x} pts={tube(1.22, 1.12, .12)} axis="x" p={[x, 0, 0]} m="steel" seg={64} />)}<Box a={[3.2, .08, 1.3]} p={[.3, -.55, 0]} m="steel" /><Box a={[2.6, .1, .9]} p={[.1, -.42, 0]} m="graphite" bevel={.04} />
      <group position={[-1.55, 0, 1.15]} rotation={[0, -1.15, 0]}><Turn pts={[[0, -.12], [1.15, -.12], [1.2, 0], [1, .16], [.6, .28], [0, .34]]} axis="x" p={[0, 0, 1.15]} r={[0, 0, Math.PI / 2]} m="enamel" seg={64} /></group>{[-.9, 1.4].map(x => <Box key={x} a={[.3, .7, 1.8]} p={[x, -1.1, 0]} m="graphite" bevel={.03} />)}<Pipe pts={[[.6, 1.1, 0], [.6, 1.75, 0], [2.6, 1.75, 0], [2.6, -1.3, 0]]} d={.08} m="orange" /></group>
    {/* 疊層桌：碳纖維蒙皮 */}
    <Box a={[3.6, .7, 1.3]} p={[-.8, .4, 1.4]} m="white" bevel={.03} /><Box a={[3.3, .06, 1.1]} p={[-.8, .8, 1.4]} m="graphite" bevel={.02} /><Many a={[3.1, .006, .015]} at={range(12).map(i => [-.8, .836, .94 + i * .083] as V3)} m="anod" /><Box a={[.2, .25, 1.35]} p={[.3, 1.05, 1.4]} m="enamel" bevel={.03} />
    {range(4).map(i => <Cyl key={i} a={[.16, .16, 1]} axis="z" p={[2.35, .5 + i * .5, 1.7]} m={i % 2 ? 'graphite' : 'yellow'} />)}<Many a={[.06, 2.4, .06]} at={[[2.35, 1.2, 1.1], [2.35, 1.2, 2.3]]} m="grey" />
    <Person p={[-1.6, .04, 2.6]} r={Math.PI} /><Person p={[.3, .04, 2.7]} r={-2.9} /></Hall></Part>
}
function Assembly() {
  return <Part id="final-assembly" explode={[.4, 0, -.8]} label={[3.6, 4.4, -4.4]} view={[.02, .5, 1]} dist={17}><Hall x={3.6} z={-5} w={11.6} d={7.6} h={5}>
    <Trainer p={[-2.6, 0, -.6]} s={.52} bare /><Trainer p={[3.1, 0, -.6]} s={.52} />
    <Stairs p={[-4.2, 0, 1]} h={1} r={Math.PI} /><Stairs p={[1.5, 0, 1]} h={1} r={Math.PI} /><Crane w={11.6} y={4.35} z={-.5} x={-2} hook={1.6} />
    {/* 待裝機翼與引擎放在治具上 */}
    <group position={[-4.3, -.4, 2.1]} scale={.42}><Panel w={{ ...WING, z: [0, 4.2] }} s={[0, 1]} c={[0, .98]} m="alu" /></group><Many a={[.08, .42, .08]} at={[[-4.2, .22, 2.2], [-3.4, .22, 2.2], [-3.4, .22, 3.3]]} m="yellow" /><group position={[1, .75, 2.6]}><Turn pts={tube(.3, .26, 1.4)} axis="x" m="alu" /><Blades n={16} r={[.06, .26]} chord={.1} x={-.6} stagger={.7} m="steel" /><Cyl a={[.02, .07, .14]} axis="x" p={[-.68, 0, 0]} r={[0, 0, Math.PI / 2]} m="turned" /><Turn pts={tube(.24, .2, .3)} axis="x" p={[.85, 0, 0]} m="darksteel" /><Many a={[.07, .6, .5]} at={[[-.4, -.42, 0], [.4, -.42, 0]]} m="yellow" /></group>
    {[4.2, 4.9].map(x => <group key={x} position={[x, 0, 2.9]}><Box a={[.55, .8, .4]} p={[0, .46, 0]} m="cut" bevel={.03} /><Many a={[.48, .02, .02]} at={range(4).map(i => [0, .25 + i * .16, .205] as V3)} m="graphite" /></group>)}
    <Person p={[-1.2, .04, 1.6]} r={2.6} suit="blue" helmet="white" /><Person p={[2.7, .04, 1.9]} r={2.9} suit="blue" helmet="white" /><Person p={[4.6, .04, 1.4]} r={-2.4} suit="orange" /></Hall></Part>
}
function EngineTest() {
  return <Part id="engine-test" explode={[-1.6, 0, 1.2]} label={[-13.4, 2.5, 5]} view={[-.15, .55, 1]} dist={12.5}><Hall x={-13.2} z={5} w={6} d={6} h={3.1} m="concrete" floor="slab">
    {/* 引擎掛在推力架上，前有整流進氣喇叭口，後接消音排氣管 */}
    <group position={[-.7, 1.35, -.9]}><Turn pts={tube(.44, .4, 1.6)} axis="x" m="alu" seg={48} /><Turn pts={[[.4, -1], [.72, -1.12], [.74, -1.08], [.46, -.78], [.4, -.78]]} axis="x" m="orange" seg={48} /><Spin speed={7} axis="x"><Blades n={18} r={[.1, .39]} chord={.15} x={-.66} stagger={.75} m="steel" /><Turn pts={[[0, -.86], [.07, -.78], [.11, -.62], [0, -.62]]} axis="x" m="turned" /></Spin><Turn pts={tube(.36, .32, .5)} axis="x" p={[1, 0, 0]} m="darksteel" seg={48} /><Many a={[.1, .95, .1]} at={[[-.4, .82, 0], [.4, .82, 0]]} m="yellow" shadow /><Box a={[1.6, .14, .5]} p={[0, .55, 0]} m="yellow" bevel={.03} /></group>
    <Turn pts={tube(.72, .62, 1.7)} axis="x" p={[1.55, 1.35, -.9]} m="steel" seg={48} /><Box a={[.9, 4.2, 1.7]} p={[2.45, 2.12, -.9]} m="concrete" bevel={.03} /><Many a={[.6, .05, 1.3]} at={range(4).map(i => [2.45, 4.25 + i * .09, -.9] as V3)} m="grey" /><Many a={[.03, .3, 1.5]} at={range(5).map(i => [1.98, 2.4 + i * .36, -.9] as V3)} m="graphite" />
    <Pipe pts={[[-.7, .85, -1.2], [-.7, .25, -1.2], [-2.7, .25, -1.2], [-2.7, 2.6, -1.2]]} d={.05} m="orange" />
    {/* 控制室 */}
    <Box a={[5.6, 1.1, .14]} p={[0, .57, .7]} m="concrete" /><Box a={[5.6, .9, .05]} p={[0, 1.55, .7]} m="glass" /><Box a={[3.4, .7, .6]} p={[-.8, .4, 1.6]} m="enamel" bevel={.04} />{range(4).map(i => <group key={i} position={[-2 + i * .8, 1, 1.5]}><Box a={[.66, .42, .05]} m="graphite" bevel={.01} /><Many a={[.04, .12, .01]} at={range(9).map(k => [-.24 + k * .06, Math.sin(k + i) * .08, .032] as V3)} m={i % 2 ? 'lime' : 'cyan'} /></group>)}<Person p={[-1.6, .04, 2.4]} r={Math.PI} suit="blue" /><Person p={[1.6, .04, 2]} r={-2.6} suit="blue" /></Hall></Part>
}
function Training() {
  const A = range(6).map(i => { const a = (Math.floor((i + 1) / 2) * 2 / 3 + (i % 2 ? -.12 : .12)) * Math.PI, b = (i * 2 + 1) / 6 * Math.PI + (i % 2 ? .3 : -.3); return [[Math.cos(a) * 1.15, .2, Math.sin(a) * 1.15], [Math.cos((a + b) / 2) * .78, 1.45, Math.sin((a + b) / 2) * .78]] as [V3, V3] })
  return <Part id="training-center" explode={[-.8, 0, 1.2]} label={[-7.6, 3.2, 4.6]} view={[-.05, .5, 1]} dist={11.5}><Hall x={-7.6} z={5} w={4.6} d={6} h={3.3}>
    {/* 六軸動感平台上的飛行模擬艙 */}
    <group position={[-.1, 0, -.9]}><Cyl a={[1.4, 1.45, .16]} p={[0, .12, 0]} m="graphite" />{A.map(([a, b], i) => <Strut key={i} from={a} to={b} d={.055} m="chrome" />)}<Cyl a={[1, 1, .14]} p={[0, 1.52, 0]} m="enamelDark" /><Box a={[2.1, 1.05, 1.6]} p={[0, 2.12, 0]} m="white" bevel={.16} /><Ball a={.86} s={[1, .72, .95]} p={[-.75, 2.25, 0]} m="white" /><Box a={[.62, .72, .03]} p={[.55, 2.05, .81]} m="enamel" bevel={.02} /><Box a={[.05, .16, .04]} p={[.36, 2.05, .84]} m="chrome" /><Box a={[1.1, .1, .02]} p={[-.35, 2.45, .81]} m="cyan" /></group>
    {[-1.3, .2].map(x => <group key={x} position={[x, 0, 1.6]}><Box a={[1.1, .05, .6]} p={[0, .74, 0]} m="wood" /><Many a={[.05, .72, .5]} at={[[-.5, .36, 0], [.5, .36, 0]]} m="grey" /><Box a={[.6, .4, .04]} p={[0, 1.05, -.1]} m="graphite" /><Box a={[.54, .34, .01]} p={[0, 1.05, -.075]} m="cyan" /></group>)}
    <Person p={[-1.3, .04, 2.3]} r={Math.PI} suit="orange" /><Person p={[1.5, .04, 1.4]} r={-2.5} suit="blue" /></Hall></Part>
}
const air = spline([[-7, .05, .03, .03], [-6.7, .06, .3, .3], [-6, .1, .62, .64], [-4.8, .15, .84, .88], [-3, .15, .88, .92], [2.6, .15, .88, .92], [4.4, .3, .68, .7], [6, .52, .36, .38], [6.8, .62, .12, .14]])
const AW: WingDef = { z: [.6, 6.4], le: [-2, 1.1], ch: [3.1, .95], tc: .11 }, AT: WingDef = { z: [.3, 2.4], le: [4.7, 5.9], ch: [1.5, .7], tc: .09, y: .55 }, AF: WingDef = { z: [0, 2.3], le: [4, 5.7], ch: [2.1, 1], tc: .09 }
function Mro() {
  return <Part id="mro-hangar" explode={[0, 0, 1.4]} label={[.2, 3.4, 4.6]} view={[-.08, .62, 1]} dist={18}><Hall x={.2} z={5} w={10.4} d={7.4} h={3.4}>
    <group position={[.2, 1.62, -.1]} scale={.62}><Skin f={air} id="air" x={[-7, 6.8]} t={.04} m="white" seg={34} /><Skin f={air} id="air" x={[-5.4, 5]} off={.006} t={.008} a={[1.5, 1.62]} m="enamel" seg={16} /><Skin f={air} id="air" x={[-5.4, 5]} off={.006} t={.008} a={[1.22, 1.36]} m="shell" seg={16} />
      <Many a={[.14, .19, .02]} at={range(22).map(i => [-4.3 + i * .36, .42, .865] as V3)} m="ink" /><Box a={[.3, .22, 1]} p={[-6.2, .38, 0]} r={[0, 0, .5]} m="ink" bevel={.05} /><Box a={[.45, .85, .02]} p={[-5, .1, .84]} m="grey" />
      {([1, -1] as const).map(k => <group key={k}><group position={[0, -.35, 0]}><Panel w={AW} s={[0, 1]} c={[0, .78]} m="white" side={k} /><Panel w={AW} s={[.05, .95]} c={[.795, 1]} m={k > 0 ? 'orange' : 'grey'} side={k} /></group><Panel w={AT} s={[0, 1]} c={[0, 1]} m="white" side={k} />
        {k < 0 && <group position={[-1.7, -.85, k * 2.6]}><Turn pts={[[.36, -.7], [.44, -.68], [.48, -.3], [.44, .4], [.32, .7], [.28, .7], [.38, .3], [.4, -.4]]} axis="x" m="white" /><Blades n={16} r={[.08, .38]} chord={.14} x={-.5} stagger={.7} m="steel" /></group>}<Box a={[1.3, .3, .1]} p={[-1, -.55, k * 2.6]} m="grey" bevel={.03} /></group>)}
      <group position={[0, .75, 0]} rotation={[-Math.PI / 2, 0, 0]}><Panel w={AF} s={[0, 1]} c={[0, .72]} m="white" /><Panel w={AF} s={[.04, .95]} c={[.73, 1]} m="enamel" /></group>
      {[[-5, 0], [.4, 1.2], [.4, -1.2]].map(([x, z]) => <group key={`${x}${z}`}><Cyl a={[.07, .07, 1.5]} p={[x, -1.4, z]} m="steel" seg={12} /><Cyl a={[.34, .34, .3]} axis="z" p={[x, -2.24, z]} m="rubber" /></group>)}</group>
    {/* 拆下送檢的引擎 */}
    <group position={[-2.3, .82, 2.4]}><Turn pts={tube(.34, .3, 1.1)} axis="x" m="alu" /><Blades n={20} r={[.08, .3]} chord={.12} x={-.44} stagger={.7} m="steel" /><Ball a={.09} s={[1.4, 1, 1]} p={[-.5, 0, 0]} m="turned" /><Turn pts={tube(.24, .18, .5)} axis="x" p={[.72, 0, 0]} m="copper" /><Box a={[1.4, .08, .8]} p={[.1, -.5, 0]} m="yellow" bevel={.02} /><Many a={[.08, .3, .7]} at={[[-.3, -.4, 0], [.4, -.4, 0]]} m="yellow" /><Many shape="cyl" a={[.09, .09, .1]} at={[[-.5, -.68, -.3], [.7, -.68, -.3], [-.5, -.68, .3], [.7, -.68, .3]]} m="rubber" /></group>
    <Stairs p={[-3.3, 0, 1.35]} h={1.5} w={.9} /><Stairs p={[3.5, 0, 1]} h={1.7} w={1.1} /><group position={[2, 0, 2.8]}><Box a={[.7, .8, .45]} p={[0, .48, 0]} m="blue" bevel={.03} /><Many a={[.62, .02, .02]} at={range(4).map(i => [0, .25 + i * .16, .23] as V3)} m="chrome" /></group>
    <Person p={[-1, .04, 2.7]} r={-2} suit="orange" /><Person p={[1.1, .04, 2.5]} r={2.8} suit="blue" /><Person p={[-3.3, 1.55, 1.3]} r={Math.PI} suit="orange" helmet="yellow" /></Hall></Part>
}
/** 船體：甲板以下的外板，艏部尖、舯部飽滿 */
const hull = (t0: number, t: number) => { const L = 4.7, mk = (d: number): Surf => (u, v) => { const X = -L + 2 * L * u, bow = Math.max(0, (-X - .8) / (L - .8)), st = Math.max(0, (X - 2.6) / (L - 2.6)), w = 1.02 * (1 - bow ** 2.1) * (1 - .18 * st) + .01, n = 3.4 - 1.9 * bow, a = (v - .5) * Math.PI, D = 1.36 * (1 - .32 * st) + bow * .32
  const y = -Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / n) * (D - d), z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / n) * Math.max(.004, w - d); return [X - bow ** 2 * (y + D) * .42, y + bow * .32 * (1 + y / D), z] }; return () => solid(mk(t0), mk(t0 + t), 44, 36, false) }
function Shipyard() {
  const X = 11.7, Z = 5.4
  return <Part id="shipyard" explode={[1.8, 0, 1.4]} label={[X - .2, 3.2, Z]} view={[.12, .48, 1]} dist={18.5}>
    <Frame a={[11.6, 1.7, 5]} th={.8} p={[X, -.85, Z]} m="concrete" /><Box a={[11.6, .12, 5]} p={[X, -1.72, Z]} m="slab" /><Box a={[11.6, .12, .02]} p={[X, -.06, Z + 2.51]} m="cut" /><Many a={[.4, .12, 3.2]} at={range(8).map(i => [X - 4 + i * 1.12, -1.6, Z] as V3)} m="wood" /><Many a={[9.9, .16, .3]} at={[[X, -.95, Z - 1.6], [X, -.95, Z + 1.6]]} m="slab" />
    {/* 船塢內的公務船 */}
    <group position={[X - .1, -.12, Z]}><Solid k="hullo" make={hull(0, .05)} m="blue" /><Solid k="hullb" make={hull(-.008, .006)} m="blue" />
      <Solid k="deck" make={() => solid((u, v) => { const q = -4.6 + 9.2 * u, bow = Math.max(0, (-q - .8) / 3.9), st = Math.max(0, (q - 2.6) / 2.1), w = 1 * (1 - bow ** 2.1) * (1 - .18 * st); return [q - bow ** 2 * 1.36 * .42, .02 + bow * .32, (v - .5) * 2 * w] }, (u, v) => { const q = -4.6 + 9.2 * u, bow = Math.max(0, (-q - .8) / 3.9), st = Math.max(0, (q - 2.6) / 2.1), w = 1 * (1 - bow ** 2.1) * (1 - .18 * st); return [q - bow ** 2 * 1.36 * .42, -.04 + bow * .32, (v - .5) * 2 * w] }, 40, 8, false)} m="enamel" />
      <Box a={[3.4, .62, 1.5]} p={[-.1, .34, 0]} m="white" bevel={.05} /><Box a={[2.2, .55, 1.36]} p={[-.55, .92, 0]} m="white" bevel={.05} /><Box a={[1.2, .5, 1.5]} p={[-.95, 1.42, 0]} m="white" bevel={.06} /><Box a={[1.22, .2, 1.52]} p={[-.95, 1.48, 0]} m="ink" bevel={.03} /><Many a={[.16, .16, .02]} at={range(8).map(i => [-1.4 + i * .36, .4, .755] as V3)} m="ink" /><Many a={[.16, .14, .02]} at={range(5).map(i => [-1.3 + i * .36, .95, .685] as V3)} m="ink" />
      <Box a={[.6, .8, .6]} p={[.95, 1.05, 0]} m="enamel" bevel={.08} /><Box a={[.62, .14, .62]} p={[.95, 1.28, 0]} m="graphite" /><Cyl a={[.05, .07, 1.3]} p={[-.75, 2.3, 0]} m="white" seg={14} /><Box a={[.06, .05, .9]} p={[-.75, 2.5, 0]} m="white" /><Spin speed={1.4} p={[-.75, 2.72, 0]}><Box a={[.08, .08, .7]} p={[.1, 0, 0]} m="grey" /></Spin><Ball a={.17} p={[-.4, 1.85, .45]} m="white" /><Ball a={.17} p={[-.4, 1.85, -.45]} m="white" />
      <Cyl a={[.13, .13, .7]} axis="x" p={[1.7, .3, .72]} m="orange" /><Pipe pts={[[2.7, 0, 0], [2.7, .9, 0], [3.8, 1.2, 0]]} d={.05} m="yellow" /><Many a={[.02, .3, .02]} at={range(16).flatMap(i => [-.93, .93].map(z => [-1.2 + i * .32, .16, z * (i > 12 ? .95 : 1)] as V3))} m="white" /><Many a={[4.9, .015, .015]} at={[[1.2, .3, -.93], [1.2, .3, .93]]} m="white" />
      <Cyl a={[.03, .03, 1]} axis="x" p={[4, -.95, 0]} m="steel" /><group position={[4.5, -.95, 0]}><Blades n={5} r={[.05, .32]} chord={.2} x={0} stagger={.8} th={.02} m="brass" /><Cyl a={[.07, .07, .16]} axis="x" m="brass" /></group><Box a={[.32, .8, .06]} p={[4.78, -.85, 0]} m="blue" bevel={.02} /></group>
    {/* 橋式門型起重機 */}
    {[-1, 1].map(s => <group key={s}>{[-.8, .8].map(k => <Strut key={k} from={[X + 2.6 + k * 1.1, .15, Z + s * 2.15]} to={[X + 2.6 + k * .45, 4.1, Z + s * 2.05]} d={.1} m="yellow" />)}<Box a={[2.4, .22, .3]} p={[X + 2.6, .14, Z + s * 2.15]} m="graphite" bevel={.03} /><Box a={[11.2, .03, .1]} p={[X, .02, Z + s * 2.15]} m="darksteel" /></group>)}<Box a={[.5, .5, 5.2]} p={[X + 2.35, 4.3, Z]} m="yellow" bevel={.04} /><Box a={[.5, .5, 5.2]} p={[X + 2.95, 4.3, Z]} m="yellow" bevel={.04} /><Box a={[1.1, .4, .8]} p={[X + 2.65, 4.72, Z + .3]} m="graphite" bevel={.04} /><Many a={[.025, 1.7, .025]} at={[[X + 2.5, 3.4, Z + .3], [X + 2.8, 3.4, Z + .3]]} m="graphite" />
    {/* 吊運中的船體分段：看得到肋骨 */}
    <group position={[X + 2.65, 2, Z + .3]}><Box a={[1.4, .06, 1.5]} p={[0, .5, 0]} m="orange" /><Many a={[.05, .8, 1.4]} at={[[-.65, .1, 0], [.65, .1, 0]]} m="orange" /><Box a={[1.4, .05, 1.4]} p={[0, -.28, 0]} m="orange" /><Many a={[.04, .16, 1.4]} at={range(4).map(i => [-.42 + i * .28, -.18, 0] as V3)} m="steel" /></group>
    <Person p={[X - 4.9, 0, Z + 2.1]} r={1.2} suit="orange" helmet="yellow" /><Person p={[X + .4, 0, Z + 2.15]} r={2.9} suit="blue" helmet="yellow" /></Part>
}
function RadarSite() {
  const X = 13.6, Z = -5.2
  return <Part id="radar-site" explode={[1.8, 0, -.8]} label={[X - 1.4, 5.2, Z]} view={[.2, .3, 1]} dist={14.5}>
    <Cyl a={[3.2, 3.6, .5]} seg={56} p={[X, .25, Z]} m="grass" />
    {/* 天線罩塔 */}
    <group position={[X - 1.4, .5, Z - .3]}>{[-1, 1].flatMap(a => [-1, 1].map(b => <Strut key={`${a}${b}`} from={[a * .85, 0, b * .85]} to={[a * .6, 2.6, b * .6]} d={.06} m="white" />))}{range(3).map(i => { const y = .5 + i * .85, r = .81 - i * .08; return <Frame key={i} a={[r * 2, .06, r * 2]} th={.07} p={[0, y, 0]} m="white" /> })}<Cyl a={[1.2, 1.2, .12]} p={[0, 2.68, 0]} m="grey" /><Ball a={1.25} p={[0, 3.7, 0]} m="white" />{[0, 1.05, 2.1].map(a => <Ring key={a} a={[1.253, .012]} r={[0, a, 0]} p={[0, 3.7, 0]} m="grey" />)}<Ring a={[1.18, .012]} r={[Math.PI / 2, 0, 0]} p={[0, 4.12, 0]} m="grey" /><Ring a={[1.18, .012]} r={[Math.PI / 2, 0, 0]} p={[0, 3.28, 0]} m="grey" /></group>
    {/* 旋轉的網狀反射面天線 */}
    <group position={[X + 1.6, .5, Z + .6]}><Cyl a={[.24, .38, 1.5]} p={[0, .75, 0]} m="enamel" /><Spin speed={.7} p={[0, 1.55, 0]}><Cyl a={[.3, .3, .2]} p={[0, .05, 0]} m="graphite" /><group position={[0, .75, 0]}><Solid k="dish" make={() => solid((u, v) => [(u - .5) * 2.6, (v - .5) * 1.25 * Math.sqrt(Math.max(.02, 1 - ((u - .5) * 1.7) ** 2)), -.42 + ((u - .5) * 2.6) ** 2 * .22 + ((v - .5) * 1.25) ** 2 * .3], (u, v) => [(u - .5) * 2.6, (v - .5) * 1.25 * Math.sqrt(Math.max(.02, 1 - ((u - .5) * 1.7) ** 2)), -.45 + ((u - .5) * 2.6) ** 2 * .22 + ((v - .5) * 1.25) ** 2 * .3], 24, 10, false)} m="orange" /><Many a={[.03, 1.1, .05]} at={range(5).map(i => [-.8 + i * .4, 0, -.5 + (-.8 + i * .4) ** 2 * .22] as V3)} m="grey" /><Strut from={[0, -.6, -.4]} to={[0, -.12, .62]} d={.03} m="grey" /><Box a={[.2, .16, .2]} p={[0, -.05, .66]} m="graphite" bevel={.03} /></group></Spin></group>
    <Box a={[1.5, 1, 1.1]} p={[X + .7, 1, Z + 2.1]} m="white" bevel={.04} /><Box a={[.4, .75, .03]} p={[X + .4, .9, Z + 2.66]} m="enamel" /><Box a={[.5, .3, .03]} p={[X + 1.05, 1.15, Z + 2.66]} m="ink" /><Person p={[X - .5, .5, Z + 2.3]} r={-.6} suit="blue" /></Part>
}
/** 背景車輛：選取零件時一起淡出 */
const Fade = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useStage(s => s.part != null || s.lit.length > 0) ? 'dim' : 'normal'}>{children}</Ctx.Provider>
function Site() {
  const road: V3[] = [[-16.2, .1, .3], [7.6, .1, .3], [7.6, .1, -.5], [-16.2, .1, -.5], [-16.2, .1, .3]]
  return <group raycast={() => null}>
    <Slab a={[23.2, 1.8, 19.4]} p={[-5.6, -.9, 0]} m="concrete" /><Box a={[23.2, .14, .02]} p={[-5.6, -.07, 9.71]} m="cut" /><Slab a={[11.8, 1.8, 12.6]} p={[11.9, -.9, -3.4]} m="concrete" /><Box a={[11.8, 1.45, 1.8]} p={[11.9, -1.07, 8.81]} m="water" /><Box a={[35.4, .1, 20]} p={[.3, -1.85, 0]} m="slab" />
    <Box a={[23, .012, 1.9]} p={[-5.6, .008, -.1]} m="slab" /><Many a={[.6, .006, .08]} at={range(18).map(i => [-16 + i * 1.25, .018, -.1] as V3)} m="white" />
    <Fade>{range(2).map(i => <Mover key={i} path={road} speed={1.1} offset={i * .5}><Box a={[.62, .5, 1.3]} p={[0, .4, 0]} m={i ? 'yellow' : 'teal'} bevel={.06} /><Box a={[.56, .32, .5]} p={[0, .74, .25]} m="ink" bevel={.05} /></Mover>)}</Fade>
  </group>
}
const Scene = () => <group><Site /><Machining /><Composite /><Assembly /><EngineTest /><Training /><Mro /><Shipyard /><RadarSite /></group>
const def: SceneDef = { Scene, pos: [-7.8, 21, 36], target: [1.1, .3, .4], radius: 25, aspect: 1.75, ground: -1.95 }
export default def
