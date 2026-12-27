import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Box, Ctx, Cyl, Many, Mesh, Part, Pipe, Ring, Slab, Spin, geo, reduced, type MatName, type V3 } from '../../kit'
import { Aim, Bolts, Cabinet, Cut, Flange, Frame, Plate, Turn, Vessel, Whole, disc, tube } from '../../kit/solid'
import type { PartState } from '../../kit/materials'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Arc, Dimples, Liquid, Screen, Swarm, range, rnd, trend } from './shared'

/* 一次性攪拌式生物反應器剖面（概念示意，非原廠圖）。中：支撐桶、袋體與攪拌；左：氣體控制與補料收穫；右：控制台；上：馬達與排氣。
   簡化：膜厚放大、氣泡與細胞放大並減少數量、管線只畫主要幾條。 */
const R = 1.3, LEVEL = 4.2                 // 桶內半徑、液面高度
const HALF = Math.PI / 2
const pol = (r: number, deg: number, y: number): V3 => [Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r]

function SupportVessel() {
  const legs = [45, 135, 225, 315]
  return <Part id="support-vessel" explode={[0, 0, -3.1]} label={[-1.5, 3.9, .3]} view={[.45, .22, 1]} dist={10.4}>
    <Cut at={[0, 0, .2]}>
      <Turn pts={tube(R + .05, R, 3.3)} p={[0, 3.2, 0]} m="steel" seg={96} /><Turn pts={tube(R + .24, R + .2, 3.02)} p={[0, 3.2, 0]} m="steel" seg={96} />
      {[1.7, 4.7].map(y => <Turn key={y} pts={tube(R + .24, R, .06)} p={[0, y, 0]} m="steel" seg={96} />)}
      {/* 夾套內的水道：一圈圈隔板把水導成螺旋流動 */}
      <Turn pts={tube(R + .36, R, .1)} p={[0, 4.88, 0]} m="steel" seg={96} /><Bolts n={32} R={R + .28} size={.028} h={.035} p={[0, 4.93, 0]} />
      {[2.25, 4.15].map(y => <Turn key={y} pts={tube(R + .29, R + .23, .12)} p={[0, y, 0]} m="enamel" seg={96} />)}
      <Dimples id="jacket" R={R + .245} y0={2.45} y1={3.95} rows={8} n={44} m="steel" keep={a => { const d = a * 180 / Math.PI; return d < 52 || d > 128 }} />
      <Turn pts={[[.16, 1.46], [R + .24, 1.46], [R + .24, 1.56], [.16, 1.56]]} m="steel" seg={96} />
      {/* 合上時的正面：裝袋門、觀察窗、鉸鏈、把手 */}
      <Arc ri={R + .24} ro={R + .3} h={2.0} from={.96} to={2.18} p={[0, 3.2, 0]} m="white" /><Arc ri={R + .3} ro={R + .325} h={1.5} from={1.42} to={1.72} p={[0, 3.2, 0]} m="chrome" /><Arc ri={R + .32} ro={R + .335} h={1.36} from={1.46} to={1.68} p={[0, 3.2, 0]} m="ink" />
      {[2.5, 3.9].map(y => <group key={y}><Cyl a={[.05, .05, .24]} p={pol(R + .3, 128, y)} m="darksteel" /><Box a={[.09, .2, .09]} p={pol(R + .33, 57, y)} r={[0, -57 * Math.PI / 180, 0]} m="chrome" bevel={.02} /></group>)}
      <Box a={[.05, .5, .07]} p={pol(R + .37, 66, 3.2)} r={[0, HALF - 66 * Math.PI / 180, 0]} m="chrome" bevel={.02} />
    </Cut>
    {range(10).map(i => <Arc key={i} ri={R + .06} ro={R + .19} h={.12} from={Math.PI - .125} to={Math.PI * 2 + .125} p={[0, 1.93 + i * .283, 0]} m="blue" />)}
    {/* 立柱：撐住上方的馬達吊臂 */}
    <Box a={[.3, 5.75, .26]} p={[0, 3.02, -1.86]} m="white" bevel={.03} /><Box a={[.5, .06, .5]} p={[0, .12, -1.86]} m="steel" bevel={.012} /><Bolts n={4} R={.29} size={.025} p={[0, .15, -1.86]} />
    {/* 腳架：四支腳各壓一個荷重元，用重量推算桶內液量 */}
    {legs.map(d => { const [x, , z] = pol(R + .08, d, 0); return <group key={d} position={[x, 0, z]}><Cyl a={[.085, .085, 1.1]} p={[0, .92, 0]} m="steel" /><Box a={[.3, .05, .3]} p={[0, 1.44, 0]} m="steel" bevel={.012} /><Turn pts={disc(.14, .06)} p={[0, .38, 0]} m="steel" seg={28} /><Box a={[.22, .16, .22]} p={[0, .27, 0]} m="brass" bevel={.025} /><Cyl a={[.05, .05, .1]} p={[0, .15, 0]} m="chrome" /><Turn pts={disc(.16, .06)} p={[0, .06, 0]} m="rubber" seg={28} /></group> })}
    {[[0, 1], [1, 2], [2, 3], [3, 0]].map(([a, b]) => { const A = pol(R + .08, legs[a], .62), B = pol(R + .08, legs[b], .62), v = a % 2 === 0; return <Box key={a} a={v ? [Math.abs(A[0] - B[0]), .09, .07] : [.07, .09, Math.abs(A[2] - B[2])]} p={[(A[0] + B[0]) / 2, .62, (A[2] + B[2]) / 2]} m="steel" bevel={.012} /> })}
    <Plate lines={['TEMPERATURE JACKET', 'LOAD CELL ×4']} a={[.86, .2]} p={[0, .74, 1.02]} />
    {/* 溫控機：把水加熱或冷卻後送進夾套 */}
    <Cabinet a={[1.15, 1.35, .8]} p={[1.05, 0, -2.45]} m="enamel" /><Box a={[.4, .18, .02]} p={[1.05, 1.12, -2.035]} m="ink" />
    <Pipe pts={[[.85, 1.35, -2.45], [.85, 1.95, -2.45], [.85, 1.95, -1.25]]} d={.055} bend={.16} m="blue" /><Pipe pts={[[1.25, 1.35, -2.45], [1.25, 4.45, -2.45], [.75, 4.45, -2.45], [.75, 4.45, -1.3]]} d={.055} bend={.16} m="orange" />
    {([[.85, 1.95], [.75, 4.45]] as const).map(([x, y]) => <Flange key={y} r={.13} h={.05} n={8} axis="z" p={[x, y, y > 3 ? -1.42 : -1.38]} />)}
  </Part>
}

function Bag() {
  const cut = useStage(s => s.cut)
  const film: [number, number][] = [[0, 1.58], [1.2, 1.58], [1.27, 1.65], [1.27, 4.8], [1.2, 5.02], [.95, 5.18], [.5, 5.27], [.24, 5.29], [.24, 5.25], [.49, 5.23], [.93, 5.14], [1.17, 4.99], [1.23, 4.79], [1.23, 1.67], [1.18, 1.62], [0, 1.62]]
  const ports: [number, number, MatName][] = [[195, .82, 'blue'], [222, .86, 'yellow'], [250, .82, 'white'], [282, .84, 'green'], [310, .8, 'orange'], [340, .84, 'white']]
  return <Part id="single-use-bag" explode={[0, 1.25, 0]} label={[.88, 4.75, .2]} view={[.35, .24, 1]} dist={9}>
    <Cut at={[0, 0, .16]}><Turn pts={film} m="glass" seg={96} shadow={false} />{[1.66, 4.86].map(y => <Turn key={y} pts={tube(1.285, 1.265, .035)} p={[0, y, 0]} m="white" seg={96} />)}
      <Turn pts={[[.2, 5.24], [.56, 5.24], [.56, 5.29], [.2, 5.31]]} m="white" seg={64} /></Cut>
    <Liquid R={1.225} h={LEVEL - 1.63} front={cut ? .15 : null} p={[0, (LEVEL + 1.63) / 2, 0]} />
    <Swarm n={150} size={.017} m="skin" place={(i, t, o) => { // 細胞隨攪拌做上下環流
      const a = rnd(i) * 6.283 + t * .35, s = (rnd(i, 2) + t * (.045 + rnd(i, 3) * .03)) % 1, w = s * 6.283, k = .3 + rnd(i, 4) * .7
      o.set(Math.cos(a) * (.62 + Math.cos(w) * .5 * k), 2.92 + Math.sin(w) * 1.15 * k, Math.sin(a) * (.62 + Math.cos(w) * .5 * k)); if (cut && o.z > .12) o.z = -o.z; return 1 }} />
    {/* 頂部管嘴：補料、進氣、排氣、取樣，各有管夾 */}
    {ports.map(([d, r, m]) => <group key={d} position={pol(r, d, 5.2)}><Turn pts={disc(.12, .035)} m="white" seg={28} /><Turn pts={[[.035, 0], [.06, 0], [.06, .2], [.045, .26], [.035, .26]]} m="white" seg={24} /><Box a={[.17, .06, .1]} p={[0, .33, 0]} m={m} bevel={.018} /><Cyl a={[.032, .032, .3]} p={[0, .34, 0]} m="glass" shadow={false} /></group>)}
    <Turn pts={[[.05, 1.3], [.09, 1.3], [.09, 1.56], [.2, 1.58], [.2, 1.62], [.05, 1.62]]} p={[0, 0, 0]} m="white" seg={32} />
  </Part>
}
/** 斜葉槳片：外緣圓角的厚板，沿半徑方向往外，傾角 45° */
function Blade({ a }: { a: number }) {
  const g = geo('blade', () => {
    const s = new THREE.Shape(); s.moveTo(.06, -.1); s.lineTo(.34, -.2); s.quadraticCurveTo(.54, -.2, .54, 0); s.quadraticCurveTo(.54, .2, .34, .2); s.lineTo(.06, .1); s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .01, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -.015).rotateX(.82)
  })
  return <group rotation={[0, a, 0]}><Mesh g={g} m="enamelDark" /></group>
}
function Impeller() {
  return <Part id="impeller" explode={[2.75, .5, 2.2]} label={[.42, 3.35, .25]} view={[.4, .3, 1]} dist={7}>
    <Spin speed={1.5}>
      <Turn pts={disc(.055, 3.42)} p={[0, 3.52, 0]} m="steel" seg={36} />
      {[2.35, 3.4].map((y, k) => <group key={y} position={[0, y, 0]} rotation={[0, k * 1.05, 0]}><Turn pts={[[.05, -.19], [.12, -.19], [.15, -.12], [.15, .12], [.12, .19], [.05, .19]]} m="enamel" seg={40} />{range(3).map(i => <Blade key={i} a={i * 2.0944} />)}
        <Bolts n={4} R={.1} size={.014} h={.016} p={[0, .19, 0]} m="chrome" /></group>)}
      {[2.9, 4.4].map(y => <Turn key={y} pts={disc(.08, .1)} p={[0, y, 0]} m="steel" seg={32} />)}
    </Spin>
    <Turn pts={[[.06, 1.64], [.2, 1.64], [.2, 1.68], [.1, 1.72], [.1, 1.9], [.06, 1.9]]} m="white" seg={40} />
  </Part>
}
function Drive() {
  const mags = (r: number, n: number, k: number): V3[] => range(n).filter(i => i % 2 === k).map(i => pol(r, i / n * 360, 0))
  const Ringy = ({ r, n, a, y }: { r: number; n: number; a: V3; y: number }) => <>{[0, 1].map(k => mags(r, n, k).map((q, i) => <Box key={k + '/' + i} a={a} p={[q[0], y, q[2]]} r={[0, -Math.atan2(q[2], q[0]), 0]} m={k ? 'blue' : 'orange'} bevel={.008} />))}</>
  return <Part id="drive" explode={[0, 2, .2]} label={[-.36, 6.6, .2]} view={[.55, .3, 1]} dist={4.8}>
    <Cut at={[0, 0, .02]}>
      {/* 磁力耦合：外圈磁鐵隔著袋頂的塑膠罩，帶動裡面的內圈磁鐵，軸不必穿過袋子 */}
      <Turn pts={[[.19, 5.3], [.23, 5.3], [.23, 5.78], [0, 5.82], [0, 5.77], [.19, 5.74]]} m="white" seg={56} />
      <Turn pts={tube(.5, .44, .66)} p={[0, 5.66, 0]} m="alu" seg={64} /><Turn pts={tube(.6, .44, .06)} p={[0, 5.36, 0]} m="steel" seg={64} /><Bolts n={12} R={.545} size={.02} h={.025} p={[0, 5.39, 0]} /><Turn pts={[[.09, 5.98], [.6, 5.98], [.6, 6.06], [.09, 6.06]]} m="steel" seg={64} /><Bolts n={12} R={.545} size={.02} h={.025} p={[0, 6.06, 0]} />
      <Spin speed={1.5}><Turn pts={[[.33, 5.42], [.41, 5.42], [.41, 5.94], [0, 5.94], [0, 5.87], [.33, 5.87]]} m="darksteel" seg={56} /><Whole><Ringy r={.295} n={12} a={[.06, .34, .1]} y={5.61} /></Whole><Whole><Turn pts={disc(.12, .36)} p={[0, 5.56, 0]} m="steel" seg={40} /><Ringy r={.145} n={8} a={[.05, .32, .07]} y={5.56} />
        <Turn pts={disc(.06, 1.24)} p={[0, 6.5, 0]} m="steel" seg={32} /><Turn pts={disc(.17, .6)} p={[0, 6.58, 0]} m="darksteel" seg={48} /></Whole></Spin>
      {/* 馬達：定子鐵心、銅繞組、散熱鰭、後蓋 */}
      <Turn pts={tube(.42, .37, 1.02)} p={[0, 6.57, 0]} m="enamel" seg={64} /><Turn pts={tube(.37, .19, .52)} p={[0, 6.58, 0]} m="alu" seg={48} />{[6.24, 6.92].map(y => <Turn key={y} pts={[[.21, -.07], [.33, -.07], [.35, 0], [.33, .07], [.21, .07], [.19, 0]]} p={[0, y, 0]} m="copper" seg={48} />)}
      {range(28).map(i => <Box key={i} a={[.07, .84, .016]} p={pol(.45, i / 28 * 360, 6.57)} r={[0, -i / 28 * Math.PI * 2, 0]} m="enamel" />)}
      <Turn pts={[[0, 7.08], [.44, 7.08], [.44, 7.18], [.38, 7.3], [0, 7.3]]} m="graphite" seg={56} />{[.1, .18, .26, .34].map(r => <Ring key={r} a={[r, .01]} r={[HALF, 0, 0]} p={[0, 7.3, 0]} m="grey" />)}
    </Cut>
    <Box a={[.2, .26, .24]} p={[.52, 6.72, 0]} m="white" bevel={.02} /><Cyl a={[.035, .035, .1]} p={[.56, 6.56, 0]} m="graphite" />
    {/* 吊臂與立柱 */}
    <Box a={[.34, .2, 1.4]} p={[0, 6.14, -1.0]} m="white" bevel={.03} />
    <Box a={[.36, .34, .34]} p={[0, 6.14, -1.86]} m="enamel" bevel={.03} />
  </Part>
}
function Sparger() {
  const cut = useStage(s => s.cut)
  return <Part id="sparger" explode={[-.5, -.75, 2.6]} label={[-.62, 1.98, .3]} view={[.35, .55, 1]} dist={4.2}>
    <Ring a={[.6, .045]} seg={72} r={[HALF, 0, 0]} p={[0, 1.84, 0]} m="chrome" /><Many shape="cyl" a={[.011, .011, .012]} at={useMemo(() => range(36).map(i => pol(.6, i * 10, 1.886)), [])} m="ink" />
    {[60, 180, 300].map(d => <group key={d}><Cyl a={[.02, .02, .2]} p={pol(.6, d, 1.73)} m="steel" /></group>)}
    {/* 微孔燒結頭：做出更細的氣泡 */}
    {[20, 140, 260].map(d => <group key={d} position={pol(.95, d, 1.63)}><Turn pts={disc(.15, .05)} m="steel" seg={36} /><Turn pts={disc(.125, .03)} p={[0, .035, 0]} m="brass" seg={36} /></group>)}
    {[20, 140, 260].map(d => <Pipe key={d} pts={[pol(.95, d, 1.66), pol(.72, d, 1.68), pol(.24, d, 1.66)]} d={.018} bend={.05} m="steel" />)}
    <Swarm n={170} size={.026} m="shell" box={[[-.95, 1.5, -.95], [.95, 2.7, .95]]} place={(i, t, o) => { // 氣泡：環形管的較大，微孔頭的較小；升到液面消失
      const fine = i % 3 === 0, s = (rnd(i) + t * (fine ? .1 : .17)) % 1, a0 = fine ? [20, 140, 260][i % 9 / 3 | 0] * Math.PI / 180 + (rnd(i, 5) - .5) * .25 : rnd(i, 2) * 6.283, r0 = fine ? .95 + (rnd(i, 6) - .5) * .2 : .6, a = a0 + s * 1.5, r = r0 + Math.sin(s * 9 + i) * .07 * s + (rnd(i, 7) - .5) * s * .45
      o.set(Math.cos(a) * r, 1.9 + s * (LEVEL - 1.92), Math.sin(a) * r); if (cut && o.z > .1) o.z = -o.z; return (fine ? .38 : .75 + rnd(i, 8) * .5) * (.8 + s * .4) }} />
    {/* 進氣管：穿過桶底 */}
    <Pipe pts={[[-.6, 1.84, 0], [-.6, 1.3, 0]]} d={.036} m="blue" /><Turn pts={disc(.075, .07)} p={[-.6, 1.52, 0]} m="white" seg={24} />
  </Part>
}
function Sensors() {
  const P: [number, number, MatName, MatName][] = [[-4, 2.2, 'blue', 'euv'], [-22, 2.2, 'orange', 'glass'], [-40, 2.2, 'enamel', 'chrome']]
  return <Part id="sensors" explode={[.75, -.95, 3.4]} label={[1.95, 2.72, .1]} view={[-.15, .35, 1]} dist={3.6}>
    {P.map(([d, y, m, tip], i) => { const u = pol(1, d, 0), dir: V3 = [u[0], .24, u[2]]; return <group key={d}>
      <Aim p={[u[0] * .82, y - .16, u[2] * .82]} dir={dir}>
        <Turn pts={i === 1 ? [[0, 0], [.03, .01], [.045, .05], [.03, .1], [0, .1]] : [[0, 0], [.03, 0], [.036, .02], [.036, .1], [0, .1]]} m={tip} seg={28} shadow={false} /><Turn pts={disc(.036, .62)} p={[0, .41, 0]} m="steel" seg={28} />{[.2, .24].map(k => <Turn key={k} pts={disc(.043, .016)} p={[0, k, 0]} m="rubber" seg={24} />)}
        <Turn pts={[[.04, .4], [.13, .4], [.13, .47], [.09, .5], [.09, .72], [.04, .72]]} m="white" seg={36} /><Turn pts={disc(.1, .09)} p={[0, .77, 0]} m="chrome" seg={36} /><Turn pts={[[0, .81], [.065, .81], [.065, 1.12], [.045, 1.2], [0, 1.2]]} m={m} seg={32} /><Turn pts={disc(.069, .03)} p={[0, .92, 0]} m="graphite" seg={32} /><Turn pts={[[0, 1.2], [.03, 1.2], [.018, 1.32], [0, 1.32]]} m="graphite" seg={20} /></Aim>
      </group> })}
    <Arc ri={R + .24} ro={R + .29} h={.42} from={-.95} to={.12} p={[0, 2.22, 0]} m="alu" />
  </Part>
}
const GAS: [string, MatName][] = [['AIR', 'white'], ['O₂', 'blue'], ['CO₂', 'yellow'], ['N₂', 'green']]
function GasControl() {
  return <Part id="gas-control" explode={[-2, 0, .2]} label={[-4.2, 4.05, .1]} view={[.25, .16, 1]} dist={7.4}>
    <Cut at={[-4.2, 0, -.5]}><Vessel a={[2, 3.5, 1.1]} th={.05} p={[-4.2, 2.05, -.75]} m="white" bevel={.04} />
      {[-.49, .49].map(x => <group key={x} position={[-4.2 + x, 2.05, -.188]}><Box a={[.94, 3.36, .03]} m="white" bevel={.012} /><Box a={[.03, .4, .05]} p={[x > 0 ? -.38 : .38, 0, .03]} m="chrome" bevel={.01} /><Box a={[.62, 1, .02]} p={[0, .85, .012]} m="ink" bevel={.01} /><Many a={[.6, .018, .012]} at={range(7).map(i => [0, -1.4 + i * .06, .02] as V3)} m="graphite" /></group>)}</Cut>
    <Box a={[1.9, .3, 1]} p={[-4.2, .16, -.75]} m="enamelDark" bevel={.02} /><Box a={[1.84, 3.3, .03]} p={[-4.2, 2.05, -1.2]} m="shell" />
    {/* 四種氣體各一路：調壓閥與壓力錶 → 質量流量控制器 → 電磁閥 → 混合歧管 */}
    {GAS.map(([n, m], i) => { const x = -4.92 + i * .48; return <group key={n} position={[x, 0, -.86]}>
      <Pipe pts={[[0, .32, 0], [0, 3.12, 0]]} d={.026} m="steel" />
      <Turn pts={[[0, .74], [.09, .74], [.12, .8], [.12, .92], [.07, 1], [.07, 1.06], [0, 1.06]]} m="brass" seg={32} /><Turn pts={disc(.045, .1)} axis="z" p={[0, .87, .15]} m="graphite" seg={24} />
      <group position={[0, 1.27, .1]}><Turn pts={disc(.125, .06)} axis="z" m="chrome" seg={36} /><Turn pts={disc(.108, .01)} axis="z" p={[0, 0, .034]} m="skin" seg={36} /><Box a={[.012, .085, .008]} p={[-.02, .025, .044]} r={[0, 0, .5]} m="cut" /></group>
      <Box a={[.3, .44, .26]} p={[0, 1.78, 0]} m="alu" bevel={.02} /><Box a={[.28, .3, .24]} p={[0, 2.13, 0]} m="enamel" bevel={.025} /><Box a={[.2, .11, .012]} p={[0, 2.17, .124]} m="ink" /><Box a={[.13 - i * .02, .03, .008]} p={[-.02, 2.17, .133]} m="cyan" shadow={false} /><Bolts n={4} R={.12} size={.012} h={.014} p={[0, 1.74, .13]} r={[HALF, 0, 0]} m="chrome" />
      <Plate lines={[n]} a={[.24, .11]} p={[0, 1.64, .134]} />
      <Box a={[.18, .2, .18]} p={[0, 2.58, 0]} m="graphite" bevel={.02} /><Turn pts={disc(.07, .16)} p={[0, 2.76, 0]} m={m} seg={28} />
      <Turn pts={disc(.05, .05)} p={[0, .5, 0]} m="brass" seg={6} /></group> })}
    <Cyl a={[.075, .075, 1.72]} axis="x" p={[-4.2, 3.16, -.86]} m="steel" />{[-5.06, -3.34].map(x => <Turn key={x} pts={disc(.095, .05)} axis="x" p={[x, 3.16, -.86]} m="chrome" seg={32} />)}
    <Pipe pts={[[-3.34, 3.16, -.86], [-3.12, 3.16, -.86], [-3.12, 1.95, -.75], [-3.12, 1.12, -.75]]} d={.036} bend={.1} m="blue" />
    {/* 無菌過濾器：氣體進袋子前最後一關 */}
    <group position={[-3.12, 1.9, -.76]}><Turn pts={[[.03, -.3], [.06, -.3], [.16, -.18], [.17, 0], [.16, .18], [.06, .3], [.03, .3]]} m="white" seg={44} /><Turn pts={disc(.178, .04)} m="enamel" seg={44} /></group>
    
    <Plate lines={['GAS MIXING']} a={[.9, .13]} p={[-4.2, .17, -.242]} />
  </Part>
}
/** 蠕動幫浦：滾輪壓著軟管往前擠，液體只碰到管子內壁 */
function Pump({ p, c, speed }: { p: V3; c: MatName; speed: number }) {
  return <group position={p}><Box a={[.62, .5, .52]} m="white" bevel={.03} /><Turn pts={disc(.215, .1)} axis="z" p={[-.06, 0, .3]} m="darksteel" seg={48} /><Ring a={[.17, .026]} arc={Math.PI * 1.2} r={[0, 0, -Math.PI * .1]} p={[-.06, 0, .37]} m={c} />
    <group position={[-.06, 0, .37]}><Spin speed={speed} axis="z"><Turn pts={disc(.05, .05)} axis="z" m="chrome" seg={24} />{range(3).map(i => <group key={i} rotation={[0, 0, i * 2.0944]}><Box a={[.12, .034, .03]} p={[.07, 0, 0]} m="alu" /><Turn pts={disc(.034, .06)} axis="z" p={[.128, 0, 0]} m="chrome" seg={20} /></group>)}</Spin></group>
    <Box a={[.1, .2, .012]} p={[.22, .06, .264]} m="ink" /><Box a={[.07, .03, .008]} p={[.22, .1, .272]} m="cyan" shadow={false} /><Turn pts={disc(.028, .03)} axis="z" p={[.22, -.12, .27]} m="graphite" seg={20} /></group>
}
function FeedHarvest() {
  const X = -2.95, Z = 1.5
  return <Part id="feed-harvest" explode={[-1.7, 0, 2.3]} label={[-3.3, 3.55, 1.8]} view={[.12, .2, 1]} dist={8}>
    <Box a={[1.25, .1, .9]} p={[X, .24, Z]} m="enamelDark" bevel={.02} />{[[-.52, .35], [.52, .35], [-.52, -.35], [.52, -.35]].map(([x, z]) => <group key={`${x}${z}`}><Turn pts={disc(.09, .06)} axis="x" p={[X + x, .09, Z + z]} m="rubber" seg={24} /><Box a={[.08, .08, .1]} p={[X + x, .17, Z + z]} m="steel" /></group>)}
    <Box a={[.11, 3.55, .11]} p={[X, 2.05, Z - .3]} m="steel" bevel={.015} /><Box a={[1.3, .07, .07]} p={[X, 3.82, Z - .3]} m="steel" bevel={.012} />
    {/* 補料袋 */}
    {([[-.36, 'amberglass', 'yellow'], [.36, 'lens', 'green']] as const).map(([x, m, c]) => <group key={x} position={[X + x, 3.12, Z - .1]}><Box a={[.56, .94, .2]} m="glass" bevel={.09} shadow={false} /><Box a={[.5, .64, .16]} p={[0, -.12, 0]} m={m} bevel={.07} shadow={false} /><Box a={[.58, .05, .03]} p={[0, .49, 0]} m="white" bevel={.01} />{[-.2, .2].map(k => <Beam2 key={k} from={[k, .5, 0]} to={[k, .68, -.2]} />)}<Box a={[.3, .16, .004]} p={[0, .16, .104]} m="skin" /><Many a={[.2, .012, .004]} at={[0, 1, 2].map(k => [0, .2 - k * .035, .108] as V3)} m="graphite" /><Turn pts={disc(.04, .1)} p={[0, -.5, 0]} m={c} seg={20} /></group>)}
    <Box a={[.7, .06, .55]} p={[X, .78, Z]} m="steel" bevel={.01} /><Pump p={[X, 1.08, Z]} c="yellow" speed={-1.4} /><Pump p={[X, 1.62, Z]} c="green" speed={-.9} />
    <Pipe pts={[[X - .36, 2.6, Z - .1], [X - .36, 2.2, Z], [X - .55, 2.0, Z + .2], [X - .55, 1.0, Z + .37], [X - .23, 1.0, Z + .37]]} d={.024} bend={.14} m="yellow" /><Pipe pts={[[X + .36, 2.6, Z - .1], [X + .36, 2.1, Z + .15], [X - .4, 2.05, Z + .37], [X - .4, 1.55, Z + .37], [X - .23, 1.55, Z + .37]]} d={.024} bend={.12} m="green" />
    
    {/* 收穫：從桶底流出，經過濾匣到收集槽 */}
    
    <group position={[-1.0, 0, 2.05]}><Vessel a={[1.0, .62, .8]} th={.035} p={[0, .47, 0]} m="alu" bevel={.03} /><Box a={[.9, .42, .7]} p={[0, .4, 0]} m="amberglass" bevel={.06} shadow={false} /><Box a={[1.04, .05, .84]} p={[0, .8, 0]} m="white" bevel={.015} />
      <Turn pts={[[.045, .82], [.09, .82], [.09, .9], [.14, .95], [.14, 1.35], [.09, 1.42], [.04, 1.42], [.04, 1.0], [.045, 1]]} m="white" p={[0, 0, 0]} seg={36} /><Pipe pts={[[.38, .95, 0], [.18, .95, 0], [.1, 1.0, 0]]} d={.045} bend={.06} m="amberglass" shadow={false} />{[[-.4, .3], [.4, .3], [-.4, -.3], [.4, -.3]].map(([x, z]) => <Turn key={`${x}${z}`} pts={disc(.07, .05)} axis="x" p={[x, .08, z]} m="rubber" seg={20} />)}</group>
    <Plate lines={['HARVEST']} a={[.42, .1]} p={[-1.0, .55, 2.453]} />
  </Part>
}
const Beam2 = ({ from, to }: { from: V3; to: V3 }) => <Pipe pts={[from, to]} d={.012} m="chrome" />
function Exhaust() {
  const coil = useMemo(() => geo('coil', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(range(97).map(i => new THREE.Vector3(Math.cos(i / 96 * 6 * 6.283) * .125, -.42 + i / 96 * .84, Math.sin(i / 96 * 6 * 6.283) * .125))), 260, .022, 8)), [])
  const pleat = useMemo<V3[]>(() => range(26).map(i => pol(.105, i / 26 * 360, 0)), [])
  return <Part id="exhaust-filter" explode={[1.5, .9, .3]} label={[2.35, 6.95, -.4]} view={[.2, .18, 1]} dist={4.6}>
    
    {/* 冷凝器：把水氣凝回桶內，避免濾膜弄濕堵住 */}
    <group position={[1.35, 6.05, -.55]}><Turn pts={tube(.21, .185, 1.04)} m="glass" seg={56} shadow={false} /><Mesh g={coil} m="copper" /><Turn pts={disc(.05, 1)} m="steel" seg={24} />{[-.55, .55].map(y => <group key={y}><Turn pts={disc(.25, .08)} p={[0, y, 0]} m="steel" seg={48} /><Bolts n={10} R={.215} size={.014} h={.016} p={[0, y + .04, 0]} /></group>)}
      <Swarm n={26} size={.016} m="lens" place={(i, t, o) => { const s = (rnd(i) + t * .16) % 1, a = rnd(i, 2) * 6.283; o.set(Math.cos(a) * .165, .42 - s * .86, Math.sin(a) * .165); return .7 + s * .7 }} /></group>
    
    {/* 兩支排氣濾器：一用一備，外面包加熱套 */}
    <Pipe pts={[[1.35, 6.64, -.55], [1.35, 6.95, -.55], [2.5, 6.95, -.55], [2.5, 6.72, -.55]]} d={.04} bend={.1} m="steel" /><Pipe pts={[[2.0, 6.95, -.55], [2.0, 6.72, -.55]]} d={.04} m="steel" />
    {[2.0, 2.5].map((x, i) => <group key={x} position={[x, 6.25, -.55]}><Cut at={[0, 0, .02]}><Turn pts={[[.035, .48], [.07, .48], [.07, .4], [.17, .3], [.17, -.3], [.07, -.4], [.07, -.48], [.035, -.48], [.035, -.42], [.15, -.28], [.15, .28], [.035, .42]]} m="white" seg={48} /><Turn pts={tube(.2, .172, .4)} m={i ? 'enamel' : 'orange'} seg={48} /></Cut>
      <Many a={[.05, .52, .008]} at={pleat} m="skin" /><Turn pts={disc(.055, .52)} m="grey" seg={24} />{[-.27, .27].map(y => <Turn key={y} pts={disc(.14, .02)} p={[0, y, 0]} m="blue" seg={36} />)}<Turn pts={disc(.09, .04)} p={[0, .5, 0]} m="chrome" seg={28} /><Turn pts={[[.035, -.66], [.045, -.66], [.045, -.48], [.035, -.48]]} m="steel" seg={20} /></group>)}
    <Box a={[1.6, .07, .07]} p={[1.95, 6.28, -.9]} m="steel" bevel={.012} />{[1.35, 2, 2.5].map(x => <Box key={x} a={[.07, .07, .26]} p={[x, 6.28, -.78]} m="steel" />)}
    <Box a={[.09, 1.4, .09]} p={[1.33, 5.62, -.95]} m="steel" bevel={.012} /><Box a={[.3, .05, .26]} p={[1.29, 4.955, -.92]} m="steel" bevel={.01} />
  </Part>
}
function ControlTower() {
  const X = 4.35, blink = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) blink.current!.children.forEach((c, i) => (c.visible = Math.sin(clock.elapsedTime * (1.7 + i * .6) + i * 2) > -.4)) })
  return <Part id="control-tower" explode={[2.2, 0, .3]} label={[4.35, 5.0, .2]} view={[-.28, .16, 1]} dist={8.4}>
    <Box a={[1.5, .16, 1.1]} p={[X, .14, -.35]} m="graphite" bevel={.02} />{[[-.6, .4], [.6, .4], [-.6, -.4], [.6, -.4]].map(([x, z]) => <Turn key={`${x}${z}`} pts={disc(.08, .06)} axis="x" p={[X + x, .08, -.35 + z]} m="rubber" seg={20} />)}
    <Cut at={[0, 0, -.1]}><Vessel a={[1.6, 2.66, 1.2]} th={.045} p={[X, 1.55, -.35]} m="white" bevel={.04} /><Box a={[1.5, 2.5, .03]} p={[X, 1.55, .262]} m="white" bevel={.012} /><Box a={[.035, .4, .05]} p={[X - .6, 1.7, .3]} m="chrome" bevel={.012} /><Many a={[.9, .018, .012]} at={useMemo(() => range(8).map(i => [X, .5 + i * .055, .283] as V3), [])} m="graphite" /></Cut>
    {/* 櫃內：安裝板、導軌、控制器模組、電源、端子台、線槽 */}
    <Box a={[1.4, 2.4, .03]} p={[X, 1.55, -.86]} m="alu" />{[2.45, 1.75, 1.05].map(y => <Box key={y} a={[1.24, .04, .03]} p={[X, y, -.83]} m="steel" />)}{[2.12, 1.4, .72].map(y => <group key={y}><Box a={[1.3, .1, .1]} p={[X, y, -.79]} m="grey" bevel={.008} /><Many a={[.012, .06, .004]} at={range(26).map(i => [X - .62 + i * .05, y, -.738] as V3)} m="graphite" /></group>)}
    {range(7).map(i => <group key={i}><Box a={[.15, .36, .22]} p={[X - .53 + i * .165, 2.45, -.7]} m={i ? 'enamel' : 'graphite'} bevel={.012} /><Many a={[.02, .02, .008]} at={range(6).map(k => [X - .565 + i * .165, 2.56 - k * .04, -.587] as V3)} m={i % 3 ? 'lime' : 'amber'} /><Box a={[.05, .22, .01]} p={[X - .5 + i * .165, 2.45, -.587]} m="graphite" /></group>)}
    {[-.4, 0].map(x => <group key={x}><Box a={[.34, .42, .26]} p={[X + x, 1.75, -.68]} m="alu" bevel={.015} /><Many a={[.26, .012, .008]} at={range(7).map(k => [X + x, 1.62 + k * .035, -.547] as V3)} m="graphite" /></group>)}{range(5).map(i => <group key={i}><Box a={[.075, .26, .2]} p={[X + .28 + i * .08, 1.75, -.71]} m="white" bevel={.006} /><Box a={[.03, .06, .03]} p={[X + .28 + i * .08, 1.77, -.6]} m="ink" /></group>)}
    <Many a={[.034, .16, .12]} at={useMemo(() => range(26).map(i => [X - .56 + i * .044, 1.05, -.75] as V3), [])} m="shell" /><Many a={[.034, .03, .02]} at={useMemo(() => range(26).map(i => [X - .56 + i * .044, 1.05, -.685] as V3), [])} m="orange" />
    {range(6).map(i => <Pipe key={i} pts={[[X - .5 + i * .17, .97, -.7], [X - .5 + i * .17, .74, -.68], [X - .3 + i * .1, .5, -.6], [X - .3 + i * .1, .26, -.6]]} d={.014} bend={.1} m={(['blue', 'orange', 'green', 'yellow', 'rubber', 'cut'] as MatName[])[i]} />)}
    {/* 上半：螢幕、急停、旋鈕、燈塔 */}
    <Box a={[1.6, 1.72, .62]} p={[X, 3.76, -.62]} m="white" bevel={.05} /><group position={[X, 3.8, -.27]} rotation={[-.1, 0, 0]}><Box a={[1.42, 1.24, .1]} m="graphite" bevel={.03} /><Screen id="bioreactor" a={[1.3, 1.1]} p={[0, .01, .054]} draw={trend(['培養監控（示意）', 'Culture monitor (demo)'], [['DO', '#57d6e0'], ['pH', '#ffb45c'], ['TEMP', '#ff8d78'], ['RPM', '#9be27a']])} /></group>
    <Turn pts={disc(.07, .06)} axis="z" p={[X + .6, 3.02, -.28]} m="cut" seg={32} /><Turn pts={disc(.095, .02)} axis="z" p={[X + .6, 3.02, -.31]} m="yellow" seg={32} />{[.3, .12, -.06].map(x => <Turn key={x} pts={disc(.035, .03)} axis="z" p={[X + x, 3.02, -.3]} m="chrome" seg={24} />)}
    <Cyl a={[.02, .02, .2]} p={[X - .55, 4.7, -.6]} m="darksteel" /><group ref={blink}>{(['lime', 'amber'] as MatName[]).map((m, i) => <Turn key={m} pts={disc(.055, .1)} p={[X - .55, 4.84 + i * .11, -.6]} m={m} seg={24} />)}</group>
  </Part>
}
/** 機組之間的長管線：拆解後各零件分開，只在收合時顯示；選到所屬零件時一起亮 */
function Line({ of, children }: { of: string; children: ReactNode }) {
  const st = useStage(s => s.part === of || s.lit.includes(of) ? 'on' : s.part != null || s.lit.length ? 'dim' : 'normal') as PartState
  return <Ctx.Provider value={st}><group onClick={e => { if (e.delta < 6) { e.stopPropagation(); useStage.getState().select(of) } }}>{children}</group></Ctx.Provider>
}
function Lines() {
  const show = useStage(s => s.explode < .05)
  return show ? <group>
    <Line of="sensors">{([[-4, 'blue'], [-22, 'orange'], [-40, 'enamel']] as [number, MatName][]).map(([d, m], i) => { const u = pol(1, d, 0); return <Pipe key={d} pts={[[u[0] * 2.09, 2.35, u[2] * 2.09], [2.5, 2.54, u[2] * 2.3], [2.95, 2.62 + i * .06, -.3 - i * .06], [3.58, 2.62 + i * .06, -.3 - i * .06]]} d={.018} bend={.3} m={m} /> })}</Line>
    <Line of="sparger"><Pipe pts={[[-.6, 1.8, 0], [-.6, 1.12, 0], [-1.9, 1.12, -.75], [-3.12, 1.12, -.75]]} d={.036} bend={.16} m="blue" /></Line>
    <Line of="gas-control"><Pipe pts={[[-3.12, 2.7, -.86], [-2.7, 2.7, -.86], [-2.7, 5.85, -.86], [-1.5, 5.85, -.6], [-.79, 5.85, -.21], [-.79, 5.62, -.21]]} d={.03} bend={.2} m="glass" shadow={false} /></Line>
    <Line of="feed-harvest"><Pipe pts={[[-2.84, 1.0, 1.87], [-2.33, 1.0, 1.87], [-2.33, 4.3, 1.2], [-1.4, 5.75, .1], [-.64, 5.75, -.58], [-.64, 5.6, -.58]]} d={.024} bend={.24} m="yellow" /><Pipe pts={[[-2.84, 1.55, 1.87], [-2.23, 1.55, 1.87], [-2.23, 4.2, 1.2], [-1.2, 5.9, 0], [-.28, 5.9, -.77], [-.28, 5.6, -.77]]} d={.024} bend={.24} m="green" /><Pipe pts={[[0, 1.34, 0], [0, .95, 0], [0, .95, 1.75], [-.62, .95, 2.05]]} d={.045} bend={.16} m="amberglass" shadow={false} /><group position={[0, 1.16, 0]}><Turn pts={disc(.1, .12)} m="steel" seg={32} /><Cyl a={[.022, .022, .26]} axis="x" p={[.16, 0, 0]} m="cut" /></group></Line>
    <Line of="exhaust-filter"><Pipe pts={[[1.47, 6.45, -.65], [1.75, 6.45, -1.0], [1.75, 1.0, -2.0], [1.62, 1.0, -2.3]]} d={.022} bend={.18} m="orange" /><Pipe pts={[[1.47, 5.62, -.65], [1.86, 5.62, -1.05], [1.86, .85, -2.1], [1.62, .85, -2.35]]} d={.022} bend={.18} m="blue" /><Pipe pts={[[.79, 5.6, -.29], [.79, 5.72, -.29], [1.05, 5.72, -.42], [1.05, 5.3, -.42], [1.35, 5.3, -.55], [1.35, 5.46, -.55]]} d={.045} bend={.1} m="glass" shadow={false} /></Line>
    <Line of="control-tower"><Pipe pts={[[4.25, 4.62, -.7], [4.25, 5.0, -.7], [3.2, 5.0, -1.3], [2.6, 7.55, -1.5], [.9, 7.55, -.6], [.56, 7.1, 0], [.56, 6.5, 0]]} d={.03} bend={.3} m="graphite" /><Pipe pts={[[3.6, .5, -.7], [3.0, .12, -1.0], [2.9, .06, -2.9], [-3.4, .06, -2.9], [-4.2, .06, -1.6], [-4.2, .3, -1.25]]} d={.035} bend={.3} m="graphite" /></Line>
  </group> : null
}
function Floor() {
  return <group raycast={() => null}><Slab a={[11.4, .24, 6.6]} p={[-.1, -.12, -.2]} m="floor" grid={.6} /><Box a={[11.4, .24, .012]} p={[-.1, -.12, 3.106]} m="cut" /><Frame a={[3.3, .012, 3.3]} th={.05} p={[0, .008, 0]} m="enamel" /></group>
}
const Scene = () => <group><Floor /><SupportVessel /><Bag /><Impeller /><Drive /><Sparger /><Sensors /><GasControl /><FeedHarvest /><Exhaust /><ControlTower /><Lines /></group>
const def: SceneDef = { Scene, pos: [4.3, 6.2, 17], target: [-.1, 3.5, 0], aspect: 1.36, radius: 9, ground: -.245 }
export default def
