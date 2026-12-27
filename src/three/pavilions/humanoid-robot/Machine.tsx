/* 人形機器人主機：中央是剖開的整機，兩側展示台放大諧波減速機、滾柱螺桿致動器與靈巧手（概念示意，不仿任何產品） */
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Box, Cyl, Lathe, Many, Mesh, Part, Pipe, reduced, Ring, Spin, type MatName, type V3 } from '../../kit'
import { Aim, Bolts, Cut, disc, Plate, tube, Turn } from '../../kit/solid'
import { type SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Back, Balls, coils, Drum, Lean, Merge, shellPts, Shift, span } from './bits'
import { box, camGeo, chain, cyl, deformRing, range, rbox, ringGearGeo, screwGeo, spurGeo, TAU, trapezoid, type Item, type PP } from './geom'

/* 主機：站立的人形機器人（通用外形）。高約 1.7 m 放大 3.5 倍；胸廓、右側大腿與小腿、左肩剖開 */
const EX_SHOULDER: V3 = [-.85, .2, 0]
const EX_LEG: V3 = [1.0, .05, 0]
/* 關節座標（含展示台高 .4） */
const HIP = .4, KNEE: V3 = [.46, 2.02, .16], ANK: V3 = [.48, .84, 0]
const mx = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]]

/** 合上時才出現的銘牌與印字（貼圖平面不受剖面裁切） */
const Closed = ({ children }: { children: ReactNode }) => useStage(s => s.cut) ? null : <>{children}</>

/** 腿臂的殼件：沿 a→b，外徑由 r0 漸縮到 r1，前後端留出關節空間 */
function Limb({ a, b, r0, r1, gap = .16, th = .032, cut = false, z = 1 }: { a: V3; b: V3; r0: number; r1: number; gap?: number; th?: number; cut?: boolean; z?: number }) {
  const { d, L } = span(a, b), h = L - gap * 2
  const pts = shellPts([[gap, r0 * .8], [gap + h * .12, r0], [gap + h * .45, (r0 * 1.04)], [gap + h * .85, r1], [L - gap, r1 * .86]], th)
  const shell = <><Turn pts={pts} m="white" s={[1, 1, z]} seg={44} />
    <Turn pts={tube(r0 * 1.055, r0 - th, .025)} p={[0, gap + h * .3, 0]} s={[1, 1, z]} m="enamel" seg={44} /><Turn pts={tube(r1 * 1.07, r1 - th, .03)} p={[0, gap + h * .84, 0]} s={[1, 1, z]} m="darksteel" seg={44} />
    <Merge k={`limb-slot${r0}/${L}`} items={() => range(5).map(i => [box(r0 * .9, .016, .014), [0, gap + h * .5 + i * .045, -r0 * 1.035 * z]] as Item)} m="graphite" />
    <Merge k={`limb-screw${r0}/${L}`} items={() => [.12, .7].flatMap(u => [-1, 1].map(s => [cyl(.022, .02, 8), [s * r0 * 1.02, gap + h * u, 0], [0, 0, Math.PI / 2]] as Item))} m="darksteel" /></>
  if (!cut) return <Aim p={a} dir={d}>{shell}</Aim>
  // 剖面在世界座標定義：朝前、垂直於骨頭軸線（Aim 會翻轉局部 z，不能直接用）
  const n = new THREE.Vector3(0, 0, 1), u = new THREE.Vector3(...d).normalize(); n.addScaledVector(u, -n.dot(u)).normalize()
  return <Cut at={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} a={n.toArray() as V3}><Aim p={a} dir={d}>{shell}</Aim></Cut>
}
/** 簡化的小型手（機器人本體用），依材質合併 */
function handParts() {
  const root = new THREE.Matrix4(), white: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = []
  const add = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry, m: THREE.Matrix4) => to.push(g.applyMatrix4(m))
  const pin = (m: THREE.Matrix4) => add(metal, cyl(.02, .046, 10).rotateZ(Math.PI / 2), m)
  add(white, rbox(.22, .26, .11, .045), chain(root, [0, .15, 0])); add(dark, rbox(.16, .16, .03, .012), chain(root, [0, .16, .06]))
  ;[-.075, -.025, .025, .075].forEach((x, i) => {
    const a = chain(root, [x, .29, 0], [.25, 0, -x * .6]), b = chain(a, [0, .13, 0], [.45, 0, 0])
    pin(a); add(dark, rbox(.042, .12, .05, .018), chain(a, [0, .07, 0])); pin(b); add(white, rbox(.038, i % 3 ? .12 : .1, .045, .017), chain(b, [0, .065, 0]))
  })
  const t = chain(root, [-.12, .1, .03], [.4, 0, .75]), t2 = chain(t, [0, .13, 0], [.35, 0, -.25])
  add(dark, rbox(.05, .13, .055, .02), chain(t, [0, .06, 0])); add(white, rbox(.044, .11, .05, .018), chain(t2, [0, .055, 0]))
  return { white, dark, metal }
}
function SmallHand({ p, r }: { p: V3; r: V3 }) {
  const items = (k: 'white' | 'dark' | 'metal') => () => handParts()[k].map(g => [g] as Item)
  return <group position={p} rotation={r}><Merge k="sh-w" items={items('white')} m="white" /><Merge k="sh-d" items={items('dark')} m="graphite" /><Merge k="sh-m" items={items('metal')} m="chrome" shadow={false} /></group>
}
function Arm({ s, elbow, wrist }: { s: number; elbow: V3; wrist: V3 }) {
  const top: V3 = [s * .99, 4.46, 0], { d } = span(elbow, wrist)
  const q = useMemo(() => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize())); return [e.x, e.y, e.z] as V3 }, [d.join()])
  return <group>
    <Limb a={top} b={elbow} r0={.205} r1={.16} gap={.08} />
    <Drum p={elbow} r={.16} w={.36} />
    <Limb a={elbow} b={wrist} r0={.18} r1={.115} gap={.12} />
    <Drum p={wrist} r={.075} w={.2} />
    <SmallHand p={wrist} r={q} />
  </group>
}
/** 胸廓殼：橢圓截面（前後壓扁），前半剖開到鎖骨高度 */
const CHEST = shellPts([[3.86, .36], [4.06, .43], [4.45, .555], [4.85, .6], [5.05, .5], [5.15, .26]], .05), DEPTH = .7
function Torso() {
  return <group>
    <Cut at={[0, 4.98, 0]} a={[0, 0, 1]} b={[0, -1, 0]}>
      <Turn pts={CHEST} s={[1, 1, DEPTH]} m="white" seg={64} />
      <Turn pts={tube(.565, .5, .022)} p={[0, 4.44, 0]} s={[1, 1, DEPTH]} m="darksteel" seg={64} /><Turn pts={tube(.612, .55, .03)} p={[0, 4.86, 0]} s={[1, 1, DEPTH]} m="enamel" seg={64} />
      <Merge k="chest-vent" items={() => range(5).map(i => [box(.34 - i * .02, .018, .02), [0, 4.3 - i * .045, (.53 - i * .026) * DEPTH]] as Item)} m="graphite" />
      <Box a={[.014, .5, .02]} p={[0, 4.68, .59 * DEPTH]} m="graphite" /><Ball a={.04} p={[.3, 4.78, .355]} s={[1, 1, .5]} m="cyan" />
    </Cut>
    <Closed><Plate lines={['AX-01']} a={[.2, .07]} p={[-.2, 4.76, .404]} r={[0, -.22, 0]} /></Closed>
    <Ring a={[.29, .035]} r={[Math.PI / 2, 0, 0]} p={[0, 5.15, 0]} s={[1, DEPTH, 1]} m="graphite" />
    {/* 脊柱與橫向骨架 */}
    <Box a={[.14, 1.3, .08]} p={[0, 4.45, -.26]} m="alu" bevel={.02} />{[3.92, 4.3, 4.86].map((y, i) => <Box key={y} a={[[.52, .72, .98][i], .06, .1]} p={[0, y, -.24]} m="darksteel" bevel={.015} />)}
    <Cyl a={[.07, .07, 1.08]} axis="x" p={[0, 4.86, -.1]} m="alu" />
  </group>
}
function Pelvis() {
  return <group>
    <Turn pts={shellPts([[3.14, .28], [3.24, .43], [3.46, .45], [3.62, .34]], .05)} s={[1, 1, .68]} m="white" />
    <Turn pts={tube(.465, .4, .03)} p={[0, 3.36, 0]} s={[1, 1, .68]} m="enamel" />
    <Box a={[.3, .14, .05]} p={[0, 3.36, .31]} m="graphite" bevel={.02} /><Bolts n={4} R={.085} size={.018} h={.018} p={[0, 3.36, .335]} r={[Math.PI / 2, 0, 0]} m="chrome" />
    <Drum p={[0, 3.74, 0]} axis="y" r={.3} w={.24} />
    <Turn pts={disc(.36, .04)} p={[0, 3.6, 0]} m="alu" />
  </group>
}
function RightShoulder() {
  return <group><Drum p={[.69, 4.86, 0]} r={.23} w={.34} /><Drum p={[.99, 4.84, 0]} axis="z" r={.17} w={.34} /><Drum p={[.99, 4.56, 0]} axis="y" r={.165} w={.22} /></group>
}
function Leg({ s }: { s: number }) { // 合上的左腿
  const hip: V3 = [s * .4, 3.02, 0], k = mx(KNEE, s), a = mx(ANK, s)
  return <group>
    <Drum p={[s * .4, 3.08, 0]} r={.2} w={.32} />
    <Limb a={hip} b={k} r0={.305} r1={.215} />
    <Drum p={k} r={.165} w={.38} />
    <Box a={[.2, .26, .08]} p={[k[0], k[1] - .03, k[2] + .16]} m="enamel" bevel={.035} />
    <Limb a={k} b={a} r0={.245} r1={.14} />
    <Drum p={a} r={.1} w={.3} />
    <Cyl a={[.19, .2, .12]} p={[a[0], .69, 0]} m="white" /><Ring a={[.2, .014]} r={[Math.PI / 2, 0, 0]} p={[a[0], .69, 0]} m="darksteel" />
    <FootShell x={a[0]} />
  </group>
}
/** 腳掌：鋁底板、足趾與足跟蓋、橡膠墊 */
function FootShell({ x }: { x: number }) {
  return <group position={[x, HIP, 0]}>
    <Box a={[.42, .07, .72]} p={[0, .105, .12]} m="alu" bevel={.025} />
    <Box a={[.4, .11, .27]} p={[0, .185, .34]} m="white" bevel={.052} /><Box a={[.36, .09, .14]} p={[0, .175, -.16]} m="white" bevel={.04} />
    <Box a={[.44, .07, .3]} p={[0, .035, .34]} m="rubber" bevel={.025} /><Box a={[.44, .07, .2]} p={[0, .035, -.14]} m="rubber" bevel={.025} />
    <Box a={[.39, .012, .02]} p={[0, .2, .476]} m="enamelDark" />
  </group>
}

/* ---------- 零件 ---------- */
function Head() {
  const cut = useStage(s => s.cut)
  const prof: [number, number][] = [[5.52, .19], [5.6, .31], [5.79, .365], [5.99, .34], [6.13, .23], [6.19, .07]]
  return <Part id="head-sensors" explode={[0, .85, .1]} label={[-.42, 6.2, .1]} view={[.42, .3, 1]} dist={3.4}>
    {/* 頸部：偏擺與俯仰兩軸 */}
    <Drum p={[0, 5.27, 0]} axis="y" r={.15} w={.17} />
    {[1, -1].map(s => <Box key={s} a={[.05, .22, .16]} p={[s * .17, 5.43, 0]} m="enamel" bevel={.02} />)}
    <Drum p={[0, 5.47, 0]} r={.08} w={.42} />
    <Cut at={[0, 5.96, -.06]} a={[0, 1, 0]} b={[0, 0, 1]}>
      <Turn pts={shellPts(prof, .035)} m="white" seg={60} /><Turn pts={tube(.368, .31, .018)} p={[0, 6.0, 0]} m="darksteel" seg={60} />
      <Turn pts={[[0, 6.17], [.1, 6.17], [.08, 6.22], [0, 6.235]]} m="enamel" />
    </Cut>
    <Lathe profile={[[.352, 5.66], [.383, 5.76], [.38, 5.9], [.362, 5.955]]} start={-1.05} arc={2.1} m="graphite" />
    {/* 雙目相機、深度感測 */}
    {[-.14, .14].map(x => <group key={x} position={[x, 5.83, .355]} rotation={[0, x * 2.4, 0]}><Turn pts={tube(.075, .05, .08)} axis="z" m="darksteel" /><Turn pts={disc(.05, .03)} axis="z" p={[0, 0, .01]} m="ink" /><Turn pts={disc(.043, .02)} axis="z" p={[0, 0, .032]} m="lens" /><Ball a={.012} p={[.014, .014, .045]} m="white" /></group>)}
    <Box a={[.22, .055, .03]} p={[0, 5.71, .378]} m="anod" bevel={.01} />{[-.07, 0, .07].map((x, i) => <Cyl key={x} a={[.017, .017, .012]} axis="z" p={[x, 5.71, .395]} m={(['cyan', 'ink', 'red'] as MatName[])[i]} seg={14} />)}
    {[1, -1].map(s => <group key={s} position={[s * .362, 5.79, -.02]}><Turn pts={disc(.12, .05)} axis="x" m="enamel" />
      <Merge k="mic" items={() => [[0, 0], ...range(6).map(i => [.055 * Math.cos(i / 6 * TAU), .055 * Math.sin(i / 6 * TAU)])].map(([y, z]) => [cyl(.014, .012, 8), [0, y, z], [0, 0, Math.PI / 2]] as Item)} m="graphite" p={[s * .027, 0, 0]} /></group>)}
    {/* 頭內的影像處理板（剖開頭頂可見） */}
    {cut && <group position={[0, 5.9, .06]}><Box a={[.44, .025, .34]} m="pcb" /><Box a={[.14, .035, .12]} p={[-.06, .03, 0]} m="ink" /><Many a={[.04, .03, .05]} at={range(4).map(i => [.08 + (i % 2) * .08, .028, i < 2 ? -.07 : .07] as V3)} m="graphite" /><Many a={[.02, .025, .02]} at={range(12).map(i => [-.18 + (i % 6) * .07, .026, i < 6 ? -.14 : .14] as V3)} m="gold" />
      {[-.14, .14].map(x => <Box key={x} a={[.05, .012, .2]} p={[x, -.015, .14]} r={[.25, 0, 0]} m="orange" />)}</group>}
    <Pipe pts={[[.06, 5.5, -.2], [.09, 5.3, -.2], [.07, 5.05, -.22]]} d={.022} bend={.1} m="graphite" /><Pipe pts={[[-.06, 5.5, -.2], [-.09, 5.3, -.2], [-.07, 5.05, -.22]]} d={.018} bend={.1} m="orange" />
  </Part>
}
function ComputeCore() {
  return <Part id="compute-core" explode={[0, .45, 1.8]} label={[-.33, 4.82, .3]} view={[.2, .12, 1]} dist={3.1}>
    <Box a={[.76, .6, .035]} p={[0, 4.57, -.08]} m="enamel" bevel={.012} /><Box a={[.7, .54, .025]} p={[0, 4.57, -.045]} m="pcb" />
    <Merge k="cc-studs" items={() => [-1, 1].flatMap(x => [-1, 1].map(y => [cyl(.022, .07, 6), [x * .32, y * .24, 0], [Math.PI / 2, 0, 0]] as Item))} m="chrome" p={[0, 4.57, -.03]} />
    {/* 主晶片與散熱鰭片 */}
    <Box a={[.27, .27, .03]} p={[-.17, 4.65, -.018]} m="graphite" /><Box a={[.24, .24, .03]} p={[-.17, 4.65, .012]} m="alu" />
    <Merge k="cc-fins" items={() => range(9).map(i => [box(.011, .24, .13), [(i - 4) * .028, 0, 0]] as Item)} m="alu" p={[-.17, 4.65, .09]} />
    <Cyl a={[.012, .012, .34]} axis="x" p={[-.17, 4.69, .11]} m="copper" seg={10} /><Cyl a={[.012, .012, .34]} axis="x" p={[-.17, 4.61, .11]} m="copper" seg={10} />
    {/* 加速晶片、記憶體、電容與連接器 */}
    <Box a={[.17, .17, .025]} p={[.16, 4.72, -.02]} m="ink" /><Box a={[.1, .1, .015]} p={[.16, 4.72, -.004]} m="gold" />
    <Many a={[.07, .045, .02]} at={[[.31, 4.78, -.022], [.31, 4.71, -.022], [.31, 4.64, -.022], [.02, 4.78, -.022]]} m="ink" />
    <Many shape="cyl" a={[.017, .017, .05]} at={range(7).map(i => [-.3 + i * .04, 4.44, -.008] as V3)} m="chrome" /><Many a={[.025, .016, .012]} at={range(20).map(i => [-.3 + (i % 10) * .034, 4.385 - Math.floor(i / 10) * .032, -.028] as V3)} m="graphite" />
    <Many a={[.085, .05, .06]} at={range(6).map(i => [-.29 + i * .115, 4.315, -.008] as V3)} m="white" /><Many a={[.065, .016, .02]} at={range(6).map(i => [-.29 + i * .115, 4.315, .03] as V3)} m="gold" />
    {/* 風扇 */}
    <group position={[.2, 4.49, .02]}><Turn pts={tube(.13, .112, .075)} axis="z" m="graphite" /><Turn pts={disc(.12, .012)} axis="z" p={[0, 0, -.045]} m="anod" />
      <Spin speed={9} axis="z"><Turn pts={disc(.035, .06)} axis="z" m="darksteel" />{range(7).map(i => <group key={i} rotation={[0, 0, i / 7 * TAU]}><Box a={[.075, .028, .008]} p={[.065, 0, 0]} r={[.6, 0, 0]} m="grey" /></group>)}</Spin></group>
    {/* 對外線束 */}
    {([[-1, 'orange'], [1, 'blue']] as [number, MatName][]).map(([s, m]) => <Pipe key={m} pts={[[s * .29, 4.32, .02], [s * .29, 4.24, .06], [s * .44, 4.32, -.04], [s * .48, 4.74, -.08]]} d={.022} bend={.08} m={m} />)}
    <Pipe pts={[[.06, 4.3, .03], [.06, 4.25, .09], [.33, 4.2, .02], [.3, 3.86, -.2]]} d={.02} bend={.07} m="yellow" />
  </Part>
}
function Battery() {
  const xs = range(6).map(i => -.2 + i * .08), Z = [-.07, .075]
  return <Part id="battery-pack" explode={[0, -.3, 2.1]} label={[.34, 4.05, .34]} view={[.3, .3, 1]} dist={2.7}>
    <Box a={[.54, .035, .32]} p={[0, 3.89, -.01]} m="anod" bevel={.01} /><Box a={[.54, .34, .025]} p={[0, 4.06, -.16]} m="anod" />
    {[1, -1].map(s => <Box key={s} a={[.025, .31, .32]} p={[s * .258, 4.06, -.01]} m="anod" bevel={.008} />)}
    {Z.map(z => <group key={z}><Many shape="cyl" a={[.038, .038, .24]} at={xs.map(x => [x, 4.035, z] as V3)} m="teal" /><Many shape="cyl" a={[.039, .039, .012]} at={xs.map(x => [x, 4.12, z] as V3)} m="white" />
      <Many shape="cyl" a={[.016, .016, .016]} at={xs.map(x => [x, 4.163, z] as V3)} m="chrome" /><Many a={[.11, .009, .042]} at={[0, 2, 4].map(i => [(xs[i] + xs[i + 1]) / 2, 4.173, z] as V3)} m="copper" /></group>)}
    <Many a={[.04, .009, .15]} at={[1, 3].map(i => [(xs[i] + xs[i + 1]) / 2, 4.176, 0] as V3)} m="copper" />
    <Box a={[.5, .025, .3]} p={[0, 3.918, -.01]} m="rubber" />
    {/* 電池管理板與輸出端子 */}
    <Box a={[.26, .09, .015]} p={[0, 4.19, -.155]} m="pcb" /><Box a={[.05, .05, .02]} p={[-.05, 4.19, -.14]} m="ink" />
    <Box a={[.07, .05, .06]} p={[.2, 4.2, -.02]} m="red" /><Box a={[.07, .05, .06]} p={[-.2, 4.2, -.02]} m="graphite" />
    <Cut at={[0, 4.0, .11]}><Box a={[.54, .34, .03]} p={[0, 4.06, .165]} m="enamel" bevel={.012} /><Bolts n={4} R={.22} size={.018} h={.016} p={[0, 4.06, .18]} r={[Math.PI / 2, 0, 0]} m="chrome" /></Cut>
    <Closed><Plate lines={['BATTERY', '48 V']} a={[.22, .11]} p={[0, 4.06, .183]} /></Closed>
  </Part>
}
/** 左肩：三軸旋轉關節。最內側的俯仰軸剖開 1/4，看得到編碼器、無框馬達、諧波齒、交叉滾子軸承與輸出法蘭 */
function Shoulder() {
  return <Part id="shoulder-joint" explode={EX_SHOULDER} label={[-1.12, 5.22, .1]} view={[-.22, .42, 1]} dist={2.5}>
    {/* 只剖外殼、定子與輸出法蘭；轉子、線圈與齒輪保留完整，才分得出層次 */}
    <Cut at={[-.69, 4.86, 0]} a={[0, 0, 1]} b={[0, 1, 0]}>
      <group position={[-.69, 4.86, 0]} rotation={[0, 0, Math.PI / 2]}>
        <Turn pts={tube(.25, .226, .34)} m="white" /><Turn pts={tube(.262, .234, .035)} p={[0, -.13, 0]} m="enamel" />
        <Turn pts={disc(.226, .025, .05)} p={[0, -.162, 0]} m="alu" /><Turn pts={tube(.226, .205, .1)} p={[0, -.05, 0]} m="darksteel" />
        <Turn pts={tube(.238, .2, .03)} p={[0, .128, 0]} m="turned" /><Turn pts={disc(.225, .04, .09)} p={[0, .168, 0]} m="steel" />
      </group>
    </Cut>
    <group position={[-.69, 4.86, 0]} rotation={[0, 0, Math.PI / 2]}>
      <Turn pts={disc(.16, .012, .05)} p={[0, -.135, 0]} m="graphite" /><Box a={[.05, .02, .08]} p={[.11, -.12, 0]} m="pcb" />
      <Merge k="sh-coil" items={() => coils(14, .178, .044, .048, .13)} m="copper" r={[-Math.PI / 2, 0, 0]} p={[0, -.05, 0]} />
      <Turn pts={tube(.132, .07, .1)} p={[0, -.05, 0]} m="alu" /><Turn pts={tube(.148, .132, .095)} p={[0, -.05, 0]} m="magnetN" />
      <Turn pts={disc(.045, .34)} m="steel" />
      <Mesh g={ringGearGeo(.222, .174, 40, .0065, .008, .05)} p={[0, .06, 0]} r={[Math.PI / 2, 0, 0]} m="darksteel" />
      <Mesh g={spurGeo(.165, 38, .048, .152)} p={[0, .063, 0]} r={[Math.PI / 2, 0, 0]} m="brass" />
      <Turn pts={tube(.153, .143, .09)} p={[0, .04, 0]} m="chrome" /><Ring a={[.125, .014]} r={[Math.PI / 2, 0, 0]} p={[0, .068, 0]} m="chrome" />
      <Turn pts={disc(.108, .05, .045)} p={[0, .068, 0]} m="enamel" />
      <Bolts n={10} R={.19} size={.014} h={.014} p={[0, .188, 0]} m="chrome" />
    </group>
    <Drum p={[-.99, 4.84, 0]} axis="z" r={.17} w={.34} />
    <Drum p={[-.99, 4.56, 0]} axis="y" r={.165} w={.22} />
    <Box a={[.1, .2, .2]} p={[-.89, 4.86, -.1]} m="alu" bevel={.03} />
  </Part>
}
/** 關節座之間的小型線性致動器：馬達、螺桿、螺帽、推桿、兩端耳軸 */
function MiniAct({ a, b, r = .075 }: { a: V3; b: V3; r?: number }) {
  const { d, L } = span(a, b)
  return <Aim p={a} dir={d}>
    <Ring a={[r * .5, r * .24]} m="steel" /><Cyl a={[r * .3, r * .3, r * 2.4]} axis="z" m="darksteel" seg={10} />
    <Cyl a={[r, r, L * .34]} p={[0, L * .23, 0]} m="anod" /><Cyl a={[r * 1.04, r * 1.04, L * .1]} p={[0, L * .2, 0]} m="copper" /><Cyl a={[r * 1.12, r * 1.12, .025]} p={[0, L * .41, 0]} m="alu" />
    <Mesh g={screwGeo(r * .36, r * .18, r * .55, L * .3, 16)} p={[0, L * .56, 0]} m="chrome" /><Cyl a={[r * .78, r * .78, L * .09]} p={[0, L * .58, 0]} m="brass" />
    <Cyl a={[r * .45, r * .45, L * .32]} p={[0, L * .78, 0]} m="turned" seg={16} />
    <group position={[0, L, 0]}><Ring a={[r * .5, r * .24]} m="steel" /><Cyl a={[r * .3, r * .3, r * 2.4]} axis="z" m="darksteel" seg={10} /></group>
  </Aim>
}
function HipKnee() {
  const hip: V3 = [.4, 3.02, 0]
  return <Part id="hip-knee" explode={EX_LEG} label={[.95, 2.45, .2]} view={[.5, .1, 1]} dist={4.6}>
    <Drum p={[.4, 3.08, 0]} r={.2} w={.32} />
    <Limb a={hip} b={KNEE} r0={.31} r1={.22} cut />
    {/* 大腿內部：骨架、膝關節線性致動器、驅動板與線束 */}
    <MiniAct a={[.4, 2.95, -.02]} b={[.45, 2.16, .06]} r={.085} />
    {[-1, 1].map(s => <Pipe key={s} pts={[[.4 + s * .13, 2.95, -.09], [.46 + s * .11, 2.08, .08]]} d={.025} m="alu" />)}
    <Box a={[.14, .24, .02]} p={[.43, 2.55, -.13]} r={[.14, 0, 0]} m="pcb" /><Box a={[.05, .05, .025]} p={[.43, 2.57, -.112]} m="ink" />
    <Pipe pts={[[.3, 3.0, .02], [.3, 2.55, -.03], [.34, 2.08, .1], [.34, 1.9, .06]]} d={.019} bend={.2} m="orange" /><Pipe pts={[[.53, 3.0, -.04], [.57, 2.55, -.06], [.57, 2.1, .08], [.56, 1.9, .05]]} d={.016} bend={.2} m="blue" />
    <Drum p={KNEE} r={.17} w={.4} />
    <Limb a={KNEE} b={ANK} r0={.25} r1={.15} cut />
    {[-1, 1].map(s => <MiniAct key={s} a={[.47 + s * .065, 1.84, .1]} b={[.48 + s * .065, .98, -.04]} r={.048} />)}
    <Pipe pts={[[.34, 1.9, .06], [.37, 1.45, -.03], [.42, .95, -.05]]} d={.017} bend={.2} m="orange" />
    <Box a={[.05, .8, .035]} p={[.48, 1.45, -.06]} r={[.12, 0, 0]} m="alu" bevel={.01} />
  </Part>
}
function FootSensor() {
  const x = ANK[0]
  return <Part id="foot-sensor" explode={[.85, 0, .75]} label={[.92, .75, .25]} view={[.9, .62, .85]} dist={2.1}>
    <Drum p={ANK} r={.1} w={.3} />
    <Cyl a={[.07, .09, .1]} p={[x, .745, 0]} m="steel" />
    {/* 六軸力感測器：外環、十字彈性樑與應變片 */}
    <Shift by={[0, .25, 0]}><Cut at={[x, .64, 0]}><Turn pts={disc(.2, .03)} p={[x, .708, 0]} m="alu" /><Turn pts={tube(.215, .19, .1)} p={[x, .645, 0]} m="white" /></Cut>
      <Bolts n={6} R={.14} size={.018} h={.016} p={[x, .722, 0]} m="chrome" /></Shift>
    <Shift by={[0, .1, 0]}><Turn pts={tube(.182, .15, .065)} p={[x, .625, 0]} m="steel" /><Turn pts={disc(.055, .07)} p={[x, .63, 0]} m="steel" />
      {[0, 1].map(i => <Box key={i} a={[.31, .04, .045]} p={[x, .63, 0]} r={[0, i * Math.PI / 2 + .6, 0]} m="steel" />)}
      {range(4).map(i => { const a = i * Math.PI / 2 - .6; return <Box key={i} a={[.05, .006, .028]} p={[x + .09 * Math.cos(a), .654, .09 * Math.sin(a)]} r={[0, -a, 0]} m="gold" /> })}</Shift>
    <Turn pts={disc(.19, .035)} p={[x, .575, 0]} m="alu" />
    <Pipe pts={[[x - .2, .63, -.05], [x - .24, .7, -.09], [x - .1, .85, -.12]]} d={.014} bend={.06} m="graphite" />
    <FootShell x={x} />
    {/* 腳底壓力感測點 */}
    <Many shape="cyl" a={[.032, .032, .012]} at={[[x - .13, .547, .14], [x + .13, .547, .14], [x - .13, .547, .02], [x + .13, .547, .02]]} m="gold" />
  </Part>
}
function Platform() {
  return <group>
    <Turn pts={disc(2.0, .3)} p={[0, .15, 0]} m="enamelDark" seg={88} /><Turn pts={disc(1.9, .1)} p={[0, .35, 0]} m="floor" seg={88} />
    <Turn pts={tube(1.93, 1.88, .03)} p={[0, .31, 0]} m="chrome" seg={88} /><Bolts n={24} R={1.78} size={.025} h={.014} p={[0, .4, 0]} />
    <Box a={[1.3, .2, .1]} p={[0, .16, 1.97]} m="graphite" bevel={.02} /><Plate lines={['HUMANOID · SCALE ×3.5']} a={[1.22, .15]} p={[0, .16, 2.022]} />
    <Ring a={[1.1, .008]} r={[Math.PI / 2, 0, 0]} p={[0, .401, 0]} m="enamel" />
  </group>
}
function Robot() {
  return <group>
    <Platform />
    <Back>
      <Torso /><Pelvis /><RightShoulder />
      <Arm s={1} elbow={[1.12, 3.72, .06]} wrist={[1.14, 4.02, .86]} />
      <Shift by={EX_SHOULDER}><Arm s={-1} elbow={[-1.08, 3.66, -.02]} wrist={[-1.13, 2.84, .2]} /></Shift>
      <Leg s={-1} />
    </Back>
    <Head /><ComputeCore /><Battery /><Shoulder /><HipKnee /><FootSensor />
  </group>
}

/* 三座放大教具：諧波減速機、行星滾柱螺桿致動器、靈巧手。各自放在展示台上，拆解時沿組裝方向分層 */
/** 展示台：底座、立柱、托架頂板與銘牌 */
function Stand({ h, r, lines, plate = [r * 1.15, .27] }: { h: number; r: number; lines: string[]; plate?: [number, number] }) {
  return <group>
    <Turn pts={disc(r, .16)} p={[0, .08, 0]} m="enamelDark" /><Turn pts={tube(r * .96, r * .9, .03)} p={[0, .17, 0]} m="chrome" />
    <Turn pts={disc(r * .55, h - .28)} p={[0, .14 + (h - .28) / 2, 0]} m="enamel" /><Turn pts={disc(r * .8, .12)} p={[0, h - .06, 0]} m="alu" />
    <Bolts n={10} R={r * .72} size={.035} h={.03} p={[0, .16, 0]} />
    <Box a={[plate[0] + r * .1, plate[1] + .07, .1]} p={[0, .34, r * .9]} r={[-.25, 0, 0]} m="graphite" bevel={.02} /><Plate lines={lines} a={plate} p={[0, .353, r * .9 + .052]} r={[-.25, 0, 0]} />
  </group>
}

/* ---------- 諧波減速機（軸向沿 z，前方為齒面）。柔輪固定、剛輪輸出 ---------- */
const M = .062, ZF = 30, ZC = 32, RF = M * ZF / 2, RC = M * ZC / 2, W = M // 柔輪變形量＝(剛輪齒數−柔輪齒數)×模數÷2
const CUP: PP[] = [[.2, -.84], [.36, -.84], [.36, -.79], [.84, -.79], [.87, -.74], [.87, -.21, 0, .95], [RF, -.17, 1, 1], [RF, .17, 1, 1], [.84, .17, 0, 1], [.84, -.17, 0, 1], [.84, -.21, 0, .95], [.84, -.72], [.81, -.76], [.2, -.76]]
const RACE: PP[] = [[.792, -.13, 0, 1], [.838, -.13, 0, 1], [.838, .13, 0, 1], [.792, .13, 0, 1]]
const WA = [-.174, .985, 0] as V3, WB = [.985, -.174, 0] as V3 // 剖掉右上 70° 扇形
const Wedge = ({ children }: { children: ReactNode }) => <Cut at={[0, 0, 0]} a={WA} b={WB}>{children}</Cut>

function crossRollers(R: number): Item[] {
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler()
  return range(40).map(i => { const a = i / 40 * TAU, s = i % 2 ? 1 : -1; e.setFromQuaternion(q.setFromUnitVectors(up, new THREE.Vector3(Math.cos(a) * s, Math.sin(a) * s, 1).normalize())); return [cyl(.042, .082, 10), [R * Math.cos(a), R * Math.sin(a), 0], [e.x, e.y, e.z]] as Item })
}
function Gearbox() {
  const out = useRef<THREE.Group>(null), cam = useRef<THREE.Group>(null), rot = useRef<THREE.Group>(null), phi = useRef(.35)
  const flex = useMemo(() => deformRing(CUP, ZF * 16, t => trapezoid(t / TAU * ZF, M * .75, -M * .9, .16, .32), W), [])
  const race = useMemo(() => deformRing(RACE, 96, () => 0, W), [])
  useEffect(() => () => { flex.g.dispose(); race.g.dispose() }, [flex, race])
  useEffect(() => { flex.update(phi.current); race.update(phi.current) }, [flex, race])
  useFrame((_, dt) => {
    if (!reduced) { phi.current += Math.min(dt, .1) * .55; flex.update(phi.current); race.update(phi.current) }
    cam.current!.rotation.z = rot.current!.rotation.z = phi.current
    out.current!.rotation.z = phi.current * (ZC - ZF) / ZC // 剛輪同向慢轉：減速比 ZC÷(ZC−ZF)＝16
  })
  const balls = useMemo(() => (i: number, _: number, o: THREE.Vector3) => { const t = i / 22 * TAU + phi.current * .45, r = .745 + W * Math.cos(2 * (t - phi.current)); o.set(r * Math.cos(t), r * Math.sin(t), 0) }, [])
  const ax: V3 = [Math.PI / 2, 0, 0]
  return <group>
    {/* 前蓋：合上時看到輸出面 */}
    <Shift by={[0, 0, 1.25]}><Cut at={[0, 0, .195]}>
      <Turn pts={tube(1.13, .5, .08)} axis="z" p={[0, 0, .25]} m="white" /><Turn pts={disc(.52, .12)} axis="z" p={[0, 0, .28]} m="enamel" /><Turn pts={tube(.3, .22, .03)} axis="z" p={[0, 0, .35]} m="chrome" />
      <Bolts n={16} R={1.04} size={.035} h={.035} p={[0, 0, .29]} r={ax} /><Bolts n={6} R={.4} size={.032} h={.03} p={[0, 0, .34]} r={ax} />
    </Cut><CoverPlate /></Shift>
    {/* 剛輪（內齒 32 齒）與交叉滾子軸承內圈 */}
    <Shift by={[0, 0, .8]}><group ref={out}><Wedge>
      <Mesh g={ringGearGeo(1.13, RC, ZC, M * .75, M * .9, .36)} m="steel" />
      <Turn pts={tube(1.035, .97, .16)} axis="z" p={[0, 0, -.26]} m="darksteel" />
      <Bolts n={16} R={1.09} size={.024} h={.022} p={[0, 0, .18]} r={ax} />
    </Wedge><Box a={[.06, .14, .03]} p={[-1.02, .28, .19]} r={[0, 0, 1.31]} m="yellow" /></group></Shift>
    <Wedge><Merge k="xroll" items={() => crossRollers(1.075)} m="chrome" p={[0, 0, -.27]} />
      <Turn pts={tube(1.2, 1.115, .2)} axis="z" p={[0, 0, -.28]} m="enamel" />
      <Turn pts={tube(1.14, 1.0, 1.24)} axis="z" p={[0, 0, -1]} m="white" />{[-.62, -.8, -.98, -1.16].map(z => <Turn key={z} pts={tube(1.18, 1.13, .06)} axis="z" p={[0, 0, z]} m="enamel" />)}
      <Turn pts={disc(1.16, .1, .24)} axis="z" p={[0, 0, -1.66]} m="alu" />
    </Wedge>
    {/* 柔輪：杯狀薄殼，杯緣外齒 30 齒，杯底固定於機殼 */}
    <Wedge><Mesh g={flex.g} m="brass" /><Bolts n={8} R={.29} size={.03} h={.03} p={[0, 0, -.755]} r={ax} /></Wedge>
    {/* 波產生器：橢圓凸輪＋薄壁滾珠軸承 */}
    <Shift by={[0, 0, .42]}>
      <group ref={cam}><Mesh g={camGeo(.7, W, .2, .24)} m="enamel" />{[1, -1].map(s => <Box key={s} a={[.16, .05, .02]} p={[s * .66, 0, .13]} m="yellow" />)}
        <Turn pts={tube(.33, .2, .07)} axis="z" p={[0, 0, .15]} m="darksteel" /><Bolts n={6} R={.265} size={.028} h={.025} p={[0, 0, .185]} r={ax} /></group>
      <Wedge><Mesh g={race.g} m="chrome" /></Wedge><Balls n={22} r={.047} at={balls} />
    </Shift>
    {/* 無框馬達與編碼器 */}
    <group>
      <Wedge><Turn pts={tube(.99, .78, .42)} axis="z" p={[0, 0, -1.18]} m="darksteel" /><Merge k="sw-coils" items={() => coils(16, .74, .2, .13, .56)} m="copper" p={[0, 0, -1.18]} /></Wedge>
      <group ref={rot}>
        <Turn pts={tube(.57, .34, .42)} axis="z" p={[0, 0, -1.18]} m="alu" /><Turn pts={disc(.36, .12, .18)} axis="z" p={[0, 0, -1.18]} m="alu" />
        {([['magnetN', 0], ['ink', 1]] as [MatName, number][]).map(([m, o]) => <Merge key={m} k={'sw-mag' + o} items={() => range(8).map(i => { const a = (i * 2 + o) / 16 * TAU; return [box(.05, .19, .46), [.6 * Math.cos(a), .6 * Math.sin(a), 0], [0, 0, a]] as Item })} m={m} p={[0, 0, -1.18]} />)}
        <Turn pts={disc(.19, 1.78)} axis="z" p={[0, 0, -.72]} m="steel" /><Box a={[.1, .06, .2]} p={[0, .19, .1]} m="darksteel" />
        <Turn pts={disc(.55, .035, .19)} axis="z" p={[0, 0, -1.54]} m="graphite" /><Merge k="sw-enc" items={() => range(36).map(i => { const a = i / 36 * TAU; return [box(.09, .02, .006), [.46 * Math.cos(a), .46 * Math.sin(a), .022], [0, 0, a]] as Item })} m="chrome" p={[0, 0, -1.54]} />
      </group>
      <Box a={[.22, .14, .08]} p={[0, -.48, -1.46]} m="pcb" />
    </group>
  </group>
}
function CoverPlate() {
  const cut = useStage(s => s.cut)
  return cut ? null : <Plate lines={['REDUCER', '16 : 1']} a={[.6, .26]} p={[0, -.76, .292]} />
}
function StrainWave() {
  return <Part id="strain-wave" explode={[-.45, 0, .2]} label={[-4.45, 4.12, .3]} view={[.62, .3, .75]} dist={7.4}>
    <group position={[-4.15, 0, 0]} rotation={[0, .45, 0]}>
      <group position={[0, 0, -.7]}><Stand h={1.45} r={.95} lines={['柔輪固定、剛輪輸出（示範齒數）', 'STRAIN WAVE · Zf 30 · Zc 32']} plate={[1.5, .4]} />
        {[-.55, .55].map(x => <Box key={x} a={[.2, .46, .7]} p={[x, 1.6, 0]} r={[0, 0, -x * .9]} m="enamelDark" bevel={.04} />)}</group>
      <group position={[0, 2.66, 0]}><Gearbox /></group>
    </group>
  </Part>
}

/* ---------- 行星滾柱螺桿線性致動器（沿 y 軸） ---------- */
function Eye({ y, down = false }: { y: number; down?: boolean }) {
  return <group position={[0, y, 0]}><Ring a={[.14, .07]} m="steel" /><Ball a={.085} m="chrome" /><Cyl a={[.035, .035, .2]} axis="z" m="darksteel" seg={14} />
    <Turn pts={disc(.1, .2)} p={[0, down ? -.24 : .24, 0]} m="steel" /><Turn pts={tube(.14, .09, .06)} p={[0, down ? -.3 : .3, 0]} m="darksteel" seg={6} /></group>
}
function Thrust({ y }: { y: number }) {
  const at = useMemo(() => (i: number, _: number, o: THREE.Vector3) => { const a = i / 16 * TAU; o.set(.255 * Math.cos(a), y, .255 * Math.sin(a)) }, [y])
  return <group><Cut at={[0, 0, 0]}><Turn pts={tube(.43, .285, .13)} p={[0, y, 0]} m="steel" /></Cut><Turn pts={tube(.225, .13, .13)} p={[0, y, 0]} m="chrome" /><Balls n={16} r={.042} at={at} /></group>
}
function Actuator() {
  const screw = useRef<THREE.Group>(null), nut = useRef<THREE.Group>(null), orbit = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const s = reduced ? 0 : .2 * Math.sin(clock.elapsedTime * .7)
    nut.current!.position.y = s; screw.current!.rotation.y = s * 14; orbit.current!.rotation.y = s * 5.5
    for (const c of orbit.current!.children) c.rotation.y = -s * 22 // 滾柱邊公轉邊自轉
  })
  const flat: V3 = [-Math.PI / 2, 0, 0]
  return <group>
    <Eye y={.16} down={false} />
    <Cut at={[0, 0, 0]}>
      <Turn pts={disc(.53, .12, .12)} p={[0, .46, 0]} m="alu" /><Bolts n={12} R={.47} size={.028} h={.03} p={[0, .52, 0]} />
      <Turn pts={tube(.5, .45, .82)} p={[0, .93, 0]} m="white" />{[.72, .88, 1.04, 1.2].map(y => <Turn key={y} pts={tube(.54, .49, .05)} p={[0, y, 0]} m="enamel" />)}
      <Turn pts={tube(.44, .34, .56)} p={[0, .92, 0]} m="darksteel" /><Merge k="la-coils" items={() => coils(14, .345, .11, .07, .68)} m="copper" r={flat} p={[0, .92, 0]} />
      <Turn pts={tube(.55, .43, .34)} p={[0, 1.5, 0]} m="enamel" />
    </Cut>
    <Thrust y={1.42} /><Thrust y={1.58} />
    <Cut at={[0, 0, .02]}><Turn pts={tube(.26, .13, .58)} p={[0, .92, 0]} m="alu" /><Turn pts={tube(.29, .26, .54)} p={[0, .92, 0]} m="magnetN" /></Cut>
    <Box a={[.2, .08, .06]} p={[.62, .8, -.05]} m="graphite" /><Pipe pts={[[.5, .8, -.05], [.78, .8, -.05], [.78, .25, -.05]]} d={.04} m="orange" />
    {/* 螺桿：下段是馬達軸，上段為多頭螺紋 */}
    <group ref={screw}><Cyl a={[.125, .125, 1.2]} p={[0, 1.08, 0]} m="steel" /><Cyl a={[.16, .16, .08]} p={[0, .55, 0]} m="darksteel" /><Mesh g={screwGeo(.165, .032, .1, 1.5)} p={[0, 2.42, 0]} m="chrome" /></group>
    <Shift by={[0, 1.05, 0]}><group ref={nut}>
      <Cut at={[0, 0, 0]}>
        <Turn pts={tube(.37, .285, .56)} p={[0, 2.15, 0]} m="brass" /><Turn pts={tube(.4, .285, .08)} p={[0, 2.47, 0]} m="darksteel" /><Turn pts={tube(.4, .285, .08)} p={[0, 1.83, 0]} m="darksteel" />
        <Turn pts={tube(.34, .29, 1.72)} p={[0, 3.35, 0]} m="turned" /><Turn pts={disc(.36, .14)} p={[0, 4.27, 0]} m="alu" />
      </Cut>
      <Eye y={4.66} down />
      <group position={[0, 2.15, 0]} ref={orbit}>{range(7).map(i => { const a = i / 7 * TAU; return <group key={i} position={[.222 * Math.sin(a), 0, .222 * Math.cos(a)]}>
        <Mesh g={screwGeo(.058, .026, .075, .5, 20)} m="gold" /><Cyl a={[.028, .028, .62]} m="steel" seg={10} /></group> })}</group>
      {[1.87, 2.43].map(y => <Turn key={y} pts={tube(.245, .2, .035)} p={[0, y, 0]} m="steel" />)}
    </group></Shift>
    {/* 外筒與導套 */}
    <Shift by={[0, 0, -1.15]}><Cut at={[0, 0, 0]}>
      <Turn pts={tube(.5, .445, 1.7)} p={[0, 2.52, 0]} m="white" />{[1.74, 3.3].map(y => <Turn key={y} pts={tube(.53, .49, .09)} p={[0, y, 0]} m="enamel" />)}
      <Turn pts={tube(.54, .355, .16)} p={[0, 3.44, 0]} m="alu" /><Turn pts={tube(.385, .342, .2)} p={[0, 3.44, 0]} m="brass" /><Bolts n={10} R={.47} size={.025} h={.025} p={[0, 3.52, 0]} />
    </Cut></Shift>
  </group>
}
function LinearActuator() {
  return <Part id="linear-actuator" explode={[.35, 0, -.2]} label={[3.6, 6.05, 0]} view={[.3, .16, 1]} dist={9}>
    <group position={[3.5, 0, -.5]}><Stand h={.95} r={.82} lines={['ROLLER SCREW', 'LINEAR ACTUATOR']} />
      {[-.17, .17].map(x => <Box key={x} a={[.08, .36, .3]} p={[x, 1.07, 0]} m="enamelDark" bevel={.02} />)}<Cyl a={[.04, .04, .48]} axis="x" p={[0, 1.13, 0]} m="chrome" />
      <group position={[0, .97, 0]}><Actuator /></group></group>
  </Part>
}

/* ---------- 靈巧手：四指＋可對掌拇指，前臂內藏小馬達以腱繩拉動 ---------- */
/** 一根手指：依序巢狀的指節，joints 收集關節以便彎曲。同色件合併 */
function Finger({ lens, w, joints, i = 0 }: { lens: number[]; w: number; joints: THREE.Group[]; i?: number }) {
  const L = lens[i], tip = i === lens.length - 1, k = `fg${L}/${w}/${tip}`
  const side = (f: (s: number) => Item) => () => [1, -1].map(f)
  return <group ref={g => { if (g) joints[i] = g }}>
    {/* 關節軸、端蓋、滑輪 */}
    <Merge k={k + 'c'} items={() => [[cyl(.058, w + .04, 14).rotateZ(Math.PI / 2)], [new THREE.TorusGeometry(.07, .009, 8, 20), [0, 0, 0], [0, Math.PI / 2, 0]], [box(w * .42, .03, .03), [0, L * .42, w * .42]]]} m="chrome" />
    <Merge k={k + 'd'} items={side(s => [cyl(.078, .022, 14).rotateZ(Math.PI / 2), [s * (w / 2 + .015), 0, 0]])} m="darksteel" shadow={false} />
    <Merge k={k + 'w'} items={() => [[rbox(w * .86, L - .1, w * .8, w * .3), [0, L / 2 + (tip ? -.02 : 0), 0]], ...(tip ? [[new THREE.SphereGeometry(w * .41, 20, 14).scale(1, .85, .95), [0, L - .06, 0]] as Item] : [])]} m="white" />
    <Merge k={k + 'e'} items={side(s => [rbox(.022, L * .82, w * .42, .01), [s * w * .46, L / 2, 0]])} m="enamel" shadow={false} />
    <Merge k={k + 'r'} items={() => [tip ? [rbox(w * .72, L * .62, .06, .028), [0, L - .06 - L * .24, w * .42]] : [rbox(w * .6, L * .5, .035, .014), [0, L * .55, w * .46]], [cyl(.011, L * .96, 8), [0, L / 2, w * .43]]]} m="rubber" shadow={false} />
    {tip ? <Merge k="taxel" items={() => range(12).map(n => [box(.022, .022, .012), [(n % 3 - 1) * .045, -Math.floor(n / 3) * .045, 0]] as Item)} m="gold" p={[0, L - .06 - L * .12, w * .42 + .033]} shadow={false} />
      : <group position={[0, L, 0]}><Finger lens={lens} w={w} joints={joints} i={i + 1} /></group>}
  </group>
}
const CURL = [.1, .34, .3]
function Hand() {
  const fingers = useRef<THREE.Group[][]>([[], [], [], [], []]), cut = useStage(s => s.cut)
  useFrame(({ clock }) => {
    const t = reduced ? 1.2 : clock.elapsedTime
    for (let f = 0; f < 5; f++) {
      const js = fingers.current[f], c = .5 - .5 * Math.cos(t * 1.1 - f * .5)
      for (let i = 0; i < js.length; i++) js[i].rotation.x = (i ? .12 : .02) + c * (f === 4 ? .22 : CURL[i])
    }
  })
  const X = [-.345, -.115, .115, .345], lens = [[.46, .34, .29], [.52, .38, .3], [.49, .36, .29], [.38, .28, .26]]
  const motors: V3[] = [[-.22, .36, -.02], [0, .36, -.08], [.22, .36, -.02], [-.12, .62, -.06], [.12, .62, -.06]]
  return <group>
    <Turn pts={disc(.5, .12)} p={[0, .06, 0]} m="alu" /><Bolts n={8} R={.43} size={.028} h={.03} p={[0, .12, 0]} />
    <Shift by={[0, 0, -.75]}><Cut at={[0, 0, .02]}>
      <Turn pts={[[.33, .12], [.38, .12], [.42, .5], [.38, .92], [.3, .92], [.34, .5]]} s={[1, 1, .72]} m="white" />
      {[.24, .8].map(y => <Turn key={y} pts={tube(.41, .36, .06)} p={[0, y, 0]} s={[1, 1, .72]} m="enamel" />)}
    </Cut></Shift>
    {motors.map((p, i) => <group key={i} position={p}><Cyl a={[.085, .085, .24]} m="anod" /><Cyl a={[.088, .088, .07]} p={[0, -.04, 0]} m="copper" /><Cyl a={[.06, .06, .06]} p={[0, .15, 0]} m="steel" /><Turn pts={[[0, -.03], [.06, -.03], [.04, 0], [.06, .03], [0, .03]]} p={[0, .21, 0]} m="brass" seg={20} /></group>)}
    <Box a={[.5, .05, .32]} p={[0, .18, -.02]} m="pcb" />
    {motors.map((p, i) => <Pipe key={i} pts={[[p[0], p[1] + .22, p[2] + .05], [X[i % 4] * .5, .98, .06], [X[i % 4] * .8, 1.3, .06], [X[i % 4], 2.0, .06]]} d={.009} bend={.2} m="chrome" />)}
    {/* 腕部兩軸 */}
    <Cyl a={[.15, .15, .62]} axis="x" p={[0, 1.04, -.02]} m="white" />{[1, -1].map(s => <group key={s}><Cyl a={[.165, .165, .07]} axis="x" p={[s * .33, 1.04, -.02]} m="enamel" /><Bolts n={6} R={.1} size={.02} h={.02} p={[s * .365, 1.04, -.02]} r={[0, 0, -s * Math.PI / 2]} m="chrome" /></group>)}
    <Cyl a={[.11, .11, .3]} p={[0, 1.2, -.02]} m="darksteel" />
    {/* 手掌 */}
    <Cut at={[0, 0, .03]}><Box a={[.94, .76, .08]} p={[0, 1.67, .12]} m="white" bevel={.035} /><Turn pts={[[0, -.02], [.14, -.02], [.14, .02], [0, .02]]} axis="z" p={[.1, 1.55, .17]} m="rubber" /></Cut>
    {!cut && <Merge k="palm-dots" items={() => range(30).map(k => [box(.04, .04, .012), [(k % 6 - 2.5) * .11, Math.floor(k / 6) * .1, 0]] as Item)} m="graphite" p={[0, 1.66, .162]} />}
    <Box a={[.94, .8, .06]} p={[0, 1.67, -.14]} m="white" bevel={.028} />{[1, -1].map(s => <Box key={s} a={[.06, .8, .26]} p={[s * .44, 1.67, -.01]} m="enamel" bevel={.025} />)}<Box a={[.9, .07, .24]} p={[0, 1.3, -.01]} m="alu" /><Box a={[.94, .09, .24]} p={[0, 2.03, -.02]} m="alu" bevel={.02} />
    {X.map(x => <group key={x} position={[x, 0, -.02]}><Cyl a={[.07, .07, .28]} p={[0, 1.6, 0]} m="anod" /><Cyl a={[.073, .073, .06]} p={[0, 1.55, 0]} m="copper" /><Mesh g={spurGeo(.07, 14, .07, .02)} p={[0, 1.84, .02]} r={[0, Math.PI / 2, 0]} m="brass" /><Cyl a={[.02, .02, .1]} p={[0, 1.78, 0]} m="steel" />
      <Box a={[.14, .1, .14]} p={[0, 2.09, 0]} m="alu" bevel={.02} /></group>)}
    <Shift by={[0, .4, 0]}>{X.map((x, i) => <group key={x} position={[x * 1.02, 2.2, -.02]} rotation={[0, 0, -x * .12]}><Finger lens={lens[i]} w={.19} joints={fingers.current[i]} /></group>)}</Shift>
    {/* 拇指：基部旋轉軸使指腹能轉向其他手指（對掌） */}
    <Shift by={[-.35, .1, .1]}><Cyl a={[.13, .13, .22]} p={[-.5, 1.46, .06]} r={[0, 0, .9]} m="darksteel" /><Cyl a={[.14, .14, .06]} p={[-.57, 1.52, .06]} r={[0, 0, .9]} m="enamel" />
      <group position={[-.62, 1.56, .08]} rotation={[0, 0, .72]}><group rotation={[0, .9, 0]}><Finger lens={[.46, .34, .29]} w={.21} joints={fingers.current[4]} /></group></group></Shift>
  </group>
}
function DexterousHand() {
  return <Part id="dexterous-hand" explode={[.3, 0, .6]} label={[5.55, 4.75, .5]} view={[.12, .14, 1]} dist={7.6}>
    <group position={[5.35, 0, .55]}><Stand h={1.15} r={.8} lines={['DEXTEROUS HAND', '5 FINGERS · TACTILE']} />
      <group position={[0, 1.15, 0]}><Hand /></group></group>
  </Part>
}

const Scene = () => <Lean min={.1}><Robot /><StrainWave /><LinearActuator /><DexterousHand /></Lean>
const def: SceneDef = { Scene, pos: [1.6, 5.8, 15.6], target: [.25, 3.15, 0], radius: 8, ground: 0, aspect: 1.6 }
export default def
