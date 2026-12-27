/* 三座放大教具：諧波減速機、行星滾柱螺桿致動器、靈巧手。各自放在展示台上，拆解時沿組裝方向分層 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Box, Cyl, Mesh, Part, Pipe, Ring, reduced, type MatName, type V3 } from '../../kit'
import { Bolts, Cut, Plate, Turn, disc, tube } from '../../kit/solid'
import { useStage } from '../../../store'
import { Balls, Merge, Shift, coils } from './bits'
import { TAU, box, camGeo, cyl, deformRing, range, rbox, ringGearGeo, screwGeo, spurGeo, trapezoid, type Item, type PP } from './geom'

/** 展示台：底座、立柱、托架頂板與銘牌 */
function Stand({ h, r, lines }: { h: number; r: number; lines: string[] }) {
  return <group>
    <Turn pts={disc(r, .16)} p={[0, .08, 0]} m="enamelDark" /><Turn pts={tube(r * .96, r * .9, .03)} p={[0, .17, 0]} m="chrome" />
    <Turn pts={disc(r * .55, h - .28)} p={[0, .14 + (h - .28) / 2, 0]} m="enamel" /><Turn pts={disc(r * .8, .12)} p={[0, h - .06, 0]} m="alu" />
    <Bolts n={10} R={r * .72} size={.035} h={.03} p={[0, .16, 0]} />
    <Box a={[r * 1.25, .34, .1]} p={[0, .34, r * .9]} r={[-.25, 0, 0]} m="graphite" bevel={.02} /><Plate lines={lines} a={[r * 1.15, .27]} p={[0, .353, r * .9 + .052]} r={[-.25, 0, 0]} />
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
export function StrainWave() {
  return <Part id="strain-wave" explode={[-.45, 0, .2]} label={[-4.45, 4.12, .3]} view={[.62, .3, .75]} dist={7.4}>
    <group position={[-4.15, 0, 0]} rotation={[0, .45, 0]}>
      <group position={[0, 0, -.7]}><Stand h={1.45} r={.95} lines={['STRAIN WAVE', 'Zf 30 · Zc 32']} />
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
export function LinearActuator() {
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
export function DexterousHand() {
  return <Part id="dexterous-hand" explode={[.3, 0, .6]} label={[5.55, 4.75, .5]} view={[.12, .14, 1]} dist={7.6}>
    <group position={[5.35, 0, .55]}><Stand h={1.15} r={.8} lines={['DEXTEROUS HAND', '5 FINGERS · TACTILE']} />
      <group position={[0, 1.15, 0]}><Hand /></group></group>
  </Part>
}
