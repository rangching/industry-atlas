import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Ball, Box, Cyl, Many, Mesh, Mover, Part, Pipe, Ring, Shell, Slab, Spin, Tool, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { Plate, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { RSlab, Rod, bladeGeo, loftGeo, range, slabProf } from './bits'

/* 無人機製造與試飛場（概念示意）。室內：後排複材、電路板、馬達、暗室；前排組裝、風洞、地面站。右側戶外試飛場 */

/* ---------- 小型四旋翼：同材質合併成一份幾何。stage 1 只有機架、2 加馬達與電路、3 完成品 ---------- */
const HUB = .62 // 馬達距中心（對角座標）
const cross = (make: () => THREE.BufferGeometry) => mergeGeometries([1, -1].flatMap(x => [1, -1].map(z => make().translate(x * HUB, 0, z * HUB))))
const armGeo = () => geo('mini-arm', () => mergeGeometries([Math.PI / 4, -Math.PI / 4].map(a => new THREE.BoxGeometry(HUB * 2 * Math.SQRT2, .07, .09).rotateY(a))
  .concat([-1, 1].flatMap(x => [new THREE.BoxGeometry(.05, .05, .9).translate(x * .33, -.42, 0), ...[-.22, .22].map(z => new THREE.BoxGeometry(.04, .42, .04).translate(x * .29, -.21, z))]))))
/** 成品機的固定零件，依材質各合併一份 */
const box = (a: V3, p: V3) => new THREE.BoxGeometry(...a).translate(...p)
const motorGeo = () => cross(() => new THREE.CylinderGeometry(.11, .11, .14, 14).translate(0, .1, 0))
const anodGeo = (stage: number) => geo(`mini-anod${stage}`, () => mergeGeometries([motorGeo(), ...(stage < 3 ? [box([.56, .09, .82], [0, .005, 0])] : [])]))
const shellGeo = () => geo('mini-shell', () => mergeGeometries([loftGeo(.56, .82, .15, slabProf(.56, .09)).clone().translate(0, -.04, 0), loftGeo(.44, .66, .16, slabProf(.44, .17, .05)).clone().translate(0, .05, -.02), loftGeo(.2, .16, .04, slabProf(.16, .16, .03)).clone().translate(0, -.23, .42)]))
const propGeo = (ccw: boolean) => geo(`mini-prop${ccw}`, () => mergeGeometries([0, Math.PI].map(t => bladeGeo(ccw, .3, 2.5).clone().rotateY(t))).scale(.22, .22, .22))
const ROTORS = [1, -1].flatMap(x => [1, -1].map(z => [x, z] as const))
/** 靜止時四副槳合併成一個網格 */
const parkedGeo = () => geo('mini-parked', () => mergeGeometries(ROTORS.map(([x, z]) => propGeo(x * z < 0).clone().rotateY(x + z * .5).translate(x * HUB, .2, z * HUB))))
function Drone({ p = [0, 0, 0], s = 1, stage = 3, spin = 0, r = 0 }: { p?: V3; s?: number; stage?: 1 | 2 | 3; spin?: number; r?: number }) {
  return <group position={p} scale={s} rotation={[0, r, 0]}>
    <Mesh g={armGeo()} m="graphite" />
    {stage >= 2 ? <Mesh g={anodGeo(stage)} m="anod" /> : <RSlab a={[.56, .09, .82]} rr={.15} p={[0, -.04, 0]} m="anod" />}
    {stage === 2 && <Box a={[.3, .03, .34]} p={[0, .07, .12]} m="pcb" />}
    {stage === 3 && <><Mesh g={shellGeo()} m="white" /><Box a={[.45, .045, .3]} p={[0, .13, -.1]} m="enamel" /><Cyl a={[.05, .05, .05]} axis="z" p={[0, -.15, .52]} m="ink" seg={12} />
      {spin === 0 ? <Mesh g={parkedGeo()} m="graphite" /> : ROTORS.map(([x, z]) => <group key={`${x}${z}`} position={[x * HUB, .2, z * HUB]}><Spin speed={spin * x * z}><Mesh g={propGeo(x * z < 0)} m="graphite" shadow={false} /></Spin></group>)}</>}
  </group>
}
/** 人員（比例同 kit 的 Person，同材質合併以減少繪製次數） */
const cyl = (rt: number, rb: number, h: number, p: V3, r: V3 = [0, 0, 0]) => new THREE.CylinderGeometry(rt, rb, h, 10).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))).translate(...p)
const bodyGeo = () => geo('man', () => mergeGeometries([cyl(.17, .2, .62, [0, 1.08, 0]), cyl(.08, .09, .78, [-.1, .39, 0]), cyl(.08, .09, .78, [.1, .39, 0]), cyl(.055, .06, .6, [-.25, 1.06, .06], [-.35, 0, -.12]), cyl(.055, .06, .6, [.25, 1.06, .06], [-.35, 0, .12])]))
function Person({ p, r = 0, suit = 'skin', helmet }: { p: V3; r?: number; suit?: MatName; helmet?: MatName }) {
  return <group position={p} rotation={[0, r, 0]}><Mesh g={bodyGeo()} m={suit} /><Ball a={.145} p={[0, 1.55, 0]} m={helmet ?? suit} /><Box a={[.19, .07, .05]} p={[0, 1.56, .12]} m="graphite" bevel={.02} /></group>
}
/** 飛行中的無人機：上下浮動 */
function Hover({ p, phase = 0, children }: { p: V3; phase?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.position.y = p[1] + Math.sin(clock.elapsedTime * 1.6 + phase) * .09 })
  return <group ref={g} position={p}>{children}</group>
}
const Bench = ({ p, a = [2.4, .9, 1.1] }: { p: V3; a?: V3 }) => <group position={p}><Box a={[a[0], .07, a[2]]} p={[0, a[1], 0]} m="alu" bevel={.02} />
  <Many a={[.08, a[1], .08]} at={[-1, 1].flatMap(x => [-1, 1].map(z => [x * (a[0] / 2 - .1), a[1] / 2, z * (a[2] / 2 - .1)] as V3))} m="darksteel" />
  <Box a={[a[0] * .94, .04, a[2] * .8]} p={[0, a[1] * .3, 0]} m="grey" /></group>
/** 區域地墊與邊線 */
function Pad({ x, z, w, d, m }: { x: number; z: number; w: number; d: number; m: MatName }) {
  return <><Box a={[w, .012, .1]} p={[x, .012, z - d / 2]} m={m} shadow={false} /><Box a={[w, .012, .1]} p={[x, .012, z + d / 2]} m={m} shadow={false} />
    <Box a={[.1, .012, d]} p={[x - w / 2, .012, z]} m={m} shadow={false} /><Box a={[.1, .012, d]} p={[x + w / 2, .012, z]} m={m} shadow={false} /></>
}

/* ---------- 複材成型區 ---------- */
function Composite() {
  return <Part id="composite-shop" explode={[-1.6, 0, -1]} label={[-13.3, 3.7, -5.6]} view={[.45, .55, 1]} dist={13}>
    <Pad x={-12.4} z={-5} w={6.8} d={6.8} m="teal" />
    {/* 熱壓罐：臥式壓力筒、開啟的端門、軌道台車與模具 */}
    <group position={[-13.6, 1.55, -6.4]}>
      <Turn pts={[[1.18, -1.6], [1.32, -1.6], [1.32, 1.6], [1.18, 1.6]]} axis="x" m="white" seg={48} />
      <Turn pts={[[0, -2], [.5, -1.94], [1.0, -1.77], [1.32, -1.6], [1.18, -1.6], [0, -1.82]]} axis="x" m="white" seg={48} />
      {[-1.2, 0, 1.2].map(x => <Turn key={x} pts={tube(1.4, 1.3, .14)} axis="x" p={[x, 0, 0]} m="enamel" seg={48} />)}
      <Turn pts={tube(1.45, 1.18, .14)} axis="x" p={[1.64, 0, 0]} m="steel" seg={48} />
      <Turn pts={disc(1.16, .04)} axis="x" p={[-1.62, 0, 0]} m="ink" seg={48} />
      {[-.6, .6].map(y => <Rod key={y} from={[1.7, y, -1.3]} to={[3.1, y, -1.4]} d={.07} m="steel" />)}
      <group position={[1.78, 0, -1.55]} rotation={[0, 1.5, 0]}><group position={[0, 0, 1.45]}><Turn pts={disc(1.42, .18)} axis="x" m="white" seg={48} /><Turn pts={disc(.95, .1)} axis="x" p={[.12, 0, 0]} m="enamel" seg={48} /><Ring a={[.42, .04]} r={[0, Math.PI / 2, 0]} p={[.2, 0, 0]} m="steel" /></group></group>
      {[-1, 1].map(x => <Box key={x} a={[.4, .6, 1.9]} p={[x, -1.27, 0]} m="darksteel" bevel={.04} />)}
      <Pipe pts={[[-.6, 1.3, 0], [-.6, 1.75, 0], [-.6, 1.75, -1.2], [-.6, -1.4, -1.2]]} d={.1} m="alu" />
    </group>
    <Many a={[3.2, .06, .09]} at={[[-11, .06, -6.85], [-11, .06, -5.95]]} m="steel" />
    <group position={[-10.8, 0, -6.4]}><Box a={[1.7, .1, 1.2]} p={[0, .42, 0]} m="anod" bevel={.02} /><Many shape="cyl" a={[.14, .14, .1]} at={[[-.6, .18, -.45], [.6, .18, -.45], [-.6, .18, .45], [.6, .18, .45]]} m="rubber" /><Many a={[.07, .2, .07]} at={[[-.6, .28, -.45], [.6, .28, -.45], [-.6, .28, .45], [.6, .28, .45]]} m="steel" />
      <RSlab a={[1.4, .22, .8]} rr={.3} c={.08} p={[0, .47, 0]} m="white" /><RSlab a={[1.1, .06, .55]} rr={.25} p={[0, .69, 0]} m="graphite" /></group>
    <Tool a={[.9, 1.5, .7]} p={[-9.2, 0, -5]} accent="teal" />
    {/* 鋪層桌：弧形模具與一層層預浸布 */}
    <Bench p={[-11.6, 0, -3.1]} a={[3, .9, 1.4]} />
    <group position={[-12.2, .94, -3.1]}><Cyl a={[.42, .42, 1.2]} axis="x" p={[0, -.12, 0]} s={[1, 1, .7]} m="white" /><Turn pts={[[.43, -.45], [.455, -.45], [.455, .45], [.43, .45]]} axis="x" p={[0, -.12, 0]} s={[1, 1, .7]} m="graphite" /></group>
    {range(3).map(i => <Box key={i} a={[.85 - i * .08, .025, .8 - i * .08]} p={[-10.9 + i * .06, .955 + i * .028, -3.1]} r={[0, i * .16, 0]} m={i % 2 ? 'anod' : 'graphite'} />)}
    {/* 碳纖維布捲料架 */}
    <group position={[-15.3, 0, -3.4]}>{[-.9, .9].map(z => <group key={z}><Box a={[.12, 2.1, .12]} p={[0, 1.05, z]} m="darksteel" /><Box a={[.8, .08, .14]} p={[0, .04, z]} m="darksteel" /></group>)}
      {[.55, 1.2, 1.85].map((y, i) => <group key={y} position={[0, y, 0]}><Cyl a={[.05, .05, 2]} axis="z" m="steel" /><Turn pts={tube(.27 - i * .03, .08, 1.5)} axis="z" m="graphite" /><Turn pts={tube(.09, .05, 1.6)} axis="z" m="wood" /></group>)}</group>
    <Person p={[-11.3, 0, -1.9]} r={3.1} suit="white" /><Person p={[-13.6, 0, -3.3]} r={1.4} suit="white" />
  </Part>
}

/* ---------- 電路板產線：錫膏印刷 → 貼片 → 回焊爐 → 光學檢查 ---------- */
const BELT: V3[] = [[-7.9, 1.02, -5.6], [1.1, 1.02, -5.6]]
function Head() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.position.set(Math.sin(clock.elapsedTime * 2.2) * .5, 0, Math.cos(clock.elapsedTime * 3.1) * .22) })
  return <group ref={g}><Box a={[.3, .26, .34]} p={[0, 1.55, 0]} m="anod" bevel={.03} />{[-.08, 0, .08].map(x => <Cyl key={x} a={[.025, .015, .3]} p={[x, 1.3, 0]} m="chrome" seg={8} />)}</group>
}
function Smt() {
  return <Part id="smt-line" explode={[0, 0, -2]} label={[-3.4, 2.9, -5.9]} view={[.1, .75, 1]} dist={12}>
    <Pad x={-3.4} z={-5.4} w={9.6} d={4.4} m="green" />
    <Box a={[9, .08, .62]} p={[-3.4, .93, -5.6]} m="darksteel" />
    <Many a={[.09, .9, .5]} at={range(9).map(i => [-7.7 + i * 1.08, .45, -5.6] as V3)} m="grey" />
    {[-.33, .33].map(z => <Box key={z} a={[9, .09, .05]} p={[-3.4, 1.0, -5.6 + z]} m="alu" />)}
    {range(8).map(i => <Mover key={i} path={BELT} speed={.55} offset={i / 8} face={false}><Box a={[.5, .035, .42]} m="pcb" /><Mesh g={weld('pcb-parts', () => [box([.15, .045, .15], [.06, .03, 0]), ...[[-.16, -.12], [-.16, .02], [-.16, .14], [.18, .14]].map(([x, z]) => box([.07, .045, .05], [x, .03, z]))])} m="ink" shadow={false} /></Mover>)}
    {/* 錫膏印刷機：鋼板與刮刀 */}
    <group position={[-6.7, 0, -5.6]}><Box a={[1.5, .8, .4]} p={[0, .4, -.75]} m="white" bevel={.04} /><Box a={[1.5, .5, .5]} p={[0, 1.7, -.7]} m="white" bevel={.05} /><Box a={[1.2, .06, .9]} p={[0, 1.34, -.1]} m="chrome" /><Box a={[.08, .14, .8]} p={[.25, 1.44, -.1]} m="blue" bevel={.02} />{[-.68, .68].map(x => <Box key={x} a={[.1, 1.5, .1]} p={[x, .75, .42]} m="darksteel" />)}<Box a={[1.5, .08, .08]} p={[0, 1.5, .42]} m="enamel" /></group>
    {/* 貼片機：龍門與吸嘴頭、料帶捲盤 */}
    <group position={[-4.4, 0, -5.6]}>{[-.95, .95].map(x => [-.62, .62].map(z => <Box key={`${x}${z}`} a={[.12, 1.9, .12]} p={[x, .95, z]} m="white" />))}
      {[-.62, .62].map(z => <group key={z}><Box a={[2.1, .14, .2]} p={[0, 1.96, z]} m="white" bevel={.04} /><Box a={[2.12, .05, .22]} p={[0, 1.87, z]} m="enamel" /></group>)}
      {[-.95, .95].map(x => <Box key={x} a={[.2, .14, 1.04]} p={[x, 1.96, 0]} m="white" bevel={.04} />)}<Box a={[1.8, .1, .12]} p={[0, 1.74, 0]} m="steel" /><Box a={[.14, .14, 1.2]} p={[0, 1.85, 0]} m="anod" /><Head />
      {range(6).map(i => <Cyl key={i} a={[.2, .2, .05]} axis="x" p={[-.75 + i * .3, .85, .82]} m={i % 2 ? 'blue' : 'anod'} seg={20} />)}<Box a={[1.9, .08, .3]} p={[0, .6, .82]} m="grey" /></group>
    {/* 回焊爐：加熱區觀景窗、排氣管 */}
    <group position={[-1.6, 0, -5.6]}><Box a={[2.6, .5, 1.3]} p={[0, .55, 0]} m="white" bevel={.05} /><Box a={[2.6, .5, 1.3]} p={[0, 1.55, 0]} m="white" bevel={.12} />
      {[-.62, .66].map(z => <Box key={z} a={[2.55, .3, .04]} p={[0, 1.05, z - .02]} m="amberglass" />)}
      {range(6).map(i => <Box key={i} a={[.28, .045, .8]} p={[-1.05 + i * .42, 1.25, 0]} m={i < 2 ? 'amber' : i < 5 ? 'laser' : 'cyan'} shadow={false} />)}
      {[-.7, .7].map(x => <group key={x}><Cyl a={[.16, .16, .9]} p={[x, 2.2, -.2]} m="alu" /><Cyl a={[.2, .2, .08]} p={[x, 2.66, -.2]} m="steel" /></group>)}
      <Plate lines={['REFLOW']} a={[.6, .14]} p={[0, 1.6, .66]} /></group>
    <Tool a={[1.2, 1.7, 1.3]} p={[.5, 0, -6.9]} accent="green" />
    <Box a={[.7, .6, .9]} p={[.5, 1.45, -5.6]} m="white" bevel={.06} /><Box a={[.5, .05, .5]} p={[.5, 1.15, -5.6]} m="cyan" shadow={false} />
    <Person p={[-2.9, 0, -3.8]} r={3.3} suit="white" /><Person p={[-6, 0, -3.9]} r={2.8} suit="white" />
  </Part>
}

/* ---------- 馬達區：繞線機、定子盤、動平衡 ---------- */
const weld = (key: string, parts: () => THREE.BufferGeometry[]) => geo(key, () => mergeGeometries(parts()))
const disk = (r: number, h: number, p: V3) => new THREE.CylinderGeometry(r, r, h, 20).translate(...p)
function Winder({ p }: { p: V3 }) {
  return <group position={p}><Box a={[1.1, .85, .9]} p={[0, .43, 0]} m="white" bevel={.05} /><Box a={[1.12, .06, .92]} p={[0, .7, 0]} m="orange" />
    <Box a={[.22, .55, .4]} p={[-.36, 1.13, 0]} m="anod" bevel={.03} />
    {/* 主軸帶定子旋轉，飛叉送銅線 */}
    <group position={[.02, 1.25, 0]}><Spin axis="x" speed={5}><Turn pts={tube(.24, .1, .2)} axis="x" m="steel" seg={24} /><Mesh g={weld('poles', () => range(8).map(i => box([.17, .09, .13], [0, .24, 0]).rotateX(i * Math.PI / 4)))} m="copper" /></Spin>
      <Cyl a={[.05, .05, .4]} axis="x" p={[-.18, 0, 0]} m="chrome" /></group>
    <Mesh g={weld('spool', () => [disk(.14, .24, [.38, 1.0, -.2])])} m="copper" /><Mesh g={weld('flange', () => [disk(.18, .03, [.38, 1.13, -.2]), disk(.18, .03, [.38, .88, -.2]), disk(.015, .7, [.38, 1.5, -.2])])} m="grey" />
    <Rod from={[.38, 1.85, -.2]} to={[.02, 1.52, 0]} d={.008} m="copper" />
    <Box a={[.3, .2, .03]} p={[.34, .45, .46]} m="ink" /><Box a={[.24, .14, .02]} p={[.34, .45, .48]} m="cyan" shadow={false} /></group>
}
function MotorShop() {
  return <Part id="motor-shop" explode={[.3, 0, -2.2]} label={[3.4, 2.9, -5.6]} view={[-.05, .7, 1]} dist={10}>
    <Pad x={3.3} z={-5.3} w={3.8} d={5.4} m="orange" />
    <Winder p={[2.2, 0, -7.1]} /><Winder p={[3.6, 0, -7.1]} /><Winder p={[5, 0, -7.1]} />
    <Bench p={[2.5, 0, -4.9]} a={[2, .9, 1]} />
    {range(10).map(i => <group key={i} position={[1.82 + (i % 5) * .34, .99, -5.08 + Math.floor(i / 5) * .36]}><Turn pts={tube(.14, .06, .09)} m="copper" seg={18} /><Turn pts={tube(.08, .05, .11)} m="steel" seg={16} /></group>)}
    {/* 動平衡機：V 形支承、轉子與量測螢幕 */}
    <group position={[4.3, 0, -3.5]}><Box a={[1.5, .85, .8]} p={[0, .43, 0]} m="enamel" bevel={.05} />{[-.45, .45].map(x => <Box key={x} a={[.14, .34, .3]} p={[x, 1.02, 0]} m="darksteel" bevel={.02} />)}
      <group position={[0, 1.27, 0]}><Spin axis="x" speed={7}><Cyl a={[.04, .04, 1.1]} axis="x" m="chrome" seg={10} /><Turn pts={tube(.24, .04, .28)} axis="x" m="anod" seg={28} /><Box a={[.1, .06, .06]} p={[0, .25, 0]} m="lime" /></Spin></group>
      <Box a={[.7, .5, .05]} p={[0, 1.75, -.4]} m="graphite" bevel={.02} /><Box a={[.62, .42, .02]} p={[0, 1.75, -.365]} m="ink" />{range(5).map(i => <Box key={i} a={[.06, .08 + (i * 37 % 5) * .05, .01]} p={[-.2 + i * .1, 1.66, -.35]} m="lime" />)}</group>
    <Person p={[2.2, 0, -5.95]} r={3.14} suit="blue" /><Person p={[4.3, 0, -2.6]} r={3.14} suit="blue" />
  </Part>
}

/* ---------- 電磁相容暗室：吸波錐、轉台、量測天線 ---------- */
function Cones({ p, r, nx, ny, step = .36 }: { p: V3; r: V3; nx: number; ny: number; step?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mt = useMat('blue')
  const set = (m: THREE.InstancedMesh | null) => { ref.current = m; if (!m) return; const o = new THREE.Object3D(); range(nx * ny).forEach(i => { o.position.set((i % nx - (nx - 1) / 2) * step, .19, (Math.floor(i / nx) - (ny - 1) / 2) * step); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }
  return <instancedMesh ref={set} args={[geo('pyr', () => new THREE.ConeGeometry(.22, .38, 4).rotateY(Math.PI / 4)), undefined, nx * ny]} material={mt} position={p} rotation={r} receiveShadow />
}
function Emc() {
  return <Part id="emc-chamber" explode={[2, 0, -1.6]} label={[8.8, 3.9, -6.6]} view={[-.2, .6, 1]} dist={11}>
    <Shell a={[5.2, 3.4, 5]} p={[8.6, 1.72, -5.9]} open={['z+', 'y+']} m="shell" th={.14} />
    <Cones p={[8.6, 1.75, -8.26]} r={[Math.PI / 2, 0, 0]} nx={13} ny={8} />
    <Cones p={[6.14, 1.75, -5.9]} r={[0, 0, -Math.PI / 2]} nx={8} ny={12} />
    <Cones p={[11.06, 1.75, -5.9]} r={[0, 0, Math.PI / 2]} nx={8} ny={12} />
    <Cones p={[8.6, .15, -7.55]} r={[0, 0, 0]} nx={12} ny={3} />
    {/* 木質轉台與待測機 */}
    <group position={[9.7, 0, -5.4]}><Cyl a={[.82, .86, .22]} p={[0, .25, 0]} m="grey" /><Spin speed={.25}><Cyl a={[.8, .8, .09]} p={[0, .42, 0]} m="wood" /><Box a={[.5, .8, .5]} p={[0, .86, 0]} m="white" bevel={.04} /><Drone p={[0, 1.76, 0]} s={1.05} spin={0} r={.5} /></Spin></group>
    {/* 對數週期天線：主桿上由長到短的振子 */}
    <group position={[7.3, 0, -5.4]}><Cyl a={[.3, .34, .1]} p={[0, .2, 0]} m="darksteel" /><Cyl a={[.05, .05, 1.6]} p={[0, 1, 0]} m="wood" />
      <group position={[0, 1.85, 0]}><Cyl a={[.035, .035, 1.2]} axis="x" p={[.1, 0, 0]} m="alu" /><Mesh g={weld('lpda', () => range(8).map(i => new THREE.CylinderGeometry(.016, .016, 1.15 - i * .12, 8).rotateX(Math.PI / 2).translate(-.42 + i * .15, 0, 0)))} m="alu" /></group>
      <Pipe pts={[[-.5, 1.85, 0], [-.6, 1.6, 0], [-.6, .25, 0], [-.6, .2, 1.4]]} d={.035} m="rubber" /></group>
    <Person p={[11.4, 0, -2.6]} r={-2.6} suit="blue" /><Tool a={[1, 1.3, .7]} p={[10, 0, -2.6]} accent="blue" tower={false} />
  </Part>
}

/* ---------- 組裝線：輸送帶上三種完成度 ---------- */
const LINE: V3[] = [[-15.3, 1.32, 3.4], [-5.2, 1.32, 3.4]]
function Assembly() {
  return <Part id="drone-assembly" explode={[-1.8, 0, 1.6]} label={[-10.3, 2.9, 3.4]} view={[.2, .65, 1]} dist={13}>
    <Pad x={-10.3} z={3.7} w={11} d={8} m="yellow" />
    <Box a={[10.6, .1, 1.5]} p={[-10.25, .76, 3.4]} m="rubber" />
    {[-.8, .8].map(z => <Box key={z} a={[10.6, .2, .09]} p={[-10.25, .76, 3.4 + z]} m="alu" bevel={.02} />)}
    <Many a={[.12, .7, 1.4]} at={range(8).map(i => [-15.3 + i * 1.44, .35, 3.4] as V3)} m="grey" />
    {[-15.55, -4.95].map(x => <Cyl key={x} a={[.14, .14, 1.55]} axis="z" p={[x, .74, 3.4]} m="steel" />)}
    {([1, 2, 3, 1, 2, 3] as const).map((st, i) => <Mover key={i} path={LINE} speed={.35} offset={(i + .3) / 6} face={false}><Drone s={1.02} stage={st} /></Mover>)}
    {/* 工作台、零件架與手臂 */}
    {[-13.8, -10.6, -7.4].map((x, i) => <group key={x}><Bench p={[x, 0, 5.7]} a={[2.1, .9, 1.1]} />
      <Box a={[.34, .14, .26]} p={[x - .7, 1.02, 5.7]} m={(['blue', 'teal', 'orange'] as const)[i]} /><Many shape="cyl" a={[.07, .07, .09]} at={range(4).map(k => [x + .45 + (k % 2) * .2, .99, 5.5 + Math.floor(k / 2) * .22] as V3)} m="anod" />
      <Drone p={[x - .05, 1.46, 5.75]} s={.6} stage={([1, 2, 3] as const)[i]} r={.3} />
      <Person p={[x + .2, 0, 6.75]} r={3.14} suit="blue" /></group>)}
    <group position={[-12, 0, 1.4]}><Box a={[2.6, .06, .6]} p={[0, .5, 0]} m="grey" /><Box a={[2.6, .06, .6]} p={[0, 1.2, 0]} m="grey" /><Many a={[.07, 1.8, .07]} at={[[-1.3, .9, -.27], [1.3, .9, -.27], [-1.3, .9, .27], [1.3, .9, .27]]} m="darksteel" />
      <Many a={[.42, .3, .45]} at={range(8).map(i => [-.98 + (i % 4) * .65, .68 + Math.floor(i / 4) * .7, 0] as V3)} m="blue" /></group>
    <group position={[-7.5, 0, 1.6]}><Cyl a={[.32, .4, .5]} p={[0, .25, 0]} m="orange" /><Rod from={[0, .5, 0]} to={[0, 1.8, .2]} d={.13} m="orange" /><Ball a={.19} p={[0, 1.8, .2]} m="anod" /><Rod from={[0, 1.8, .2]} to={[0, 2.05, 1.35]} d={.1} m="orange" /><Ball a={.13} p={[0, 2.05, 1.35]} m="anod" /><Rod from={[0, 2.05, 1.35]} to={[0, 1.82, 1.7]} d={.07} m="anod" /></group>
  </Part>
}

/* ---------- 抗風測試：風扇牆 → 蜂巢整流格柵 → 受風無人機 ---------- */
const fanAt = (i: number): V3 => [0, .65 + Math.floor(i / 3) * 1.02, -1.04 + (i % 3) * 1.04]
function WindTunnel() {
  const grid = useMemo(() => [range(11).map(i => [0, 1.55, -1.5 + i * .3] as V3), range(11).map(i => [0, .1 + i * .29, 0] as V3)], [])
  const streams = useMemo(() => [[1.0, -.8], [1.5, .5], [2.1, -.3], [2.5, .9], [.8, .9], [2.0, -1.1]] as [number, number][], [])
  return <Part id="wind-tunnel" explode={[0, 0, 2.6]} label={[.1, 3.6, 3.6]} view={[.15, .5, 1]} dist={11}>
    <Pad x={-.4} z={3.9} w={8} d={5.6} m="blue" />
    <group position={[-3.6, 0, 3.9]}>
      <Box a={[.5, .14, 3.4]} p={[0, .07, 0]} m="darksteel" />
      {range(4).map(i => <Box key={'v' + i} a={[.4, 3.1, .08]} p={[0, 1.65, -1.56 + i * 1.04]} m="enamel" />)}
      {range(4).map(i => <Box key={'h' + i} a={[.4, .08, 3.2]} p={[0, .14 + i * 1.02, 0]} m="enamel" />)}
      <Mesh g={geo('fan-rings', () => mergeGeometries(range(9).map(i => new THREE.LatheGeometry([[.43, -.13], [.49, -.13], [.49, .13], [.43, .13], [.43, -.13]].map(q => new THREE.Vector2(...q as [number, number])), 28).toNonIndexed().rotateZ(Math.PI / 2).translate(0, fanAt(i)[1], fanAt(i)[2]))))} m="darksteel" />
      {range(9).map(i => <group key={i} position={fanAt(i)}>
        <Spin axis="x" speed={9}><Mesh g={geo('fan', () => mergeGeometries(range(5).map(k => box([.05, .34, .2], [0, 0, 0]).rotateY(.6).translate(0, .23, 0).rotateX(k * 1.2566))))} m="anod" /><Turn pts={disc(.09, .14)} axis="x" m="darksteel" seg={16} /></Spin></group>)}
    </group>
    <group position={[-2.4, 0, 3.9]}><Many a={[.3, 3, .025]} at={grid[0]} m="alu" /><Many a={[.3, .025, 3.02]} at={grid[1]} m="alu" />{[-1.55, 1.55].map(z => <Box key={z} a={[.36, 3.05, .1]} p={[0, 1.55, z]} m="darksteel" />)}</group>
    {/* 測試段：後方透明擋板、支架上的無人機、力量感測座 */}
    <Box a={[4.6, 2.8, .05]} p={[.5, 1.5, 2.25]} m="glass" shadow={false} />
    {[-1.8, .5, 2.8].map(x => <Box key={x} a={[.09, 2.95, .09]} p={[x, 1.47, 2.25]} m="darksteel" />)}<Box a={[4.7, .09, .09]} p={[.5, 2.95, 2.25]} m="darksteel" />
    <Cyl a={[.45, .5, .18]} p={[.6, .09, 3.9]} m="anod" /><Rod from={[.6, .18, 3.9]} to={[.6, 1.55, 3.9]} d={.07} m="steel" /><Box a={[.24, .18, .24]} p={[.6, 1.5, 3.9]} m="orange" bevel={.03} />
    <group position={[.6, 2.1, 3.9]} rotation={[0, 0, -.16]}><Drone s={1.25} spin={14} r={Math.PI / 2} /></group>
    {streams.map(([y, z], i) => <Mover key={i} path={[[-2.2, y, 3.9 + z], [-.7, y, 3.9 + z], [.6, y + .35, 3.9 + z], [2.9, y - .1, 3.9 + z]]} speed={2.6} offset={i * .17}><Box a={[.045, .045, .7]} m="cyan" shadow={false} /></Mover>)}
    <Tool a={[1.3, 1.25, .8]} p={[2.9, 0, 6]} r={-.3} accent="blue" tower={false} /><Person p={[2.7, 0, 6.9]} r={2.9} suit="white" />
  </Part>
}

/* ---------- 地面控制站：側面打開的指揮車、天線桿、操作員 ---------- */
const wheels = (r: number, w: number) => mergeGeometries([-1.4, 1.9].flatMap(x => [-.95, .95].map(z => new THREE.CylinderGeometry(r, r, w, 24).rotateX(Math.PI / 2).translate(x, .42, z))))
function Ground() {
  return <Part id="ground-control" explode={[1.2, 0, 3]} label={[7.6, 4.1, 4]} view={[.12, .24, 1]} dist={9}>
    <Pad x={7.7} z={4.3} w={5.8} d={6} m="teal" />
    <group position={[7.5, 0, 3.6]}>
      {/* 車廂（開放側面）與車頭 */}
      <Shell a={[3.4, 2.1, 2]} p={[-.3, 1.75, 0]} open={['z+']} m="white" th={.09} />
      <Box a={[1.1, 1.45, 2]} p={[2, 1.43, 0]} m="white" bevel={.22} /><Box a={[.05, .55, 1.7]} p={[2.55, 1.75, 0]} m="glass" /><Box a={[.6, .5, .03]} p={[2.1, 1.75, 1.005]} m="glass" />
      <Box a={[4.9, .22, 1.9]} p={[.25, .62, 0]} m="graphite" bevel={.04} /><Box a={[3.42, .14, 2.02]} p={[-.3, .84, 0]} m="enamel" />
      <Mesh g={geo('tyres', () => wheels(.42, .3))} m="rubber" /><Mesh g={geo('hubs', () => wheels(.2, .32))} m="alu" />
      {/* 控制台、多螢幕與操作員 */}
      <Box a={[2.8, .08, .65]} p={[-.3, 1.36, -.55]} m="anod" /><Box a={[2.8, .46, .1]} p={[-.3, 1.1, -.82]} m="grey" />
      {[-1.25, -.3, .65].map((x, i) => <group key={x} position={[x, 1.75, -.8]}><Box a={[.85, .55, .06]} m="graphite" bevel={.02} /><Box a={[.76, .47, .02]} p={[0, 0, .035]} m="ink" />
        {i === 1 ? <><Ring a={[.14, .012]} p={[0, 0, .05]} m="cyan" /><Box a={[.5, .012, .008]} p={[0, 0, .05]} m="lime" /></> : range(4).map(k => <Box key={k} a={[.5 - (k * 17 % 3) * .1, .035, .008]} p={[-.06, .14 - k * .09, .05]} m={i ? 'lime' : 'cyan'} shadow={false} />)}</group>)}
      {[-.9, .4].map(x => <group key={x} position={[x, .9, .12]} scale={.68}><Box a={[.5, .5, .5]} p={[0, .25, .05]} m="anod" bevel={.08} /><Cyl a={[.19, .2, .6]} p={[0, .82, 0]} m="blue" /><Ball a={.17} p={[0, 1.3, 0]} m="skin" /><Box a={[.5, .1, .12]} p={[0, .94, -.2]} m="blue" /></group>)}
      {/* 車頂天線桿與衛星碟 */}
      <Cyl a={[.07, .09, 1.6]} p={[-1.7, 3.55, -.6]} m="steel" /><Cyl a={[.04, .04, .7]} p={[-1.7, 4.6, -.6]} m="alu" /><Box a={[.5, .36, .08]} p={[-1.7, 4.15, -.5]} m="shell" bevel={.02} /><Ball a={.08} p={[-1.7, 4.98, -.6]} m="red" />
      <group position={[.5, 3.15, -.2]}><Cyl a={[.06, .06, .35]} p={[0, -.15, 0]} m="darksteel" /><group rotation={[.7, 0, 0]}><Turn pts={[[0, 0], [.3, .03], [.55, .14], [.55, .17], [.3, .07], [0, .04]]} m="white" /><Cyl a={[.015, .015, .4]} p={[0, .22, 0]} m="steel" /><Ball a={.06} p={[0, .42, 0]} m="anod" /></group></group>
    </group>
    <Person p={[9.3, 0, 6.3]} r={1.2} suit="teal" helmet="yellow" /><Box a={[.42, .05, .24]} p={[9.62, 1.12, 6.42]} m="graphite" bevel={.02} />
    <Box a={[1, .6, .7]} p={[6, .3, 6]} m="enamelDark" bevel={.08} /><Box a={[1.02, .05, .72]} p={[6, .42, 6]} m="alu" />
  </Part>
}

/* ---------- 戶外試飛場：防護網、起降墊、航線、標桿 ---------- */
const RX = 17.6 // 場中心
const ROUTE: V3[] = [[RX - 3.4, 2.6, 4], [RX + 3.2, 3.5, 3.2], [RX + 3.2, 4.3, -3.6], [RX, 3.6, -5.6], [RX - 3.4, 3, -3], [RX - 3.4, 2.6, 4]]
const CONES = [[-3.6, 6.6], [3.6, 6.6], [3.6, .6], [-3.6, -.6], [-3.6, -6.6]]
const dashGeo = () => geo('dash', () => mergeGeometries(ROUTE.slice(1).flatMap((b, i) => { const a = new THREE.Vector3(...ROUTE[i]), d = new THREE.Vector3(...b).sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  return range(9).map(k => new THREE.CylinderGeometry(.022, .022, len * .4 / 9, 6).applyQuaternion(q).translate(...a.clone().addScaledVector(d, (k + .4) / 9).toArray())) })))
function Range() {
  const posts = useMemo(() => [-4.8, 0, 4.8].flatMap(x => [-8, -2.7, 2.7, 8].map(z => [x, z] as [number, number])).filter(([x, z]) => x !== 0 || Math.abs(z) === 8), [])
  const net = useMemo(() => {
    const vx: V3[] = [], vz: V3[] = []
    for (let x = -4.2; x < 4.3; x += .6) vx.push([x, 2.7, -8])
    for (let z = -7.4; z < 7.5; z += .6) { vz.push([4.8, 2.7, z]); vz.push([-4.8, 2.7, z]) }
    return [vx, vz] as const
  }, [])
  return <Part id="flight-range" explode={[2.8, 0, 0]} label={[RX + 1.6, 6.1, -5]} view={[.35, .55, 1]} dist={20}>
    <group position={[RX, 0, 0]}>
      <Box a={[10.4, .2, 17.4]} p={[0, -.09, 0]} m="grass" />
      <Many shape="cyl" a={[.07, .09, 5.4]} at={posts.map(([x, z]) => [x, 2.7, z] as V3)} m="darksteel" shadow /><Many shape="cyl" a={[.09, .09, .14]} at={posts.map(([x, z]) => [x, 5.45, z] as V3)} m="orange" />
      <Many a={[9.6, .025, .025]} at={[1, 2.4, 3.8, 5.3].map(y => [0, y, -8] as V3)} m="grey" /><Many a={[.025, .025, 16]} at={[1, 2.4, 3.8, 5.3].flatMap(y => [[-4.8, y, 0], [4.8, y, 0]] as V3[])} m="grey" />
      <Many a={[.018, 5.3, .018]} at={net[0]} m="grey" /><Many a={[.018, 5.3, .018]} at={net[1]} m="grey" />
      <Box a={[9.6, .05, .05]} p={[0, 5.4, 8]} m="darksteel" />
      {/* 兩個起降墊 */}
      {[[-1.6, 4], [1.8, -3.6]].map(([x, z], i) => <group key={i} position={[x, .03, z]}><Cyl a={[1.35, 1.35, .04]} m="concrete" seg={40} /><Ring a={[1.1, .05]} r={[Math.PI / 2, 0, 0]} p={[0, .03, 0]} s={[1, 1, .4]} m="yellow" />
        <Box a={[1.15, .02, .2]} p={[0, .035, 0]} m="white" /><Box a={[.2, .02, 1.15]} p={[0, .035, 0]} m="white" /></group>)}
      <Drone p={[1.8, .7, -3.6]} s={1.25} r={.6} />
      {/* 角錐、穿越門與風向袋 */}
      <Many shape="cyl" a={[.04, .24, .6]} at={CONES.map(([x, z]) => [x, .31, z] as V3)} m="orange" shadow /><Many a={[.55, .05, .55]} at={CONES.map(([x, z]) => [x, .03, z] as V3)} m="graphite" />
      <group position={[.3, 0, .6]}>{[-1.2, 1.2].map(x => <Cyl key={x} a={[.06, .06, 2]} p={[x, 1, 0]} m="yellow" />)}<Ring a={[1.2, .07]} arc={Math.PI} p={[0, 2, 0]} m="yellow" /></group>
      <group position={[3.9, 0, -6.8]}><Cyl a={[.04, .04, 3.6]} p={[0, 1.8, 0]} m="steel" />{range(4).map(i => <Cyl key={i} a={[.2 - i * .035, .235 - i * .035, .3]} axis="x" p={[.19 + i * .3, 3.45 - i * .04, 0]} m={i % 2 ? 'white' : 'orange'} open />)}</group>
    </group>
    {/* 飛行路徑：虛線與三架飛行中的無人機 */}
    <Mesh g={dashGeo()} m="amber" shadow={false} />
    {[0, .34, .67].map(o => <Mover key={o} path={ROUTE} speed={1.6} offset={o}><Drone s={1.2} spin={18} /></Mover>)}
    <Hover p={[RX - 1.6, 1.9, 4]}><Drone s={1.25} spin={18} r={.4} /></Hover>
    <Person p={[RX - 3.9, 0, 5.8]} r={2} suit="teal" helmet="yellow" />
  </Part>
}
function Building() {
  return <group raycast={() => null}>
    <Slab a={[28.4, .3, 17.4]} p={[-2.3, -.15, -.0]} grid={1} />
    <Box a={[28.4, 3.2, .2]} p={[-2.3, 1.6, -8.8]} m="shell" /><Box a={[.2, 3.2, 17.4]} p={[-16.4, 1.6, 0]} m="shell" />
    <Box a={[28.4, .14, .22]} p={[-2.3, 3.26, -8.8]} m="cut" /><Box a={[.22, .14, 17.4]} p={[-16.4, 3.26, 0]} m="cut" />
    <Box a={[28.4, .3, .02]} p={[-2.3, -.15, 8.71]} m="cut" />
    <Many a={[1.7, .9, .03]} at={range(7).map(i => [-14.4 + i * 2.6, 2.3, -8.68] as V3)} m="glass" />
    <Many a={[.22, 3.2, .26]} at={range(7).map(i => [-15.7 + i * 3.1, 1.6, -8.65] as V3)} m="grey" />
    {/* 走道標線 */}
    <Many a={[1, .012, .12]} at={range(17).map(i => [-15.2 + i * 1.65, .012, -1] as V3)} m="yellow" />
  </group>
}
const Scene = () => <group><Box a={[40.6, .12, 19]} p={[3, -.37, 0]} m="concrete" /><Building /><Composite /><Smt /><MotorShop /><Emc /><Assembly /><WindTunnel /><Ground /><Range /></group>
const def: SceneDef = { Scene, pos: [13, 30.5, 44.2], target: [3.3, .2, .4], aspect: 1.55, radius: 25, ground: -.44 }
export default def
