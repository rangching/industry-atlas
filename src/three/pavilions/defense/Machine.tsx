import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Box, Cyl, Many, Part, Pipe, Ring, Spin, reduced, type MatName, type V3 } from '../../kit'
import { Bolts, Cut, Plate, Strut, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Slide, range } from '../quantum/extra'
import { Blades, Panel, Skin, Solid, around, solid, spline, type Surf, type WingDef } from './shape'

/* 噴射教練機與渦扇引擎剖面（概念示意）。外形為通用配置，不對應任何現役機型；不含武器。
   簡化：引擎級數減少、葉片放大，蒙皮與肋條加厚。機鼻朝 −x，1 單位約 1 公尺。 */
const AX = 2.52                                  // 引擎軸線高度
export const f = spline([[-6.4, 2.26, .02, .02], [-6.2, 2.265, .115, .105], [-5.8, 2.28, .25, .235], [-5.2, 2.32, .39, .39], [-4.2, 2.39, .55, .58], [-3, 2.45, .63, .7], [-1.6, 2.5, .69, .76], [0, 2.52, .73, .77], [1.6, 2.52, .73, .74], [3.2, 2.52, .68, .68], [4.4, 2.52, .6, .6], [5.1, 2.52, .54, .54]])
const SILL = .78, CKP: [number, number] = [-4.25, -1.25] // 座艙開口半角、前後範圍
const CUT = { a: [0, 0, 1] as V3, b: [0, 1, 0] as V3 }
export const WING: WingDef = { z: [.62, 4.9], le: [-.75, 1.25], ch: [3.05, 1.2], tc: .1, y: 2.1 }
export const TAIL: WingDef = { z: [.42, 2.05], le: [3.75, 4.6], ch: [1.45, .75], tc: .08, y: 2.62 }
export const FIN: WingDef = { z: [0, 1.85], le: [2.75, 4.25], ch: [2.05, .95], tc: .085 }

/** 座艙罩：由開口邊緣向上鼓起，前後端貼回機身 */
export const canopy = (x0: number, x1: number, off: number, t: number) => {
  const mk = (d: number): Surf => (u, v) => { const X = x0 + (x1 - x0) * u, q = f(X), e = around(q, X, SILL), s = Math.min(1, Math.max(0, (X - CKP[0]) / (CKP[1] - CKP[0]))), k = (v - .5) * Math.PI, up = q.yc + q.hh - e[1] + .56 * Math.sin(Math.PI * s ** .8) ** .75
    return [X, e[1] + Math.max(.001, up + d) * Math.cos(k), (e[2] + d) * Math.sin(k)] }
  return () => solid(mk(off), mk(off - t), 30, 32, false)
}
function Seat({ p }: { p: V3 }) {
  return <group position={p}><Box a={[.46, .14, .44]} p={[-.02, .1, 0]} m="graphite" bevel={.03} /><group rotation={[0, 0, -.22]}><Box a={[.13, .86, .42]} p={[.26, .5, 0]} m="graphite" bevel={.035} /><Box a={[.07, .56, .3]} p={[.17, .42, 0]} m="enamelDark" bevel={.025} /><Box a={[.15, .2, .28]} p={[.22, .98, 0]} m="rubber" bevel={.035} /><Many a={[.03, 1.1, .03]} at={[[.35, .5, -.16], [.35, .5, .16]]} m="steel" /></group>
    <Box a={[.4, .06, .34]} p={[-.03, .19, 0]} m="enamelDark" bevel={.02} />{[-.1, .1].map(z => <Box key={z} a={[.015, .5, .045]} p={[.13, .46, z]} r={[0, 0, -.22]} m="orange" />)}<Box a={[.34, .04, .05]} p={[-.05, .235, 0]} m="orange" /></group>
}
function Cockpit() {
  const Panelboard = ({ x, y }: { x: number; y: number }) => <group position={[x, y, 0]} rotation={[0, 0, .2]}><Box a={[.1, .36, .82]} m="graphite" bevel={.03} />{[-.25, 0, .25].map(z => <group key={z}><Box a={[.012, .22, .2]} p={[.054, .02, z]} m="ink" /><Many a={[.004, .012, .13]} at={range(4).map(i => [.062, .09 - i * .045, z] as V3)} m={z ? 'cyan' : 'lime'} /></group>)}<Many a={[.02, .022, .022]} at={range(12).map(i => [.055, -.13, -.33 + i * .06] as V3)} m="shell" /><Box a={[.34, .05, .8]} p={[-.12, .2, 0]} r={[0, 0, -.15]} m="anod" bevel={.02} /></group>
  const Stick = ({ x, y }: { x: number; y: number }) => <group position={[x, y, 0]}><Cyl a={[.018, .025, .34]} p={[0, .17, 0]} r={[0, 0, -.1]} m="steel" /><Box a={[.05, .13, .05]} p={[.02, .38, 0]} m="graphite" bevel={.015} /><Turn pts={disc(.07, .05)} m="rubber" seg={20} /></group>
  return <Part id="cockpit" explode={[-.2, 1.7, 0]} label={[-2.8, 3.62, .3]} view={[-.45, .5, 1]} dist={5.2}>
    <Solid k="canopy" make={canopy(CKP[0], CKP[1], 0, .018)} m="glass" />{([[-4.25, -4.18], [-3.62, -3.55], [-2.42, -2.36], [-1.35, -1.25]] as const).map(([a, b]) => <Solid key={a} k={'hoop' + a} make={canopy(a, b, .012, .035)} m="enamel" />)}
    {/* 開口邊框 */}
    {[1, -1].map(s => <Pipe key={s} pts={range(9).map(i => { const X = CKP[0] + .04 + i * (CKP[1] - CKP[0] - .08) / 8, e = around(f(X), X, SILL * s, .006); return e })} d={.022} bend={.15} m="enamelDark" />)}
    <Box a={[2.55, .05, .8]} p={[-2.78, 1.97, 0]} m="anod" bevel={.01} /><Box a={[.05, .75, .84]} p={[-4.05, 2.3, 0]} m="enamel" bevel={.01} /><Box a={[.05, .8, .9]} p={[-1.5, 2.36, 0]} m="enamel" bevel={.01} /><Box a={[.05, .5, .88]} p={[-2.78, 2.2, 0]} m="enamel" bevel={.01} />
    {/* 後座加高地板、座椅與儀表板支座：艙內物件都落在地板上 */}
    <Box a={[1.2, .11, .8]} p={[-2.14, 2.045, 0]} m="anod" bevel={.01} /><Box a={[.3, .06, .3]} p={[-3.14, 2.025, 0]} m="enamelDark" bevel={.01} /><Box a={[.3, .1, .3]} p={[-1.88, 2.14, 0]} m="enamelDark" bevel={.01} />
    <Box a={[.1, .46, .3]} p={[-3.8, 2.222, 0]} m="enamelDark" bevel={.02} /><Box a={[.1, .48, .3]} p={[-2.58, 2.337, 0]} m="enamelDark" bevel={.02} />
    {[-1, 1].map(s => [[-3.35, 1.99], [-2.1, 2.095]].map(([x, y]) => <Box key={`${s}${x}`} a={[.58, 2.275 - y, .1]} p={[x, (y + 2.275) / 2, s * .37]} m="enamel" bevel={.015} />))}
    <Seat p={[-3.12, 2.02, 0]} /><Seat p={[-1.86, 2.16, 0]} /><Panelboard x={-3.82} y={2.62} /><Panelboard x={-2.6} y={2.74} /><Stick x={-3.55} y={2} /><Stick x={-2.3} y={2.1} />
    {[-1, 1].map(s => [-3.35, -2.1].map(x => <group key={`${s}${x}`}><Box a={[.62, .1, .13]} p={[x, 2.32, s * .37]} m="anod" bevel={.02} /><Many a={[.025, .035, .025]} at={range(8).map(i => [x - .24 + i * .065, 2.385, s * .37] as V3)} m={s > 0 ? 'shell' : 'yellow'} /></group>))}
    {[-3.45, -2.2].map(x => <group key={x}><Cyl a={[.014, .014, .16]} p={[x, 2.44, -.37]} r={[0, 0, .3]} m="steel" /><Box a={[.07, .06, .07]} p={[x - .02, 2.53, -.37]} m="graphite" bevel={.015} /></group>)}
    {/* 前段航電設備艙：設備固定在托架上，後端接到座艙前隔板 */}
    <Box a={[1.04, .03, .52]} p={[-4.59, 2.037, 0]} r={[0, 0, .062]} m="steel" bevel={.008} />
    {range(3).map(i => <group key={i} position={[-4.95 + i * .32, 2.2 + i * .02, 0]}><Box a={[.27, .34, .44 + i * .07]} m={i === 1 ? 'white' : 'enamel'} bevel={.015} /><Many a={[.2, .012, .012]} at={range(5).map(k => [0, -.1 + k * .04, .225 + i * .035] as V3)} m="graphite" /><Box a={[.2, .02, .03]} p={[0, .19, .1]} m="chrome" /><Cyl a={[.03, .03, .05]} axis="z" p={[0, .12, .24 + i * .035]} m="gold" /></group>)}
    <Pipe pts={[[-4.95, 2.4, .1], [-4.95, 2.52, .1], [-4.1, 2.56, .1]]} d={.02} m="yellow" /><Pipe pts={[[-4.6, 2.44, -.02], [-4.6, 2.55, -.02], [-4.1, 2.6, -.02]]} d={.02} m="blue" />
  </Part>
}
function Radome() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.rotation.y = Math.sin(clock.elapsedTime * .9) * .5 })
  return <Part id="radome" explode={[-1.3, 0, 0]} label={[-5.9, 2.5, .15]} view={[-.35, .3, 1]} dist={2.9}>
    <Cut at={[0, 2.18, 0]} {...CUT}><Skin f={f} id="nose" x={[-6.4, -5.24]} t={.035} m="shell" seg={18} /><Skin f={f} id="nose" x={[-5.3, -5.24]} off={-.03} t={.05} m="alu" seg={2} /></Cut>
    <Cyl a={[.012, .02, .26]} axis="x" p={[-6.52, 2.26, 0]} m="steel" />
    {/* 示意用的平板天線、旋轉座與收發單元 */}
    <group position={[-5.52, 2.28, 0]}><Cyl a={[.05, .06, .22]} axis="x" p={[.13, 0, 0]} m="anod" /><Ball a={.07} m="steel" /><group ref={g}><Turn pts={disc(.2, .03)} axis="x" p={[-.1, 0, 0]} m="gold" seg={48} /><Many a={[.006, .012, .05]} at={range(49).map(i => [-.118, -.13 + Math.floor(i / 7) * .043, -.19 + (i % 7) * .063] as V3).filter(q => Math.hypot(q[1], q[2]) < .17)} m="graphite" /><Turn pts={disc(.1, .05)} axis="x" p={[-.06, 0, 0]} m="alu" seg={32} /></group></group>
    <Turn pts={disc(.34, .03)} axis="x" p={[-5.24, 2.31, 0]} m="alu" seg={48} />{[-.12, .12].map(z => <Box key={z} a={[.12, .16, .17]} p={[-5.33, 2.26, z]} m="blue" bevel={.012} />)}
  </Part>
}
function Fuselage() {
  const frames = [-1.15, -.55, .05, .65, 1.2, 1.9, 2.6, 3.3, 4, 4.7], lines = [-4.7, -.2, .95, 2.2, 3.6]
  const stringer = (a: number, x0: number, x1: number): V3[] => range(8).map(i => { const X = x0 + i / 7 * (x1 - x0); return around(f(X), X, a, -.055) })
  return <Part id="fuselage" explode={[0, 0, 0]} label={[.4, 3.32, 0]} view={[-.2, .42, 1]} dist={14}>
    <Cut at={[0, 2.06, 0]} {...CUT}><Skin f={f} id="body" x={[-5.24, CKP[0]]} m="white" /><Skin f={f} id="body" x={[CKP[0], CKP[1]]} a={[SILL, Math.PI * 2 - SILL]} m="white" seg={16} />{[-4.7, -4.27].map(x => <Skin key={x} f={f} id="body" x={[x, x + .05]} off={-.032} t={.06} m="enamel" seg={1} />)}
      <Skin f={f} id="body" x={[-5.24, -1.25]} off={.004} t={.006} a={[1.3, 1.52]} m="enamel" seg={16} /><Skin f={f} id="body" x={[-5.24, -1.25]} off={.004} t={.006} a={[Math.PI * 2 - 1.52, Math.PI * 2 - 1.3]} m="enamel" seg={16} />{[-4.72, -3.4, -2].map(x => <Skin key={x} f={f} id="body" x={[x, x + .012]} off={.0025} t={.004} a={[SILL + .02, Math.PI * 2 - SILL - .02]} m="grey" seg={1} />)}</Cut>
    <Cut at={[0, 2.3, 0]} {...CUT}><Skin f={f} id="body" x={[CKP[1], 5.1]} m="white" seg={30} />{lines.map(x => <Skin key={x} f={f} id="body" x={[x, x + .012]} off={.0025} t={.004} m="grey" seg={1} />)}
      <Skin f={f} id="body" x={[-1.25, 5.1]} off={.004} t={.006} a={[1.3, 1.52]} m="enamel" seg={24} /><Skin f={f} id="body" x={[-1.25, 5.1]} off={.004} t={.006} a={[Math.PI * 2 - 1.52, Math.PI * 2 - 1.3]} m="enamel" seg={24} />
      {/* 隔框 */}
      {frames.map(x => <Skin key={x} f={f} id="body" x={[x, x + .05]} off={-.032} t={.075} m="enamel" seg={1} />)}</Cut>
    {/* 縱桁：只留背側，剖開才看得到 */}
    {[.35, -.35, -.8, -1.25, -1.7, -2.15].map(a => <Pipe key={a} pts={stringer(a, -1.2, 5)} d={.014} bend={.2} m="alu" />)}
    {/* 機身油箱與環控設備 */}
    <Box a={[1.15, .56, .74]} p={[-.55, 2.86, 0]} m="blue" bevel={.09} />{[-.9, -.2].map(x => <Box key={x} a={[.05, .58, .76]} p={[x, 2.86, 0]} m="steel" bevel={.02} />)}<Cyl a={[.09, .09, .05]} p={[-.55, 3.15, 0]} m="brass" /><Pipe pts={[[-.1, 2.8, .3], [.35, 2.95, .3], [1.5, 3.08, .16]]} d={.025} m="orange" />
    {/* 吊架：油箱與設備掛在機背隔框上 */}
    {([[-.9, -.25, 3.13], [-.2, -.25, 3.13], [.36, -.1, 3.15], [.64, -.1, 3.15], [1, -.1, 3.09]] as const).map(([x, z, y]) => <Box key={x} a={[.05, 3.245 - y, .05]} p={[x, (y + 3.245) / 2, z]} m="steel" />)}
    <Cyl a={[.14, .14, .5]} axis="x" p={[.5, 3.02, -.1]} m="white" /><Box a={[.3, .2, .3]} p={[1, 3, -.05]} m="alu" bevel={.03} />
    <Plate lines={['CONCEPT TRAINER']} a={[.9, .1]} p={[1.6, 2.03, .69]} r={[.42, 0, 0]} fg="#23302f" bg="#eef0ec" />
  </Part>
}
function Wing() {
  const full: [number, number] = [0, 1], ribs = [.02, .16, .3, .44, .58, .72, .86, .975]
  const One = ({ s }: { s: 1 | -1 }) => <>
    <Cut at={[0, WING.y!, 1.75]} a={[0, 1, 0]} b={[0, 0, 1]}><Panel w={WING} s={full} c={[0, .73]} t={.022} m="white" side={s} /><Panel w={WING} s={[.965, 1]} c={[0, 1]} inset={-.004} m="orange" side={s} /></Cut>
    {ribs.map(r => <Panel key={r} w={WING} s={[r, r + .007]} c={[.02, .72]} inset={.024} m="enamel" side={s} />)}{[[.2, .222], [.62, .64]].map(c => <Panel key={c[0]} w={WING} s={[.01, .96]} c={c as [number, number]} inset={.024} m="alu" side={s} />)}
    {/* 控制面：內側襟翼、外側副翼 */}
    <Slide by={[.55, 0, 0]}><Panel w={WING} s={[.06, .47]} c={[.755, 1]} m="shell" side={s} /><Panel w={WING} s={[.5, .93]} c={[.755, 1]} m="enamel" side={s} />{[.14, .4, .56, .88].map(k => <Box key={k} a={[.2, .035, .03]} p={[WING.le[0] + (WING.le[1] - WING.le[0]) * k + (WING.ch[0] + (WING.ch[1] - WING.ch[0]) * k) * .745, WING.y! - .03, s * (WING.z[0] + (WING.z[1] - WING.z[0]) * k)]} m="steel" bevel={.008} />)}</Slide>
    <Panel w={WING} s={full} c={[.715, .735]} m="alu" side={s} />
    <Ball a={.045} p={[WING.le[1] + .12, WING.y!, s * 4.93]} m={s > 0 ? 'red' : 'lime'} shadow={false} /></>
  const Tail = ({ s }: { s: 1 | -1 }) => <><Panel w={TAIL} s={full} c={[0, .66]} t={.014} m="white" side={s} /><Slide by={[.3, 0, 0]}><Panel w={TAIL} s={full} c={[.68, 1]} m="enamel" side={s} /></Slide></>
  return <Part id="wing" label={[1.35, 2.3, 3.1]} view={[-.35, .75, 1]} dist={16}>
    <Slide by={[0, 0, 1.5]}><One s={1} /></Slide><Slide by={[0, 0, -1.5]}><One s={-1} /></Slide><Slide by={[1, 0, 1]}><Tail s={1} /></Slide><Slide by={[1, 0, -1]}><Tail s={-1} /></Slide>
    <Slide by={[.5, .9, 0]}><group position={[0, 3.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><Panel w={FIN} s={full} c={[0, .68]} t={.016} m="white" /><Panel w={FIN} s={[.78, .97]} c={[0, .68]} inset={-.004} m="enamel" /><Panel w={FIN} s={[.965, 1]} c={[0, 1]} inset={-.005} m="orange" /><Slide by={[.3, 0, 0]}><Panel w={FIN} s={[.03, .96]} c={[.7, 1]} m="enamel" /></Slide></group></Slide>
  </Part>
}
/** 進氣道：由機身側面的矩形口，逐漸彎向中心並變成半圓，左右合成引擎前的整圓 */
function duct(s: 1 | -1, t: number, off: number) {
  const X0 = -1.62, X1 = 1.16, R = .475
  const mk = (d: number): Surf => (u, v) => { const k = u * u * (3 - 2 * u), a = v * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = 5
    const r1: [number, number] = [2.42 + (.38 + d) * Math.sign(ca) * Math.abs(ca) ** (2 / n), .93 + (.165 + d) * Math.sign(sa) * Math.abs(sa) ** (2 / n)]
    const c = .2, disc2 = Math.sqrt(Math.max(0, (R + d) ** 2 - (c * ca) ** 2)), far = -c * sa + disc2, wall = sa < 0 ? (c + d - .024) / -sa : 1e9, q = Math.min(far, wall), r2: [number, number] = [AX + q * ca, c + q * sa]
    return [X0 + (X1 - X0) * u + (1 - u) ** 6 * (r1[0] - 2.42) * -.25, r1[0] + (r2[0] - r1[0]) * k, s * (r1[1] + (r2[1] - r1[1]) * k)] }
  return () => solid(mk(off + t), mk(off), 26, 56)
}
function fairing(s: 1 | -1) { // 外整流罩：包住進氣道，向後收進機身
  const mk = (d: number): Surf => (u, v) => { const a = v * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = 4, k = Math.max(0, (u - .3) / .7) ** 1.6, hh = .425 - .12 * k, hw = .21 - .09 * k, y = Math.sign(ca) * Math.abs(ca) ** (2 / n)
    return [-1.6 + 3.7 * u + (1 - u) ** 8 * y * -.105, 2.42 + .06 * k + (hh + d) * y, s * (.925 - .33 * k + (hw + d) * Math.sign(sa) * Math.abs(sa) ** (2 / n))] }
  return () => solid(mk(0), mk(-.025), 26, 56)
}
function Intake() {
  return <Part id="intake" label={[-1.3, 2.86, 1.05]} view={[-.75, .4, 1]} dist={5.8}>
    {([1, -1] as const).map(s => <Slide key={s} by={[-.35, 0, s * .75]}><Cut at={[0, 2.44, 0]} {...CUT}><Solid k={'fair' + s} make={fairing(s)} m="white" /></Cut><Cut at={[0, 2.44, 0]} {...CUT}><Solid k={'duct' + s} make={duct(s, .02, 0)} m="alu" /></Cut>
      {/* 邊界層隔板：把貼著機身的慢速氣流擋在外面 */}<Box a={[.62, .72, .018]} p={[-1.4, 2.42, s * .715]} m="enamel" bevel={.006} /><Many a={[.05, .05, .09]} at={[[-1.4, 2.66, s * .69], [-1.4, 2.18, s * .69]]} m="steel" /></Slide>)}
    {/* 箭頭：空氣流向 */}
    {[1, -1].map(s => range(3).map(i => <Turn key={`${s}${i}`} pts={[[0, .12], [.035, 0], [0, .02]]} axis="x" p={[-2.55 + i * .3, 2.42, s * .95]} m="cyan" seg={12} />))}
  </Part>
}
const eng = (x: [number, number], ro: number, ri: number): [number, number][] => [[ri, x[0]], [ro, x[0]], [ro, x[1]], [ri, x[1]]]
const Joint = ({ x, r = .5 }: { x: number; r?: number }) => <><Turn pts={eng([x - .025, x + .025], r + .045, r - .02)} axis="x" m="steel" seg={72} /><Bolts n={28} R={r + .022} size={.011} h={.018} r={[0, 0, -Math.PI / 2]} p={[x + .025, 0, 0]} m="chrome" /></>
function FanCompressor() {
  const hp = range(6).map(i => 2.16 + i * .115)
  return <Part id="fan-compressor" explode={[-2, 2.5, 0]} label={[1.75, AX + .5, .3]} view={[-.55, .45, 1]} dist={3.3}><group position={[0, AX, 0]}>
    <Cut at={[0, 0, 0]} {...CUT}><Turn pts={eng([1.2, 2.86], .5, .48)} axis="x" m="alu" seg={88} /><Joint x={1.225} /><Joint x={1.98} /><Joint x={2.83} /><Turn pts={[[.35, 1.94], [.36, 1.98], [.345, 2.2], [.315, 2.86], [.3, 2.86], [.325, 2.2], [.34, 1.99]]} axis="x" m="enamel" seg={88} />
      {[1.57, 1.87].map(x => <Blades key={x} n={30} r={[.2, .48]} chord={.09} x={x} stagger={-.35} twist={.1} m="alu" />)}{hp.slice(0, 5).map((x, i) => <Blades key={x} n={34} r={[.225 + i * .006, .336 - i * .008]} chord={.045} x={x + .058} stagger={-.5} m="alu" />)}<Blades n={12} r={[.35, .48]} chord={.16} x={2.12} stagger={0} twist={0} th={.02} m="alu" /></Cut>
    <Spin speed={2.2} axis="x"><Turn pts={[[0, 1.18], [.05, 1.2], [.115, 1.27], [.16, 1.36], [.18, 1.42], [.2, 1.78], [0, 1.78]]} axis="x" m="turned" /><Blades n={18} r={[.165, .47]} chord={.17} x={1.42} stagger={.75} twist={.55} th={.014} m="steel" /><Blades n={24} r={[.19, .47]} chord={.12} x={1.72} stagger={.7} twist={.5} th={.012} m="steel" /><Turn pts={eng([1.36, 1.48], .19, .09)} axis="x" m="blue" /><Box a={[.07, .012, .03]} p={[1.27, .115, 0]} r={[0, 0, .75]} m="orange" /></Spin>
    <Cyl a={[.055, .055, 1.1]} axis="x" p={[2.3, 0, 0]} m="steel" />
    <Spin speed={3.4} axis="x">{hp.map((x, i) => <group key={x}><Blades n={36} r={[.215 + i * .008, .332 - i * .008]} chord={.055} x={x} stagger={.75} m="steel" /><Turn pts={eng([x - .025, x + .025], .222 + i * .008, .09)} axis="x" m={i % 2 ? 'turned' : 'blue'} /></group>)}<Turn pts={eng([2.1, 2.82], .1, .065)} axis="x" m="darksteel" /></Spin>
    {/* 附件齒輪箱（引擎下方） */}
    <Box a={[.8, .16, .3]} p={[2.1, -.56, 0]} m="enamelDark" bevel={.03} /></group></Part>
}
function Combustor() {
  const flame = useRef<THREE.Group>(null), holes = useMemo(() => range(120).map(i => { const a = i % 24 / 24 * Math.PI * 2 + (Math.floor(i / 24) % 2) * .13; return [3.02 + Math.floor(i / 24) * .07, Math.cos(a) * .302, Math.sin(a) * .302] as V3 }).filter(q => !(q[1] > -.01 && q[2] > -.01)), [])
  useFrame(({ clock }) => { if (!reduced) flame.current!.children.forEach((c, i) => c.scale.setScalar(.92 + .1 * Math.sin(clock.elapsedTime * 9 + i * 1.9))) })
  return <Part id="combustor-turbine" explode={[-1.2, 2.5, 0]} label={[3.35, AX + .48, .3]} view={[-.12, .5, 1]} dist={2.7}><group position={[0, AX, 0]}>
    <Cut at={[0, 0, 0]} {...CUT}><Turn pts={eng([2.9, 4.02], .5, .48)} axis="x" m="alu" seg={88} /><Joint x={2.925} /><Joint x={3.995} />
      <Turn pts={[[.3, 2.9], [.318, 2.9], [.35, 3], [.352, 3.42], [.33, 3.5], [.345, 3.62], [.37, 3.98], [.355, 3.98], [.33, 3.62], [.315, 3.5], [.336, 3.42], [.334, 3.01]]} axis="x" m="enamel" seg={88} />
      {/* 火焰筒：環形、有冷卻孔 */}
      <Turn pts={[[.285, 2.97], [.3, 2.97], [.306, 3.36], [.29, 3.46], [.28, 3.46], [.294, 3.36]]} axis="x" m="copper" seg={88} /><Turn pts={[[.2, 2.97], [.212, 2.97], [.208, 3.36], [.22, 3.46], [.21, 3.46], [.196, 3.36]]} axis="x" m="copper" seg={88} /><Turn pts={eng([2.95, 2.975], .3, .2)} axis="x" m="darksteel" seg={88} />
      <Blades n={26} r={[.225, .315]} chord={.07} x={3.52} stagger={-.7} th={.012} m="brass" />{[3.7, 3.87].map(x => <Blades key={x} n={30} r={[.225, .345]} chord={.06} x={x} stagger={-.65} th={.01} m="alu" />)}</Cut>
    <Many shape="cyl" a={[.009, .009, .014]} at={holes} m="graphite" />
    <group ref={flame}>{range(16).map(i => i / 16 * Math.PI * 2 + .1).map(a => <group key={a} position={[3.06, Math.cos(a) * .252, Math.sin(a) * .252]}><Turn pts={[[0, 0], [.02, .02], [.03, .07], [.027, .13], [.016, .2], [0, .27]]} axis="x" m="laser" seg={14} /><Turn pts={[[0, 0], [.014, .02], [.018, .06], [.01, .13], [0, .17]]} axis="x" p={[-.012, 0, 0]} m="warm" seg={10} /></group>)}</group>
    {/* 燃油噴嘴與環管 */}
    {range(16).map(i => i / 16 * Math.PI * 2 + .1).filter(a => !(Math.cos(a) > 0 && Math.sin(a) > 0)).map(a => <Pipe key={a} pts={[[3.05, Math.cos(a) * .54, Math.sin(a) * .54], [2.94, Math.cos(a) * .5, Math.sin(a) * .5], [2.94, Math.cos(a) * .252, Math.sin(a) * .252], [3.04, Math.cos(a) * .252, Math.sin(a) * .252]]} d={.011} bend={.04} m="brass" />)}<Ring a={[.54, .014]} arc={Math.PI * 1.5} r={[0, Math.PI / 2, 0]} p={[3.05, 0, 0]} m="copper" />
    <Spin speed={3.4} axis="x"><Blades n={34} r={[.22, .318]} chord={.06} x={3.6} stagger={.8} th={.014} m="copper" /><Turn pts={eng([3.56, 3.64], .222, .065)} axis="x" m="darksteel" /><Turn pts={eng([2.9, 3.56], .11, .068)} axis="x" m="darksteel" /></Spin>
    <Spin speed={2.2} axis="x">{[3.79, 3.95].map(x => <group key={x}><Blades n={32} r={[.22, .35]} chord={.06} x={x} stagger={.75} th={.011} m="steel" /><Turn pts={eng([x - .03, x + .03], .222, .05)} axis="x" m="turned" /></group>)}</Spin><Cyl a={[.05, .05, 1.1]} axis="x" p={[3.4, 0, 0]} m="steel" /></group></Part>
}
function Nozzle() {
  const n = 14
  return <Part id="nozzle" explode={[1.5, 0, 0]} label={[5.35, AX + .42, .2]} view={[.75, .4, 1]} dist={3.7}><group position={[0, AX, 0]}>
    <Cut at={[0, 0, 0]} {...CUT}><Turn pts={[[.48, 4.06], [.5, 4.06], [.49, 4.6], [.46, 5.06], [.44, 5.06], [.47, 4.6]]} axis="x" m="darksteel" seg={88} /><Joint x={4.08} /><Turn pts={[[.355, 4.05], [.37, 4.05], [.36, 4.42], [.348, 4.42]]} axis="x" m="copper" seg={88} /><Blades n={8} r={[.17, .36]} chord={.18} x={4.2} stagger={0} twist={0} th={.02} m="steel" /></Cut>
    <Turn pts={[[0, 4.04], [.2, 4.04], [.19, 4.2], [.12, 4.5], [.03, 4.74], [0, 4.76]]} axis="x" m="turned" />
    {/* 收斂噴嘴：可調的瓣片與作動環 */}
    <Turn pts={eng([5.04, 5.12], .485, .43)} axis="x" m="steel" seg={72} />{range(n).map(i => i / n * Math.PI * 2).map((a, i) => <group key={a} rotation={[a, 0, 0]}><Box a={[.62, .018, .2]} p={[5.4, .4, 0]} r={[0, 0, -.17]} m={i % 2 ? 'darksteel' : 'steel'} bevel={.006} /><Box a={[.5, .03, .025]} p={[5.36, .425, 0]} r={[0, 0, -.17]} m="anod" /><Cyl a={[.012, .012, .3]} axis="x" p={[5.18, .47, .1]} m="chrome" /></group>)}<Turn pts={eng([5.62, 5.66], .375, .345)} axis="x" m="darksteel" seg={72} /></group></Part>
}
function Leg({ x, z, top, r, w, side = 0 }: { x: number; z: number; top: number; r: number; w: number; side?: number }) {
  const wz = z + side * .16
  return <group><Turn pts={disc(.075, top - r - .42)} p={[x, (top + r + .42) / 2, z]} m="white" seg={32} /><Turn pts={disc(.095, .07)} p={[x, r + .46, z]} m="steel" seg={32} /><Turn pts={disc(.048, .5)} p={[x, r + .24, z]} m="chrome" seg={28} />
    {/* 扭力臂、斜撐、作動筒 */}
    <Strut from={[x + .08, r + .5, z]} to={[x + .27, r + .27, z]} d={.018} m="alu" /><Strut from={[x + .27, r + .27, z]} to={[x + .06, r + .06, z]} d={.018} m="alu" /><Strut from={[x - .03, r + .75, z]} to={[x - .62, top - .02, z - side * .1]} d={.03} m="alu" /><Strut from={[x + .02, r + .95, z]} to={[x + .4, top, z - side * .25]} d={.024} m="chrome" />
    <Cyl a={[.05, .05, .34]} axis="z" p={[x, r, (z + wz) / 2]} m="steel" />{(side ? [wz] : [z - .11, z + .11]).map(k => <group key={k} position={[x, r, k]}><Turn pts={[[r * .58, -w / 2], [r * .86, -w / 2], [r * .97, -w * .38], [r, -w * .18], [r, w * .18], [r * .97, w * .38], [r * .86, w / 2], [r * .58, w / 2]]} axis="z" m="rubber" /><Turn pts={[[0, -w * .3], [r * .5, -w * .3], [r * .62, -w * .46], [r * .62, w * .46], [r * .5, w * .3], [r * .2, w * .22], [0, w * .22]]} axis="z" m="alu" /><Bolts n={8} R={r * .34} size={.014} r={[Math.PI / 2, 0, 0]} p={[0, 0, w * .26]} m="chrome" /><Turn pts={disc(r * .16, .04)} axis="z" p={[0, 0, w * .28]} m="steel" seg={20} />{[-.24, 0, .24].map(q => <Ring key={q} a={[r * (1 - Math.abs(q) * .06), .005]} p={[0, 0, w * q]} m="graphite" />)}</group>)}
    <Pipe pts={[[x + .09, top - .1, z], [x + .09, r + .55, z], [x + .16, r + .2, z], [x + .03, r + .05, z + side * .05]]} d={.01} bend={.06} m="graphite" /></group>
}
function Gear() {
  return <Part id="landing-gear" explode={[0, 0, 0]} label={[.95, .75, 1.6]} view={[-.5, .16, 1]} dist={8.6}>
    <Leg x={-4.05} z={0} top={1.95} r={.27} w={.15} /><Leg x={.95} z={1.35} top={2.02} r={.37} w={.24} side={1} /><Leg x={.95} z={-1.35} top={2.02} r={.37} w={.24} side={-1} />
    {[1, -1].map(s => <group key={s}><Box a={[.62, .78, .022]} p={[.95, 1.52, s * 1.24]} m="white" bevel={.008} /><Box a={[.5, .05, .02]} p={[.95, 1.7, s * 1.22]} m="enamel" /><Box a={[.8, .34, .02]} p={[-4.2, 1.66, s * .24]} r={[s * -.3, 0, 0]} m="white" bevel={.008} /></group>)}
    <Turn pts={disc(.06, .08)} axis="x" p={[-4.17, 1.2, 0]} m="lens" seg={24} /><Turn pts={disc(.07, .05)} axis="x" p={[-4.12, 1.2, 0]} m="steel" seg={24} />
    {/* 輪擋 */}
    {[1.51, -1.51].map(z => [.47, 1.43].map(x => <Box key={`${x}${z}`} a={[.16, .14, .36]} p={[x, .07, z]} m="yellow" bevel={.03} />))}
  </Part>
}
const Ground = () => <group raycast={() => null}><Box a={[14.2, .1, 11]} p={[-.3, -.05, 0]} m="floor" /><Box a={[14.2, .1, .012]} p={[-.3, -.05, 5.507]} m="cut" /><Box a={[13.6, .006, .09]} p={[-.3, .004, 0]} m="yellow" shadow={false} />{[1.51, -1.51].map(z => <Box key={z} a={[.09, .006, .9]} p={[1.9, .004, z]} m="yellow" shadow={false} />)}<Many a={[.02, .004, 10.8]} at={range(6).map(i => [-6.5 + i * 2.5, .002, 0] as V3)} m="slab" /></group>
const Scene = () => <group><Ground /><Fuselage /><Cockpit /><Radome /><Wing /><Intake /><FanCompressor /><Combustor /><Nozzle /><Gear /></group>
const def: SceneDef = { Scene, pos: [-8.4, 8.4, 15.4], target: [-.35, 2.15, .3], aspect: 1.5, radius: 11, ground: -.1 }
export default def
