/* 主機近看用的實體零件：每件都是封閉實體，剖開時才會露出紅色切面 */
import { useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useFrame } from '@react-three/fiber'
import { useStage } from '../../store'
import { Beam, Box, Ctx, Cyl, Many, Mesh, SecCtx, geo, reduced, type MatName, type V3 } from './index'
import { dropSection } from './materials'
import { newSection, plateTex, setPlane } from './studio'

type Base = { p?: V3; r?: V3; s?: number | V3; m?: MatName; shadow?: boolean }
type P2 = [number, number]
let uid = 0
const vA = new THREE.Vector3(), vD = new THREE.Vector3(), q0 = new THREE.Quaternion()
/** 剖面範圍：包住的實體在 at 之外、a（且 b）方向的部分會被切掉。開關由「剖開外殼」控制 */
export function Cut({ at, a = [0, 0, 1], b, reach = 2.2, children }: { at: V3; a?: V3; b?: V3; reach?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(useStage.getState().cut ? 1 : 0), sec = useMemo(() => ({ key: 's' + uid++, s: newSection() }), [])
  useEffect(() => () => dropSection(sec.key), [sec])
  useFrame((_, dt) => {
    const t = useStage.getState().cut ? 1 : 0; k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 5, dt); if (Math.abs(k.current - t) < .002) k.current = t
    const o = g.current!; o.updateWorldMatrix(true, false); o.getWorldQuaternion(q0)
    ;[a, b ?? a].forEach((d, i) => {
      if (k.current === 0) { setPlane(sec.s, i as 0 | 1, vD.set(0, 0, 1), vA.set(0, 0, 1e5)); return }
      vD.set(...d); vA.set(...at).addScaledVector(vD, reach * (1 - k.current)).applyMatrix4(o.matrixWorld); setPlane(sec.s, i as 0 | 1, vD.applyQuaternion(q0), vA)
    })
  })
  return <SecCtx.Provider value={sec}><group ref={g}>{children}</group></SecCtx.Provider>
}
/** 不受外層 Cut 影響的內容 */
export const Whole = ({ children }: { children: ReactNode }) => <SecCtx.Provider value={null}>{children}</SecCtx.Provider>
/** 把子物件的 +y 轉向 dir */
export function Aim({ p, dir, children }: { p: V3; dir: V3; children: ReactNode }) {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), [dir.join()])
  return <group position={p} quaternion={q}>{children}</group>
}
/** 封閉輪廓的旋轉體：銳角保持銳利，緩弧平滑 */
function lathe(pts: P2[], seg: number) {
  let p = pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), area = 0
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; area += a.x * b.y - b.x * a.y }); if (area < 0) p.reverse()
  const n = p.length, crease = (i: number) => { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n]; return b.clone().sub(a).normalize().dot(c.clone().sub(b).normalize()) < .85 }
  const s0 = Math.max(0, p.findIndex((_, i) => crease(i))), idx = p.map((_, i) => (i + s0) % n), out: THREE.Vector2[][] = [[p[idx[0]]]]
  for (let i = 1; i <= n; i++) { const j = idx[i % n]; out[out.length - 1].push(p[j]); if (i < n && crease(j)) out.push([p[j]]) }
  return mergeGeometries(out.map(l => new THREE.LatheGeometry(l, seg)))
}
export function Turn({ pts, seg = 56, axis = 'y', ...o }: Base & { pts: P2[]; seg?: number; axis?: 'x' | 'y' | 'z' }) {
  const r: V3 | undefined = o.r ?? (axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : undefined)
  return <Mesh g={geo(`T${JSON.stringify(pts)}${seg}`, () => lathe(pts, seg))} {...o} r={r} />
}
export const tube = (ro: number, ri: number, h: number): P2[] => [[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2]]
export const disc = (r: number, h: number, ri = 0, c = Math.min(r, h) * .12): P2[] => [[ri, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [ri, h / 2]]
/** 螺栓圈：六角頭，沿 +y */
export function Bolts({ n, R, size = .03, h = .03, m = 'darksteel', ...o }: Base & { n: number; R: number; size?: number; h?: number }) {
  return <Mesh g={geo(`B${n}/${R}/${size}/${h}`, () => mergeGeometries(Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return new THREE.CylinderGeometry(size, size, h, 6).translate(R * Math.cos(a), h / 2, R * Math.sin(a)) })))} m={m} {...o} />
}
/** 法蘭：倒角圓盤加螺栓圈 */
export function Flange({ r, h = .07, ri = 0, n = 12, p, axis = 'y', m = 'steel' }: { r: number; h?: number; ri?: number; n?: number; p?: V3; axis?: 'x' | 'y' | 'z'; m?: MatName }) {
  const rot: V3 = axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0], s = Math.max(.012, r * .055)
  return <group position={p} rotation={rot}><Turn pts={disc(r, h, ri)} m={m} seg={48} /><Bolts n={n} R={r - s * 2} size={s} h={s} p={[0, h / 2, 0]} /></group>
}
/** 厚壁箱體（封閉實體）：外角倒圓，內壁方正 */
export function Vessel({ a, th = .12, bevel = .06, ...o }: Base & { a: V3; th?: number; bevel?: number }) {
  return <Mesh g={geo(`V${a}/${th}/${bevel}`, () => {
    const out = new RoundedBoxGeometry(a[0], a[1], a[2], 3, bevel), inn = new THREE.BoxGeometry(a[0] - th * 2, a[1] - th * 2, a[2] - th * 2).toNonIndexed(), n = inn.attributes.normal
    for (const k of ['position', 'normal', 'uv']) { const t = inn.attributes[k], z = t.itemSize, d = t.array; for (let i = 0; i < t.count; i += 3) for (let c = 0; c < z; c++) { const x = d[(i + 1) * z + c]; d[(i + 1) * z + c] = d[(i + 2) * z + c]; d[(i + 2) * z + c] = x } }
    for (let i = 0; i < n.array.length; i++) n.array[i] *= -1
    return mergeGeometries([out.index ? out.toNonIndexed() : out, inn])
  })} {...o} />
}
/** 水平方框（中空矩形環），a=[外寬, 高, 外深]，th 為框寬 */
export function Frame({ a, th, ...o }: Base & { a: V3; th: number }) {
  return <Mesh g={geo(`F${a}/${th}`, () => {
    const box = (w: number, d: number) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(q => new THREE.Vector2(q[0] / 2, q[1] / 2))
    const sh = new THREE.Shape(box(a[0], a[2])); sh.holes.push(new THREE.Path(box(a[0] - th * 2, a[2] - th * 2).reverse()))
    return new THREE.ExtrudeGeometry(sh, { depth: a[1], bevelEnabled: false }).translate(0, 0, -a[1] / 2).rotateX(-Math.PI / 2)
  })} {...o} />
}
/** 波紋管 */
export function Bellows({ r, len, n = 8, m = 'steel', ...o }: Omit<Base, 'r'> & { r: number; len: number; n?: number }) {
  const pts = useMemo<P2[]>(() => { const q: P2[] = [[r * .8, -len / 2]]; for (let i = 0; i <= n * 2; i++) q.push([i % 2 ? r : r * .86, -len / 2 + len * i / (n * 2)]); q.push([r * .8, len / 2]); return q }, [r, len, n])
  return <Turn pts={pts} m={m} seg={36} {...o} />
}
/** 渦輪分子泵：進氣法蘭、泵體、散熱鰭、馬達座 */
export function Turbo({ p, r = [0, 0, 0], s = 1 }: { p: V3; r?: V3; s?: number }) {
  return <group position={p} rotation={r} scale={s}><Flange r={.34} h={.06} p={[0, .03, 0]} n={16} />
    <Turn pts={[[0, .06], [.25, .06], [.25, .4], [.21, .47], [0, .47]]} m="alu" />{[.12, .18, .24, .3].map(y => <Turn key={y} pts={disc(.275, .022)} p={[0, y + .02, 0]} m="alu" seg={40} />)}
    <Turn pts={[[0, .47], [.15, .47], [.15, .66], [.12, .69], [0, .69]]} m="blue" seg={36} /><Cyl a={[.05, .05, .2]} axis="x" p={[.26, .4, 0]} m="steel" /><Cyl a={[.022, .022, .1]} p={[.05, .73, 0]} m="graphite" seg={12} /></group>
}
/** 銘牌：貼圖文字，貼在 +z 面 */
export function Plate({ lines, a, p, r, fg = '#f4f6f2', bg = '#23302f' }: { lines: string[]; a: P2; p: V3; r?: V3; fg?: string; bg?: string }) {
  const key = lines.join() + a + fg + bg, m = useMemo(() => new THREE.MeshPhysicalMaterial({ map: plateTex(lines, fg, bg, ...a), roughness: .5 }), [key])
  const lit = useContext(Ctx) !== 'dim'; useEffect(() => { m.transparent = !lit; m.opacity = lit ? 1 : .12; m.needsUpdate = true }, [lit, m]); useEffect(() => () => m.dispose(), [m])
  return <mesh geometry={geo(`N${a}`, () => new THREE.PlaneGeometry(...a))} material={m} position={p} rotation={r} raycast={() => null} />
}
/** 機櫃：門縫、把手、散熱孔、腳座 */
export function Cabinet({ a, p, doors = 1, m = 'white', vent = true, foot = .1 }: { a: V3; p: V3; doors?: number; m?: MatName; vent?: boolean; foot?: number }) {
  const [w, h, d] = a, dw = w / doors, xs = Array.from({ length: doors }, (_, i) => -w / 2 + dw * (i + .5))
  const slots = useMemo(() => xs.flatMap(x => Array.from({ length: 5 }, (_, i) => [x, h * .13 + i * .04, d / 2 + .022] as V3)), [w, h, d, doors])
  return <group position={p}><Box a={[w * .94, foot, d * .9]} p={[0, foot / 2, 0]} m="graphite" /><Box a={[w, h - foot, d]} p={[0, (h + foot) / 2, 0]} m={m} bevel={.035} />
    {xs.map(x => <group key={x}><Box a={[dw - .05, h - foot - .07, .03]} p={[x, (h + foot) / 2, d / 2 + .008]} m={m} bevel={.012} /><Box a={[.022, .18, .035]} p={[x + dw * .38, h * .58, d / 2 + .035]} m="chrome" bevel={.008} /></group>)}
    {vent && <Many a={[dw * .55, .014, .012]} at={slots} m="graphite" />}</group>
}
/** 兩點之間的支撐桿，兩端帶球頭 */
export function Strut({ from, to, d = .025, m = 'steel' }: { from: V3; to: V3; d?: number; m?: MatName }) {
  return <><Beam from={from} to={to} d={d} m={m} /><Turn pts={disc(d * 1.9, d * 2.2)} p={from} m="darksteel" seg={16} /><Turn pts={disc(d * 1.9, d * 2.2)} p={to} m="darksteel" seg={16} /></>
}
/** 拖鏈：沿 x 方向的 U 形線纜鏈 */
export function Chain({ p, len = .8, r = .12, w = .16, n = 22 }: { p: V3; len?: number; r?: number; w?: number; n?: number }) {
  const parts = useMemo(() => { const L = len * 2 + Math.PI * r, st = L / n; return Array.from({ length: n }, (_, i) => { const s = (i + .5) * st; if (s < len) return [s, -r, 0]; if (s < len + Math.PI * r) { const a = (s - len) / r; return [len + Math.sin(a) * r, -Math.cos(a) * r, a] } return [len - (s - len - Math.PI * r), r, 0] }) }, [len, r, n])
  const seg = (len * 2 + Math.PI * r) / n * .84
  return <group position={p}>{parts.map(([x, y, a], i) => <Box key={i} a={[seg, .045, w]} p={[x, y, 0]} r={[0, 0, a]} m="rubber" bevel={.01} />)}</group>
}
