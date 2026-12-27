import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Lathe, Many, Part, Pipe, Ring, Shell, Slab, reduced, type V3 } from '../../kit'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'

/* EUV 微影機剖面（概念示意，非原廠圖）。左→右：驅動雷射、光源腔、照明、投影柱、晶圓傳送 */
const DROP: V3 = [-3.55, 1.95, 0]          // 錫滴被擊中的位置
const IF: V3 = [-1.72, 2.75, 0]            // 中間焦點
const RET: V3 = [2.05, 4.28, 0]            // 光罩面（朝下）
const WAF: V3 = [2.05, .98, 0]             // 晶圓面
const FACET: V3 = [-.25, 3.32, 0], PUPIL: V3 = [-.72, 4.02, 0], GRAZE: V3 = [1.12, 3.72, 0]
const M: V3[] = [[2.5, 2.2, 0], [1.72, 3.28, 0], [2.62, 2.95, 0], [1.5, 2.5, 0], [2.42, 1.62, 0], [1.72, 2.02, 0]]

/** 凹面反射鏡：鏡面朝 dir */
function Mirror({ p, w, dir, t = .1 }: { p: V3; w: number; dir: V3; t?: number }) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize())
  const e = new THREE.Euler().setFromQuaternion(q)
  return <group position={p} rotation={[e.x, e.y, e.z]}>
    <Cyl a={[w, w * .92, t]} p={[0, -t / 2 - .012, 0]} m="alu" seg={40} />
    <Cyl a={[w * .94, w * .94, .012]} p={[0, -.006, 0]} m="chrome" seg={40} />
    <Ring a={[w * 1.02, .018]} r={[Math.PI / 2, 0, 0]} p={[0, -t * .6, 0]} m="darksteel" />
    {[0, 2.1, 4.2].map(k => <Box key={k} a={[.05, .09, .05]} p={[Math.cos(k) * w * 1.02, -t * .7, Math.sin(k) * w * 1.02]} m="brass" />)}
  </group>
}
const toward = (a: V3, b: V3, c: V3): V3 => { // 反射鏡法線＝入射與反射方向的角平分線
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c)
  return A.sub(B).normalize().add(C.sub(B).normalize()).toArray() as V3
}

function DriveLaser() {
  return <Part id="drive-laser" explode={[-2.4, 0, .4]} label={[-7.1, 2.35, 0]} view={[-.2, .5, 1]}>
    <Shell a={[3.5, 1.7, 1.9]} p={[-7.1, 1.1, 0]} open={['z+']} m="white" />
    {[0, 1, 2, 3].map(i => <group key={i} position={[-8.35 + i * .84, 1.02, 0]}>
      <Box a={[.66, .86, 1.3]} m="darksteel" bevel={.04} /><Cyl a={[.15, .15, .72]} axis="x" p={[0, .1, .62]} m="glass" />
      <Cyl a={[.065, .065, .7]} axis="x" p={[0, .1, .62]} m="laser" shadow={false} /><Many a={[.03, .3, .02]} at={[-.2, -.1, 0, .1, .2].map(x => [x, -.27, .66] as V3)} m="grey" />
    </group>)}
    <Pipe pts={[[-8.6, 1.72, -.5], [-5.7, 1.72, -.5]]} d={.05} m="blue" /><Pipe pts={[[-8.6, 1.72, -.68], [-5.7, 1.72, -.68]]} d={.05} m="orange" />
    <Cyl a={[.17, .17, .95]} axis="x" p={[-4.9, 1.12, .62]} m="steel" /><Ring a={[.19, .035]} r={[0, Math.PI / 2, 0]} p={[-5.33, 1.12, .62]} m="darksteel" />
    <Box a={[3.6, .22, 2]} p={[-7.1, .13, 0]} m="graphite" />
  </Part>
}
function TinSource() {
  const drops = useRef<THREE.Group>(null), flash = useRef<THREE.Group>(null)
  const xs = [0, 1, 2, 3, 4, 5]
  useFrame(({ clock }) => {
    if (reduced) return
    const t = clock.elapsedTime * .9
    drops.current!.children.forEach((c, i) => { const k = (t + i / 6) % 1; c.position.set(DROP[0], DROP[1], -1.0 + k * 1.0) }) // 慢動作：實機每秒數萬滴
    const f = (t * 6) % 1; flash.current!.scale.setScalar(.55 + .8 * Math.max(0, 1 - f * 2.4))
  })
  return <Part id="tin-source" explode={[-1.1, 0, .9]} label={[-3.5, 3.25, .4]} view={[.15, .35, 1]}>
    <Shell a={[2.1, 2.3, 2.3]} p={[-3.55, 1.95, 0]} open={['z+', 'x+']} m="steel" />
    <Cyl a={[.15, .2, .55]} axis="z" p={[DROP[0], DROP[1], -.85]} m="brass" /><Cyl a={[.24, .24, .3]} axis="z" p={[DROP[0], DROP[1], -1.35]} m="darksteel" />
    <Pipe pts={[[DROP[0], DROP[1], -1.5], [DROP[0], DROP[1], -1.75], [DROP[0], 3.4, -1.75]]} d={.045} m="copper" />
    <group ref={drops}>{xs.map(i => <Ball key={i} a={.032} p={[DROP[0], DROP[1], -.8 + i * .15]} m="chrome" shadow={false} />)}</group>
    <group ref={flash} position={DROP}><Ball a={.13} m="euv" shadow={false} /><Ball a={.22} m="glass" shadow={false} /></group>
    <Cyl a={[.13, .22, .34]} axis="z" p={[DROP[0], DROP[1], .72]} m="grey" /><Box a={[.5, .5, .1]} p={[DROP[0], .92, .6]} m="graphite" bevel={.03} />
    <Beam from={[-4.45, 1.12, .62]} to={[-4.32, 1.55, .1]} d={.035} m="laser" /><Beam from={[-4.32, 1.55, .1]} to={DROP} d={.03} m="laser" />
    <Box a={[1.9, .75, 1.9]} p={[-3.55, .42, 0]} m="graphite" bevel={.05} />
  </Part>
}
function Collector() {
  // 橢球面一段，剖開 90° 看見內側
  const arc = Math.PI * 1.5, prof = (o: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const r = .13 + i * .062; return [r + o * .3, .62 * r * r - o] })
  const axis = new THREE.Vector3(...IF).sub(new THREE.Vector3(...DROP)).normalize()
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis))
  const at = new THREE.Vector3(...DROP).addScaledVector(axis, -.42).toArray() as V3
  return <Part id="collector" explode={[-1.1, 1.75, .9]} label={at.map((n, i) => n + [-.35, .5, .1][i]) as V3} view={[.75, .35, 1]} dist={3.4}>
    <group position={at} rotation={[e.x, e.y, e.z]}>
      <Lathe profile={prof(0)} arc={arc} start={Math.PI * .5} m="chrome" /><Lathe profile={[...prof(.07)].reverse()} arc={arc} start={Math.PI * .5} m="alu" />
      <Ring a={[.89, .035]} arc={arc} r={[-Math.PI / 2, 0, 0]} p={[0, .455, 0]} m="cut" />
      <Ring a={[.14, .03]} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0]} m="brass" />
      {[.9, 2.2, 3.5].map(k => <Box key={k} a={[.09, .16, .09]} p={[Math.cos(k) * .6, .05, Math.sin(k) * .6]} m="darksteel" />)}
    </group>
  </Part>
}
function Illuminator() {
  const facets: V3[] = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j < 18) facets.push([i * .07, 0, j * .07])
  const n1 = toward(IF, FACET, PUPIL), n2 = toward(FACET, PUPIL, GRAZE), eu = (n: V3) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize())); return [e.x, e.y, e.z] as V3 }
  return <Part id="illuminator" explode={[-.3, 2.1, .2]} label={[-.4, 4.55, .5]} view={[-.25, .3, 1]}>
    <Shell a={[2.5, 2.35, 1.9]} p={[-.38, 3.45, 0]} open={['z+']} m="shell" />
    <Cyl a={[.1, .3, .55]} r={[0, 0, -1.16]} p={[-1.75, 2.74, 0]} m="steel" />
    {([[FACET, n1], [PUPIL, n2]] as [V3, V3][]).map(([p, n], i) => <group key={i} position={p} rotation={eu(n)}>
      <Cyl a={[.42, .42, .12]} p={[0, -.09, 0]} m="alu" /><Many a={[.058, .035, .058]} at={facets} m="chrome" /><Ring a={[.42, .02]} r={[Math.PI / 2, 0, 0]} p={[0, -.04, 0]} m="darksteel" /></group>)}
    <Mirror p={GRAZE} w={.24} dir={toward(PUPIL, GRAZE, RET)} />
    <Box a={[.14, 1.2, .3]} p={[-1.35, 3.6, -.55]} m="darksteel" /><Box a={[2, .1, .3]} p={[-.35, 2.52, -.55]} m="darksteel" />
  </Part>
}
function ReticleStage() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.position.z = Math.sin(clock.elapsedTime * 1.3) * .16 }) // 掃描曝光，光罩與晶圓反向運動
  return <Part id="reticle-stage" explode={[.2, 2.7, 0]} label={[2.05, 5.15, .5]} view={[.5, -.12, 1]} dist={3.6}>
    <Box a={[1.9, .3, 1.7]} p={[2.05, 4.95, 0]} m="alu" bevel={.04} />
    <Many a={[.12, .1, 1.6]} at={[[1.35, 4.75, 0], [2.75, 4.75, 0]]} m="darksteel" /><Many a={[.2, .06, .09]} at={Array.from({ length: 24 }, (_, i) => [i % 2 ? 2.75 : 1.35, 4.68, -.7 + Math.floor(i / 2) * .127] as V3)} m="copper" />
    <group ref={g}><Box a={[1.35, .16, .8]} p={[2.05, 4.56, 0]} m="white" bevel={.03} /><Box a={[.56, .09, .56]} p={[2.05, 4.42, 0]} m="graphite" />
      <Box a={[.5, .06, .5]} p={[2.05, 4.33, 0]} m="darksteel" /><Box a={[.4, .01, .34]} p={[2.05, 4.295, 0]} m="gold" /></group>
  </Part>
}
function Projection() {
  const chain = [RET, ...M, WAF]
  return <Part id="projection" explode={[1.9, .5, .6]} label={[2.95, 3.1, .5]} view={[.35, .15, 1]}>
    <Shell a={[2.1, 2.65, 1.7]} p={[2.08, 2.5, 0]} open={['z+']} m="alu" th={.1} />
    {M.map((p, i) => <Mirror key={i} p={p} w={[.22, .2, .2, .24, .24, .36][i]} dir={toward(chain[i], p, chain[i + 2])} />)}
    <Many a={[.06, 2.4, .06]} at={[[1.2, 2.5, -.6], [2.95, 2.5, -.6]]} m="cut" />
  </Part>
}
/** EUV 光路：爆炸後各零件分開，光路只在收合時顯示 */
function LightPath() {
  const on = useStage(s => s.explode < .05 && (!s.part || !['drive-laser', 'wafer-handler'].includes(s.part)))
  const chain = [DROP, IF, FACET, PUPIL, GRAZE, RET, ...M, WAF]
  return on ? <group raycast={() => null}>{chain.slice(1).map((q, i) => <Beam key={i} from={chain[i]} to={q} d={i < 1 ? .03 : .018} m="euv" />)}</group> : null
}
function Wafer({ p }: { p: V3 }) {
  const dies: V3[] = []; for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) if ((i * .075) ** 2 + (j * .095) ** 2 < .145) dies.push([i * .075, .013, j * .095])
  return <group position={p}><Cyl a={[.44, .44, .018]} m="chrome" seg={56} /><Many a={[.064, .004, .084]} at={dies} m="teal" /></group>
}
function WaferStage() {
  const A = useRef<THREE.Group>(null), B = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime; A.current!.position.set(Math.sin(t * .35) * .16, 0, -Math.sin(t * 1.3) * .2); B.current!.position.set(Math.sin(t * .8) * .1, 0, Math.cos(t * .5) * .14) })
  const Chuck = () => <><Box a={[1.02, .2, 1.02]} p={[0, .84, 0]} m="white" bevel={.03} /><Box a={[1.08, .1, 1.08]} p={[0, .69, 0]} m="darksteel" /><Many a={[.05, .1, .7]} at={[[.54, .84, 0], [-.54, .84, 0]]} m="chrome" /><Wafer p={[0, .955, 0]} /></>
  return <Part id="wafer-stage" explode={[.9, 0, 2.9]} label={[2.7, 1.15, .7]} view={[.3, .75, 1]}>
    <Box a={[4, .28, 2.1]} p={[2.75, .34, 0]} m="graphite" bevel={.03} />
    <Many a={[.17, .03, .17]} at={Array.from({ length: 200 }, (_, i) => [.98 + (i % 20) * .186, .5, -.86 + Math.floor(i / 20) * .19] as V3)} m="copper" />
    <group position={[2.05, 0, 0]}><group ref={A}><Chuck /></group></group>
    <group position={[3.75, 0, 0]}><group ref={B}><Chuck /></group></group>
    <Box a={[.5, .34, .5]} p={[3.75, 1.75, -.3]} m="shell" bevel={.03} /><Cyl a={[.08, .12, .3]} p={[3.75, 1.45, -.02]} m="blue" />
  </Part>
}
function Vacuum() {
  return <Part id="vacuum" explode={[0, 0, -2.6]} label={[4.35, 4.9, -.8]} view={[.35, .4, 1]}>
    <Shell a={[6.5, 5.5, 2.75]} p={[1.6, 2.95, -.05]} open={['z+', 'y+', 'x-']} m="grey" th={.14} />
    {[-.6, 1.4, 3.4].map(x => <group key={x} position={[x, 1.2, -1.62]}><Cyl a={[.34, .34, .5]} axis="z" m="steel" /><Ring a={[.36, .04]} p={[0, 0, .18]} m="darksteel" /><Cyl a={[.24, .24, .5]} p={[0, -.42, -.1]} m="blue" /></group>)}
    <Many a={[.1, 5.4, .1]} at={[[-1.7, 2.95, -1.5], [.5, 2.95, -1.5], [2.6, 2.95, -1.5], [4.8, 2.95, -1.5]]} m="darksteel" shadow />
    <Pipe pts={[[-1.6, .45, -1.75], [4.9, .45, -1.75], [4.9, 5.2, -1.75]]} d={.07} m="teal" />
  </Part>
}
function Handler() {
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) arm.current!.rotation.y = Math.sin(clock.elapsedTime * .7) * 1.1 })
  const Foup = ({ p }: { p: V3 }) => <group position={p}><Box a={[.52, .5, .5]} m="amberglass" bevel={.04} /><Many a={[.42, .008, .4]} at={Array.from({ length: 10 }, (_, i) => [0, -.19 + i * .042, 0] as V3)} m="chrome" /><Box a={[.3, .05, .26]} p={[0, .29, 0]} m="graphite" /><Box a={[.54, .05, .52]} p={[0, -.26, 0]} m="graphite" /></group>
  return <Part id="wafer-handler" explode={[2.3, 0, .3]} label={[6.2, 2.75, .3]} view={[.7, .5, 1]}>
    <Shell a={[1.5, 2.4, 2.5]} p={[5.75, 1.45, 0]} open={['z+', 'y+']} m="white" th={.08} />
    <Box a={[1.6, .2, 2.6]} p={[5.75, .14, 0]} m="graphite" />
    <group position={[5.7, .3, .1]}><Cyl a={[.18, .24, .9]} p={[0, .4, 0]} m="alu" /><group ref={arm} position={[0, .9, 0]}><Box a={[.72, .07, .14]} p={[.3, 0, 0]} m="white" bevel={.02} /><Box a={[.5, .03, .24]} p={[.8, .06, 0]} m="graphite" /><Cyl a={[.2, .2, .012]} p={[.92, .085, 0]} m="chrome" /></group></group>
    {[-.68, .1, .88].map(z => <group key={z}><Box a={[.62, .75, .62]} p={[6.85, .4, z - .1]} m="shell" bevel={.03} /><Foup p={[6.85, 1.06, z - .1]} /></group>)}
  </Part>
}
function Scene() {
  return <group><Slab a={[18.5, .16, 6.4]} p={[-.7, -.06, 0]} m="concrete" grid={.8} />
    <DriveLaser /><TinSource /><Collector /><Illuminator /><ReticleStage /><Projection /><WaferStage /><Vacuum /><Handler /><LightPath /></group>
}
const def: SceneDef = { Scene, pos: [1.6, 7.4, 21], target: [-.75, 2.2, 0], radius: 11 }
export default def
