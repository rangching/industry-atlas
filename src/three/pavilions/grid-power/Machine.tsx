import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Ball, Box, Cyl, Many, Mesh, Part, Pipe, Prism, Ring, Spin, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { Bolts, Cabinet, Cut, Flange, Frame, Plate, Strut, Turn, Vessel, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Beads } from './flow'
import { useStage } from '../../../store'
import { FULL, bx, cy, except, faces, merged, radial, rings, sheds, to, trimShadows, type Arc, type Rect } from './geom'

/* 油浸式三相電力變壓器剖面（概念示意，非任何廠牌圖面）。1 單位約 1 m。
   長軸沿 x；前側油箱剖開。高壓套管在後排、低壓在前排，引線各走一側，不交叉。 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const Y0 = .62, LID = 4.22                    // 油箱底、頂蓋上緣
const PH = [-2.0, -.35, 1.3]                  // 三相鐵心柱 x
const TILT = [.14, 0, -.14]                   // 高壓套管外傾角
const HVZ = -.58, LVZ = .55, TX = 2.65        // 高壓、低壓套管排；分接切換器筒 x
const CUTZ = .9                               // 油箱前側剖面
const hvTop = (i: number): V3 => [PH[i] - Math.sin(TILT[i]) * 2.74, LID + Math.cos(TILT[i]) * 2.74, HVZ]
const ARR = [-1.22, .52, 2.34]                // 避雷器 x（站在高壓套管之間的後方，看得到）

const useCutArc = (a0: number, a1: number): Arc => useStage(s => s.cut) ? A(a0, a1) : FULL
const arcs = new Map<string, Arc>(), A = (a0: number, a1: number) => { const k = a0 + '/' + a1; let v = arcs.get(k); if (!v) arcs.set(k, (v = except(a0, a1))); return v }
/** 依拆解比例另外位移（同一零件內再分開，例如左右兩組散熱器） */
function Slide({ by, children }: { by: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  useFrame((_, dt) => { const t = useStage.getState().explode; k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt); g.current!.position.set(by[0] * k.current, by[1] * k.current, by[2] * k.current) })
  return <group ref={g}>{children}</group>
}
/** 跨零件的接線：拆解後收起，避免線頭懸空 */
function Joined({ children }: { children: ReactNode }) { return useStage(s => s.explode < .05) ? <>{children}</> : null }

/** 貼圖銘牌不會跟著剖面切掉，前壁上的要自己收 */
function WhenClosed({ children }: { children: ReactNode }) { return useStage(s => s.cut) ? null : <>{children}</> }

/* ---------- 基礎與集油坑（不可點） ---------- */
function Pebbles({ m, seed }: { m: MatName; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), n = 700
  const g = geo('pebble', () => new THREE.IcosahedronGeometry(.085, 0))
  useLayoutEffect(() => {
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D()
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0
      do { x = (R() - .5) * 10.9; z = (R() - .5) * 4.55 - .1 } while (Math.abs(x) < 3.55 && Math.abs(Math.abs(z) - .8) < .32)
      o.position.set(x, .03 + R() * .05, z); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.set(.6 + R() * .8, .45 + R() * .4, .6 + R() * .8); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={ref} args={[g, undefined, n]} material={useMat(m)} receiveShadow />
}
function Base() {
  return <group raycast={() => null}>
    <Box a={[11.4, .2, 5]} p={[0, -.1, -.1]} m="concrete" bevel={.03} />
    <Frame a={[11.4, .22, 5]} th={.2} p={[0, .1, -.1]} m="concrete" />
    <Pebbles m="grey" seed={7} /><Pebbles m="concrete" seed={91} />
    {[-.8, .8].map(z => <group key={z}>
      <Box a={[7.1, .3, .46]} p={[0, .15, z]} m="concrete" bevel={.025} />
      <Box a={[7.2, .035, .22]} p={[0, .318, z]} m="darksteel" /><Box a={[7.2, .07, .06]} p={[0, .37, z]} m="darksteel" /><Box a={[7.2, .045, .12]} p={[0, .425, z]} m="steel" bevel={.01} />
      <Many a={[.09, .02, .34]} at={BASEPLATES.map(x => [x, .312, z] as V3)} m="darksteel" />
    </group>)}
  </group>
}
const BASEPLATES = range(12).map(i => -3.4 + i * .618)

/* ---------- 油箱 ---------- */
const RIBX = [-2.6, -1.7, -.8, .1, 1.0, 1.9, 2.7]
const LIDBOLTS: V3[] = [...range(30).flatMap(i => [-1.325, 1.325].map(z => [-3.1 + i * .214, LID - .025, z] as V3)), ...range(11).flatMap(i => [-3.23, 3.23].map(x => [x, LID - .025, -1.1 + i * .22] as V3))]
function Valve({ p, r = [0, 0, 0] }: { p: V3; r?: V3 }) { // 閥：法蘭、閥體、手輪（沿 +x 伸出）
  return <group position={p} rotation={r}><Flange r={.13} h={.04} axis="x" p={[.02, 0, 0]} n={8} m="steel" /><Cyl a={[.065, .065, .2]} axis="x" p={[.13, 0, 0]} m="steel" /><Ball a={.085} p={[.18, 0, 0]} m="steel" />
    <Cyl a={[.018, .018, .2]} p={[.18, .11, 0]} m="chrome" seg={10} /><Ring a={[.085, .014]} r={[Math.PI / 2, 0, 0]} p={[.18, .21, 0]} m="graphite" /><Box a={[.17, .012, .022]} p={[.18, .21, 0]} m="graphite" /><Flange r={.1} h={.03} axis="x" p={[.245, 0, 0]} n={6} m="darksteel" /></group>
}
function Lug({ p }: { p: V3 }) { return <group position={p}><Box a={[.22, .2, .05]} m="enamelDark" bevel={.012} /><Ring a={[.07, .025]} p={[0, .13, 0]} m="darksteel" /></group> }
function Tank() {
  return <Part id="tank" explode={[0, 0, -2.5]} label={[2.95, 1.2, .95]} view={[.45, .32, 1]} dist={12.5}>
    <Cut at={[0, 0, CUTZ]}>
      <Vessel a={[6.4, LID - Y0, 2.6]} th={.07} p={[0, (LID + Y0) / 2, 0]} m="enamel" bevel={.06} />
      <Frame a={[6.56, .09, 2.76]} th={.12} p={[0, LID - .085, 0]} m="enamelDark" /><Many shape="cyl" a={[.032, .032, .045]} at={LIDBOLTS} m="steel" />
      <Frame a={[6.5, .12, 2.7]} th={.1} p={[0, Y0 + .08, 0]} m="enamelDark" />
      <Mesh g={geo('ribs', () => merged([...RIBX.flatMap(x => [-1.34, 1.34].map(z => new RoundedBoxGeometry(.08, 3.2, .1, 2, .015).translate(x, 2.38, z))), ...[-1.1, .98].flatMap(z => [-3.24, 3.24].map(x => new RoundedBoxGeometry(.1, 3.2, .08, 2, .015).translate(x, 2.38, z)))]))} m="enamel" />
      {/* 前壁（合上時看得到）：銘牌、檢修蓋板、爬梯 */}
      <Box a={[.74, .5, .02]} p={[-1.25, 2.55, 1.305]} m="chrome" bevel={.008} /><WhenClosed><Plate lines={['POWER TRANSFORMER', '3 PHASE  50/60 MVA', '161 / 22.8 kV   ONAN/ONAF']} a={[.68, .44]} p={[-1.25, 2.55, 1.318]} /></WhenClosed>
      <Box a={[.66, .9, .04]} p={[.55, 1.75, 1.31]} m="enamel" bevel={.012} /><Many shape="cyl" a={[.022, .022, .03]} at={HATCHBOLTS} m="steel" /><Box a={[.05, .22, .05]} p={[.78, 1.75, 1.355]} m="chrome" bevel={.012} />
      {[2.12, 2.52].map(x => <Box key={x} a={[.045, 3.75, .045]} p={[x, 2.62, 1.45]} m="steel" bevel={.01} />)}<Many a={[.4, .032, .032]} at={RUNGS} m="steel" />
      {[1.2, 2.6, 4.0].map(y => <group key={y}><Box a={[.05, .05, .16]} p={[2.12, y, 1.37]} m="steel" /><Box a={[.05, .05, .16]} p={[2.52, y, 1.37]} m="steel" /></group>)}
      {[-2.2, 1.45].map(x => <Lug key={x} p={[x, 3.6, 1.325]} />)}{[-2.2, 1.45].map(x => <Lug key={x} p={[x, 3.6, -1.325]} />)}
      <Valve p={[-2.95, .98, 1.3]} r={[0, -Math.PI / 2, 0]} />
      {/* 人孔蓋 */}
      <Turn pts={disc(.3, .06)} p={[-1.15, LID + .03, .02]} m="enamelDark" /><Bolts n={16} R={.25} size={.018} h={.025} p={[-1.15, LID + .06, .02]} m="steel" />
      <Ring a={[.08, .016]} arc={Math.PI} p={[-1.15, LID + .06, .02]} m="chrome" />
    </Cut>
    {/* 內襯、油面與底部絕緣油（薄透明，不蓋住內部） */}
    <Box a={[6.22, 3.4, .012]} p={[0, 2.42, -1.222]} m="shell" />
    <Box a={[6.22, .012, 2.08]} p={[0, 3.98, -.18]} m="amberglass" shadow={false} />
    <Box a={[6.22, .012, 2.08]} p={[0, .75, -.18]} m="amberglass" shadow={false} />
    {/* 右端：排油閥、接地端子、銘牌 */}
    <Valve p={[3.2, .98, .6]} />
    {[-1.0].map(z => <group key={z}><Box a={[.06, .16, .14]} p={[3.23, .86, z]} m="copper" bevel={.012} /><Bolts n={2} R={.035} size={.018} p={[3.262, .86, z]} r={[0, 0, -Math.PI / 2]} /><Pipe pts={[[3.27, .82, z], [3.38, .7, z], [3.38, .06, z - .35]]} d={.025} m="copper" /></group>)}
    <Plate lines={['RATED 60 MVA', 'OIL 18 000 L']} a={[.42, .26]} p={[3.214, 2.45, .42]} r={[0, Math.PI / 2, 0]} />
    {/* 輪組（軌道輪） */}
    {[-2.5, 2.5].map(x => [-.8, .8].map(z => <group key={`${x}${z}`} position={[x, .555, z]}>
      <Turn pts={disc(.115, .09)} axis="z" m="darksteel" seg={32} /><Turn pts={disc(.14, .02)} axis="z" p={[0, 0, z > 0 ? -.055 : .055]} m="darksteel" seg={32} /><Cyl a={[.035, .035, .2]} axis="z" m="chrome" />
      {[-.085, .085].map(q => <Box key={q} a={[.2, .15, .035]} p={[0, .04, q]} m="enamelDark" bevel={.01} />)}</group>))}
  </Part>
}
const HATCHBOLTS: V3[] = [...range(5).flatMap(i => [1.37, 2.13].map(y => [.27 + i * .14, y, 1.33] as V3)), ...range(3).flatMap(i => [.27, .83].map(x => [x, 1.56 + i * .19, 1.33] as V3))]
const RUNGS: V3[] = range(12).map(i => [2.32, 1.0 + i * .27, 1.45])

/* ---------- 鐵心 ---------- */
const STEPS: [number, number, number][] = [[0, .12, .278], [.12, .19, .234], [.19, .24, .182], [.24, .278, .12]] // [z0, z1, 半寬]
function Core() {
  const X0 = PH[0] - .278, X1 = PH[2] + .278, Lx = X1 - X0, cx = (X0 + X1) / 2
  const lines = useMemo(() => {
    const side: V3[] = [], topL: V3[] = [], topU: V3[] = [], end: V3[] = []
    for (const [z0, z1, w] of STEPS) for (const s of [1, -1]) for (let z = z0 + .012; z < z1 - .004; z += .019) {
      for (const x of PH) { side.push([x - w - .001, 2.24, s * z]); side.push([x + w + .001, 2.24, s * z]) }
      const h = w * .86
      topL.push([cx, 1.06 + h + .001, s * z]); topU.push([cx, 3.42 + h + .001, s * z]); end.push([X0 - .001, 1.06, s * z], [X1 + .001, 1.06, s * z], [X0 - .001, 3.42, s * z], [X1 + .001, 3.42, s * z])
    }
    return { side, topL, topU, end }
  }, [])
  return <Part id="core" label={[-1.15, 3.78, .36]} view={[.34, .55, 1]} dist={8.2}>
    {[0, 1].map(odd => <Mesh key={odd} g={geo('lam' + odd, () => merged(STEPS.flatMap(([z0, z1, w], k) => k % 2 !== odd ? [] : (k ? [1, -1] : [1]).flatMap(s => {
      const d = k ? z1 - z0 : z1 * 2, z = k ? s * (z0 + z1) / 2 : 0
      return [...PH.map(x => bx([w * 2, 1.9, d], [x, 2.24, z])), ...[1.06, 3.42].map(y => bx([Lx, w * 1.72, d], [cx, y, z]))]
    }))))} m={odd ? 'magnetS' : 'magnetN'} />)}
    <Many a={[.004, 1.88, .0035]} at={lines.side} m="graphite" />
    <Many a={[Lx - .01, .004, .0035]} at={lines.topL} m="graphite" /><Many a={[Lx - .01, .004, .0035]} at={lines.topU} m="graphite" />
    <Many a={[.004, .2, .0035]} at={lines.end} m="graphite" />
    {/* 上下軛夾件（槽鋼）、穿心螺桿、兩端拉桿、綁帶 */}
    <Mesh g={geo('clamps', () => merged([1.08, 3.42].flatMap(y => [-1, 1].flatMap(s => [bx([5.22, .44, .035], [-.4, y, s * .3]), ...[-.2, .2].map(q => bx([5.22, .045, .1], [-.4, y + q, s * .345])), ...WEBS.map(x => bx([.05, .34, .05], [x, y, s * .34]))]))))} m="enamelDark" />
    <Mesh g={geo('rods', () => merged([...[1.08, 3.42].flatMap(y => ROD_X.flatMap(x => [cy(.022, .72, [x, y, 0], 'z', 10), cy(.03, .1, [x, y, -.36], 'z', 10), cy(.03, .1, [x, y, .36], 'z', 10)])), ...[-2.88, 2.16].flatMap(x => [-.3, .3].map(z => cy(.028, 2.75, [x, 2.25, z], 'y', 12)))]))} m="steel" />
    <Mesh g={geo('nuts', () => merged([...[1.08, 3.42].flatMap(y => ROD_X.flatMap(x => [-.337, .337].map(z => cy(.05, .04, [x, y, z], 'z', 6)))), ...[-2.88, 2.16].flatMap(x => [-.3, .3].flatMap(z => [.82, 3.68].map(y => cy(.055, .055, [x, y, z], 'y', 6))))]))} m="darksteel" />
    <Mesh g={geo('straps', () => merged([-1.17, .47].flatMap(x => [1.06, 3.42].flatMap(y => [...[.262, -.262].map(q => bx([.09, .016, .74], [x, y + q, 0])), ...[.37, -.37].map(q => bx([.09, .53, .014], [x, y, q]))]))))} m="graphite" />
    {/* 底部墊腳 */}
    <Mesh g={geo('blocks', () => merged([-2.6, -1.15, .5, 1.9].map(x => bx([.28, .17, .78], [x, .775, 0]))))} m="wood" />
  </Part>
}
const WEBS = [-2.62, -1.42, -.98, .28, .72, 1.95]
const ROD_X = [-2.78, -1.17, .47, 2.07]

/* ---------- 繞組：低壓（內）兩層螺旋、高壓（外）餅式線圈 ---------- */
const WY0 = 1.46, WY1 = 2.98
const HV: Rect[] = range(20).flatMap(d => range(3).map(t => { const y = WY0 + d * (WY1 - WY0) / 20, r = .603 + t * .051; return [r, r + .042, y + .011, y + .065] as Rect }))
const LV: Rect[] = range(24).flatMap(d => [.372, .43].map(r => { const y = WY0 + d * (WY1 - WY0) / 24; return [r, r + .048, y + .007, y + .056] as Rect }))
function Coil({ x, arc }: { x: number; arc: Arc }) {
  const k = arc.len.toFixed(2), sp = [.592, .758] as const
  return <group position={[x, 0, 0]}>
    <Mesh g={geo('hv' + k, () => rings(HV, arc, false))} m="copper" />
    <Mesh g={geo('lv' + k, () => rings(LV, arc, false))} m="copper" />
    {arc.len < 6.2 && <>
      <Mesh g={geo('hvf' + k, () => faces(HV, arc))} m="copper" shadow={false} />
      <Mesh g={geo('lvf' + k, () => faces(LV, arc))} m="copper" shadow={false} />
    </>}
    {/* 匝間與層間絕緣紙（收進去一點，切面上露出米色框） */}
    <Mesh g={geo('wp' + k, () => rings([[.604, .75, WY0, WY1], [.3765, .4755, WY0, WY1]], { from: arc.from + (arc.len < 6.2 ? .012 : 0), len: arc.len - (arc.len < 6.2 ? .024 : 0) }))} m="wood" />
    {/* 餅間墊塊 */}
    <Mesh g={geo('wk' + k, () => radial([.05, .022, sp[1] - sp[0]], (sp[0] + sp[1]) / 2, range(21).map(d => WY0 + d * (WY1 - WY0) / 20), 14, arc, .11))} m="wood" />
  </group>
}
function Windings() {
  const arc = useCutArc(0, Math.PI / 2)
  return <Part id="windings" explode={[0, 0, 3.0]} label={[-.35, 2.2, .8]} view={[.82, .42, 1]} dist={5.4}>
    {PH.map(x => <Coil key={x} x={x} arc={arc} />)}
    <Joined>{PH.map((x, i) => <group key={x}>
      {/* 高壓引線（後）→ 套管下端；低壓引線（前）→ 套管下端 */}
      <Pipe pts={[[x - .1, WY1 - .02, -.66], [x - .1, 3.45, -.66], [x, 3.66, HVZ], [x, 3.8, HVZ]]} d={.03} bend={.1} m="copper" />
      <Cyl a={[.052, .052, .26]} p={[x - .1, 3.22, -.66]} m="wood" />
      <Pipe pts={[[x + .14, WY1 - .02, .43], [x + .14, 3.3, .47], [x + .72, 3.66, LVZ], [x + .72, 3.86, LVZ]]} d={.034} bend={.12} m="copper" />
      {/* 分接頭引線：往後、往右接到分接選擇器 */}
      {[0, 1].map(j => { const y = 2.5 - i * .2 - j * .075, z = -.95 + i * .055 + j * .02, x0 = x + .24 + j * .09; return <Pipe key={j} pts={[[x0, y, -.7], [x0, y, z], [2.3 + i * .045 + j * .02, y, z], [TX - .1 + j * .08, y, -.38]]} d={.013} bend={.07} m={j ? 'brass' : 'copper'} /> })}
    </group>)}
      <Pipe pts={[[2.38, 3.4, -.18], [2.2, 3.62, -.42], [2.05, 3.82, HVZ]]} d={.02} bend={.12} m="copper" />
    </Joined>
  </Part>
}

/* ---------- 絕緣：紙筒、撐條、角環、壓板與墊塊 ---------- */
function Barrier({ x }: { x: number }) {
  const a1 = useCutArc(.2, Math.PI / 2 - .2), a2 = useCutArc(.42, Math.PI / 2 - .42), a0 = useCutArc(.02, Math.PI / 2 - .02)
  const k = a1.len.toFixed(2)
  return <group position={[x, 0, 0]}>
    <Mesh g={geo('b0' + k, () => rings([[.33, .35, 1.42, 3.02]], a0))} m="wood" />
    <Mesh g={geo('b1' + k, () => rings([[.503, .519, 1.42, 3.02]], a1))} m="wood" />
    <Mesh g={geo('b2' + k, () => rings([[.555, .567, 1.42, 3.02]], a2))} m="brass" />
    <Mesh g={geo('s1' + k, () => radial([.028, 1.5, .036], .537, [2.22], 18, a1, .04))} m="wood" />
    <Mesh g={geo('s2' + k, () => radial([.028, 1.5, .034], .585, [2.22], 18, a2, .04))} m="wood" />
    {/* 端部角環：L 形紙板環 */}
    <Mesh g={geo('ang' + k, () => rings([[.52, .78, 1.412, 1.444], [.754, .778, 1.444, 1.57], [.52, .78, 2.996, 3.028], [.754, .778, 2.87, 2.996], [.35, .5, 1.412, 1.444], [.35, .5, 2.996, 3.028]], a0))} m="wood" />
    {/* 壓板（厚紙板環）與放射墊塊 */}
    <Mesh g={geo('pr' + k, () => rings([[.335, .775, 1.34, 1.378], [.335, .775, 3.07, 3.12]], a0))} m="wood" />
    <Mesh g={geo('bk' + k, () => radial([.1, .034, .36], .555, [1.395, 3.049], 12, a0, .13))} m="wood" />
    <Mesh g={geo('bk2' + k, () => radial([.12, .05, .2], .52, [1.315, 3.145], 8, a0, .39))} m="wood" />
  </group>
}
function Insulation() {
  return <Part id="insulation" explode={[0, 3.1, 1.5]} label={[1.3, 3.1, .78]} view={[.5, .62, 1]} dist={6}>
    {PH.map(x => <Barrier key={x} x={x} />)}
    {/* 三相之間的相間隔板 */}
    {[-1.175, .475].map(x => <group key={x}><Box a={[.018, 1.72, .9]} p={[x, 2.22, -.06]} m="wood" bevel={.004} />
      {[1.5, 2.22, 2.94].map(y => <Box key={y} a={[.04, .06, .94]} p={[x, y, -.06]} m="brass" bevel={.008} />)}</group>)}
  </Part>
}

/* ---------- 套管 ---------- */
function Turret({ r, h }: { r: number; h: number }) {
  return <><Turn pts={tube(r, r * .62, h)} p={[0, h / 2, 0]} m="enamel" /><Turn pts={tube(r * 1.22, r * .5, .05)} p={[0, .025, 0]} m="enamelDark" /><Bolts n={14} R={r * 1.1} size={.018} h={.022} p={[0, .05, 0]} m="steel" />
    <Turn pts={tube(r * 1.14, r * .45, .045)} p={[0, h + .022, 0]} m="steel" /><Bolts n={12} R={r * .99} size={.016} h={.02} p={[0, h + .045, 0]} m="darksteel" /><Box a={[.09, .12, .1]} p={[r + .01, h * .5, 0]} m="graphite" bevel={.012} /></>
}
/** 油中端：錐形紙絕緣與接線端 */
const OilEnd = ({ r, len }: { r: number; len: number }) => <><Turn pts={[[0, -len], [r * .45, -len], [r, -len * .35], [r, 0], [0, 0]]} m="wood" />
  <Turn pts={disc(r * .62, .06)} p={[0, -len - .02, 0]} m="brass" /><Ring a={[r * .55, .02]} r={[Math.PI / 2, 0, 0]} p={[0, -len + .03, 0]} m="alu" /></>
const HVS = sheds(.158, .188, .3, .25, .42, 2.3, 13)
/** 電容錐：鋁箔與油紙交替，越外層越短 */
const FOILS: [Rect[], Rect[]] = [range(5).map(j => [.04 + j * .023, .056 + j * .023, -.3 + j * .11, 2.46 - j * .19] as Rect), range(5).map(j => [.057 + j * .023, .062 + j * .023, -.24 + j * .115, 2.4 - j * .195] as Rect)]
function HvBushing({ i }: { i: number }) {
  const cutaway = i === 1, arc = useCutArc(0, Math.PI / 2)
  const body = <><Turret r={.25} h={.34} />
    <Turn pts={HVS} m="shell" />
    {[.385, 2.34].map(y => <Turn key={y} pts={tube(y < 1 ? .23 : .2, .155, .09)} p={[0, y, 0]} m="alu" />)}
    <Turn pts={[[.035, 2.38], [.17, 2.38], [.19, 2.42], [.19, 2.54], [.14, 2.6], [.035, 2.6]]} m="alu" />
  </>
  return <group position={[PH[i], LID, HVZ]} rotation={[0, 0, TILT[i]]}>
    {cutaway ? <>
      <Cut at={[0, 0, 0]} b={[1, 0, 0]}>{body}</Cut>
      <Mesh g={geo('foil' + arc.len.toFixed(2), () => rings(FOILS[0], arc))} m="wood" />
      <Mesh g={geo('foil2' + arc.len.toFixed(2), () => rings(FOILS[1], arc))} m="white" />
      <Cyl a={[.036, .036, 3.0]} p={[0, 1.12, 0]} m="copper" />
    </> : body}
    <OilEnd r={.13} len={.46} />
    <Turn pts={disc(.045, .14)} p={[0, 2.66, 0]} m="copper" /><Box a={[.2, .035, .08]} p={[0, 2.745, 0]} m="copper" bevel={.01} /><Bolts n={2} R={.06} size={.016} p={[0, 2.762, 0]} m="chrome" />
    {/* 均壓環 */}
    <Ring a={[.285, .028]} r={[Math.PI / 2, 0, 0]} p={[0, 2.5, 0]} m="chrome" />
    {[0, 2.09, 4.19].map(k => <Box key={k} a={[.15, .022, .03]} p={[Math.cos(k) * .215, 2.5, -Math.sin(k) * .215]} r={[0, k, 0]} m="chrome" />)}
  </group>
}
const LVS = sheds(.05, .085, .16, .128, .24, .92, 7)
function SmallBushing({ p, neutral = false }: { p: V3; neutral?: boolean }) {
  return <group position={p}><Turret r={.16} h={.2} /><Turn pts={LVS} m="shell" />
    <Turn pts={disc(.11, .1)} p={[0, .965, 0]} m="alu" /><Cyl a={[.035, .035, .18]} p={[0, 1.1, 0]} m="copper" />
    {neutral ? <Ball a={.055} p={[0, 1.2, 0]} m="copper" /> : <><Box a={[.09, .24, .03]} p={[0, 1.27, 0]} m="copper" bevel={.008} /><Bolts n={2} R={.035} size={.014} p={[0, 1.31, .015]} r={[Math.PI / 2, 0, 0]} m="chrome" /></>}
    <OilEnd r={.09} len={.36} /></group>
}
function Bushings() {
  return <Part id="bushings" explode={[0, 2.0, -2.5]} label={[hvTop(1)[0], hvTop(1)[1] + .12, HVZ]} view={[.34, .2, 1]} dist={7.6}>
    {[0, 1, 2].map(i => <HvBushing key={i} i={i} />)}
    {PH.map(x => <SmallBushing key={x} p={[x + .72, LID, LVZ]} />)}
    <SmallBushing p={[2.05, LID, HVZ]} neutral />
  </Part>
}

/* ---------- 散熱器與風扇（兩端各一組） ---------- */
const FINS = 8, FX = 3.76, PITCH = .135, HY = 3.56, LY = 1.04
function Fan({ p, phase }: { p: V3; phase: number }) {
  return <group position={p}>
    <Turn pts={tube(.43, .405, .15)} axis="z" m="white" seg={48} />
    <Mesh g={geo('fanframe', () => merged([to(.418, .016, [0, 0, .075]), bx([.06, .06, .16], [0, -.45, -.11]), bx([.06, .06, .16], [0, .45, -.11]), cy(.11, .14, [0, 0, -.06], 'z', 24)]))} m="darksteel" />
    <Spin axis="z" speed={5 + phase}><Mesh g={geo('fanblades', () => merged(range(5).map(k => new THREE.BoxGeometry(.27, .14, .018).rotateX(.45).translate(.23, 0, .01).rotateZ(k * 1.2566))))} m="graphite" /><Cyl a={[.1, .1, .09]} axis="z" p={[0, 0, .03]} m="alu" /></Spin>
    <Mesh g={geo('fangrill', () => merged([to(.14, .006, [0, 0, .095]), to(.24, .006, [0, 0, .095]), to(.33, .006, [0, 0, .095]), ...[0, 1, 2, 3].map(k => bx([.84, .012, .012], [0, 0, .1], k * .785))]))} m="steel" shadow={false} />
  </group>
}
function Bank({ s }: { s: 1 | -1 }) {
  const xs = range(FINS).map(i => s * (FX + i * PITCH)), end = s * (FX + (FINS - 1) * PITCH), mid = s * (FX + (FINS - 1) * PITCH / 2)
  const grooves = useMemo<V3[]>(() => range(9).map(k => [end + s * .031, 2.3, -.98 + k * .158] as V3), [s])
  return <Slide by={[s * 1.25, 0, 0]}>
    <Mesh g={geo('panels' + s, () => merged(xs.map(x => new RoundedBoxGeometry(.05, 2.5, 1.42, 2, .022).translate(x, 2.3, -.35))))} m="shell" />
    <Mesh g={geo('collars' + s, () => merged(xs.flatMap(x => [HY, LY].map(y => cy(.075, .11, [x, y, -.35], 'x', 20)))))} m="darksteel" />
    <Many a={[.014, 2.26, .06]} at={grooves} m="grey" />
    {[HY, LY].map(y => <group key={y}><Cyl a={[.105, .105, FX + (FINS - 1) * PITCH - 3.16]} axis="x" p={[s * (3.18 + (FX + (FINS - 1) * PITCH - 3.16) / 2), y, -.35]} m="enamelDark" />
      <Flange r={.18} h={.04} axis="x" p={[s * 3.23, y, -.35]} n={10} />
      {/* 蝶閥 */}
      <Flange r={.165} h={.035} axis="x" p={[s * 3.46, y, -.35]} n={8} /><Flange r={.165} h={.035} axis="x" p={[s * 3.53, y, -.35]} n={8} />
      <Box a={[.04, .06, .06]} p={[s * 3.495, y, -.17]} m="darksteel" /><Box a={[.035, .2, .035]} p={[s * 3.495, y + .06, -.14]} r={[-.5, 0, 0]} m="yellow" bevel={.01} />
      <Turn pts={disc(.11, .05)} axis="x" p={[s * (FX + (FINS - 1) * PITCH + .045), y, -.35]} m="enamelDark" /></group>)}
    {/* 片組繫桿與風扇架 */}
    <Mesh g={geo('ties' + s, () => merged([...[-1.075, .375].flatMap(z => [1.2, 3.42].map(y => bx([(FINS - 1) * PITCH + .08, .045, .022], [mid, y, z]))), ...[1.76, 2.84].flatMap(y => [-.45, .45].map(q => bx([.98, .05, .035], [mid, y + q, .4])))]))} m="darksteel" />
    {[1.76, 2.84].map((y, i) => <Fan key={y} p={[s * 4.23, y, .53]} phase={i * .7} />)}
    <Box a={[.09, .14, .09]} p={[s * 4.66, 2.3, .46]} m="graphite" bevel={.015} /><Pipe pts={[[s * 4.66, 2.36, .46], [s * 4.66, 3.66, .46], [s * 3.26, 3.66, .46]]} d={.022} bend={.1} m="graphite" />
  </Slide>
}
function Radiators() {
  return <Part id="radiators" explode={[0, 0, -2.5]} label={[4.68, 3.62, .2]} view={[.62, .34, 1]} dist={14}>
    <Bank s={1} /><Bank s={-1} />
  </Part>
}

/* ---------- 儲油櫃與呼吸器 ---------- */
const CX = -3.36, CY = 5.34, CR = .46
function Conservator() {
  const cut = useStage(s => s.cut)
  const oil = useMemo<[number, number][]>(() => { const a0 = Math.asin(-.05 / .425); return range(17).map(i => { const a = Math.PI - a0 + (2 * a0 + Math.PI) * i / 16; return [Math.cos(a) * .425, Math.sin(a) * .425] as [number, number] }) }, [])
  const beads = useMemo<V3[]>(() => range(120).map(i => { const a = i * 2.4, r = .025 + (i % 3) * .026; return [-3.52 + Math.cos(a) * r, 2.66 + (i / 120) * .3, .72 + Math.sin(a) * r] }), [])
  return <Part id="conservator" explode={[-1.7, 1.5, -2.5]} label={[CX - .2, CY + .5, .3]} view={[.34, .22, 1]} dist={6.6}>
    <Cut at={[CX, CY, .34]} reach={1}>
      <group position={[CX, CY, 0]}>
        <Turn pts={tube(CR, CR - .035, 2.0)} axis="z" m="enamel" />
        {[-1.02, 1.02].map(z => <group key={z}><Turn pts={disc(CR, .045)} axis="z" p={[0, 0, z]} m="enamel" /><Turn pts={tube(CR + .05, CR - .01, .05)} axis="z" p={[0, 0, z * .975]} m="enamelDark" />
          <Bolts n={22} R={CR + .02} size={.016} h={.022} p={[0, 0, z + Math.sign(z) * .0]} r={[Math.sign(z) * Math.PI / 2, 0, 0]} m="steel" /></group>)}
        {[-.6, .6].map(z => <Turn key={z} pts={tube(CR + .022, CR - .005, .09)} axis="z" p={[0, 0, z]} m="enamelDark" />)}
      </group>
    </Cut>
    {/* 油與膠囊（膠囊隨油的熱脹冷縮鼓起或收縮，油不接觸空氣） */}
    <group position={[CX, CY, cut ? -.32 : 0]}><Prism pts={oil} depth={cut ? 1.32 : 1.94} m="amberglass" /></group>
    <Ball a={.25} s={[1.45, .95, cut ? 2.55 : 3.6]} p={[CX, CY + .13, cut ? -.33 : 0]} m="rubber" />
    <Cyl a={[.035, .035, .14]} p={[CX, CY + .42, -.33]} m="alu" />
    {/* 油位計（右側面） */}
    <group position={[CX + CR - .015, CY - .02, .14]}><Turn pts={disc(.155, .07)} axis="x" p={[.03, 0, 0]} m="darksteel" /><Turn pts={disc(.128, .014)} axis="x" p={[.068, 0, 0]} m="white" /><Box a={[.012, .1, .018]} p={[.08, .03, -.026]} r={[-.7, 0, 0]} m="cut" /><Ball a={.022} p={[.08, 0, 0]} m="graphite" /><Ring a={[.135, .012]} r={[0, Math.PI / 2, 0]} p={[.072, 0, 0]} m="chrome" /></group>
    {/* 支架 */}
    {[-.72, .22].map(z => <group key={z}><Box a={[.11, .76, .09]} p={[-3.08, LID + .31, z]} m="enamelDark" bevel={.012} /><Box a={[.3, .045, .16]} p={[-3.08, LID + .015, z]} m="enamelDark" bevel={.008} /><Bolts n={4} R={.1} size={.016} p={[-3.08, LID + .038, z]} />
      <Box a={[.52, .055, .14]} p={[-3.28, 4.9, z]} m="enamelDark" bevel={.01} /><Strut from={[-3.23, 3.62, z]} to={[-3.5, 4.88, z]} d={.032} m="enamelDark" /></group>)}
    {/* 連通管：儲油櫃底 → 氣體繼電器 → 箱蓋 */}
    <Pipe pts={[[-3.2, CY - CR + .03, -.1], [-3.2, 4.5, -.1], [-2.93, 4.5, -.1]]} d={.062} bend={.14} m="steel" /><Pipe pts={[[-2.66, 4.5, -.1], [-2.46, 4.5, -.1], [-2.46, LID, -.1]]} d={.062} bend={.12} m="steel" />
    <Flange r={.11} h={.04} p={[-3.2, 4.8, -.1]} n={8} /><Flange r={.12} h={.045} p={[-2.46, LID + .02, -.1]} n={8} />
    {/* 呼吸器：透明管裝矽膠，吸進來的空氣先除濕 */}
    <Pipe pts={[[CX, CY + CR - .02, -.05], [CX, 5.93, -.05], [-3.93, 5.93, -.05], [-3.93, 5.93, .72], [-3.93, 3.2, .72], [-3.52, 3.2, .72], [-3.52, 3.08, .72]]} d={.028} bend={.14} m="steel" />
    <group position={[-3.52, 2.82, .72]}>
      <Turn pts={disc(.15, .07)} p={[0, .23, 0]} m="alu" /><Turn pts={tube(.125, .115, .4)} m="glass" shadow={false} /><Turn pts={disc(.15, .07)} p={[0, -.23, 0]} m="alu" />
      <Turn pts={disc(.09, .12)} p={[0, -.33, 0]} m="amberglass" /><Turn pts={disc(.11, .03)} p={[0, -.41, 0]} m="alu" />
      {[0, 2.09, 4.19].map(k => <Cyl key={k} a={[.008, .008, .42]} p={[Math.cos(k) * .135, 0, Math.sin(k) * .135]} m="chrome" seg={6} />)}
      <Box a={[.32, .06, .09]} p={[.17, .23, 0]} m="darksteel" />
    </group>
    <Many shape="cyl" a={[.022, .022, .03]} at={beads} m="orange" />
  </Part>
}

/* ---------- 有載分接切換器 ---------- */
const RINGS = [1.66, 2.06, 2.46]
const CONTACTS: V3[] = RINGS.flatMap(y => range(12).map(i => [TX + Math.cos(i * .5236) * .285, y, Math.sin(i * .5236) * .285] as V3))
function TapChanger() {
  const arm = useRef<THREE.Group>(null), sw = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime, k = Math.floor(t / 2.2) % 12, u = Math.min(1, (t / 2.2 % 1) * 3)
    arm.current!.rotation.y = -(k + u) * .5236; sw.current!.rotation.y = (k % 2 ? 1 - u : u) * 1.4 - .7 })
  return <Part id="tap-changer" explode={[1.5, 2.9, .9]} label={[3.66, 2.05, .95]} view={[.55, .3, 1]} dist={7.4}>
    <Cut at={[TX, 0, .02]} reach={1}>
      <Turn pts={tube(.37, .342, 2.72)} p={[TX, 2.76, 0]} m="wood" />
      <Turn pts={disc(.385, .06)} p={[TX, 1.37, 0]} m="alu" /><Turn pts={tube(.395, .34, .07)} p={[TX, 2.86, 0]} m="alu" />
    </Cut>
    {/* 下段：選擇器觸點圈與轉臂 */}
    {RINGS.map(y => <group key={y}><Ring a={[.305, .014]} r={[Math.PI / 2, 0, 0]} p={[TX, y - .06, 0]} m="wood" /><Ring a={[.19, .018]} r={[Math.PI / 2, 0, 0]} p={[TX, y - .05, 0]} m="copper" /></group>)}
    <Many a={[.06, .085, .06]} at={CONTACTS} m="brass" />
    {range(6).map(i => <Cyl key={i} a={[.016, .016, 1.5]} p={[TX + Math.cos(i * 1.047 + .26) * .31, 2.1, Math.sin(i * 1.047 + .26) * .31]} m="wood" seg={8} />)}
    <Cyl a={[.04, .04, 2.66]} p={[TX, 2.73, 0]} m="steel" />
    <group ref={arm} position={[TX, 0, 0]}>{RINGS.map(y => <group key={y} position={[0, y, 0]}><Box a={[.25, .03, .05]} p={[.145, 0, 0]} m="copper" bevel={.008} /><Box a={[.035, .09, .07]} p={[.262, 0, 0]} m="chrome" bevel={.008} /><Turn pts={disc(.06, .06)} m="darksteel" seg={16} /></group>)}</group>
    {/* 上段：切換開關（有獨立油室）與過渡電阻 */}
    <Turn pts={disc(.33, .04)} p={[TX, 2.93, 0]} m="alu" />
    {[0, 1, 2, 3].map(i => <group key={i} position={[TX + Math.cos(i * 1.57 + .78) * .2, 3.32, Math.sin(i * 1.57 + .78) * .2]}><Cyl a={[.052, .052, .56]} m="white" /><Many shape="cyl" a={[.066, .066, .022]} at={RESIST} m="copper" /></group>)}
    <group ref={sw} position={[TX, 3.74, 0]}><Turn pts={disc(.09, .08)} m="darksteel" seg={20} /><Box a={[.4, .035, .06]} m="copper" bevel={.008} />{[-.21, .21].map(x => <Box key={x} a={[.05, .1, .09]} p={[x, 0, 0]} m="chrome" bevel={.01} />)}</group>
    {range(8).map(i => <Box key={i} a={[.065, .085, .045]} p={[TX + Math.cos(i * .785) * .29, 3.74, Math.sin(i * .785) * .29]} r={[0, -i * .785, 0]} m="brass" bevel={.008} />)}
    {/* 箱蓋上的齒輪頭與傳動軸 */}
    <Turn pts={disc(.45, .08)} p={[TX, LID + .04, 0]} m="enamelDark" /><Bolts n={20} R={.4} size={.02} h={.024} p={[TX, LID + .08, 0]} m="steel" />
    <Turn pts={[[0, 0], [.27, 0], [.27, .16], [.19, .25], [0, .25]]} p={[TX, LID + .08, 0]} m="enamel" />
    <Cyl a={[.028, .028, .72]} axis="x" p={[TX + .5, 4.46, 0]} m="chrome" /><Box a={[.13, .15, .15]} p={[3.44, 4.46, 0]} m="enamel" bevel={.03} />
    <Cyl a={[.028, .028, .7]} axis="z" p={[3.44, 4.46, .38]} m="chrome" /><Box a={[.13, .15, .15]} p={[3.44, 4.46, .74]} m="enamel" bevel={.03} />
    <Cyl a={[.028, .028, 2.24]} p={[3.44, 3.3, .74]} m="chrome" />{[4.1, 3.4, 2.6].map(y => <group key={y}><Turn pts={tube(.055, .028, .09)} p={[3.44, y, .74]} m="darksteel" seg={16} /><Box a={[.22, .035, .035]} p={[3.32, y, .74]} m="darksteel" /></group>)}
    {/* 馬達驅動箱 */}
    <Box a={[.4, .92, .52]} p={[3.43, 1.68, .74]} m="white" bevel={.035} /><Box a={[.03, .82, .44]} p={[3.64, 1.68, .74]} m="white" bevel={.012} />
    <Box a={[.012, .2, .24]} p={[3.66, 1.9, .74]} m="ink" /><Plate lines={['TAP  09', 'ON-LOAD']} a={[.22, .17]} p={[3.668, 1.9, .74]} r={[0, Math.PI / 2, 0]} fg="#8ddf5a" />
    <Box a={[.035, .16, .025]} p={[3.66, 1.55, .92]} m="chrome" bevel={.008} /><Many a={[.012, .016, .26]} at={DRIVEVENT} m="graphite" />
    <Cyl a={[.06, .06, .08]} p={[3.44, 2.17, .74]} m="darksteel" />
    {[1.35, 2.0].map(y => <Box key={y} a={[.07, .06, .4]} p={[3.22, y, .74]} m="darksteel" />)}
  </Part>
}
const RESIST: V3[] = range(9).map(k => [0, -.24 + k * .06, 0])
const DRIVEVENT: V3[] = range(5).map(k => [3.658, 1.33 + k * .04, .74])

/* ---------- 保護與監測 ---------- */
function Dial({ p, needle }: { p: V3; needle: number }) {
  return <group position={p} rotation={[0, -Math.PI / 2, 0]}><Turn pts={disc(.145, .09)} axis="x" p={[.02, 0, 0]} m="darksteel" /><Turn pts={disc(.12, .012)} axis="x" p={[.068, 0, 0]} m="white" /><Ring a={[.128, .013]} r={[0, Math.PI / 2, 0]} p={[.07, 0, 0]} m="chrome" />
    <Many a={[.004, .018, .008]} at={TICKS} m="graphite" /><group position={[.078, 0, 0]} rotation={[needle, 0, 0]}><Box a={[.006, .1, .012]} p={[0, .035, 0]} m="cut" /></group><Ball a={.016} p={[.08, 0, 0]} m="graphite" /></group>
}
const TICKS: V3[] = range(9).map(i => { const a = -2.1 + i * .525; return [.076, Math.cos(a) * .095, Math.sin(a) * .095] })
function Lamps({ p }: { p: V3 }) {
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime; a.current!.visible = t % 1.6 < 1; b.current!.visible = (t + .8) % 2.4 < .5 })
  return <group position={p}>
    {([['lime', -.16], ['amber', 0], ['red', .16]] as const).map(([m, x]) => <group key={m} position={[x, 0, 0]}><Cyl a={[.042, .042, .03]} axis="z" m="graphite" /></group>)}
    <group ref={a}><Ball a={.03} p={[-.16, 0, .022]} m="lime" shadow={false} /></group><group ref={b}><Ball a={.03} p={[0, 0, .022]} m="amber" shadow={false} /></group><Ball a={.028} p={[.16, 0, .018]} m="red" shadow={false} />
  </group>
}
const ARRS = sheds(.04, .1, .19, .15, .1, 1.32, 11, .08)
function Arrester({ x }: { x: number }) {
  return <group position={[x, 0, -1.72]}>
    <Box a={[.36, .07, .72]} p={[0, LID - .2, .12]} m="enamelDark" bevel={.012} /><Strut from={[0, 3.35, .43]} to={[0, LID - .23, -.12]} d={.03} m="enamelDark" /><Box a={[.2, .16, .04]} p={[0, 3.35, .41]} m="enamelDark" />
    <group position={[0, LID - .165, 0]}>
      <Turn pts={disc(.17, .08)} p={[0, .04, 0]} m="alu" /><Bolts n={6} R={.13} size={.016} p={[0, .08, 0]} />
      <Turn pts={ARRS} m="shell" /><Turn pts={disc(.12, .12)} p={[0, 1.38, 0]} m="alu" /><Cyl a={[.03, .03, .16]} p={[0, 1.5, 0]} m="copper" /><Ring a={[.2, .022]} r={[Math.PI / 2, 0, 0]} p={[0, 1.33, 0]} m="chrome" />
      {[0, 2.09, 4.19].map(k => <Box key={k} a={[.11, .018, .025]} p={[Math.cos(k) * .14, 1.34, -Math.sin(k) * .14]} r={[0, k, 0]} m="chrome" />)}
    </group>
    {/* 接地引下線與動作計數器 */}
    <Pipe pts={[[0, LID - .15, -.14], [-.24, LID - .3, -.14], [-.24, 1.5, -.14]]} d={.018} bend={.1} m="copper" /><Box a={[.16, .22, .11]} p={[-.24, 1.38, -.14]} m="graphite" bevel={.025} /><Pipe pts={[[-.24, 1.28, -.14], [-.24, .06, -.14]]} d={.018} m="copper" />
  </group>
}
function Protection() {
  return <Part id="protection" explode={[-2.5, 0, -2.5]} label={[-2.8, 4.74, .1]} view={[.24, .55, 1]} dist={10.5}>
    {/* 氣體（布赫茲）繼電器 */}
    <group position={[-2.795, 4.5, -.1]}><Box a={[.27, .25, .24]} m="white" bevel={.04} />{[-.14, .14].map(x => <Flange key={x} r={.115} h={.035} axis="x" p={[x, 0, 0]} n={8} />)}
      <Turn pts={disc(.065, .03)} axis="z" p={[0, 0, .125]} m="amberglass" /><Ring a={[.07, .011]} p={[0, 0, .138]} m="chrome" /><Box a={[.14, .06, .14]} p={[0, .15, 0]} m="graphite" bevel={.015} /><Cyl a={[.015, .015, .08]} p={[.09, .15, .06]} m="brass" seg={8} /></group>
    {/* 壓力釋放閥 */}
    <group position={[.55, LID, .02]}><Turn pts={disc(.22, .06)} p={[0, .03, 0]} m="alu" /><Bolts n={8} R={.18} size={.018} p={[0, .06, 0]} /><Turn pts={[[0, .06], [.13, .06], [.13, .18], [.17, .2], [.17, .25], [.09, .32], [0, .32]]} m="yellow" />
      <Cyl a={[.02, .02, .14]} p={[0, .37, 0]} m="cut" seg={8} />{range(6).map(i => <Box key={i} a={[.02, .13, .02]} p={[Math.cos(i * 1.047) * .15, .13, Math.sin(i * 1.047) * .15]} m="steel" />)}</group>
    {/* 油溫、繞組溫度計（箱蓋右前角）與毛細管 */}
    {([[2.47, .7], [2.93, -.5]] as const).map(([x, n]) => <group key={x}><Cyl a={[.028, .028, .2]} p={[x, LID + .1, .66]} m="brass" seg={10} /><Turn pts={disc(.07, .04)} p={[x, LID + .02, .66]} m="darksteel" seg={20} /><Dial p={[x, LID + .34, .66]} needle={n} /></group>)}
    <Pipe pts={[[2.47, LID + .34, .6], [2.47, LID + .34, .5], [2.47, LID + .03, .5]]} d={.012} bend={.06} m="brass" /><Pipe pts={[[2.93, LID + .34, .6], [2.93, LID + .34, .5], [2.93, LID + .03, .5]]} d={.012} bend={.06} m="brass" />
    <Pipe pts={[[3.04, LID + .03, .6], [3.29, LID + .04, .6], [3.29, LID - .2, .2], [3.25, 3.6, .14], [3.25, .18, .14], [3.25, .18, 1.6]]} d={.022} bend={.1} m="graphite" />
    {/* 控制箱與感測器線管 */}
    <Slide by={[-1.2, 0, 4.2]}>
      <group position={[-4.3, 0, 1.55]}>
        <Box a={[1.0, .12, .66]} p={[0, .26, 0]} m="concrete" bevel={.015} />
        <Cabinet a={[.88, 1.2, .46]} p={[0, .32, 0]} doors={2} m="white" vent />
        <Box a={[.98, .07, .56]} p={[0, 1.555, 0]} m="enamel" bevel={.015} />
        <Lamps p={[-.22, 1.3, .262]} /><Plate lines={['CONTROL']} a={[.34, .08]} p={[.22, 1.3, .258]} />
      </group>
    </Slide>
    <Joined><Pipe pts={[[-3.86, .5, 1.55], [-3.6, .5, 1.55], [-3.6, .18, 1.55], [3.25, .18, 1.6]]} d={.035} bend={.1} m="graphite" />
      <Pipe pts={[[-3.6, .18, 1.55], [-3.6, .18, .98], [-3.33, .3, .98], [-3.33, 4.3, .98], [-3.33, 4.34, .6], [-2.795, 4.34, .0], [-2.795, 4.42, -.02]]} d={.022} bend={.12} m="graphite" /></Joined>
    {/* 避雷器組（高壓側後方） */}
    {ARR.map(x => <Arrester key={x} x={x} />)}
    <Joined>{ARR.map((x, i) => { const t = hvTop(i), top: V3 = [x, LID + 1.42, -1.72]; return <Pipe key={x} pts={[[t[0], t[1] - .02, t[2] - .04], [(t[0] + x) / 2, t[1] - .55, -1.2], [x, top[1] + .22, -1.62], top]} d={.016} bend={.55} m="alu" /> })}</Joined>
  </Part>
}

/* ---------- 動態：油循環（熱油橙色上升、冷油藍色下沉） ---------- */
const HOT: V3[][] = [
  [[-1.66, 1.3, .84], [-1.66, 3.78, .84], [-3.0, 3.86, .84]],
  [[-.01, 1.3, .84], [-.01, 3.78, .84], [1.3, 3.88, .84], [3.02, 3.82, .84]],
  [[1.64, 1.3, .84], [1.64, 3.68, .84], [3.02, 3.68, .84]],
]
const COLD: V3[][] = [
  [[-3.02, 3.4, .84], [-3.02, .82, .84], [-2.36, .82, .84], [-2.36, 1.5, .84]],
  [[3.02, 3.4, .84], [3.02, .82, .84], [-.75, .82, .84], [-.75, 1.5, .84]],
  [[3.02, 1.3, .84], [3.02, .9, .84], [.9, .9, .84], [.9, 1.5, .84]],
]
const RADX = FX + (FINS - 1) * PITCH + .075
const RAD: V3[][] = [-1, 1].flatMap(s => [-.66, -.03].map(z => [[s * RADX, 3.46, z], [s * RADX, 1.12, z]] as V3[]))
function Oil() {
  const show = useStage(s => s.cut && s.explode < .05 && (!s.part || s.part === 'tank' || s.part === 'radiators'))
  return show ? <group raycast={() => null}>
    <Beads paths={HOT} n={13} m="orange" r={.032} speed={.38} /><Beads paths={COLD} n={15} m="blue" r={.032} speed={.34} />
    <Beads paths={RAD} n={9} m="blue" r={.028} speed={.3} />
  </group> : null
}

function Scene() {
  const root = useRef<THREE.Group>(null)
  useLayoutEffect(() => trimShadows(root.current!), [])
  return <group ref={root}><Base /><Tank /><Core /><Windings /><Insulation /><Bushings /><Radiators /><Conservator /><TapChanger /><Protection /><Oil /></group>
}
const def: SceneDef = { Scene, pos: [6.9, 7.9, 17.2], target: [0, 2.72, 0], aspect: 1.4, radius: 10, ground: -.205 }
export default def
