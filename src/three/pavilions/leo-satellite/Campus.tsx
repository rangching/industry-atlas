import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Many, Mover, Part, Person, Pipe, Ring, Shell, Slab, Spin, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { Aim, Cut, Flange, Plate, Strut, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Blanket, Dish, ManyG, Rods, SmallNoShadow, glow, range } from './bits'

/* 衛星製造、發射與地面站園區（概念示意，各區非等比例：衛星、火箭、天線與建物為了看清楚各自縮放）。
   左半：衛星工廠與四種測試；右半與後方：發射台、閘道站、控制中心、使用者端；上空一顆衛星沿弧線飛過。 */

/* ---------- 縮小版衛星：stage 0 骨架 → 1 裝上側板 → 2 裝天線與電腦 → 3 掛上收折太陽能板 ---------- */
function MiniSat({ stage = 3, p, r = 0, s = 1 }: { stage?: number; p: V3; r?: number; s?: number }) {
  const w = 1.25, h = .85, d = .55
  return <group position={p} rotation={[0, r, 0]} scale={s}>
    {stage === 0 ? <>
      <Many shadow a={[.06, h, .06]} at={[-1, 1].flatMap(x => [-1, 1].map(z => [x * w / 2, h / 2, z * d / 2] as V3))} m="alu" />
      <Many a={[w, .05, .05]} at={[0, h / 2, h].flatMap(y => [-1, 1].map(z => [0, y, z * d / 2] as V3))} m="alu" />
      <Many a={[.05, .05, d]} at={[0, h].flatMap(y => [-1, 1].map(x => [x * w / 2, y, 0] as V3))} m="alu" />
      <Box a={[w * .9, .03, d * .9]} p={[0, h / 2, 0]} m="steel" /><Cyl a={[.14, .14, .34]} p={[.3, .2, 0]} m="graphite" />
      <Strut from={[-w / 2, 0, d / 2]} to={[0, h, d / 2]} d={.018} /><Strut from={[w / 2, 0, d / 2]} to={[0, h, d / 2]} d={.018} />
    </> : <>
      <Box a={[w, h, d]} p={[0, h / 2, 0]} m={stage === 1 ? 'alu' : 'white'} bevel={.025} />
      <Blanket a={[d - .04, h - .06]} p={[w / 2 + .002, h / 2, 0]} r={[0, Math.PI / 2, 0]} amp={.018} />
      <Blanket a={[d - .04, h - .06]} p={[-w / 2 - .002, h / 2, 0]} r={[0, -Math.PI / 2, 0]} amp={.018} />
      {stage === 1 && <><Box a={[w * .42, h * .6, .02]} p={[w * .22, h / 2, d / 2 + .012]} m="graphite" /><Many a={[.05, h * .5, .02]} at={[0, 1, 2].map(i => [w * .1 + i * .11, h / 2, d / 2 + .026] as V3)} m="pcb" /><Many a={[.03, .03, .012]} at={range(8).map(i => [-w * .42 + i * .07, h - .06, d / 2 + .006] as V3)} m="darksteel" /></>}
      {stage >= 2 && <><Box a={[w * .5, h * .72, .035]} p={[-w * .2, h / 2, d / 2 + .02]} m="gold" /><Many a={[.01, h * .72, .012]} at={[-.16, -.05, .06].map(x => [-w * .2 + x, h / 2, d / 2 + .042] as V3)} m="enamelDark" />
        <group position={[.3, h + .2, 0]} rotation={[.7, 0, 0]}><Dish R={.2} f={.14} th={.014} seg={28} /><Cyl a={[.012, .012, .12]} p={[0, .09, 0]} m="brass" seg={8} /></group><Cyl a={[.02, .02, .2]} p={[.3, h + .07, 0]} m="steel" seg={8} />
        <Cyl a={[.07, .1, .16]} p={[-.3, h + .09, 0]} m="graphite" seg={16} /></>}
      {stage >= 3 && [-1, 1].map(x => <group key={x} position={[x * (w / 2 + .09), h / 2, 0]}>{[0, 1].map(i => <group key={i} position={[x * i * .05, 0, 0]}><Box a={[.03, h * .96, d * .96]} m="ink" /><Many a={[.034, .012, d * .96]} at={range(5).map(k => [0, -h * .4 + k * h * .2, 0] as V3)} m="steel" /></group>)}<Cyl a={[.03, .03, .1]} axis="x" p={[-x * .06, .25, 0]} m="brass" seg={8} /></group>)}
    </>}
  </group>
}
/** 推車／組裝台 */
function Dolly({ p, a = [1.6, .55, 1], m = 'enamel' }: { p: V3; a?: V3; m?: MatName }) {
  const [w, h, d] = a
  const corners = [-1, 1].flatMap(x => [-1, 1].map(z => [x * (w / 2 - .08), 0, z * (d / 2 - .08)] as V3))
  return <group position={p}><Box a={[w, .1, d]} p={[0, h, 0]} m={m} bevel={.02} />
    <Many a={[.07, h - .14, .07]} at={corners.map(q => [q[0], h / 2 + .07, q[2]] as V3)} m="steel" /><Many a={[.07, .16, .16]} at={corners.map(q => [q[0], .08, q[2]] as V3)} m="rubber" /></group>
}
/** 廠房：剖開時拿掉屋頂與正面；合上時有門、窗帶與屋頂空調箱 */
function Hall({ a, p, name, children, th = .14 }: { a: V3; p: V3; name: string; children?: ReactNode; th?: number }) {
  const cut = useStage(s => s.cut), [w, h, d] = a
  return <group position={p}>
    <Shell a={a} p={[0, h / 2, 0]} open={['z+', 'y+']} th={th} m="shell" />
    {!cut && <group>
      <Many a={[w / 9, h * .2, .03]} at={range(7).map(i => [-w * .36 + i * w * .12, h * .68, d / 2 + .02] as V3)} m="glass" />
      <Box a={[1.1, 1.9, .06]} p={[w * .28, .95, d / 2 + .02]} m="enamel" bevel={.015} /><Box a={[.04, 1.8, .02]} p={[w * .28, .95, d / 2 + .056]} m="graphite" /><Box a={[.06, .26, .05]} p={[w * .28 - .14, 1, d / 2 + .075]} m="chrome" />
      <Box a={[w * .96, .06, .03]} p={[0, h * .5, d / 2 + .02]} m="enamelDark" />
      {range(3).map(i => <group key={i} position={[-w * .28 + i * w * .28, h + .22, 0]}><Box a={[w * .18, .44, d * .3]} m="grey" bevel={.04} /><Many a={[w * .13, .03, .02]} at={range(4).map(k => [0, -.12 + k * .08, d * .15 + .005] as V3)} m="graphite" /></group>)}
      <Plate lines={[name]} a={[w * .42, .42]} p={[-w * .18, h * .3, d / 2 + .04]} />
    </group>}
    {children}
  </group>
}

/* ---------- 潔淨組裝廠 ---------- */
function CleanAssembly() {
  const crane = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) crane.current!.position.x = Math.sin(clock.elapsedTime * .25) * 2.6 })
  return <Part id="clean-assembly" explode={[-1.6, .4, -1]} label={[-10.5, 5.2, -5]} view={[.1, .55, 1]} dist={16}>
    <Hall a={[11.4, 4.2, 7]} p={[-10.4, 0, -5.4]} name="CLEAN ROOM">
      <Box a={[11.2, .04, 6.8]} p={[0, .03, 0]} m="white" />
      {/* 天花板濾網框與燈帶 */}
      {[-2.2, -.3].map(z => <Box key={z} a={[11.1, .08, .1]} p={[0, 4.16, z]} m="grey" />)}
      <Many a={[1.2, .05, .9]} at={range(7).map(i => [-4.7 + i * 1.55, 4.2, -2.8] as V3)} m="glass" /><Many a={[1.1, .04, .12]} at={range(7).map(i => [-4.7 + i * 1.55, 4.15, -1.3] as V3)} m="warm" />
      <Many a={[.03, 3.6, .04]} at={range(10).map(i => [-5 + i * 1.11, 2.1, -3.34] as V3)} m="grey" />
      {/* 天車 */}
      <Box a={[11, .14, .14]} p={[0, 3.62, -3.2]} m="darksteel" /><Box a={[11, .14, .14]} p={[0, 3.62, .9]} m="darksteel" />
      {[-5.3, 5.3].flatMap(x => [-3.2, .9].map(z => <Box key={`${x}${z}`} a={[.14, 3.6, .14]} p={[x, 1.8, z]} m="grey" />))}
      <group ref={crane}><Box a={[.3, .22, 4.3]} p={[0, 3.78, -1.15]} m="yellow" bevel={.03} /><Box a={[.45, .25, .45]} p={[0, 3.55, -.6]} m="graphite" bevel={.03} />
        <Cyl a={[.012, .012, 1.1]} p={[0, 2.9, -.6]} m="steel" seg={6} /><Ring a={[.1, .022]} p={[0, 2.27, -.6]} m="yellow" /></group>
      {/* 四顆完成度不同的衛星：骨架、裝板、裝天線、待出廠 */}
      {range(4).map(i => <group key={i} position={[-3.9 + i * 2.65, 0, -.5]}><Dolly p={[0, 0, 0]} /><MiniSat stage={i} p={[0, .61, 0]} r={.25} /><Box a={[1.9, .02, .06]} p={[0, .06, 1.1]} m="yellow" shadow={false} /></group>)}
      <Person p={[-4.9, 0, .6]} r={2.3} /><Person p={[-2.4, 0, -1.6]} r={.4} /><Person p={[.35, 0, .9]} r={2.8} /><Person p={[3.1, 0, -1.7]} r={-.3} /><Person p={[4.9, 0, .5]} r={-1.9} />
      {/* 後排工作台、零件櫃、板件架 */}
      {range(3).map(i => <group key={i} position={[-4 + i * 2.1, 0, -2.8]}><Dolly p={[0, 0, 0]} a={[1.7, .8, .7]} m="white" /><Box a={[.5, .34, .06]} p={[-.3, 1.2, -.15]} m="graphite" /><Box a={[.44, .28, .02]} p={[-.3, 1.2, -.11]} m="cyan" shadow={false} /><Box a={[.4, .1, .3]} p={[.4, .9, 0]} m="alu" /></group>)}
      {[3.2, 4.5].map(x => <group key={x}><Box a={[1.1, 2, .6]} p={[x, 1, -2.95]} m="white" bevel={.04} /><Box a={[.02, 1.8, .02]} p={[x, 1, -2.64]} m="graphite" /><Many a={[.04, .24, .04]} at={[[x - .1, 1.15, -2.62], [x + .1, 1.15, -2.62]]} m="chrome" /></group>)}
    </Hall>
  </Part>
}

/* ---------- 天線測試：電波暗室（吸波錐）與轉台 ---------- */
function AntennaRange() {
  const at = useMemo(() => {
    const back: V3[] = [], left: V3[] = [], right: V3[] = [], floor: V3[] = []
    for (let i = 0; i < 17; i++) for (let j = 0; j < 9; j++) back.push([-2.72 + i * .34, .2 + j * .34, -2.7])
    for (let k = 0; k < 15; k++) for (let j = 0; j < 9; j++) { left.push([-2.73, .2 + j * .34, -2.35 + k * .34]); right.push([2.73, .2 + j * .34, -2.35 + k * .34]) }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) floor.push([-.7 + i * .34, .2, -1.2 + k * .34])
    return { back, left, right, floor }
  }, [])
  const cone = geo('absorber', () => new THREE.ConeGeometry(.22, .4, 4).rotateY(Math.PI / 4))
  const rot = (r: V3, n: number) => Array.from({ length: n }, () => r)
  const rots = useMemo(() => [rot([Math.PI / 2, 0, 0], at.back.length), rot([0, 0, -Math.PI / 2], at.left.length), rot([0, 0, Math.PI / 2], at.right.length)], [at])
  return <Part id="antenna-range" explode={[-1.8, .3, 1.2]} label={[-13, 4.1, 2.6]} view={[.25, .6, 1]} dist={11}>
    <Hall a={[6, 3.4, 5.8]} p={[-13, 0, 4.6]} name="ANECHOIC CHAMBER">
      <ManyG g={cone} at={at.back} rot={rots[0]} m="blue" /><ManyG g={cone} at={at.left} rot={rots[1]} m="blue" /><ManyG g={cone} at={at.right} rot={rots[2]} m="blue" />
      <ManyG g={cone} at={at.floor} m="graphite" />
      {/* 轉台上的待測衛星 */}
      <group position={[.9, 0, -.8]}><Turn pts={disc(.55, .2)} p={[0, .1, 0]} m="darksteel" /><Cyl a={[.14, .2, 1]} p={[0, .7, 0]} m="white" />
        <Spin speed={.5} p={[0, 1.2, 0]}><Turn pts={disc(.5, .08)} m="alu" /><MiniSat stage={2} p={[0, .06, 0]} s={.85} /></Spin></group>
      {/* 量測探頭：喇叭天線與三腳架 */}
      <group position={[-1.55, 0, 1.4]} rotation={[0, 2.33, 0]}>
        {range(3).map(i => { const a = i * 2.094; return <Beam key={i} from={[Math.cos(a) * .4, 0, Math.sin(a) * .4]} to={[0, 1.2, 0]} d={.03} m="darksteel" /> })}
        <Box a={[.18, .18, .3]} p={[0, 1.35, -.05]} m="graphite" bevel={.02} /><group position={[0, 1.35, .1]} rotation={[Math.PI / 2, 0, 0]}><Cyl a={[.3, .08, .4]} seg={4} r={[0, Math.PI / 4, 0]} p={[0, .2, 0]} m="brass" /></group></group>
      <Pipe pts={[[-1.55, .06, 1.4], [-1, .06, 2.3], [1.9, .06, 2.3]]} d={.035} m="orange" />
      <Box a={[.9, .75, .6]} p={[2, .4, 2.3]} m="white" bevel={.04} /><Box a={[.6, .4, .05]} p={[2, 1.02, 2.2]} m="graphite" /><Box a={[.52, .33, .02]} p={[2, 1.02, 2.23]} m="lime" shadow={false} />
    </Hall>
  </Part>
}

/* ---------- 振動測試 ---------- */
function VibrationTest() {
  const shake = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) shake.current!.position.y = Math.sin(clock.elapsedTime * 38) * .035 })
  const wave = useMemo(() => range(120).map(i => [-.42 + i * .007, 1.62 + Math.sin(i * .55) * (.05 + .17 * Math.exp(-(((i - 62) / 20) ** 2))), .318] as V3), [])
  return <Part id="vibration-test" explode={[-.6, .2, 2]} label={[-6.9, 3.9, 5.2]} view={[.15, .45, 1]} dist={8}>
    <group position={[-6.9, 0, 5.2]}>
      <Box a={[3, .3, 2.8]} p={[0, .15, 0]} m="concrete" bevel={.03} /><Box a={[3, .04, .12]} p={[0, .32, 1.34]} m="yellow" />
      {[-1, 1].map(s => <group key={s}><Box a={[.3, 1.1, .7]} p={[s * .95, .85, 0]} m="enamelDark" bevel={.05} /><Cyl a={[.16, .16, .2]} axis="x" p={[s * .76, 1.05, 0]} m="steel" /></group>)}
      <Turn pts={[[0, .35], [.72, .35], [.78, .5], [.78, 1.2], [.66, 1.32], [0, 1.32]]} m="enamel" seg={40} />{[.62, .9].map(y => <Turn key={y} pts={tube(.82, .78, .06)} p={[0, y, 0]} m="steel" seg={40} />)}
      <group ref={shake}><Turn pts={disc(.62, .14)} p={[0, 1.42, 0]} m="alu" /><Many shape="cyl" a={[.035, .035, .03]} at={range(12).map(i => [Math.cos(i / 12 * 6.283) * .52, 1.505, Math.sin(i / 12 * 6.283) * .52] as V3)} m="darksteel" />
        <Turn pts={tube(.42, .34, .14)} p={[0, 1.56, 0]} m="steel" /><MiniSat stage={3} p={[0, 1.63, 0]} r={.3} s={.95} />
        <Many a={[.07, .07, .07]} at={[[-.3, 2.46, .28], [.35, 2.46, -.22], [.55, 1.7, .3]]} m="red" /></group>
      <Pipe pts={[[.55, 1.72, .3], [1.2, 1.9, .5], [1.6, .4, .9], [1.9, .4, 1]]} d={.015} bend={.3} m="orange" />
    </group>
    <group position={[-4.7, 0, 6.6]} rotation={[0, -.45, 0]}><Box a={[1.1, 1.15, .6]} p={[0, .58, 0]} m="white" bevel={.04} /><Box a={[1.02, .68, .08]} p={[0, 1.62, .25]} m="graphite" bevel={.02} /><Box a={[.92, .58, .02]} p={[0, 1.62, .3]} m="ink" /><Many a={[.012, .022, .006]} at={wave} m="lime" /></group>
    <group position={[-9, 0, 5]}><Box a={[.8, 1.9, .9]} p={[0, .95, 0]} m="grey" bevel={.04} /><Many a={[.5, .03, .02]} at={range(8).map(i => [0, .35 + i * .09, .46] as V3)} m="graphite" /><Box a={[.3, .14, .02]} p={[0, 1.5, .46]} m="amber" shadow={false} /><Pipe pts={[[.4, .15, 0], [1, .15, 0], [1.4, .5, .1]]} d={.08} m="graphite" /></group>
    <Person p={[-4.8, 0, 7.6]} r={-2.5} suit="blue" />
  </Part>
}

/* ---------- 熱真空艙：臥式圓筒艙、掀開的艙門、黑色熱屏與衛星 ---------- */
function ThermalVacuum() {
  const R = 1.95, L = 3.4, Y = 2.3
  return <Part id="thermal-vacuum" explode={[0, .2, 2.4]} label={[-.4, 4.9, 3.6]} view={[.4, .3, 1]} dist={10}>
    <group position={[-.5, 0, 4.4]}>
      {/* 鞍座 */}
      {[-1.05, 1.05].map(z => <group key={z}><Box a={[3, .55, .34]} p={[0, .3, z]} m="enamelDark" bevel={.04} /><Box a={[3.3, .08, .6]} p={[0, .04, z]} m="darksteel" /></group>)}
      <group position={[0, Y, 0]}>
        <Cut at={[0, .25, 0]} a={[1, 0, 0]} b={[0, 1, 0]}>
          <Turn pts={tube(R, R - .1, L)} axis="z" m="white" seg={64} />
          {[-1.2, 0, 1.2].map(z => <Turn key={z} pts={tube(R + .09, R, .14)} axis="z" p={[0, 0, z]} m="enamel" seg={64} />)}
          <Turn pts={[[0, -.1], [R - .4, -.02], [R, .1], [R, .2], [R - .45, .1], [0, .04]]} r={[-Math.PI / 2, 0, 0]} p={[0, 0, -L / 2 - .08]} m="white" seg={64} />
          {/* 熱屏：黑色內筒與流體管圈 */}
          <Turn pts={tube(R - .22, R - .27, L - .35)} axis="z" m="graphite" seg={64} />
          <Turn pts={disc(R - .26, .05)} axis="z" p={[0, 0, -L / 2 + .22]} m="ink" seg={64} />
          {range(6).map(i => <Ring key={i} a={[R - .31, .025]} p={[0, 0, -1.2 + i * .48]} m="steel" />)}
        </Cut>
        <Flange r={R + .08} ri={R - .1} h={.1} n={32} axis="z" p={[0, 0, L / 2]} m="steel" />
      </group>
      {/* 艙內滑軌、衛星 */}
      {[-.5, .5].map(x => <Box key={x} a={[.09, .09, L + .4]} p={[x, .9, .2]} m="steel" />)}
      <Box a={[1.3, .1, 1]} p={[0, 1, .2]} m="alu" bevel={.02} /><MiniSat stage={3} p={[0, 1.08, .2]} r={-.2} s={1.15} />
      {/* 艙門：鉸鏈在左側，打開約 115 度 */}
      <group position={[-R - .14, Y, L / 2 + .06]} rotation={[0, -2.0, 0]}>
        <group position={[R + .1, 0, 0]}><Turn pts={[[0, -.04], [R + .06, -.04], [R + .06, .08], [R - .35, .18], [0, .3]]} axis="z" m="white" seg={56} /><Flange r={R + .06} ri={R - .18} h={.05} n={28} axis="z" p={[0, 0, -.06]} m="steel" />
          <Turn pts={tube(.34, .24, .08)} axis="z" p={[0, 0, .3]} m="darksteel" seg={28} /><Turn pts={disc(.24, .03)} axis="z" p={[0, 0, .31]} m="lens" seg={28} /></group>
        {[-.9, .9].map(y => <group key={y}><Cyl a={[.11, .11, .34]} p={[0, y, 0]} m="darksteel" /><Box a={[.5, .14, .1]} p={[.25, y, 0]} m="darksteel" /></group>)}
      </group>
      {/* 真空泵、管路與液氮槽 */}
      <Pipe pts={[[1.2, Y + 1.35, -.9], [2.3, Y + 1.35, -.9], [2.3, .7, -.9]]} d={.17} bend={.4} m="alu" /><Box a={[.8, .7, .9]} p={[2.3, .38, -.9]} m="enamel" bevel={.06} /><Cyl a={[.24, .24, .5]} axis="z" p={[2.3, .95, -.55]} m="darksteel" />
      <group position={[-2.55, 0, -1.6]}><Cyl a={[.55, .55, 2.6]} p={[0, 1.7, 0]} m="white" /><Ball a={.55} p={[0, 3, 0]} s={[1, .55, 1]} m="white" /><Ring a={[.56, .03]} r={[Math.PI / 2, 0, 0]} p={[0, 1.9, 0]} m="blue" />{[-.35, .35].flatMap(x => [-.35, .35].map(z => <Cyl key={`${x}${z}`} a={[.05, .05, .5]} p={[x, .25, z]} m="darksteel" seg={8} />))}
        <Pipe pts={[[.55, 1, 0], [1.1, 1, .3], [1.1, 1.6, .6]]} d={.07} m="chrome" /></group>
    </group>
    <Person p={[1.2, 0, 7.6]} r={-2.8} suit="white" helmet="blue" />
  </Part>
}

/* ---------- 發射台：兩節火箭、臍帶塔、導流槽、避雷塔、燃料槽 ---------- */
function Vapor({ p }: { p: V3 }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { g.current!.children.forEach((c, i) => { const k = reduced ? i / 6 : (clock.elapsedTime * .28 + i / 6) % 1; c.position.set(k * .9 * (i % 2 ? 1 : -1), -k * .5, k * .6); c.scale.setScalar(.12 + Math.sin(k * Math.PI) * .26) }) })
  return <group ref={g} position={p}>{range(6).map(i => <mesh key={i} geometry={geo('puff', () => new THREE.SphereGeometry(1, 14, 10))} material={glow('#ffffff', .34)} raycast={() => null} />)}</group>
}
function Rocket() {
  const ogive: [number, number][] = [[0, 0], [.5, 0], [.64, .22], [.64, 1], ...range(8).map(i => { const a = (i + 1) / 8 * Math.PI / 2; return [.64 * Math.cos(a), 1 + Math.sin(a) * 1.05] as [number, number] })]
  return <group>
    {/* 第一節：引擎噴嘴、推進劑箱 */}
    {[[0, 0], [.27, .27], [-.27, .27], [.27, -.27], [-.27, -.27]].map(([x, z]) => <Turn key={`${x}${z}`} pts={[[.07, .42], [.09, .42], [.16, 0], [.14, 0]]} p={[x, 0, z]} m="darksteel" seg={20} />)}
    <Turn pts={[[0, .4], [.54, .4], [.54, .72], [0, .72]]} m="graphite" seg={40} />
    <Turn pts={[[0, .72], [.54, .72], [.54, 5.3], [0, 5.3]]} m="white" seg={48} />
    {[1, 2.9, 4.9].map(y => <Turn key={y} pts={tube(.556, .53, .07)} p={[0, y, 0]} m="alu" seg={48} />)}
    <Box a={[.09, 4.4, .07]} p={[.25, 2.95, .49]} r={[0, .47, 0]} m="grey" />
    {range(4).map(i => <group key={i} rotation={[0, i * Math.PI / 2 + Math.PI / 4, 0]}><Box a={[.05, .36, .26]} p={[0, 4.75, .66]} m="darksteel" /><Box a={[.07, .9, .05]} p={[0, .95, .57]} m="darksteel" /></group>)}
    {/* 級間段、第二節、整流罩 */}
    <Turn pts={[[0, 5.3], [.55, 5.3], [.55, 5.85], [0, 5.85]]} m="graphite" seg={48} />
    <Turn pts={[[0, 5.85], [.54, 5.85], [.54, 7.6], [0, 7.6]]} m="white" seg={48} />
    <Turn pts={tube(.556, .53, .07)} p={[0, 6.1, 0]} m="alu" seg={48} />
    <Turn pts={ogive} p={[0, 7.6, 0]} m="white" seg={48} /><Box a={[.018, 1.05, .015]} p={[0, 8.3, .645]} m="graphite" /><Turn pts={tube(.66, .6, .05)} p={[0, 7.84, 0]} m="steel" seg={48} />
    <Plate lines={['TWO-STAGE']} a={[.66, .16]} p={[0, 3.6, .545]} />
  </group>
}
function LaunchPad() {
  const truss = useMemo(() => {
    const posts: [V3, V3][] = [], H = 8.8, n = 8, w = .5
    const c = [[-w, -w], [w, -w], [w, w], [-w, w]]
    c.forEach(([x, z], i) => {
      posts.push([[x, 0, z], [x, H, z]]); const [x2, z2] = c[(i + 1) % 4]
      for (let k = 0; k <= n; k++) { const y = k * H / n; posts.push([[x, y, z], [x2, y, z2]]); if (k < n) posts.push(k % 2 ? [[x2, y, z2], [x, y + H / n, z]] : [[x, y, z], [x2, y + H / n, z2]]) }
    })
    return posts
  }, [])
  const masts: V3[] = [[7, 0, -8.8], [15.2, 0, -8.8], [15.4, 0, -1.2]]
  return <Part id="launch-pad" explode={[1.4, .2, -1.6]} label={[10.2, 11.2, -5]} view={[-.2, .25, 1]} dist={19}>
    {/* 墊高混凝土台與導流槽 */}
    {[-1, 1].map(s => <Box key={s} a={[2.6, 1.1, 5.2]} p={[10.2 + s * 2, .55, -5]} m="concrete" bevel={.08} />)}
    <Box a={[1.4, .1, 5.2]} p={[10.2, .06, -5]} m="graphite" /><Box a={[1.4, .9, .12]} p={[10.2, .5, -6.3]} r={[.7, 0, 0]} m="darksteel" />
    <Box a={[1.6, .12, 1.7]} p={[10.2, .03, -1.6]} m="ink" /><Many a={[1.4, .02, .05]} at={range(5).map(i => [10.2, 1.11, -2.45 - i * .0] as V3)} m="yellow" />
    {/* 發射座與固定爪 */}
    {[-1, 1].flatMap(x => [-1, 1].map(z => <group key={`${x}${z}`}><Box a={[.34, .5, .34]} p={[10.2 + x * .85, 1.34, -5 + z * .7]} m="darksteel" bevel={.04} /><Strut from={[10.2 + x * .85, 1.55, -5 + z * .7]} to={[10.2 + x * .48, 1.95, -5 + z * .3]} d={.06} m="steel" /></group>))}
    <group position={[10.2, 1.3, -5]}><Rocket /></group>
    <Vapor p={[10.75, 6.2, -4.9]} />
    {/* 臍帶塔與擺臂 */}
    <group position={[12.3, 1.1, -5]}>
      <Rods segs={truss.filter(q => q[0][0] === q[1][0] && q[0][2] === q[1][2])} d={.06} m="orange" /><Rods segs={truss.filter(q => q[0][0] !== q[1][0] || q[0][2] !== q[1][2])} d={.032} m="orange" />
      {[2.6, 5.4, 7.6].map(y => <group key={y}><Box a={[1.1, .09, 1.25]} p={[0, y, 0]} m="grey" /><Box a={[1.1, .12, .16]} p={[-1.03, y + .12, 0]} m="steel" bevel={.02} /><Box a={[.14, .26, .26]} p={[-1.55, y + .12, 0]} m="graphite" /><Pipe pts={[[-.5, y + .25, .2], [-1, y + .4, .2], [-1.55, y + .2, .1]]} d={.035} m="graphite" /></group>)}
      <Cyl a={[.02, .02, 1.3]} p={[0, 9.45, 0]} m="chrome" seg={8} />
    </group>
    {/* 避雷塔與拉索 */}
    {masts.map(([x, , z]) => <group key={`${x}${z}`}><Cyl a={[.05, .14, 11]} p={[x, 5.5, z]} m="grey" seg={10} /><Cyl a={[.012, .012, .8]} p={[x, 11.4, z]} m="chrome" seg={6} /><Box a={[.6, .2, .6]} p={[x, .1, z]} m="concrete" /></group>)}
    <Rods segs={masts.map((q, i) => [[q[0], 11, q[2]], [masts[(i + 1) % 3][0], 11, masts[(i + 1) % 3][2]]] as [V3, V3])} d={.012} m="darksteel" shadow={false} />
    {/* 燃料槽與管路 */}
    {[-7.6, -5.6].map((z, i) => <group key={z} position={[15.2, 0, z]}><Ball a={.82} p={[0, 1.35, 0]} m="white" /><Ring a={[.84, .03]} r={[Math.PI / 2, 0, 0]} p={[0, 1.35, 0]} m={i ? 'blue' : 'orange'} />{[0, 1, 2, 3].map(k => <Beam key={k} from={[Math.cos(k * 1.571 + .785) * .8, 0, Math.sin(k * 1.571 + .785) * .8]} to={[Math.cos(k * 1.571 + .785) * .52, 1, Math.sin(k * 1.571 + .785) * .52]} d={.06} m="darksteel" />)}</group>)}
    <Pipe pts={[[15.2, .55, -7.6], [14, .3, -7.6], [13.8, .3, -5.2], [13.55, .9, -5.2]]} d={.08} m="chrome" /><Pipe pts={[[15.2, .55, -5.6], [14.2, .2, -5.4], [13.55, .5, -5.4]]} d={.08} m="chrome" />
    <group position={[7, 0, -5.8]}><Cyl a={[.6, .6, .9]} p={[0, 3.6, 0]} m="white" /><Ball a={.6} p={[0, 4.05, 0]} s={[1, .5, 1]} m="white" />{range(4).map(k => <Beam key={k} from={[Math.cos(k * 1.571 + .785) * .75, 0, Math.sin(k * 1.571 + .785) * .75]} to={[Math.cos(k * 1.571 + .785) * .45, 3.2, Math.sin(k * 1.571 + .785) * .45]} d={.05} m="steel" />)}</group>
    <Person p={[8.6, 1.1, -3]} r={.6} suit="blue" helmet="yellow" />
  </Part>
}

/* ---------- 地面閘道站：天線罩與拋物面天線 ---------- */
function Radome({ p, r }: { p: V3; r: number }) {
  const g = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r * 1.004, 2), 1), [r])
  return <group position={p}><Cyl a={[r * .72, r * .8, .6]} p={[0, .3, 0]} m="grey" /><Turn pts={tube(r * .8, r * .7, .08)} p={[0, .62, 0]} m="darksteel" />
    <group position={[0, .6 + r * .72, 0]}><Ball a={r} m="white" /><lineSegments geometry={g} raycast={() => null}><lineBasicMaterial color="#6d7b80" /></lineSegments></group>
    <Box a={[.36, .56, .06]} p={[0, .28, r * .78]} m="enamel" /></group>
}
function BigDish({ p, phase }: { p: V3; phase: number }) {
  const az = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) az.current!.rotation.y = -1.15 + Math.sin(clock.elapsedTime * .2 + phase) * .35 })
  return <group position={p}>
    <Cyl a={[.42, .55, .3]} p={[0, .15, 0]} m="concrete" /><Cyl a={[.16, .24, 1]} p={[0, .8, 0]} m="white" />
    <group ref={az} position={[0, 1.3, 0]} rotation={[0, -1.15, 0]}>
      <Turn pts={disc(.24, .12)} m="darksteel" />{[-1, 1].map(s => <Box key={s} a={[.1, .6, .24]} p={[s * .32, .32, 0]} m="alu" bevel={.03} />)}<Cyl a={[.07, .07, .74]} axis="x" p={[0, .5, 0]} m="steel" />
      <group position={[0, .5, 0]} rotation={[.62, 0, 0]}><Box a={[.4, .3, .4]} p={[0, .14, 0]} m="grey" bevel={.04} />
        <group position={[0, .3, 0]}><Dish R={1.15} f={.75} th={.04} seg={44} />
          {range(3).map(i => { const a = i / 3 * Math.PI * 2 + .5; return <Beam key={i} from={[Math.cos(a), .34, Math.sin(a)]} to={[0, .9, 0]} d={.022} m="steel" /> })}
          <Turn pts={[[0, .86], [.17, .93], [0, .98]]} m="chrome" /><Turn pts={[[0, 0], [.07, 0], [.14, .24], [0, .24]]} m="brass" /></group></group>
    </group>
  </group>
}
function GatewayStation() {
  return <Part id="gateway-station" explode={[1.8, .3, 1.4]} label={[12.4, 4.4, 5]} view={[.15, .48, 1]} dist={11}>
    <Box a={[7.2, .1, 7]} p={[12.6, .05, 5.2]} m="concrete" />
    <Radome p={[10.6, .1, 3.6]} r={.95} /><Radome p={[13, .1, 2.7]} r={.75} /><Radome p={[15.1, .1, 3.8]} r={.95} />
    <BigDish p={[11.2, .1, 6.8]} phase={0} /><BigDish p={[14.3, .1, 6.4]} phase={2} />
    <group position={[12.8, 0, 4.9]}><Box a={[1.6, .95, .9]} p={[0, .58, 0]} m="white" bevel={.05} /><Box a={[.4, .7, .03]} p={[-.4, .5, .46]} m="enamel" /><Many a={[.5, .035, .02]} at={range(5).map(i => [.35, .4 + i * .09, .46] as V3)} m="graphite" /><Box a={[.3, .22, .3]} p={[.45, 1.16, 0]} m="grey" /></group>
    <Pipe pts={[[10.6, .12, 4.5], [10.6, .12, 4.9], [15.1, .12, 4.9], [15.1, .12, 4.6]]} d={.05} m="graphite" />
    {/* 圍籬 */}
    <Many a={[.06, .6, .06]} at={[...range(13).map(i => [9.1 + i * .58, .4, 8.6] as V3), ...range(11).map(i => [16.1, .4, 2.2 + i * .64] as V3)]} m="darksteel" />
    <Box a={[7, .04, .04]} p={[12.6, .68, 8.6]} m="darksteel" /><Box a={[.04, .04, 6.4]} p={[16.1, .68, 5.4]} m="darksteel" />
    <Person p={[9.8, .1, 7.9]} r={2.4} suit="blue" helmet="yellow" />
  </Part>
}

/* ---------- 控制中心：大螢幕牆與排列座位 ---------- */
/** 三排九組座位；同款物件各用一次實例化 */
function Consoles() {
  const L = useMemo(() => {
    const desk: V3[] = [], mon: V3[] = [], a: V3[] = [], b: V3[] = [], seat: V3[] = [], white: V3[] = [], blue: V3[] = []
    for (let row = 0; row < 3; row++) [-1.75, 0, 1.75].forEach((x, i) => {
      const y = row * .16 + .04, z = -.95 + row * 1.25
      desk.push([x, y, z])
      for (const s of [-.34, .34]) { mon.push([x + s, y + .77, z - .1]); ((i + row + (s > 0 ? 1 : 0)) % 3 ? a : b).push([x + s, y + 1.04, z - .078]) }
      if ((i + row) % 4 !== 3) { seat.push([x, y, z + .52]); (row === 1 ? blue : white).push([x, y + .76, z + .52]) }
    })
    const at = (q: V3[], dy: number, dz = 0) => q.map(p => [p[0], p[1] + dy, p[2] + dz] as V3)
    return { top: at(desk, .74), front: at(desk, .36, -.22), key: at(desk, .785, .14), neck: at(mon, .06), frame: at(mon, .27), a, b, pad: at(seat, .45), back: at(seat, .72, .2), leg: at(seat, .22), white, blue, head: at([...white, ...blue], .39) }
  }, [])
  return <>
    <Many shadow a={[1.4, .06, .55]} at={L.top} m="white" /><Many a={[1.34, .7, .05]} at={L.front} m="enamel" /><Many a={[.4, .025, .14]} at={L.key} m="graphite" />
    <Many a={[.05, .12, .05]} at={L.neck} m="graphite" /><Many a={[.56, .34, .035]} at={L.frame} m="graphite" /><Many a={[.5, .29, .012]} at={L.a} m="cyan" /><Many a={[.5, .29, .012]} at={L.b} m="lime" />
    <Many a={[.4, .07, .4]} at={L.pad} m="graphite" /><Many a={[.4, .5, .06]} at={L.back} m="graphite" /><Many shape="cyl" a={[.04, .04, .44]} at={L.leg} m="steel" />
    <Many shadow shape="cyl" a={[.15, .18, .5]} at={L.white} m="white" /><Many shadow shape="cyl" a={[.15, .18, .5]} at={L.blue} m="blue" /><Many shadow a={[.22, .24, .22]} at={L.head} m="wood" />
  </>
}
function ControlCenter() {
  const screen = useMemo(() => {
    const grid: V3[] = [], grid2: V3[] = [], t1: V3[] = [], t2: V3[] = [], sats: V3[] = [], bars: V3[] = []
    for (let i = 1; i < 8; i++) grid.push([-2 + i * .5, 2.05, 0]); for (let j = 1; j < 5; j++) grid2.push([0, 1.25 + j * .32, 0])
    for (let i = 0; i < 90; i++) { const x = -1.95 + i * .0438; t1.push([x, 2.05 + Math.sin(x * 2.2) * .56, .006]); t2.push([x, 2.05 + Math.sin(x * 2.2 + 2.1) * .56, .006]) }
    for (const i of [14, 38, 67]) sats.push([t1[i][0], t1[i][1], .012]); for (const i of [27, 77]) sats.push([t2[i][0], t2[i][1], .012])
    for (let j = 0; j < 6; j++) bars.push([2.25 + (j % 3) * .06, 2.7 - j * .24, 0])
    return { grid, grid2, t1, t2, sats, bars }
  }, [])
  return <Part id="control-center" explode={[.3, .2, 2.4]} label={[5.2, 4.2, 4]} view={[.05, .65, 1]} dist={10.5}>
    <Hall a={[5.8, 3.5, 5.6]} p={[5.4, 0, 5.4]} name="MISSION CONTROL">
      <Box a={[5.6, .04, 5.4]} p={[0, .03, 0]} m="grey" />
      <group position={[-.2, 0, -2.55]}>
        <Box a={[5.1, 2.02, .08]} p={[.2, 2.05, 0]} m="graphite" bevel={.02} /><group position={[0, 0, .05]}>
          <Box a={[4.05, 1.82, .01]} p={[0, 2.05, 0]} m="ink" />
          <Many a={[.008, 1.75, .006]} at={screen.grid} m="anod" /><Many a={[3.95, .008, .006]} at={screen.grid2} m="anod" />
          <Many a={[.028, .022, .008]} at={screen.t1} m="cyan" /><Many a={[.028, .022, .008]} at={screen.t2} m="lime" /><Many a={[.09, .09, .01]} at={screen.sats} m="amber" />
          <Box a={[.46, 1.82, .01]} p={[2.36, 2.05, 0]} m="ink" /><Many a={[.28, .07, .008]} at={screen.bars} m="teal" />
        </group>
      </group>
      {[1, 2].map(row => <Box key={row} a={[5.2, row * .16, 1.2]} p={[0, row * .08 + .03, -.8 + row * 1.25]} m="floor" />)}
      <Consoles />
    </Hall>
  </Part>
}

/* ---------- 使用者端：屋頂終端、車、船 ---------- */
/** 平板終端（相位陣列）加支架 */
const Terminal = ({ p, r = 0 }: { p: V3; r?: number }) => <group position={p} rotation={[0, r, 0]}>
  <Cyl a={[.035, .05, .28]} p={[0, .14, 0]} m="steel" seg={8} /><group position={[0, .32, 0]} rotation={[-.28, 0, 0]}><Box a={[.62, .06, .46]} m="white" bevel={.025} /><Box a={[.54, .012, .38]} p={[0, .034, 0]} m="graphite" /><Many a={[.05, .006, .05]} at={range(5).flatMap(i => range(3).map(j => [-.2 + i * .1, .042, -.11 + j * .11] as V3))} m="gold" /></group></group>
function House({ p, m, r = 0 }: { p: V3; m: MatName; r?: number }) {
  return <group position={p} rotation={[0, r, 0]}>
    <Box a={[2, 1.2, 1.5]} p={[0, .6, 0]} m={m} bevel={.03} />
    <mesh geometry={geo('gable', () => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.15, 0), new THREE.Vector2(1.15, 0), new THREE.Vector2(0, .7)]), { depth: 1.7, bevelEnabled: false }).translate(0, 0, -.85))} material={useMat('enamelDark')} position={[0, 1.2, 0]} castShadow receiveShadow />
    <Box a={[.36, .7, .04]} p={[-.45, .35, .76]} m="wood" />{[.25, .7].map(x => <group key={x}><Box a={[.34, .34, .04]} p={[x, .68, .76]} m="ink" /><Box a={[.36, .025, .05]} p={[x, .68, .77]} m="white" /><Box a={[.025, .34, .05]} p={[x, .68, .77]} m="white" /></group>)}
    <Terminal p={[.3, 1.66, .2]} />
    <Pipe pts={[[.3, 1.7, .2], [.3, 1.55, .9], [1.02, 1.1, .78], [1.02, .1, .78]]} d={.015} m="graphite" />
  </group>
}
function UserSite() {
  const boat = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime; boat.current!.position.y = Math.sin(t * 1.4) * .04; boat.current!.rotation.z = Math.sin(t * 1.1) * .03 })
  return <Part id="user-site" explode={[0, .4, -2.4]} label={[.6, 3.8, -6]} view={[.1, .55, 1]} dist={11}>
    <Box a={[9.4, .08, 6.4]} p={[.6, .04, -6.2]} m="grass" />
    <House p={[-2.4, .08, -7.4]} m="white" r={.12} /><House p={[.6, .08, -7.8]} m="wood" r={-.15} />
    {[[-3.7, -5.6], [-1, -8.8], [2.4, -8.7], [2.1, -6.9]].map(([x, z]) => <group key={`${x}${z}`} position={[x, .08, z]}><Cyl a={[.06, .08, .5]} p={[0, .25, 0]} m="wood" seg={8} /><Ball a={.42} p={[0, .78, 0]} m="enamelDark" /></group>)}
    {/* 道路與廂型車 */}
    <Box a={[9.4, .02, 1.2]} p={[.6, .09, -5]} m="graphite" /><Many a={[.5, .006, .06]} at={range(8).map(i => [-3.4 + i * 1.15, .104, -5] as V3)} m="white" />
    <group position={[-1.6, .1, -4.95]}>
      <Box a={[1.4, .68, .72]} p={[-.2, .55, 0]} m="blue" bevel={.09} /><Box a={[.55, .48, .7]} p={[.72, .45, 0]} m="blue" bevel={.14} /><Box a={[.02, .24, .6]} p={[.995, .53, 0]} r={[0, 0, .1]} m="ink" /><Box a={[.3, .22, .012]} p={[.7, .55, .356]} m="ink" />
      {[-.55, .65].flatMap(x => [-.36, .36].map(z => <group key={`${x}${z}`}><Cyl a={[.19, .19, .13]} axis="z" p={[x, .19, z]} m="rubber" seg={18} /><Cyl a={[.09, .09, .14]} axis="z" p={[x, .19, z]} m="chrome" seg={12} /></group>))}
      <Terminal p={[-.25, .9, 0]} r={.3} />
    </group>
    {/* 水域與船 */}
    <Box a={[3.2, .03, 2.6]} p={[3.6, .09, -7.6]} m="water" />
    <group position={[3.6, .12, -7.5]} rotation={[0, -.4, 0]}><group ref={boat}>
      <mesh geometry={geo('hull', () => new THREE.ExtrudeGeometry(new THREE.Shape([[-.95, .34], [.45, .34], [1.05, 0], [.45, -.34], [-.95, -.34]].map(q => new THREE.Vector2(q[0], q[1]))), { depth: .3, bevelEnabled: false }).rotateX(-Math.PI / 2))} material={useMat('white')} castShadow />
      <Box a={[1.5, .05, .05]} p={[-.2, .12, .35]} m="red" /><Box a={[.62, .36, .46]} p={[-.3, .48, 0]} m="white" bevel={.08} /><Box a={[.5, .13, .48]} p={[-.28, .53, 0]} m="ink" />
      <Terminal p={[-.35, .66, 0]} />
    </group></group>
    <Person p={[2.2, .08, -6]} r={-.5} suit="teal" />
  </Part>
}

/* ---------- 上空的衛星：沿弧線飛過，淡光束連到閘道站與使用者端 ---------- */
const ARC = (u: number, out: THREE.Vector3) => out.set(-6 + u * 20, 9.6 + Math.sin(u * Math.PI) * 2.2, -1.5)
const GW = new THREE.Vector3(12, 3, 5.6), UT = new THREE.Vector3(.8, 2.1, -7.4), vP = new THREE.Vector3(), vD = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
function Orbit() {
  const sat = useRef<THREE.Group>(null), a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null), cut = useStage(s => s.part == null && s.explode < .05)
  const beads = useMemo(() => range(56).map(i => ARC(i / 55, new THREE.Vector3()).toArray() as V3), [])
  const cone = geo('downlink', () => new THREE.CylinderGeometry(.04, .42, 1, 20, 1, true))
  useFrame(({ clock }) => {
    const u = reduced ? .62 : (clock.elapsedTime * .035 + .5) % 1
    ARC(u, vP); sat.current!.position.copy(vP)
    for (const [mesh, to] of [[a.current!, GW], [b.current!, UT]] as const) {
      vD.copy(vP).sub(to); const len = vD.length(); mesh.position.copy(to).addScaledVector(vD, .5); mesh.scale.set(1, len, 1); mesh.quaternion.setFromUnitVectors(UP, vD.normalize())
    }
  })
  return <group raycast={() => null}>
    <Many a={[.07, .07, .07]} at={beads} m="teal" />
    <group ref={sat}>
      <Box a={[.95, .34, .7]} m="white" bevel={.05} /><Box a={[.6, .03, .5]} p={[0, -.19, 0]} m="gold" /><Cyl a={[.14, .14, .08]} p={[.2, .21, 0]} m="alu" />
      {[-1, 1].map(s => <group key={s} position={[s * 1.25, 0, 0]} rotation={[-.35, 0, 0]}><Box a={[1.3, .035, .8]} m="ink" /><Many a={[.012, .04, .8]} at={range(7).map(i => [-.6 + i * .2, .003, 0] as V3)} m="steel" /><Box a={[.3, .03, .05]} p={[-s * .75, 0, 0]} m="alu" /></group>)}
    </group>
    <group visible={cut}>
      <mesh ref={a} geometry={cone} material={glow('#2fbfd0', .16)} raycast={() => null} />
      <mesh ref={b} geometry={cone} material={glow('#2fbfd0', .16)} raycast={() => null} />
    </group>
  </group>
}

function Ground() {
  return <group raycast={() => null}>
    <Slab a={[34, .3, 20]} p={[0, -.15, 0]} m="floor" grid={1} />
    <Box a={[34, .3, .012]} p={[0, -.15, 10.007]} m="cut" />
    <Box a={[9.4, .012, 9.4]} p={[11.4, .006, -5]} m="slab" />
    {/* 廠區與發射、地面區之間的道路 */}
    <Box a={[1.1, .014, 19]} p={[6.1 - 3.9, .007, -.4]} m="graphite" /><Box a={[18.6, .014, 1.1]} p={[-7, .007, .1]} m="graphite" />
    <Many a={[.5, .006, .07]} at={range(15).map(i => [-15.4 + i * 1.2, .017, .1] as V3)} m="white" />
    <Mover path={[[-15, .02, .35], [1.9, .02, .35], [1.9, .02, -.15], [-15, .02, -.15], [-15, .02, .35]]} speed={1.6}>
      <Box a={[.5, .42, 1]} p={[0, .34, -.12]} m="white" bevel={.06} /><Box a={[.5, .38, .34]} p={[0, .32, .6]} m="yellow" bevel={.06} /><Many shape="cyl" a={[.1, .1, .56]} at={[[0, .1, -.4], [0, .1, .5]]} m="rubber" />
    </Mover>
  </group>
}
const Scene = () => <SmallNoShadow min={.85}><Ground /><CleanAssembly /><AntennaRange /><VibrationTest /><ThermalVacuum /><LaunchPad /><GatewayStation /><ControlCenter /><UserSite /><Orbit /></SmallNoShadow>
const def: SceneDef = { Scene, pos: [5.6, 27, 40], target: [0, 2.4, .2], aspect: 1.6, radius: 23, ground: -.31 }
export default def
