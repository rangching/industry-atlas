import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Ball, Box, Cyl, Many, Mesh, Part, Pipe, Ring, Spin, geo, reduced, type MatName, type V3 } from '../../kit'
import { Bolts, Cut, Plate, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Carbon, Loft, RSlab, Rod, Twin, bladeGeo, boxProf, lidProf, loftGeo, range, slabProf, R_PROP } from './bits'

/* 工業級四旋翼剖視教具（通用外形，不仿任何產品）。機鼻朝 +z，軸距 8（對角馬達），槳半徑 2.5，整體放大示意 */
const MY = 2.97          // 馬達安裝面高度
const ARM_Y = 2.68       // 機臂中心高度
const ROOT: [number, number] = [.85, 1.2], TIP = 2.83
const ARM_L = Math.hypot(TIP - ROOT[0], TIP - ROOT[1])
const SPD = .9           // 槳與轉子轉速（rad/s，慢動作）
/** 四支機臂：FR、FL、BL、BR；相鄰槳旋向相反 */
const ARMS = ([[1, 1, false], [-1, 1, true], [-1, -1, false], [1, -1, true]] as const).map(([sx, sz, ccw]) => ({
  sx, sz, ccw, motor: [sx * TIP, MY, sz * TIP] as V3, root: [sx * ROOT[0], ARM_Y, sz * ROOT[1]] as V3,
  yaw: Math.atan2(-sz * (TIP - ROOT[1]), sx * (TIP - ROOT[0])),
}))
type Arm = typeof ARMS[number]
const out = (a: Arm, k: number, y: number): V3 => [a.sx * k, y, a.sz * k]

/* ---------- 馬達（外轉子）：原點在安裝面中心 ---------- */
function statorGeo() {
  return geo('stator-teeth', () => mergeGeometries(range(12).flatMap(i => {
    const a = i / 12 * Math.PI * 2
    return [new THREE.BoxGeometry(.15, .21, .05).translate(.3, .25, 0), new THREE.BoxGeometry(.028, .23, .14).translate(.384, .25, 0)].map(g => g.rotateY(a))
  })))
}
const lamGeo = (odd: number) => geo(`lam${odd}`, () => mergeGeometries(range(7).filter(i => i % 2 === odd).map(i => new THREE.LatheGeometry([[.176, -.0135], [.245, -.0135], [.245, -.0135], [.245, .0135], [.245, .0135], [.176, .0135], [.176, .0135], [.176, -.0135]].map(q => new THREE.Vector2(...q as [number, number])), 48).translate(0, .145 + i * .0345, 0))))
function coilGeo() { // 每一齒繞四匝，銅線是封閉環
  return geo('coils', () => {
    const loop = new THREE.CatmullRomCurve3([[0, .132, .03], [0, .132, -.03], [0, .1, -.05], [0, -.1, -.05], [0, -.132, -.03], [0, -.132, .03], [0, -.1, .05], [0, .1, .05]].map(q => new THREE.Vector3(...q as V3)), true)
    const one = new THREE.TubeGeometry(loop, 36, .0135, 7, true)
    return mergeGeometries(range(12).flatMap(i => range(4).map(k => one.clone().translate(.268 + k * .029, .25, 0).rotateY(i / 12 * Math.PI * 2))))
  })
}
const magGeo = (odd: number) => geo(`mag${odd}`, () => mergeGeometries(range(7).map(i => new THREE.BoxGeometry(.038, .3, .172).translate(.437, .27, 0).rotateY((i * 2 + odd) / 14 * Math.PI * 2))))
function Bearing({ y, Wrap }: { y: number; Wrap: (o: { children: ReactNode }) => ReactNode }) {
  return <group position={[0, y, 0]}>
    <Wrap><Turn pts={tube(.158, .128, .07)} m="chrome" seg={40} /><Turn pts={tube(.1, .072, .07)} m="darksteel" seg={40} /></Wrap>
    <Mesh g={geo('balls', () => mergeGeometries(range(9).map(i => new THREE.SphereGeometry(.019, 12, 8).translate(Math.cos(i * .698) * .114, 0, Math.sin(i * .698) * .114))))} m="darksteel" shadow={false} />
  </group>
}
function Motor({ a }: { a: Arm }) {
  const cutHere = a === ARMS[0]
  const Wrap = ({ children }: { children: ReactNode }) => cutHere ? <Cut at={[0, 0, 0]} a={[0, 0, 1]} b={[1, 0, 0]} reach={.7}>{children}</Cut> : <>{children}</>
  return <group position={a.motor}>
    <Wrap>
      {/* 定子座：底盤、軸承筒、固定螺絲 */}
      <Turn pts={[[.085, 0], [.45, 0], [.45, .035], [.42, .065], [.19, .065], [.19, .1], [.158, .1], [.158, .035], [.085, .035]]} m="anod" />
      <Turn pts={tube(.175, .158, .36)} p={[0, .24, 0]} m="alu" seg={40} />
      {/* 矽鋼疊片：一片一片看得出層 */}
      <Mesh g={lamGeo(0)} m="steel" /><Mesh g={lamGeo(1)} m="darksteel" />
      <Mesh g={statorGeo()} m="steel" />
    </Wrap>
    <Wrap><Mesh g={coilGeo()} m="copper" /></Wrap>
    <Bolts n={4} R={.375} size={.03} h={.028} p={[0, .06, 0]} m="chrome" />
    {cutHere && <><Bearing y={.11} Wrap={Wrap} /><Bearing y={.37} Wrap={Wrap} /></>}
    <Cyl a={[.07, .07, .62]} p={[0, .34, 0]} m="chrome" />
    <Wrap><Spin speed={a.ccw ? SPD : -SPD}>
      {/* 鐘形轉子：外殼、磁鐵環、頂蓋輻條、軸座 */}
      <Turn pts={[[.457, .1], [.497, .1], [.497, .495], [.465, .545], [.35, .545], [.35, .5], [.457, .5]]} m="anod" seg={72} />
      <Turn pts={tube(.512, .496, .055)} p={[0, .17, 0]} m="enamel" seg={72} />
      <Mesh g={magGeo(0)} m="blue" /><Mesh g={magGeo(1)} m="yellow" />
      {range(6).map(i => <group key={i} rotation={[0, i * Math.PI / 3, 0]}><Box a={[.26, .042, .075]} p={[.24, .523, 0]} m="anod" bevel={.008} /></group>)}
      <Turn pts={[[.07, .46], [.13, .46], [.13, .5], [.16, .5], [.16, .59], [.13, .61], [.07, .61]]} m="alu" seg={40} />
      <Bolts n={4} R={.108} size={.02} h={.022} p={[0, .605, 0]} />
    </Spin></Wrap>
  </group>
}

/* ---------- 螺旋槳：摺疊式雙葉，原點同馬達 ---------- */
const pairGeo = (ccw: boolean, r0: number, r1: number) => geo(`pair${ccw}/${r0}`, () => mergeGeometries([0, Math.PI].map(t => bladeGeo(ccw, r0, r1).clone().rotateY(t))))
function Prop({ a, phase }: { a: Arm; phase: number }) {
  return <group position={[a.motor[0], MY + .7, a.motor[2]]}>
    <Spin speed={a.ccw ? SPD : -SPD}><group rotation={[0, phase, 0]}>
      <RSlab a={[.62, .04, .26]} rr={.12} p={[0, -.09, 0]} m="anod" /><RSlab a={[.62, .04, .26]} rr={.12} p={[0, .05, 0]} m="anod" />
      <Turn pts={disc(.09, .1)} m="alu" seg={24} /><Turn pts={[[0, .09], [.055, .09], [.05, .14], [.02, .17], [0, .17]]} m="enamel" seg={24} />
      {[0, Math.PI].map(t => <group key={t} rotation={[0, t, 0]}>
        <Cyl a={[.032, .032, .2]} p={[.23, 0, 0]} m="chrome" seg={12} /><Box a={[.22, .07, .17]} p={[.25, 0, 0]} m="graphite" bevel={.025} />
      </group>)}
      <Mesh g={pairGeo(a.ccw, .3, 2.3)} m="graphite" /><Mesh g={pairGeo(a.ccw, 2.3, R_PROP)} m="enamel" />
    </group></Spin>
  </group>
}

/* ---------- 電子變速器：裝在機臂上、外殼剖開。局部座標沿機臂為 x ---------- */
function Esc({ a }: { a: Arm }) {
  const cutHere = a === ARMS[0], mx = 1.3
  const shell = <><Loft a={[.92, .62]} rr={.08} prof={boxProf(.62, .3, .035)} p={[mx, .2, 0]} m="alu" />
    <Many a={[.028, .09, .035]} at={[-1, 1].flatMap(s => range(11).map(i => [mx - .35 + i * .07, .32, s * .325] as V3))} m="alu" /></>
  return <group position={a.root} rotation={[0, a.yaw, 0]}>
    {cutHere ? <Cut at={[mx - .46, .31, -.05]} a={[0, 1, 0]} b={[0, 0, 1]} reach={1.2}>{shell}</Cut> : shell}
    {[-.34, .34].map(x => <Box key={x} a={[.09, .06, .5]} p={[mx + x, .175, 0]} m="darksteel" bevel={.01} />)}
    {cutHere && <>
    <RSlab a={[.84, .025, .52]} rr={.04} c={.006} p={[mx, .236, 0]} m="pcb" />
    {/* 六顆功率電晶體（三相上下臂）、散熱墊片、電容、控制晶片 */}
    {range(3).flatMap(i => [-.1, .1].map(z => <group key={`${i}${z}`} position={[mx - .02 + i * .13, .285, z + .06]}><Box a={[.095, .045, .11]} m="ink" bevel={.008} /><Box a={[.075, .012, .07]} p={[0, .027, 0]} m="chrome" /><Many a={[.018, .012, .04]} at={[-.028, 0, .028].map(x => [x, -.016, .07] as V3)} m="chrome" /></group>))}
    {[-.15, 0, .15].map(z => <group key={z} position={[mx - .31, .261, z]}><Cyl a={[.06, .06, .15]} p={[0, .075, 0]} m="blue" seg={20} /><Cyl a={[.05, .05, .012]} p={[0, .155, 0]} m="chrome" seg={20} /><Cyl a={[.063, .063, .018]} p={[0, .012, 0]} m="rubber" seg={20} /></group>)}
    <Box a={[.14, .035, .14]} p={[mx - .14, .28, -.14]} m="graphite" bevel={.006} />
    <Many a={[.03, .022, .05]} at={range(10).map(i => [mx - .1 + i * .045, .272, -.2] as V3)} m="gold" />
    </>}
    {/* 三相線到馬達、電源線回機身 */}
    {(['yellow', 'blue', 'green'] as MatName[]).map((m, i) => { const z = (i - 1) * .1; return <Pipe key={m} pts={[[mx + .42, .28, z], [mx + .62, .28, z], [ARM_L - .55, .19, z * .8], [ARM_L - .4, .24, z * .7]]} d={.028} bend={.1} m={m} /> })}
    <Pipe pts={[[mx - .42, .27, .09], [.62, .27, .09], [.42, .2, .14], [.2, .2, .14]]} d={.036} bend={.08} m="orange" />
    <Pipe pts={[[mx - .42, .27, -.09], [.62, .27, -.09], [.42, .2, -.14], [.2, .2, -.14]]} d={.036} bend={.08} m="rubber" />
  </group>
}

/* ---------- 機體與機臂 ---------- */
function ArmFrame({ a }: { a: Arm }) {
  const L = ARM_L
  return <group position={a.root} rotation={[0, a.yaw, 0]}>
    <Carbon from={[0, 0, 0]} to={[L + .1, 0, 0]} d={.155} />
    {/* 機身出口束套 → 摺疊鉸鏈（銷軸）→ 鎖扣環 */}
    <Turn pts={tube(.215, .15, .16)} axis="x" p={[.3, 0, 0]} m="anod" seg={32} />
    <Box a={[.24, .36, .36]} p={[.5, 0, 0]} m="darksteel" bevel={.05} />
    <Cyl a={[.055, .055, .46]} p={[.5, 0, 0]} m="chrome" seg={16} /><Many shape="cyl" a={[.08, .08, .035]} at={[[.5, .24, 0], [.5, -.24, 0]]} m="darksteel" />
    <Turn pts={tube(.235, .15, .2)} axis="x" p={[.73, 0, 0]} m="enamel" seg={32} />
    <Turn pts={tube(.245, .2, .03)} axis="x" p={[.68, 0, 0]} m="chrome" seg={32} /><Turn pts={tube(.245, .2, .03)} axis="x" p={[.78, 0, 0]} m="chrome" seg={32} />
    <Box a={[.14, .05, .1]} p={[.73, -.24, 0]} m="anod" bevel={.012} />
    {/* 馬達座：管夾、鎖緊螺栓、安裝板、燈 */}
    <Box a={[.46, .36, .42]} p={[L, 0, 0]} m="anod" bevel={.07} />
    {[-.13, .13].map(x => [-1, 1].map(s => <Cyl key={`${x}${s}`} a={[.033, .033, .03]} axis="z" p={[L + x, -.07, s * .22]} m="chrome" seg={6} />))}
    <Turn pts={disc(.47, .07)} p={[L, MY - ARM_Y - .035, 0]} m="alu" /><Box a={[.3, .08, .3]} p={[L, .18, 0]} m="alu" bevel={.015} />
    <Cyl a={[.17, .17, .1]} axis="x" p={[L + .3, 0, 0]} m="graphite" seg={20} /><Ball a={.09} p={[L + .36, 0, 0]} s={[.7, 1, 1]} m={a.sz > 0 ? 'lime' : 'cyan'} shadow={false} />
    <Box a={[.07, .42, .07]} p={[L - .1, -.36, 0]} m="rubber" bevel={.02} />
  </group>
}
function Gear({ s }: { s: 1 | -1 }) {
  const top = (z: number): V3 => [s * .72, 2.43, z], bot = (z: number): V3 => [s * 1.36, .56, z * 1.12]
  return <group>
    {[-.75, .65].map(z => <group key={z}>
      <Carbon from={top(z)} to={bot(z)} d={.072} />
      <Box a={[.22, .12, .22]} p={[s * .72, 2.4, z]} m="anod" bevel={.03} />
      <Box a={[.19, .19, .24]} p={bot(z)} m="anod" bevel={.045} />
    </group>)}
    <Carbon from={[s * 1.36, .56, -1.65]} to={[s * 1.36, .56, 1.65]} d={.078} />
    {[-1.35, 1.3].map(z => <Cyl key={z} a={[.115, .115, .5]} axis="z" p={[s * 1.36, .56, z]} m="rubber" seg={20} />)}
    {[-1.67, 1.67].map(z => <Ball key={z} a={.085} p={[s * 1.36, .56, z]} m="enamel" />)}
  </group>
}
function Airframe() {
  const slots = useMemo(() => [-1, 1].flatMap(s => range(7).map(i => [s * 1.104, 2.66, -.62 + i * .1] as V3)), [])
  const screws = useMemo(() => [-1, 1].flatMap(s => [-1.35, -.55, .15, .85, 1.42].map(z => [s * .93, 2.945, z] as V3)), [])
  return <Part id="airframe" label={[-1.25, 1.55, .9]} view={[.55, .62, 1]} dist={16}>
    {/* 下機殼與甲板 */}
    <Loft a={[2.2, 3.4]} rr={.5} prof={[[1.1, 0], [.22, 0], [.03, .14], [0, .46], [.04, .5], [.09, .48], [.1, .18], [.26, .08], [1.1, .08]]} p={[0, 2.4, 0]} m="white" />
    <Loft a={[2.225, 3.425]} rr={.5} prof={[[0, 0], [0, .07], [.03, .07], [.03, 0]]} p={[0, 2.66, 0]} m="enamel" />
    <RSlab a={[2.08, .045, 3.26]} rr={.42} c={.008} p={[0, 2.895, 0]} m="graphite" />
    <Many shape="cyl" a={[.028, .028, .016]} at={screws} m="chrome" />
    <Many a={[.012, .14, .045]} at={slots} m="graphite" />
    {/* 前視雙鏡頭與檢修蓋、銘牌 */}
    <Box a={[1.1, .26, .08]} p={[0, 2.65, 1.69]} m="graphite" bevel={.035} />
    {[-.34, .34].map(x => <group key={x}><Turn pts={tube(.1, .06, .06)} axis="z" p={[x, 2.65, 1.74]} m="anod" seg={28} /><Turn pts={disc(.062, .03)} axis="z" p={[x, 2.65, 1.745]} m="lens" seg={28} /></group>)}
    <Plate lines={['SURVEY UAV', 'X4 · TRAINING MODEL']} a={[.62, .19]} p={[1.108, 2.6, .55]} r={[0, Math.PI / 2, 0]} />
    <Plate lines={['SURVEY UAV', 'X4 · TRAINING MODEL']} a={[.62, .19]} p={[-1.108, 2.6, .55]} r={[0, -Math.PI / 2, 0]} />
    {/* 前艙上蓋（剖開看飛控） */}
    <Cut at={[-.42, 2.9, .9]} a={[1, 0, 0]} b={[0, 1, 0]} reach={1.6}>
      <Loft a={[1.92, 1.58]} rr={.46} prof={lidProf(1.58, .56, .055, .26)} p={[0, 2.94, .9]} m="white" />
      <RSlab a={[.34, .02, 1]} rr={.08} c={.004} p={[-.64, 3.497, .9]} m="enamel" />
    </Cut>
    <RSlab a={[.16, .03, .5]} rr={.05} c={.006} p={[-.64, 3.512, .9]} m="graphite" />
    {/* 電池滑軌與限位、卡扣座 */}
    {[-.45, .45].map(x => <Box key={x} a={[.14, .04, 1.82]} p={[x, 2.95, -.93]} m="alu" bevel={.008} />)}
    {[-.76, .76].map(x => <group key={x}><Box a={[.1, .3, .26]} p={[x, 3.08, -1.45]} m="anod" bevel={.025} /><Box a={[.1, .17, .2]} p={[x, 3, -.25]} m="anod" bevel={.02} /></group>)}
    {/* 導航立桿與折疊座 */}
    <Box a={[.28, .24, .28]} p={[-1.15, 2.7, -.12]} m="anod" bevel={.04} /><Box a={[.22, .2, .2]} p={[-1.32, 2.78, -.12]} m="darksteel" bevel={.04} />
    <Carbon from={[-1.34, 2.8, -.12]} to={[-1.34, 4.44, -.12]} d={.052} />
    <Turn pts={tube(.085, .05, .16)} p={[-1.34, 3.02, -.12]} m="enamel" seg={24} /><Turn pts={tube(.08, .05, .1)} p={[-1.34, 4.36, -.12]} m="anod" seg={24} />
    <Pipe pts={[[-1.34, 4.4, -.05], [-1.34, 3.1, -.02], [-1.1, 2.93, .1], [-.75, 2.95, .45]]} d={.016} bend={.14} m="rubber" />
    {ARMS.map(a => <ArmFrame key={a.yaw} a={a} />)}
    <Gear s={1} /><Gear s={-1} />
    {/* 雲台上安裝板 */}
    <RSlab a={[.95, .05, .7]} rr={.12} p={[0, 2.36, 1.14]} m="anod" />
  </Part>
}

/* ---------- 智慧電池 ---------- */
const Z = range(14).map(i => -1.66 + i * .114)
const cellGeo = (odd: number) => geo(`cells${odd}`, () => mergeGeometries(Z.filter((_, i) => i % 2 === odd).map(z => loftGeo(1.14, .088, .03, slabProf(.088, .39, .015)).clone().translate(0, 3.04, z))))
function Battery() {
  return <Part id="battery" explode={[0, 1.5, -1.3]} label={[.35, 3.72, -1.55]} view={[1, .8, .25]} dist={4.6}>
    <Cut at={[-.18, 3.14, -.9]} a={[1, 0, 0]} b={[0, 1, 0]} reach={1.3}>
      <Loft a={[1.36, 1.85]} rr={.16} prof={boxProf(1.36, .6, .06, .06)} p={[0, 2.97, -.935]} m="white" />
      <Loft a={[1.385, 1.875]} rr={.165} prof={[[0, 0], [0, .09], [.025, .09], [.025, 0]]} p={[0, 3.12, -.935]} m="enamel" />
    </Cut>
    {/* 14 串軟包電芯、隔熱片、極耳 */}
    {[0, 1].map(odd => <Mesh key={odd} g={cellGeo(odd)} m={odd ? 'alu' : 'grey'} />)}
    <Many a={[1.16, .05, .09]} at={Z.map(z => [0, 3.13, z] as V3)} m="blue" />
    <Many a={[.14, .06, .016]} at={Z.map((z, i) => [i % 2 ? .36 : -.36, 3.455, z - .018] as V3)} m="alu" />
    <Many a={[.14, .06, .016]} at={Z.map((z, i) => [i % 2 ? -.36 : .36, 3.455, z + .018] as V3)} m="copper" />
    {/* 匯流排：相鄰電芯左右交替串聯 */}
    {range(13).map(i => <Box key={i} a={[.19, .025, .15]} p={[i % 2 ? -.36 : .36, 3.46, Z[i] + .057]} m="copper" bevel={.006} />)}
    {/* 保護板：平衡線、功率開關、晶片 */}
    <RSlab a={[.44, .022, .9]} rr={.04} c={.005} p={[0, 3.475, -.8]} m="pcb" />
    <Box a={[.17, .035, .17]} p={[0, 3.51, -.62]} m="ink" bevel={.008} />
    {[-.1, .1].flatMap(x => [-1, -.86].map(z => <Box key={`${x}${z}`} a={[.11, .03, .09]} p={[x, 3.508, z]} m="graphite" bevel={.006} />))}
    <Many a={[.035, .018, .02]} at={range(14).flatMap(i => [-.19, .19].map(x => [x, 3.502, -1.2 + i * .06] as V3))} m="gold" />
    {[-.25, .25].map((x, i) => <Pipe key={x} pts={[[x * .6, 3.51, -.4], [x, 3.53, -.22], [x, 3.4, -.09], [x, 3.08, -.09]]} d={.035} bend={.06} m={i ? 'orange' : 'rubber'} />)}
    {/* 尾端：把手、卡扣、電量燈與按鍵 */}
    <Pipe pts={[[-.42, 3.27, -1.84], [-.42, 3.27, -2.08], [.42, 3.27, -2.08], [.42, 3.27, -1.84]]} d={.05} bend={.1} m="graphite" />
    <Cyl a={[.068, .068, .5]} axis="x" p={[0, 3.27, -2.08]} m="rubber" seg={16} />
    {[-1, 1].map(s => <group key={s}><Box a={[.06, .2, .26]} p={[s * .705, 3.17, -1.45]} m="enamelDark" bevel={.02} /><Many a={[.014, .13, .022]} at={[-.05, 0, .05].map(z => [s * .74, 3.17, -1.45 + z] as V3)} m="graphite" /></group>)}
    <RSlab a={[.5, .02, .2]} rr={.05} c={.004} p={[-.4, 3.565, -1.68]} m="graphite" />
    <Many a={[.055, .014, .09]} at={range(4).map(i => [-.56 + i * .085, 3.589, -1.68] as V3)} m="lime" />
    <Cyl a={[.04, .04, .02]} p={[-.21, 3.59, -1.68]} m="chrome" seg={16} />
    <Plate lines={['SMART PACK', 'Li-ion 14S']} a={[.56, .2]} p={[-.685, 3.34, -.9]} r={[0, -Math.PI / 2, 0]} />
  </Part>
}

/* ---------- 飛控 ---------- */
function FlightController() {
  return <Part id="flight-controller" explode={[0, 1.7, .45]} label={[.35, 3.3, 1.05]} view={[.65, 1.1, .75]} dist={3}>
    <RSlab a={[.98, .03, 1.02]} rr={.1} c={.006} p={[0, 2.94, .9]} m="anod" />
    {[-1, 1].flatMap(sx => [-1, 1].map(sz => <group key={`${sx}${sz}`} position={[sx * .36, 2.97, .9 + sz * .38]}>
      <Turn pts={[[0, 0], [.07, 0], [.05, .025], [.075, .06], [.05, .085], [0, .085]]} m="rubber" seg={20} /><Cyl a={[.028, .028, .02]} p={[0, .15, 0]} m="chrome" seg={6} /></group>))}
    <RSlab a={[.9, .045, .94]} rr={.1} p={[0, 3.055, .9]} m="alu" />
    <Cut at={[-.28, 3.13, .9]} a={[1, 0, 0]} b={[0, 1, 0]} reach={.9}>
      <Loft a={[.76, .8]} rr={.1} prof={lidProf(.76, .27, .03, .07)} p={[0, 3.1, .9]} m="enamel" />
    </Cut>
    <RSlab a={[.66, .022, .7]} rr={.04} c={.005} p={[0, 3.13, .9]} m="pcb" />
    {/* 主控晶片與接腳、兩顆 IMU、氣壓計、被動元件 */}
    <Box a={[.2, .04, .2]} p={[.08, 3.172, .95]} m="ink" bevel={.006} />
    <Many a={[.012, .008, .03]} at={range(9).flatMap(i => [-.115, .115].map(z => [.01 + i * .0175, 3.158, .95 + z] as V3))} m="chrome" />
    <Many a={[.03, .008, .012]} at={range(9).flatMap(i => [-.115, .115].map(x => [.08 + x, 3.158, .88 + i * .0175] as V3))} m="chrome" />
    {[[-.14, .72], [.2, .72]].map(([x, z]) => <group key={x} position={[x, 3.168, z]}><Box a={[.11, .032, .11]} m="graphite" bevel={.006} /><Box a={[.022, .006, .022]} p={[-.03, .019, -.03]} m="gold" /></group>)}
    <Box a={[.07, .045, .07]} p={[-.18, 3.176, 1.03]} m="chrome" bevel={.012} />
    <Many a={[.036, .02, .018]} at={range(24).map(i => [-.2 + (i % 8) * .055, 3.152, 1.11 + Math.floor(i / 8) * .035] as V3)} m="gold" />
    <Many a={[.018, .022, .036]} at={range(12).map(i => [-.24 + (i % 2) * .045, 3.153, .66 + Math.floor(i / 2) * .05] as V3)} m="grey" />
    {/* 邊緣連接器與線束 */}
    {[-.14, .06, .26].map(x => <group key={x} position={[x, 3.168, .59]}><Box a={[.14, .055, .09]} m="white" bevel={.008} /><Many a={[.012, .028, .012]} at={range(5).map(i => [-.044 + i * .022, .03, 0] as V3)} m="gold" /></group>)}
    {(['yellow', 'blue', 'green'] as MatName[]).map((m, i) => <Pipe key={m} pts={[[-.14 + i * .2, 3.19, .57], [-.14 + i * .2, 3.19, .44], [-.14 + i * .2, 2.99, .32], [(i - 1) * .2, 2.99, .14]]} d={.022} bend={.07} m={m} />)}
    <Box a={[.09, .055, .2]} p={[.33, 3.168, .95]} m="white" bevel={.008} />
    <Pipe pts={[[.34, 3.18, .95], [.55, 3.18, .95], [.58, 2.99, 1.1], [.62, 2.96, 1.35]]} d={.026} bend={.08} m="rubber" />
  </Part>
}

/* ---------- 三軸雲台與相機：偏航（y）→ 橫滾（z）→ 俯仰（x）串接 ---------- */
const CY = 1.45, CZ = 1.28
/** 雲台馬達：殼體、轉子環、螺絲；軸向 y 時本體置中 */
function GimbalMotor({ r = .21, h = .18, p, axis }: { r?: number; h?: number; p: V3; axis: 'x' | 'y' | 'z' }) {
  const rot: V3 = axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  return <group position={p} rotation={rot}>
    <Turn pts={disc(r, h * .62)} p={[0, -h * .19, 0]} m="anod" seg={40} /><Turn pts={disc(r * .96, h * .34)} p={[0, h * .33, 0]} m="graphite" seg={40} />
    <Turn pts={tube(r * 1.02, r * .9, h * .07)} p={[0, h * .13, 0]} m="enamel" seg={40} />
    <Bolts n={5} R={r * .62} size={.017} h={.014} p={[0, h * .5, 0]} m="chrome" /><Bolts n={5} R={r * .62} size={.017} h={.014} p={[0, -h * .5 - .014, 0]} m="chrome" />
  </group>
}
function Camera() {
  const lensBarrel = <>
    <Turn pts={[[.17, 0], [.245, 0], [.245, .09], [.22, .11], [.22, .3], [.235, .31], [.235, .36], [.185, .36], [.17, .3]]} axis="z" p={[.22, CY, CZ + .3]} m="anod" />
    <Turn pts={tube(.248, .22, .06)} axis="z" p={[.22, CY, CZ + .48]} m="graphite" seg={48} />
  </>
  return <group>
    <Cut at={[.02, CY + .02, CZ]} a={[1, 0, 0]} b={[0, 1, 0]} reach={1.1}>
      <Loft a={[1.14, .62]} rr={.12} prof={boxProf(.62, .66, .05, .05)} p={[0, CY - .33, CZ]} m="white" />
      {lensBarrel}
    </Cut>
    {/* 鏡頭組：三片鏡片、光圈、影像感測器與電路板 */}
    {([[.64, .165, .045], [.5, .15, .03], [.38, .13, .05]] as const).map(([z, r, t]) => <Turn key={z} pts={[[0, -t / 2], [r * .9, -t * .2], [r, 0], [r * .9, t * .2], [0, t / 2]]} axis="z" p={[.22, CY, CZ + z - .03]} m="lens" seg={40} />)}
    <Turn pts={tube(.16, .07, .014)} axis="z" p={[.22, CY, CZ + .27]} m="darksteel" seg={9} />
    <Box a={[.44, .42, .03]} p={[.22, CY, CZ - .17]} m="pcb" /><Box a={[.22, .17, .025]} p={[.22, CY, CZ - .14]} m="gold" bevel={.004} /><Box a={[.19, .14, .01]} p={[.22, CY, CZ - .124]} m="blue" />
    <Box a={[.34, .34, .03]} p={[.22, CY, CZ - .24]} m="ink" /><Many a={[.3, .014, .05]} at={range(7).map(i => [.22, CY - .13 + i * .043, CZ - .275] as V3)} m="alu" />
    {/* 熱像鏡頭：鍺鏡片呈深金色；下方雷射測距窗 */}
    <Turn pts={[[.1, 0], [.165, 0], [.165, .1], [.14, .14], [.1, .14]]} axis="z" p={[-.3, CY + .06, CZ + .31]} m="anod" />
    <Turn pts={[[0, 0], [.102, 0], [.08, .03], [0, .045]]} axis="z" p={[-.3, CY + .06, CZ + .39]} m="zerodur" seg={36} />
    <Turn pts={tube(.06, .035, .04)} axis="z" p={[-.3, CY - .2, CZ + .33]} m="graphite" seg={24} /><Turn pts={disc(.036, .02)} axis="z" p={[-.3, CY - .2, CZ + .325]} m="lens" seg={20} />
    <Plate lines={['EO / IR']} a={[.3, .1]} p={[-.575, CY - .2, CZ]} r={[0, -Math.PI / 2, 0]} />
  </group>
}
function Gimbal() {
  const yaw = useRef<THREE.Group>(null), roll = useRef<THREE.Group>(null), pitch = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime
    yaw.current!.rotation.y = Math.sin(t * .42) * .28; roll.current!.rotation.z = Math.sin(t * .63) * .05; pitch.current!.rotation.x = .08 + Math.sin(t * .55) * .14 })
  return <Part id="gimbal" explode={[0, -.05, 1.9]} label={[.5, 1.08, 1.75]} view={[1, .3, .42]} dist={4.2}>
    {/* 減震：上下板之間的橡膠球 */}
    {[-1, 1].flatMap(sx => [-1, 1].map(sz => <Ball key={`${sx}${sz}`} a={.07} p={[sx * .32, 2.31, 1.14 + sz * .22]} m="rubber" />))}
    <RSlab a={[.84, .04, .6]} rr={.1} p={[0, 2.215, 1.14]} m="anod" />
    <GimbalMotor axis="y" p={[0, 2.11, 1.14]} />
    <group position={[0, 0, 1.14]}><group ref={yaw}>
      {/* 偏航臂：向後再向下到橫滾馬達 */}
      <Box a={[.22, .09, .74]} p={[0, 1.975, -.27]} m="alu" bevel={.03} /><Box a={[.22, .62, .09]} p={[0, 1.71, -.6]} m="alu" bevel={.03} />
      <Box a={[.05, .4, .02]} p={[0, 1.7, -.652]} m="graphite" />
      <GimbalMotor axis="z" r={.19} p={[0, CY, -.46]} />
      <group position={[0, CY, 0]}><group ref={roll}><group position={[0, -CY, 0]}>
        {/* 橫滾臂：向左再向前到俯仰馬達 */}
        <Box a={[.86, .17, .09]} p={[-.36, CY, -.32]} m="alu" bevel={.03} /><Box a={[.09, .17, .55]} p={[-.75, CY, -.08]} m="alu" bevel={.03} />
        <GimbalMotor axis="x" p={[-.67, CY, CZ - 1.14]} />
        <group position={[0, CY, CZ - 1.14]}><group ref={pitch}><group position={[0, -CY, -CZ]}><Camera /></group></group></group>
      </group></group></group>
    </group></group>
    <Pipe pts={[[.2, 2.36, .92], [.3, 2.15, .65], [.16, 1.85, .48]]} d={.022} bend={.12} m="rubber" />
  </Part>
}

/* ---------- 圖傳模組與天線（機尾） ---------- */
function Datalink() {
  return <Part id="datalink" explode={[0, -.35, -1.8]} label={[1.12, 3.42, -2.5]} view={[.45, .95, -.8]} dist={3.8}>
    <Box a={[1.02, .42, .06]} p={[0, 2.63, -1.72]} m="anod" bevel={.015} />
    <Cut at={[-.05, 2.66, -1.9]} a={[0, 1, 0]} b={[0, 0, -1]} reach={.9}>
      <Loft a={[.96, .34]} rr={.06} prof={boxProf(.34, .38, .035)} p={[0, 2.44, -1.91]} m="enamel" />
      {range(13).map(i => <Box key={i} a={[.02, .3, .07]} p={[-.36 + i * .06, 2.63, -2.11]} m="alu" />)}
    </Cut>
    <Box a={[.82, .3, .022]} p={[0, 2.63, -1.84]} m="pcb" />
    {[-.22, .1].map(x => <group key={x}><Box a={[.22, .15, .05]} p={[x, 2.64, -1.875]} m="chrome" bevel={.01} /><Many shape="cyl" a={[.012, .012, .006]} at={range(6).map(i => [x - .08 + i * .032, 2.72, -1.875] as V3)} m="graphite" /></group>)}
    <Box a={[.1, .1, .035]} p={[.32, 2.62, -1.87]} m="ink" bevel={.008} />
    <Many a={[.03, .03, .02]} at={range(12).map(i => [-.34 + (i % 6) * .13, i < 6 ? 2.52 : 2.75, -1.862] as V3)} m="gold" />
    {[-1, 1].map(s => <group key={s}>
      <Cyl a={[.065, .065, .14]} axis="x" p={[s * .54, 2.66, -1.93]} m="gold" seg={6} /><Cyl a={[.05, .05, .1]} axis="x" p={[s * .64, 2.66, -1.93]} m="chrome" seg={16} />
      <Pipe pts={[[s * .42, 2.62, -1.87], [s * .5, 2.66, -1.93]]} d={.018} m="rubber" />
      <Rod from={[s * .66, 2.66, -1.93]} to={[s * .78, 2.82, -2.08]} d={.052} m="graphite" />
      <Rod from={[s * .78, 2.82, -2.08]} to={[s * 1.14, 3.32, -2.52]} d={.075} m="rubber" />
      <Ball a={.075} p={[s * 1.14, 3.32, -2.52]} m="rubber" /><Rod from={[s * .93, 3.03, -2.264]} to={[s * .975, 3.092, -2.32]} d={.082} m="enamel" />
      <Ball a={.062} p={[s * .78, 2.82, -2.08]} m="anod" />
    </group>)}
  </Part>
}

/* ---------- 導航模組（立桿頂） ---------- */
function Gnss() {
  const dome: [number, number][] = [[.5, 0], [.55, .05], [.54, .12], [.46, .21], [.28, .265], [0, .285], [0, .25], [.27, .23], [.43, .18], [.5, .11], [.51, .06], [.47, .035], [.47, 0]]
  return <Part id="gnss" explode={[-1.1, 1.3, 0]} label={[-1.36, 4.95, -.12]} view={[.7, .75, .75]} dist={2.9}>
    <group position={[-1.34, 4.44, -.12]}>
      <Turn pts={[[0, -.02], [.14, -.02], [.14, .03], [.5, .045], [.55, .08], [.55, .1], [0, .1]]} m="anod" />
      <Cut at={[0, .1, 0]} a={[1, 0, 0]} b={[0, 0, 1]} reach={.7}><Turn pts={dome} p={[0, .1, 0]} m="white" seg={72} /><Turn pts={tube(.556, .54, .04)} p={[0, .15, 0]} m="enamel" seg={72} /></Cut>
      {/* 接地板、陶瓷貼片天線、磁力計與接收晶片 */}
      <Turn pts={disc(.45, .022)} p={[0, .118, 0]} m="copper" seg={56} />
      <Turn pts={disc(.4, .018)} p={[0, .14, 0]} m="pcb" seg={56} />
      <RSlab a={[.34, .065, .34]} rr={.035} p={[.04, .149, .05]} m="shell" />
      <RSlab a={[.24, .008, .24]} rr={.05} c={.002} p={[.04, .214, .05]} m="gold" />
      <Cyl a={[.02, .02, .012]} p={[.075, .226, .05]} m="chrome" seg={10} />
      <Box a={[.1, .03, .1]} p={[-.24, .165, -.02]} m="ink" bevel={.006} /><Box a={[.08, .026, .08]} p={[.05, .163, -.27]} m="graphite" bevel={.006} />
      <Many a={[.028, .016, .016]} at={range(10).map(i => [Math.cos(i * .62 + 1.8) * .33, .157, Math.sin(i * .62 + 1.8) * .33] as V3)} m="gold" />
      <Bolts n={6} R={.43} size={.018} h={.016} p={[0, .128, 0]} m="chrome" />
      <Ring a={[.5, .014]} r={[Math.PI / 2, 0, 0]} p={[0, .105, 0]} m="rubber" />
    </group>
  </Part>
}

/* ---------- 展示支架 ---------- */
function Stand() {
  return <group raycast={() => null}>
    <RSlab a={[4.3, .16, 4.6]} rr={.6} p={[0, 0, 0]} m="enamelDark" />
    <RSlab a={[4, .12, 4.3]} rr={.5} p={[0, .16, 0]} m="white" />
    {[-1.36, 1.36].flatMap(x => [-.82, .72].map(z => <group key={`${x}${z}`} position={[x, .28, z]}>
      <RSlab a={[.46, .1, .34]} rr={.06} m="alu" /><Box a={[.3, .11, .24]} p={[0, .14, 0]} m="rubber" bevel={.025} />
      <Many shape="cyl" a={[.028, .028, .02]} at={[[-.18, .11, .11], [.18, .11, .11], [-.18, .11, -.11], [.18, .11, -.11]]} m="darksteel" />
    </group>))}
    <Plate lines={['MULTIROTOR', 'CUTAWAY 4-ROTOR']} a={[1.2, .26]} p={[0, .285, 1.75]} r={[-Math.PI / 2, 0, 0]} />
  </group>
}

function Scene() {
  return <group>
    <Stand /><Airframe />
    <Part id="motor" explode={[.55, 1.15, .55]} label={[TIP + .68, MY + .12, TIP + .15]} view={[.62, .52, .78]} dist={3.3}><Motor a={ARMS[0]} /></Part>
    {ARMS.slice(1).map(a => <Twin key={a.yaw} id="motor" explode={out(a, .55, 1.15)}><Motor a={a} /></Twin>)}
    <Part id="propeller" explode={out(ARMS[1], .75, 2.3)} label={[-TIP - 1.3, MY + .85, TIP + .65]} view={[-.25, .42, .9]} dist={6}><Prop a={ARMS[1]} phase={-.5} /></Part>
    {ARMS.map((a, i) => i === 1 ? null : <Twin key={a.yaw} id="propeller" explode={out(a, .75, 2.3)}><Prop a={a} phase={[.9, 0, .7, -.8][i]} /></Twin>)}
    <Part id="esc" explode={[0, .75, 0]} label={[1.95, 3.3, 2.0]} view={[-.35, .95, .9]} dist={2.8}><Esc a={ARMS[0]} /></Part>
    {ARMS.slice(1).map(a => <Twin key={a.yaw} id="esc" explode={[0, .75, 0]}><Esc a={a} /></Twin>)}
    <Battery /><FlightController /><Gimbal /><Datalink /><Gnss />
  </group>
}
const def: SceneDef = { Scene, pos: [7.3, 8.6, 13.95], target: [0, 2.3, .1], aspect: 1.36, radius: 8, ground: -.002 }
export default def
