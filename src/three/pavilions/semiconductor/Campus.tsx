import { Ball, Box, Cyl, Many, Mover, Part, Person, Pipe, Ring, Shell, Slab, Spin, Tool, type V3 } from '../../kit'
import type { SceneDef } from '../../Stage'

/* 晶圓廠剖面（概念示意）。下：廠務層；中：無塵室；上：天車軌道。右側為封裝與測試 */
const F = 4.2 // 無塵室地板高度
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const RAIL: V3[] = [[-13.6, F + 4.4, 3.4], [9.6, F + 4.4, 3.4], [9.6, F + 4.4, -3.4], [-13.6, F + 4.4, -3.4], [-13.6, F + 4.4, 3.4]]
const Foup = ({ p = [0, 0, 0] as V3 }) => <group position={p}><Box a={[.62, .52, .56]} m="orange" bevel={.05} /><Box a={[.3, .06, .3]} p={[0, .29, 0]} m="graphite" /></group>
/** 裝載埠：機台前方放晶圓盒的平台 */
const Ports = ({ p, n = 2 }: { p: V3; n?: number }) => <group position={p}>{range(n).map(i => <group key={i} position={[(i - (n - 1) / 2) * .85, 0, 0]}><Box a={[.72, .9, .55]} p={[0, .45, 0]} m="grey" bevel={.03} /><Foup p={[0, 1.18, 0]} /></group>)}</group>
/** 叢集式機台：中央傳送腔接多個反應腔 */
function Cluster({ p, c, dome = false }: { p: V3; c: 'blue' | 'teal' | 'green' | 'copper'; dome?: boolean }) {
  return <group position={p}><Cyl a={[.72, .78, 1.05]} seg={6} p={[0, .62, 0]} m="steel" /><Cyl a={[.6, .6, .1]} seg={6} p={[0, 1.2, 0]} m="glass" />
    {[30, 90, 150, 210, 330].map(d => { const t = d * Math.PI / 180, x = Math.cos(t) * 1.25, z = -Math.sin(t) * 1.25; return <group key={d} position={[x, 0, z]}>
      <Cyl a={[.44, .47, 1]} p={[0, .75, 0]} m="white" /><Cyl a={[.46, .46, .07]} p={[0, .95, 0]} m={c} />{dome ? <Ball a={.36} p={[0, 1.27, 0]} m="alu" /> : <><Cyl a={[.3, .34, .34]} p={[0, 1.42, 0]} m="darksteel" /><Cyl a={[.06, .06, .5]} p={[.12, 1.8, 0]} m="copper" /></>}</group> })}
    <Box a={[2, 1.5, .8]} p={[0, .8, 1.35]} m="white" bevel={.05} /><Box a={[1.85, .05, .02]} p={[0, .75, 1.76]} m={c} /></group>
}
function Bay({ x, w = 4.3, m }: { x: number; w?: number; m: 'yellow' | 'blue' | 'teal' | 'green' | 'copper' }) { // 地面色帶標示區域
  return <><Box a={[w, .02, .16]} p={[x, F + .03, 4.55]} m={m} shadow={false} /><Box a={[w, .02, .16]} p={[x, F + .03, -4.55]} m={m} shadow={false} /></>
}
function Subfab() {
  return <Part id="subfab" explode={[0, -2.2, 1.5]} label={[-6, 1.9, 5.4]} view={[-.1, .28, 1]}>
    <Slab a={[25.4, .3, 11.4]} p={[-2, -.15, 0]} m="slab" />
    <Many a={[.42, 3.7, .42]} at={range(12).map(i => [-13 + (i % 6) * 4.4, 1.85, i < 6 ? -4.9 : 4.9] as V3)} m="concrete" shadow />
    {range(5).map(i => <group key={i} position={[-11.8 + i * 2.1, 0, 2.6]}><Box a={[1.3, .95, 1.1]} p={[0, .55, 0]} m={i % 2 ? 'blue' : 'teal'} bevel={.06} /><Cyl a={[.22, .22, .8]} axis="x" p={[0, 1.2, 0]} m="steel" /><Pipe pts={[[0, 1.3, 0], [0, 2.6, 0], [0, 2.6, -1.6], [0, F - .2, -1.6]]} d={.1} m="alu" /></group>)}
    {range(3).map(i => <group key={i} position={[0 + i * 2.5, 0, 2.4]}><Cyl a={[.85, .85, 2.3]} p={[0, 1.35, 0]} m="white" /><Ball a={.85} p={[0, 2.35, 0]} s={[1, .35, 1]} m="white" /><Ring a={[.86, .04]} r={[Math.PI / 2, 0, 0]} p={[0, 1.7, 0]} m="blue" /></group>)}
    {range(3).map(i => <Box key={i} a={[1.9, 1.9, .7]} p={[-10.8 + i * 2.6, 1, -3.4]} m="grey" bevel={.04} />)}
    {([['blue', 3.2, 3.9], ['green', 2.95, 3.5], ['yellow', 3.2, 3.1], ['red', 2.95, 4.3]] as const).map(([m, y, z]) => <Pipe key={m} pts={[[-14.2, y, z], [9, y, z], [9, 1, z]]} d={.11} m={m === 'red' ? 'orange' : m} />)}
    <Box a={[22, .9, 1.1]} p={[-2.5, 3.05, -1.2]} m="alu" /><Many a={[.05, .96, 1.16]} at={range(10).map(i => [-12.5 + i * 2.2, 3.05, -1.2] as V3)} m="darksteel" />
    <Person p={[-1.7, 0, 4.1]} r={.6} suit="blue" helmet="yellow" /><Person p={[8.6, 0, 1.6]} r={-1} suit="blue" helmet="yellow" />
  </Part>
}
function Shellwork() { // 樓板、後牆與樑，不可點
  return <group raycast={() => null}>
    <Slab a={[25.4, .34, 11.4]} p={[-2, F - .17, 0]} grid={.6} /><Box a={[25.4, .34, .02]} p={[-2, F - .17, 5.72]} m="cut" />
    <Box a={[25.4, 5.6, .16]} p={[-2, F + 2.8, -5.7]} m="shell" /><Box a={[.16, 5.6, 11.4]} p={[-14.7, F + 2.8, 0]} m="shell" />
    <Box a={[25.4, .16, .02]} p={[-2, F + 5.6, -5.61]} m="cut" /><Box a={[.02, 5.6, .16]} p={[-14.7, F + 2.8, 5.72]} m="cut" />
    <Many a={[.16, .26, 11.2]} at={range(7).map(i => [-14 + i * 4, F + 5.45, 0] as V3)} m="grey" shadow />
    <Many a={[3.3, .06, .9]} at={range(18).map(i => [-12 + (i % 6) * 4, F + 5.5, -3.9 + Math.floor(i / 6) * 2] as V3)} m="glass" />
  </group>
}
function Amhs() {
  return <Part id="amhs" explode={[0, 2.6, 0]} label={[-4, F + 4.9, 3.4]} view={[-.5, .5, 1]} dist={13}>
    {[3.4, -3.4].map(z => <Many key={z} a={[23.4, .12, .1]} at={[[-2, F + 4.5, z - .16], [-2, F + 4.5, z + .16]]} m="darksteel" shadow />)}
    {[-13.6, 9.6].map(x => <Many key={x} a={[.1, .12, 6.9]} at={[[x - .16, F + 4.5, 0], [x + .16, F + 4.5, 0]]} m="darksteel" />)}
    <Many a={[.05, .95, .05]} at={range(24).map(i => [-13 + (i % 12) * 2, F + 5, i < 12 ? 3.4 : -3.4] as V3)} m="grey" />
    {range(6).map(i => <Mover key={i} path={RAIL} speed={2.1} offset={i / 6}><Box a={[.56, .3, .9]} p={[0, -.12, 0]} m="white" bevel={.05} /><Box a={[.58, .05, .5]} p={[0, -.2, 0]} m="cyan" shadow={false} /><Many a={[.03, .4, .03]} at={[[-.2, -.45, 0], [.2, -.45, 0]]} m="graphite" /><Foup p={[0, -.86, 0]} /></Mover>)}
  </Part>
}
function Litho() {
  return <Part id="bay-litho" explode={[-1.2, 0, 0]} label={[-11.8, F + 3.2, 0]} view={[-.1, .5, 1]}>
    <Bay x={-11.9} w={4.6} m="yellow" />
    <Shell a={[4.7, 3.5, 7.4]} p={[-11.9, F + 1.76, -.1]} open={['z+', 'y+']} m="amberglass" th={.05} />
    <Box a={[3.6, 2.4, 2.5]} p={[-11.9, F + 1.25, -1.9]} m="white" bevel={.08} /><Box a={[1.5, .6, 1.6]} p={[-11.3, F + 2.72, -1.9]} m="shell" bevel={.05} /><Box a={[3.5, .1, .02]} p={[-11.9, F + 1, -.63]} m="blue" />
    <Box a={[1.2, .8, .03]} p={[-12.6, F + 1.8, -.63]} m="graphite" /><Box a={[3.4, 1.7, 1.4]} p={[-11.9, F + .88, 1.1]} m="white" bevel={.05} />
    <Many a={[.5, .5, .03]} at={range(5).map(i => [-13.2 + i * .65, F + 1.1, 1.82] as V3)} m="amberglass" /><Ports p={[-11.9, F, 2.4]} n={3} /><Person p={[-13.6, F, 3]} r={2.4} />
  </Part>
}
function Etch() {
  return <Part id="bay-etch" explode={[-.6, 0, 1.6]} label={[-7.2, F + 2.5, 1.6]} view={[0, .7, 1]}><Bay x={-7.2} m="copper" />
    <Cluster p={[-7.2, F, .9]} c="copper" /><Cluster p={[-7.2, F, -3]} c="copper" /><Ports p={[-7.2, F, 3]} /><Person p={[-5.6, F, 3.2]} r={-2.4} /></Part>
}
function Depo() {
  return <Part id="bay-depo" explode={[0, 0, -1.8]} label={[-2.6, F + 2.7, -1.2]} view={[0, .7, 1]}><Bay x={-2.7} m="teal" />
    <Cluster p={[-2.7, F, .9]} c="teal" dome /><Cluster p={[-2.7, F, -3]} c="teal" dome /><Ports p={[-2.7, F, 3]} /></Part>
}
function Cmp() {
  return <Part id="bay-cmp" explode={[.6, 0, 1.6]} label={[1.8, F + 2.4, 1]} view={[.05, .75, 1]}><Bay x={1.8} m="blue" />
    <Shell a={[3.6, 1.9, 3.2]} p={[1.8, F + .98, .3]} open={['y+', 'z+']} m="white" th={.07} />
    {[[1.0, -.4], [2.6, -.4], [1.8, 1]].map(([x, z], i) => <group key={i} position={[x, F + .7, z]}><Cyl a={[.62, .66, .5]} p={[0, -.25, 0]} m="darksteel" /><Spin speed={1.6}><Cyl a={[.6, .6, .05]} p={[0, .03, 0]} m="rubber" /><Box a={[.5, .055, .03]} p={[.3, .03, 0]} m="grey" /></Spin><Spin speed={-2.2} p={[.22, 0, 0]}><Cyl a={[.26, .26, .16]} p={[0, .15, 0]} m="chrome" /></Spin><Cyl a={[.07, .07, .7]} p={[.22, .55, 0]} m="alu" /></group>)}
    <Box a={[3.4, .08, .3]} p={[1.8, F + 1.55, .3]} m="grey" /><Tool a={[2.9, 1.7, 1.6]} p={[1.8, F, -3.2]} accent="blue" /><Ports p={[1.8, F, 3]} /></Part>
}
function Metro() {
  return <Part id="bay-metro" explode={[1.2, 0, 0]} label={[6.6, F + 2.6, .4]} view={[.2, .55, 1]}><Bay x={6.6} m="green" />
    <Tool a={[1.7, 1.9, 1.8]} p={[5.6, F, .7]} accent="green" /><Tool a={[1.7, 1.9, 1.8]} p={[7.7, F, .7]} accent="green" /><Tool a={[3.4, 1.6, 1.5]} p={[6.6, F, -3.2]} accent="green" />
    <Cyl a={[.24, .3, 1]} p={[7.6, F + 2.45, .7]} m="alu" /><Ring a={[.3, .05]} r={[Math.PI / 2, 0, 0]} p={[7.6, F + 2.2, .7]} m="copper" /><Ports p={[6.6, F, 2.7]} /><Person p={[8.9, F, 2.7]} r={-2} /></Part>
}
function Packaging() {
  const belt: V3[] = [[11.6, 1.02, 1.6], [17.2, 1.02, 1.6]]
  return <Part id="packaging-line" explode={[2.4, 0, 1.8]} label={[14.4, 2.9, 1.4]} view={[.15, .55, 1]}>
    <Slab a={[7.4, .3, 5.6]} p={[14.7, -.15, 2.7]} grid={.6} />
    <Tool a={[1.7, 1.9, 1.5]} p={[12.2, 0, .5]} accent="orange" /><Tool a={[1.7, 1.6, 1.5]} p={[14.4, 0, .5]} accent="orange" /><Tool a={[1.7, 2.1, 1.5]} p={[16.6, 0, .5]} accent="orange" />
    <Box a={[6.4, .16, .62]} p={[14.4, .9, 1.65]} m="graphite" /><Many a={[.08, .85, .5]} at={range(6).map(i => [11.7 + i * 1.1, .42, 1.65] as V3)} m="grey" />
    {range(5).map(i => <Mover key={i} path={belt} speed={.45} offset={i / 5} face={false}><Box a={[.46, .04, .46]} m="pcb" /><Box a={[.32, .04, .3]} p={[0, .04, 0]} m="chrome" /><Box a={[.13, .05, .16]} p={[0, .085, 0]} m="ink" /><Many a={[.06, .07, .07]} at={[[-.115, .09, -.08], [-.115, .09, .08], [.115, .09, -.08], [.115, .09, .08]]} m="gold" /></Mover>)}
    <group position={[14.4, 0, 4.1]}>{/* 放大的先進封裝疊層：載板、中介層、邏輯晶粒、記憶體堆疊 */}
      <Box a={[2.7, .5, 1.9]} p={[0, .25, 0]} m="white" bevel={.04} /><Box a={[2.4, .12, 1.6]} p={[0, .58, 0]} m="pcb" /><Many a={[.07, .07, .07]} at={range(66).map(i => [-1 + (i % 11) * .2, .67, -.5 + Math.floor(i / 11) * .2] as V3)} m="copper" />
      <Box a={[2.05, .07, 1.25]} p={[0, .74, 0]} m="steel" /><Box a={[.78, .16, .9]} p={[0, .87, 0]} m="ink" />
      {[-.72, .72].map(x => [-.28, .28].map(z => <Many key={x + '/' + z} a={[.38, .035, .42]} at={range(6).map(i => [x, .81 + i * .045, z] as V3)} m="gold" />))}</group>
    <Person p={[17.7, 0, 3.4]} r={-1.8} suit="white" /></Part>
}
function FinalTest() {
  return <Part id="final-test" explode={[2.4, 0, -1.8]} label={[14.6, 3.2, -3.2]} view={[.35, .6, 1]}>
    <Slab a={[7.4, .3, 5]} p={[14.7, -.15, -2.9]} grid={.6} />
    {range(3).map(i => <group key={i} position={[12.5 + i * 2.2, 0, -3.2]}><Box a={[1.6, 1.15, 1.7]} p={[0, .6, 0]} m="grey" bevel={.05} /><Box a={[1.15, .62, 1.15]} p={[0, 1.68, 0]} m="white" bevel={.06} /><Many a={[.03, .4, .9]} at={range(8).map(k => [-.42 + k * .12, 2.05, 0] as V3)} m="green" /><Pipe pts={[[.5, 1.9, -.4], [.5, 2.5, -.4], [.5, 2.5, -1.6], [.5, .3, -1.6]]} d={.07} m="graphite" /><Box a={[1.4, .04, .02]} p={[0, .8, .86]} m="blue" /></group>)}
    <Person p={[11.7, 0, -1.4]} r={2.4} suit="white" /></Part>
}
const Scene = () => <group><Box a={[36, .1, 16]} p={[1.6, -.4, 0]} m="concrete" /><Shellwork /><Subfab /><Litho /><Etch /><Depo /><Cmp /><Metro /><Amhs /><Packaging /><FinalTest /></group>
const def: SceneDef = { Scene, pos: [13, 21, 36], target: [1.2, 4, 0], radius: 24 }
export default def
