import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { Ball, Box, Cyl, Many, Mesh, Part, Person, Ring, Shell, Slab, Spin, geo, useMat, type MatName, type V3 } from '../../kit'
import { Cabinet, Plate, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Beads } from './flow'
import { ball, bx, cy, merged, sheds, spun, trimShadows } from './geom'

/* 變電所到資料中心（通用示意，高度與距離壓縮，不指任何實際地點或設施）。
   電力由左讀到右：輸電鐵塔 → 開關場 → 氣體絕緣開關室 → 主變壓器 → 資料中心與配電。 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const PHZ = [-1.7, 0, 1.7]                       // 三相在所內的 z
const BUS = 3.1                                  // 開關場管狀母線高度
const GY = 1.25, GX0 = -3.9, GX1 = 2.1           // GIS 管路高度與兩端

/* ---------- 線材 ---------- */
/** 兩點之間的弧垂點列 */
function sag(a: V3, b: V3, s: number, n = 14): V3[] { return range(n + 1).map(i => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u] }) }
function segs(paths: V3[][], r: number) {
  const up = new THREE.Vector3(0, 1, 0), list: THREE.BufferGeometry[] = []
  for (const p of paths) for (let i = 1; i < p.length; i++) {
    const a = new THREE.Vector3(...p[i - 1]), b = new THREE.Vector3(...p[i]), d = b.clone().sub(a), L = d.length(); if (L < 1e-4) continue
    const g = new THREE.CylinderGeometry(r, r, L + r, 6, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); list.push(g)
  }
  return merged(list)
}
const Wires = ({ id, paths, r = .03, m = 'alu' }: { id: string; paths: V3[][]; r?: number; m?: MatName }) => <Mesh g={geo('wire-' + id, () => segs(paths, r))} m={m} />

/** 跨零件的導線與脈衝：拆解後收起，避免線頭懸空 */
function Joined({ children }: { children: ReactNode }) { return useStage(s => s.explode < .05) ? <>{children}</> : null }

/** 相同形狀重複擺放：一次繪製 */
function Inst({ id, make, at, m }: { id: string; make: () => THREE.BufferGeometry; at: V3[]; m: MatName }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => { const o = new THREE.Object3D(); at.forEach((q, i) => { o.position.set(...q); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) }); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere() }, [at])
  return <instancedMesh ref={ref} args={[geo(id, make), undefined, at.length]} material={useMat(m)} castShadow receiveShadow />
}

/* ---------- 瓷礙子、套管 ---------- */
const POST = (h: number) => sheds(.02, .09, .19, .15, 0, h, Math.round(h / .17), .06)
const Post = ({ p, h }: { p: V3; h: number }) => <group position={p}><Turn pts={POST(h)} m="shell" seg={20} /><Turn pts={disc(.13, .08)} p={[0, h + .03, 0]} m="alu" seg={16} /></group>

/* ---------- 輸電鐵塔：格構桿件 ---------- */
const TW = [-19.4, -14.4], ARM: [number, number][] = [[-2.1, 6.9], [1.3, 8.4], [2.1, 6.9]] // [z, 橫擔高]
function lattice() {
  const L: V3[][] = [], lv = [0, 1.7, 3.3, 4.8, 6.1, 6.9, 7.7, 8.4, 9.1], half = (y: number) => y < 6.1 ? 1.25 - y / 6.1 * .85 : .4
  const C = (y: number): V3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * half(y), y, z * half(y)])
  for (let i = 1; i < lv.length; i++) {
    const a = C(lv[i - 1]), b = C(lv[i])
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; L.push([a[k], b[k]], [b[k], b[j]], [a[k], b[j]], [a[j], b[k]]) }
  }
  for (const [z, y] of ARM) { const s = Math.sign(z); for (const x of [-.4, .4]) L.push([[x, y, s * .4], [0, y, z]], [[x, y + .7, s * .4], [0, y, z]], [[x, y, s * .4], [x, y + .7, s * .4]]) }
  L.push([C(9.1)[0], [0, 9.9, 0]], [C(9.1)[1], [0, 9.9, 0]], [C(9.1)[2], [0, 9.9, 0]], [C(9.1)[3], [0, 9.9, 0]])
  return L
}
const DISCS: V3[] = TW.flatMap(x => ARM.flatMap(([z, y]) => range(8).map(k => [x, y - .14 - k * .11, z] as V3)))
const HANG = .98                                  // 礙子串長
const spans: V3[][] = ARM.map(([z, y], i) => {
  const a: V3 = [-23.4, y - HANG - .1, z], t1: V3 = [TW[0], y - HANG, z], t2: V3 = [TW[1], y - HANG, z], g: V3 = [-11.2, 4.75, PHZ[i]]
  return [...sag(a, t1, .35), ...sag(t1, t2, .7).slice(1), ...sag(t2, g, .45).slice(1)]
})
const GROUND_W: V3[][] = [[...sag([-23.4, 9.8, 0], [TW[0], 9.9, 0], .2), ...sag([TW[0], 9.9, 0], [TW[1], 9.9, 0], .4).slice(1), ...sag([TW[1], 9.9, 0], [-11.2, 6.2, 0], .3).slice(1)]]
function Line() {
  return <Part id="transmission-line" explode={[-2.5, 1.5, 0]} label={[TW[0], 10.4, 0]} view={[.35, .3, 1]} dist={24}>
    {TW.map((x, i) => <group key={x} position={[x, 0, 0]}>
      <Mesh g={geo('tower', () => segs(lattice(), .045))} m="steel" />
      {[[-1.25, -1.25], [1.25, -1.25], [1.25, 1.25], [-1.25, 1.25]].map(([a, b]) => <Box key={`${a}${b}`} a={[.5, .24, .5]} p={[a, .1, b]} m="concrete" bevel={.04} />)}
      <Plate lines={[`No. ${i + 1}`, 'DANGER HV']} a={[.62, .36]} p={[0, 1.9, 1.08]} fg="#23302f" bg="#efb91f" />
    </group>)}
    <Many shape="cyl" a={[.17, .17, .045]} at={DISCS} m="lens" />
    <Many shape="cyl" a={[.025, .025, 1.0]} at={TW.flatMap(x => ARM.map(([z, y]) => [x, y - .5, z] as V3))} m="darksteel" />
    <Joined><Wires id="hvin" paths={spans.map(p => p.slice(28))} r={.035} /></Joined><Wires id="hv" paths={spans.map(p => p.slice(0, 29))} r={.035} /><Wires id="gw" paths={GROUND_W} r={.018} m="steel" />
  </Part>
}

/* ---------- 開關場：門型架、隔離開關、比流器、斷路器、管狀母線 ---------- */
const busPaths: V3[][] = PHZ.map(z => [[-11.2, 4.75, z], [-10.5, BUS, z], [GX0 - .65, BUS, z]])
function gantry() {
  const L: V3[][] = []
  for (const z of [-2.9, 2.9]) for (let i = 0; i < 6; i++) {
    const y0 = i * 1.04, y1 = y0 + 1.04, c = (y: number): V3[] => [[-.28, y, z - .28], [.28, y, z - .28], [.28, y, z + .28], [-.28, y, z + .28]]
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; L.push([c(y0)[k], c(y1)[k]], [c(y1)[k], c(y1)[j]], [c(y0)[k], c(y1)[j]]) }
  }
  for (let i = 0; i < 10; i++) { const z0 = -2.9 + i * .58, z1 = z0 + .58; for (const x of [-.24, .24]) L.push([[x, 4.95, z0], [x, 4.95, z1]], [[x, 5.45, z0], [x, 5.45, z1]], [[x, 4.95, z0], [x, 5.45, z1]], [[x, 5.45, z1], [x, 4.95, z1]]) }
  return L
}
/* 開關場設備的位置表：隔離開關兩組、比流器、斷路器，三相各一套 */
const DS = [-9.5, -5.55], CTX = -8.15, CBX = -6.85
const per = (f: (z: number) => V3[]) => PHZ.flatMap(f)
const STANDS = per(z => DS.flatMap(x => [[x - .42, 0, z], [x + .42, 0, z]] as V3[]).concat([[CTX, 0, z]]))
const PADS = STANDS.concat(per(z => [[CBX, 0, z]])).map(([x, , z]) => [x, .07, z] as V3)
const COLS = STANDS.map(([x, , z]) => [x, .7, z] as V3)
const CBCOLS = per(z => [[CBX, .575, z]])
const DSPOSTS = per(z => DS.flatMap(x => [[x - .42, 1.36, z], [x + .42, 1.36, z]] as V3[]))
const CTPOSTS = per(z => [[CTX, 1.3, z]]), CBPOSTS = per(z => [[CBX, 1.32, z]])
const CAPS = [...DSPOSTS.map(([x, y, z]) => [x, y + 1.58, z] as V3), ...CTPOSTS.map(([x, y, z]) => [x, y + 1.48, z] as V3), ...CBPOSTS.map(([x, y, z]) => [x, y + 1.43, z] as V3)]
const DSBASE = per(z => DS.map(x => [x, 1.33, z] as V3)), BLADES = per(z => DS.map(x => [x, BUS + .06, z] as V3))
const CBBASE = per(z => [[CBX, 1.18, z]]), CBHEAD = per(z => [[CBX, BUS - .12, z]]), CTHEAD = per(z => [[CTX, BUS, z]])
const INTER = per(z => [[CBX - .45, BUS - .06, z], [CBX + .45, BUS - .06, z]])
function Yard() {
  return <Part id="breaker-yard" explode={[0, 0, 3.6]} label={[-8.1, 4.1, 0]} view={[.3, .55, 1]} dist={14}>
    <Mesh g={geo('gantry', () => segs(gantry(), .035))} p={[-11.2, 0, 0]} m="steel" />
    {[-2.9, 2.9].map(z => <Box key={z} a={[.9, .3, .9]} p={[-11.2, .12, z]} m="concrete" bevel={.04} />)}
    <Many a={[.5, .14, .5]} at={PADS} m="concrete" /><Many a={[.13, 1.2, .13]} at={COLS} m="steel" shadow /><Many a={[.13, .95, .13]} at={CBCOLS} m="steel" shadow />
    <Inst id="post155" make={() => spun(POST(1.55))} at={DSPOSTS} m="shell" /><Inst id="post145" make={() => spun(POST(1.45))} at={CTPOSTS} m="shell" /><Inst id="post14" make={() => spun(POST(1.4))} at={CBPOSTS} m="shell" />
    <Many shape="cyl" a={[.13, .13, .08]} at={CAPS} m="alu" />
    {/* 隔離開關底座與刀臂、比流器、斷路器滅弧室 */}
    <Many a={[1.15, .09, .16]} at={DSBASE} m="darksteel" /><Many a={[.86, .06, .09]} at={BLADES} m="copper" />
    <Many a={[.34, .42, .4]} at={CTHEAD} m="alu" shadow /><Many a={[.34, .3, .34]} at={CBBASE} m="enamelDark" /><Many a={[.3, .3, .3]} at={CBHEAD} m="alu" />
    <Inst id="interrupter" make={() => spun(sheds(.02, .1, .18, .15, -.3, .3, 4, 0)).rotateZ(Math.PI / 2)} at={INTER} m="shell" />
    {PHZ.map((z, i) => <Plate key={z} lines={[`PHASE ${'ABC'[i]}`]} a={[.42, .13]} p={[CBX, .7, z + .075]} />)}
    <Wires id="bus" paths={busPaths} r={.055} />
    <Cabinet a={[.7, 1.2, .5]} p={[CBX, 0, 2.75]} m="grey" /><Cabinet a={[.7, 1.2, .5]} p={[DS[0], 0, 2.75]} m="grey" />
    <Person p={[-8.3, 0, 3]} r={.5} suit="blue" helmet="yellow" />
  </Part>
}

/* ---------- 氣體絕緣開關室（剖開） ---------- */
const gisAir: V3[][] = PHZ.map(z => [[GX0 - .65, BUS, z], [GX0 - .65, GY, z], [GX1 + .65, GY, z], [GX1 + .65, BUS, z], [4.55, BUS, z], [4.95, 3.35, z * .36]])
const gisOut: V3[][] = gisAir.map(p => p.slice(3))
/** 三個間隔的同材質零件合併 */
const bays = (f: (z: number) => THREE.BufferGeometry[]) => () => merged(PHZ.flatMap(f))
const GL = GX1 - GX0 + 1.3, MX = (GX0 + GX1) / 2, EX = [GX0 - .65, GX1 + .65]
const gisAlu = bays(z => [cy(.24, GL, [MX, GY, z], 'x', 28), ...EX.map(x => ball(.3, [x, GY, z])),
  cy(.36, 1.1, [-1.35, GY + .42, z], 'y', 28), new THREE.SphereGeometry(.36, 24, 12).scale(1, .45, 1).translate(-1.35, GY + .97, z), ball(.37, [-2.5, GY, z]), ball(.37, [.62, GY, z]), cy(.16, .75, [1.35, GY + .55, z])])
const gisSteel = bays(z => [...[-3.55, -2.9, -2.15, -.55, .2, 1.05, 1.7].map(x => cy(.31, .07, [x, GY, z], 'x', 28)), cy(.42, .08, [-1.35, GY + .28, z], 'y', 28)])
const gisDark = bays(z => [...[-2.9, -1.35, .2, 1.7].map(x => bx([.12, GY - .25, .5], [x, (GY - .25) / 2, z])), ...[-2.5, .62].map(x => bx([.24, .24, .2], [x, GY + .42, z]))])
const GISPOSTS: V3[] = PHZ.flatMap(z => EX.map(x => [x, GY + .2, z] as V3))
function Gis() {
  return <Part id="gis-hall" explode={[0, 3, -.5]} label={[-.9, 4.7, -3]} view={[.25, .7, 1]} dist={13}>
    <Shell a={[6.2, 4.2, 6]} p={[-.9, 2.1, -.3]} open={['y+', 'z+']} m="shell" th={.14} />
    <Slab a={[6.0, .06, 5.7]} p={[-.9, .03, -.3]} m="floor" grid={.6} />
    <Mesh g={geo('gis-alu', gisAlu)} m="alu" /><Mesh g={geo('gis-steel', gisSteel)} m="steel" /><Mesh g={geo('gis-dark', gisDark)} m="enamelDark" />
    {PHZ.map(z => <Box key={z} a={[.42, .5, .4]} p={[-1.35, GY + 1.3, z]} m="enamel" bevel={.06} />)}
    <Inst id="post-gis" make={() => spun(POST(BUS - GY - .28))} at={GISPOSTS} m="shell" />
    {/* 母線筒：橫跨各間隔 */}
    {[1.05, 1.7].map((x, i) => <group key={x}><Cyl a={[.2, .2, 4.6]} axis="z" p={[x, 2.2 + i * .28, -.1]} m="alu" />{PHZ.map(z => <group key={z}><Ring a={[.22, .045]} p={[x, 2.2 + i * .28, z + .34]} m="steel" /><Cyl a={[.13, .13, .75 + i * .28]} p={[x, 1.75 + i * .14, z]} m="alu" /></group>)}</group>)}
    {/* 就地控制盤與天車軌道 */}
    {range(4).map(i => <Cabinet key={i} a={[.75, 1.6, .5]} p={[-3 + i * .82, 0, -2.95]} m="white" />)}
    <Box a={[.12, .16, 5.7]} p={[-3.75, 3.6, -.3]} m="grey" /><Box a={[.12, .16, 5.7]} p={[1.95, 3.6, -.3]} m="grey" /><Box a={[5.7, .22, .3]} p={[-.9, 3.75, -2.1]} m="yellow" bevel={.03} /><Box a={[.3, .25, .36]} p={[.1, 3.52, -2.1]} m="graphite" bevel={.05} /><Cyl a={[.015, .015, .7]} p={[.1, 3.05, -2.1]} m="darksteel" />
    <Joined><Wires id="gisout" paths={gisOut} r={.05} /></Joined>
    <Person p={[.1, 0, 2.35]} r={-.3} suit="blue" helmet="white" /><Plate lines={['GIS ROOM']} a={[1.2, .3]} p={[-2.6, 3.4, -3.13]} />
  </Part>
}

/* ---------- 主變壓器、防火牆、集油坑 ---------- */
const TXX = 5.55
const BUSH = sheds(.02, .08, .16, .12, 0, 1.0, 7)
function MainTx() {
  return <Part id="main-transformer" explode={[0, 3.2, .8]} label={[TXX + .2, 5.0, 0]} view={[.45, .45, 1]} dist={10}>
    <Box a={[3.1, .16, 4.2]} p={[TXX, .08, 0]} m="concrete" bevel={.03} /><Box a={[2.7, .06, 3.8]} p={[TXX, .18, 0]} m="grey" />
    {[TXX - 1.72, TXX + 1.72].map(x => <group key={x}><Box a={[.22, 2.7, 3.6]} p={[x, 1.35, -.2]} m="concrete" bevel={.03} /><Box a={[.3, .12, 3.68]} p={[x, 2.74, -.2]} m="slab" /></group>)}
    <Box a={[1.6, 1.7, 2.2]} p={[TXX, 1.2, 0]} m="enamel" bevel={.08} /><Box a={[1.72, .1, 2.34]} p={[TXX, 2.07, 0]} m="enamelDark" />
    <Many a={[1.68, 1.6, .06]} at={range(5).map(i => [TXX, 1.2, -.84 + i * .42] as V3)} m="enamelDark" />
    {[-1, 1].map(s => <group key={s}><Many a={[1.3, 1.4, .05]} at={range(6).map(i => [TXX, 1.25, s * (1.26 + i * .1)] as V3)} m="shell" shadow />
      {[.62, 1.88].map(y => <Cyl key={y} a={[.06, .06, .75]} axis="z" p={[TXX, y, s * 1.45]} m="steel" />)}
      {[-.34, .34].map(x => <group key={x} position={[TXX + x, 1.25, s * 1.83]}><Ring a={[.26, .025]} m="darksteel" /><Spin axis="z" speed={5}><Box a={[.44, .09, .02]} m="graphite" /><Box a={[.09, .44, .02]} m="graphite" /></Spin></group>)}</group>)}
    {PHZ.map((z, i) => <group key={z}>
      <group position={[TXX - .55, 2.12, z * .36]} rotation={[(i - 1) * .3, 0, .12]}><Turn pts={BUSH} m="shell" seg={20} /><Turn pts={disc(.1, .12)} p={[0, 1.05, 0]} m="alu" seg={16} /><Ring a={[.15, .018]} r={[Math.PI / 2, 0, 0]} p={[0, 1.05, 0]} m="chrome" /></group>
      <group position={[TXX + .45, 2.12, z * .34]}><Turn pts={sheds(.02, .06, .11, .09, 0, .55, 4)} m="shell" seg={16} /><Cyl a={[.05, .05, .1]} p={[0, .6, 0]} m="copper" /></group>
    </group>)}
    <Cyl a={[.28, .28, 1.5]} axis="x" p={[TXX + .1, 2.95, -1.05]} m="enamel" />{[-.45, .55].map(x => <Box key={x} a={[.08, .62, .08]} p={[TXX + x, 2.42, -1.05]} m="enamelDark" />)}
    <Box a={[.5, .6, .28]} p={[TXX - .5, .8, 1.14]} m="white" bevel={.04} /><Plate lines={['MAIN TRANSFORMER', '161 / 22.8 kV']} a={[.82, .3]} p={[TXX + .25, 1.35, 1.108]} />
  </Part>
}

/* ---------- 控制室 ---------- */
function ControlRoom() {
  const x0 = -7.2
  return <Part id="control-room" explode={[-1.2, 0, 3.6]} label={[-6.6, 2.9, 6.2]} view={[.15, .85, 1]} dist={12}>
    <Slab a={[7, .12, 4.2]} p={[x0, .06, 8.2]} m="floor" grid={.6} />
    <Box a={[7, 2.4, .14]} p={[x0, 1.32, 6.17]} m="shell" /><Box a={[.14, 2.4, 4.2]} p={[x0 - 3.43, 1.32, 8.2]} m="shell" />
    <Box a={[7, .05, .15]} p={[x0, 2.55, 6.17]} m="cut" /><Box a={[.15, .05, 4.2]} p={[x0 - 3.43, 2.55, 8.2]} m="cut" />
    {/* SCADA 螢幕牆：單線圖 */}
    <Box a={[4.4, 1.55, .08]} p={[x0 - .4, 1.62, 6.27]} m="graphite" bevel={.02} />
    <Many a={[1.3, .66, .02]} at={[-1.4, 0, 1.4].flatMap(x => [1.26, 1.98].map(y => [x0 - .4 + x, y, 6.32] as V3))} m="ink" />
    <Many a={[1.1, .022, .012]} at={[-1.4, 0, 1.4].flatMap(x => [2.14, 1.4].map(y => [x0 - .4 + x, y, 6.338] as V3))} m="cyan" />
    <Many a={[.022, .4, .012]} at={[-1.4, 0, 1.4].flatMap(x => [-.35, .05, .4].flatMap(q => [1.93, 1.19].map(y => [x0 - .4 + x + q, y, 6.339] as V3)))} m="cyan" />
    <Many a={[.09, .09, .012]} at={[-1.4, 0, 1.4].flatMap(x => [-.35, .05, .4].map(q => [x0 - .4 + x + q, 1.93, 6.345] as V3))} m="lime" />
    <Many a={[.09, .09, .012]} at={[-1.75, -.3, 1.8].map(q => [x0 - .4 + q, 1.19, 6.345] as V3)} m="amber" />
    {/* 保護電驛盤 */}
    {range(4).map(i => <group key={i} position={[x0 + 2.85, 0, 6.75 + i * .74]} rotation={[0, -Math.PI / 2, 0]}><Cabinet a={[.7, 1.9, .5]} p={[0, .12, 0]} m="white" vent={false} />
      {[1.55, 1.2, .85].map(y => <group key={y}><Box a={[.42, .24, .02]} p={[-.04, y, .275]} m="graphite" /><Box a={[.18, .09, .012]} p={[-.1, y + .03, .29]} m="cyan" shadow={false} /><Ball a={.025} p={[.09, y, .29]} m={y > 1.4 ? 'lime' : 'amber'} /></group>)}</group>)}
    {/* 值班台 */}
    <Box a={[3.4, .09, .8]} p={[x0 - .5, .86, 8.35]} m="wood" bevel={.02} />{[-1.55, 1.55].map(x => <Box key={x} a={[.1, .74, .72]} p={[x0 - .5 + x, .46, 8.35]} m="graphite" />)}
    {[-1.1, 0, 1.1].map(x => <group key={x} position={[x0 - .5 + x, .9, 8.2]}><Box a={[.82, .48, .05]} p={[0, .42, 0]} m="graphite" bevel={.015} /><Box a={[.74, .4, .012]} p={[0, .42, -.03]} m="ink" /><Box a={[.74, .4, .012]} p={[0, .42, .03]} m="ink" /><Box a={[.06, .2, .06]} p={[0, .1, 0]} m="graphite" /><Box a={[.5, .03, .18]} p={[0, .02, .42]} m="graphite" /></group>)}
    <Many a={[.5, .022, .008]} at={[-1.1, 0, 1.1].flatMap(x => range(3).map(k => [x0 - .5 + x - .07, 1.2 + k * .11, 8.237] as V3))} m="lime" />
    <Person p={[x0 - 1.6, .12, 9.25]} r={Math.PI} suit="teal" /><Person p={[x0 + .7, .12, 9.15]} r={Math.PI + .3} suit="white" />
    <Plate lines={['CONTROL ROOM']} a={[1.3, .26]} p={[x0 + 2.4, 2.2, 6.25]} />
  </Part>
}

/* ---------- 儲能：電池貨櫃、PCS、升壓變 ---------- */
function Battery() {
  return <Part id="battery-storage" explode={[0, 0, -4]} label={[1.6, 3.4, -7.2]} view={[.25, .6, 1]} dist={14}>
    <Box a={[11.4, .12, 5]} p={[3.4, .06, -7.3]} m="concrete" />
    {[0, 1].flatMap(r => range(3).map(i => { const x = -.6 + i * 2.6, z = -8.6 + r * 2.1; return <group key={`${r}${i}`} position={[x, .12, z]}>
      <Box a={[2.3, 1.45, 1.1]} p={[0, .82, 0]} m="white" bevel={.04} /><Box a={[2.36, .1, 1.16]} p={[0, .11, 0]} m="graphite" /><Box a={[2.3, .07, 1.12]} p={[0, 1.57, 0]} m="enamel" />
      <Many a={[.02, 1.2, .02]} at={[-.575, 0, .575].map(q => [q, .82, .562] as V3)} m="graphite" /><Many a={[.035, .26, .035]} at={[-.66, -.1, .1, .66].map(q => [q, .82, .575] as V3)} m="chrome" />
      <Box a={[.22, .06, .012]} p={[-.86, 1.32, .565]} m="lime" shadow={false} />
      {[-.55, .55].map(q => <group key={q} position={[q, 1.66, 0]}><Cyl a={[.3, .3, .1]} m="grey" /><Spin speed={4}><Box a={[.46, .02, .08]} p={[0, .06, 0]} m="graphite" /><Box a={[.08, .02, .46]} p={[0, .06, 0]} m="graphite" /></Spin></group>)}
    </group> }))}
    {range(3).map(i => <Cabinet key={i} a={[.9, 1.5, .8]} p={[6.9 + i * .0, .12, -8.6 + i * 1.05]} m="enamel" />)}
    <Plate lines={['PCS', 'DC ⇄ AC']} a={[.6, .3]} p={[6.9, 1.4, -6.085]} />
    <group position={[8.35, .12, -6.9]}><Box a={[1.0, 1.0, 1.2]} p={[0, .55, 0]} m="enamelDark" bevel={.06} /><Many a={[.05, .8, 1]} at={range(4).map(i => [.56 + i * .09, .55, 0] as V3)} m="shell" />{[-.35, 0, .35].map(z => <group key={z} position={[0, 1.05, z]}><Turn pts={sheds(.02, .05, .1, .08, 0, .4, 3)} m="shell" seg={14} /></group>)}</group>
    <Person p={[-2.1, .12, -5.4]} r={.7} suit="blue" helmet="yellow" />
  </Part>
}

/* ---------- 配電：電桿、桿上變壓器、地下配電箱、街道與房子 ---------- */
const POLES = [2.2, 7, 11.8, 16.6]
const PINS: V3[] = POLES.flatMap(x => [-.5, 0, .5].map(z => [x, 3.72, 6.2 + z] as V3))
const dist: V3[][] = [-.5, 0, .5].map(q => { const pts: V3[] = [[7.0 + q * .2, 2.85, q], [8.7, 2.9, q * 1.2], [POLES[0], 3.75, 6.2 + q]]; for (let i = 1; i < POLES.length; i++) pts.push(...sag([POLES[i - 1], 3.75, 6.2 + q], [POLES[i], 3.75, 6.2 + q], .22, 8).slice(1)); pts.push(...sag([POLES[3], 3.75, 6.2 + q], [21, 3.7, 6.2 + q], .2, 8).slice(1)); return pts })
const feeder: V3[][] = [-.5, 0, .5].map((q, i) => [[6.0, 2.77, PHZ[i] * .34], [7.0 + q * .2, 2.85, q * 1.2], [POLES[0] + 4.8 + q * .3, 3.75, 6.2 + q]])
function House({ p, m, w = 2 }: { p: V3; m: MatName; w?: number }) {
  return <group position={p}><Box a={[w, 1.3, 1.6]} p={[0, .65, 0]} m="white" bevel={.03} />
    <Mesh g={geo('roof' + w, () => { const s = new THREE.Shape([new THREE.Vector2(-1.0, 0), new THREE.Vector2(1.0, 0), new THREE.Vector2(0, .72)]); return new THREE.ExtrudeGeometry(s, { depth: w + .16, bevelEnabled: false }).translate(0, 0, -(w + .16) / 2).rotateY(Math.PI / 2) })} p={[0, 1.3, 0]} m={m} />
    <Many a={[.32, .34, .03]} at={[-w * .3, w * .3].map(x => [x, .82, -.81] as V3)} m="warm" /><Box a={[.34, .7, .03]} p={[0, .36, -.81]} m="wood" />
    <Many a={[.32, .34, .03]} at={[-w * .28, w * .28].map(x => [x, .72, .81] as V3)} m="warm" /><Box a={[.16, .5, .16]} p={[w * .28, 1.85, -.3]} m="concrete" /></group>
}
function Distribution() {
  return <Part id="distribution" explode={[1, 0, 4]} label={[11.8, 4.7, 6.2]} view={[.3, .55, 1]} dist={21}>
    <Box a={[19.6, .07, 1.7]} p={[11.4, .035, 7.55]} m="graphite" /><Many a={[.7, .012, .07]} at={range(13).map(i => [2.4 + i * 1.5, .076, 7.55] as V3)} m="yellow" />
    <Mesh g={geo('poles', () => merged(POLES.map(x => new THREE.CylinderGeometry(.09, .14, 4.0, 12).translate(x, 2.0, 6.2))))} m="concrete" />
    <Mesh g={geo('polearms', () => merged(POLES.flatMap(x => [bx([.1, .09, 1.35], [x, 3.58, 6.2]), ...[-.5, 0, .5].map(z => cy(.02, .1, [x, 3.65, 6.2 + z], 'y', 8))])))} m="darksteel" />
    <Many shape="cyl" a={[.06, .075, .1]} at={PINS} m="lens" />
    {/* 桿上變壓器 */}
    <group position={[11.8, -.55, 6.2]}><Box a={[.9, .08, .55]} p={[0, 2.9, .28]} m="darksteel" /><Cyl a={[.32, .32, .72]} p={[0, 3.3, .42]} m="grey" /><Turn pts={disc(.35, .06)} p={[0, 3.69, .42]} m="darksteel" seg={24} />
      {[-.12, .12].map(x => <Cyl key={x} a={[.03, .05, .2]} p={[x, 3.8, .42]} m="shell" seg={10} />)}<Ring a={[.33, .016]} r={[Math.PI / 2, 0, 0]} p={[0, 3.2, .42]} m="steel" /></group>
    {/* 地下配電箱 */}
    <Box a={[1.5, .1, 1.0]} p={[4.6, .05, 8.9]} m="concrete" /><Box a={[1.25, .95, .75]} p={[4.6, .57, 8.9]} m="enamel" bevel={.06} /><Many a={[.02, .72, .012]} at={[[4.6, .57, 9.282]]} m="graphite" /><Plate lines={['PAD MOUNT']} a={[.5, .14]} p={[4.3, .82, 9.29]} fg="#23302f" bg="#efb91f" />
    <House p={[7.6, 0, 9.55]} m="orange" /><House p={[10.6, 0, 9.55]} m="teal" w={2.3} /><House p={[13.8, 0, 9.55]} m="blue" /><House p={[16.7, 0, 9.55]} m="orange" w={2.3} />
    {[6.1, 12.2, 15.3, 18.6].map(x => <group key={x} position={[x, 0, 9.3]}><Cyl a={[.06, .07, .5]} p={[0, .25, 0]} m="wood" seg={8} /><Ball a={.34} p={[0, .75, 0]} m="grass" /></group>)}
    <Box a={[.95, .36, .5]} p={[13.2, .34, 7.95]} m="blue" bevel={.1} /><Box a={[.5, .24, .46]} p={[13.14, .6, 7.95]} m="white" bevel={.09} />{[-.3, .3].map(x => <Cyl key={x} a={[.13, .13, .56]} axis="z" p={[13.2 + x, .2, 7.95]} m="rubber" seg={14} />)}
    <Wires id="dist" paths={dist.map(p => p.slice(2))} r={.022} m="graphite" /><Joined><Wires id="feeder" paths={feeder.map((f, i) => [f[0], f[1], dist[i][2]])} r={.03} m="graphite" /></Joined>
  </Part>
}

/* ---------- 資料中心：自有變電設備、機房、屋頂冷卻 ---------- */
const DCX = 16.4
const toDc: V3[][] = [-.34, 0, .34].map((q, i) => [[6.0, 2.77, PHZ[i] * .34], [7.0, 2.85, q * 1.6 - .8], [9.5, 2.85, q * 1.6 - .8], [9.95, 2.2, q * 1.6 - .8]])
const inDc: V3[][] = [[[10.3, 1.0, -.8], [10.3, .14, -.8], [10.3, .14, .5], [11.6, .14, .5], [11.6, .9, .5]], [[11.6, .14, .5], [13.2, .14, .5], [13.2, .14, -.9], [DCX + 2.6, .14, -.9]]]
const RACKS: V3[] = [-3.55, -1.75, .05].flatMap(z => range(11).map(i => [13.9 + i * .47, .82, z] as V3))
const LEDS: V3[] = RACKS.flatMap(([x, , z], i) => [1.3, 1.02, .74, .46].filter((_, k) => (i + k) % 5).map(y => [x - .08 + (i % 3) * .06, y, z + .406] as V3))
function DataCenter() {
  return <Part id="data-center" explode={[4, 0, 0]} label={[17.6, 5.4, -4]} view={[.2, .65, 1]} dist={17}>
    <Box a={[11.6, .12, 8.4]} p={[15, .06, -1.5]} m="concrete" />
    {/* 自有變電：降壓變壓器與開關櫃 */}
    {[-1.45, -.8, -.15].map(z => <group key={z}><Post p={[9.95, .12, z]} h={2.0} /></group>)}
    <group position={[10.3, .12, -.8]}><Box a={[1.1, 1.1, 1.4]} p={[0, .6, 0]} m="enamel" bevel={.07} /><Many a={[.9, .9, .05]} at={range(5).map(i => [0, .6, .78 + i * .09] as V3)} m="shell" />{[-.35, 0, .35].map(z => <group key={z} position={[-.3, 1.15, z]}><Turn pts={sheds(.02, .06, .11, .09, 0, .55, 4)} m="shell" seg={14} /></group>)}</group>
    {range(3).map(i => <Cabinet key={i} a={[.6, 1.5, .7]} p={[11.3 + i * .63, .12, .8]} m="white" />)}
    <Joined><Wires id="dcbus" paths={toDc} r={.035} /></Joined><Wires id="dccable" paths={inDc} r={.07} m="graphite" />
    {/* 機房（前牆與半邊屋頂剖開） */}
    <Shell a={[6.6, 3.1, 6.6]} p={[DCX, 1.67, -1.9]} open={['y+', 'z+']} m="white" th={.14} />
    <Slab a={[6.3, .08, 6.3]} p={[DCX, .16, -1.9]} m="floor" grid={.6} />
    <Many a={[.43, 1.3, .8]} at={RACKS} m="graphite" shadow /><Many a={[.37, 1.2, .02]} at={RACKS.map(([x, y, z]) => [x, y, z + .39] as V3)} m="ink" />
    <Many a={[.2, .035, .012]} at={LEDS} m="cyan" />
    <Many a={[5.2, .07, .26]} at={[-3.55, -1.75, .05].map(z => [16.25, 1.62, z] as V3)} m="grey" />
    {[-3.55, -1.75, .05].map(z => <Box key={z} a={[.4, 1.6, .7]} p={[19.3, .96, z]} m="teal" bevel={.04} />)}
    <Box a={[6.6, .2, 2.4]} p={[DCX, 3.32, -4]} m="shell" />
    {range(4).map(i => <group key={i} position={[14.1 + i * 1.55, 3.42, -4]}><Box a={[1.3, .75, 1.7]} p={[0, .4, 0]} m="white" bevel={.05} /><Many a={[1.1, .03, .012]} at={range(6).map(k => [0, .18 + k * .09, .856] as V3)} m="graphite" />
      {[-.42, .42].map(z => <group key={z} position={[0, .8, z]}><Turn pts={tube(.36, .32, .12)} m="grey" seg={28} /><Spin speed={5}><Box a={[.56, .02, .1]} m="graphite" /><Box a={[.1, .02, .56]} m="graphite" /></Spin></group>)}</group>)}
    <Plate lines={['DATA CENTER']} a={[1.7, .34]} p={[14.6, 2.7, -5.035]} />
    <Person p={[18.4, .2, 1.0]} r={-.8} suit="white" />
  </Part>
}

/* ---------- 地面、圍籬、電纜溝（不可點） ---------- */
const FENCE: V3[] = [...range(27).flatMap(i => [-3.9, 3.95].map(z => [-11.9 + i * .75, .55, z] as V3)).filter(p => !(p[2] > 0 && p[0] > -9 && p[0] < -7)), ...range(10).flatMap(i => [-11.9, 8.1].map(x => [x, .55, -3.9 + i * .87] as V3))]
function Ground() {
  return <group raycast={() => null}>
    <Box a={[46.4, .4, 21.6]} p={[-1.1, -.21, 0]} m="slab" />
    <Box a={[11.8, .03, 20]} p={[-18, .005, 0]} m="grass" />
    <Box a={[20.3, .03, 8.1]} p={[-1.9, .008, 0]} m="grey" />
    <Many a={[.06, 1.1, .06]} at={FENCE} m="darksteel" />
    {[.55, .95].map(y => <group key={y}><Box a={[20, .035, .035]} p={[-1.9, y, -3.9]} m="darksteel" /><Box a={[2.9, .035, .035]} p={[-10.45, y, 3.95]} m="darksteel" /><Box a={[15, .035, .035]} p={[.6, y, 3.95]} m="darksteel" />
      {[-11.9, 8.1].map(x => <Box key={x} a={[.035, .035, 7.85]} p={[x, y, 0]} m="darksteel" />)}</group>)}
    {/* 儲能到主變的電纜溝 */}
    <Box a={[.5, .05, 3.6]} p={[6.2, .03, -4.2]} m="graphite" /><Box a={[2.4, .05, .5]} p={[7.4, .03, -5.8]} m="graphite" />
    {[[-21.5, 5], [-17, -6], [-13.6, 6.5], [-20.5, -4.5], [-15.6, 8.4], [-22, 8.6], [-12.6, -7.8]].map(([x, z]) => <group key={x} position={[x, 0, z]}><Cyl a={[.09, .11, .6]} p={[0, .3, 0]} m="wood" seg={8} /><Turn pts={[[0, 0], [.6, 0], [0, 1.4]]} p={[0, .55, 0]} m="grass" seg={10} /></group>)}
  </group>
}
/* ---------- 電力脈衝：左到右不中斷 ---------- */
const lift = (ps: V3[][], h: number): V3[][] => ps.map(p => p.map(([x, y, z]) => [x, y + h, z]))
const FLOW: V3[][] = lift(spans.map((s, i) => [...s, ...busPaths[i].slice(1), ...gisAir[i]]), .02)
const FLOW_OUT: V3[][] = lift([toDc[1], feeder[1].slice(0, 2).concat(dist[1].slice(2))], .02)
const FLOW_DC: V3[][] = lift([[...inDc[0].slice(0, 3), inDc[0][3], ...inDc[1]]], .06)
const FLOW_BAT: V3[][] = [[[8.4, 1.9, -6.9], [8.4, .2, -5.8], [6.2, .2, -5.8], [6.2, .2, -2.4], [6.0, 2.77, -.58]]]
function Pulses() {
  const show = useStage(s => s.explode < .05 && (!s.part || s.part === 'transmission-line'))
  return show && <group raycast={() => null}>
    <Beads paths={FLOW} gap={2.6} m="amber" r={.13} speed={3} /><Beads paths={FLOW_OUT} gap={2.6} m="amber" r={.11} speed={2.6} />
    <Beads paths={FLOW_DC} gap={2} m="amber" r={.11} speed={2} /><Beads paths={FLOW_BAT} gap={2} m="cyan" r={.11} speed={1.6} />
  </group>
}
function Scene() {
  const root = useRef<THREE.Group>(null)
  useLayoutEffect(() => trimShadows(root.current!, .42), [])
  return <group ref={root}><Ground /><Line /><Yard /><Gis /><MainTx /><ControlRoom /><Battery /><Distribution /><DataCenter />
    <Pulses /></group>
}
const def: SceneDef = { Scene, pos: [10.3, 29.2, 43.9], target: [.7, .5, .6], aspect: 1.5, radius: 25, ground: -.42 }
export default def
