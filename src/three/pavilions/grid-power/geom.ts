/* 繞組與電容式套管用的「扇形環」實體：切掉的角度可指定，切面是導體本色（不是紅漆），看得到一匝一匝的排列 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
type P3 = [number, number, number]
export type Rect = [ri: number, ro: number, y0: number, y1: number]
export type Arc = { from: number; len: number }
export const FULL: Arc = { from: 0, len: Math.PI * 2 }
/** 去掉 a0→a1（弧度，0＝+z，π/2＝+x）後剩下的弧 */
export const except = (a0: number, a1: number): Arc => ({ from: a1, len: Math.PI * 2 - (a1 - a0) })

function quad(v: P3[], n: P3) {
  const g = new THREE.BufferGeometry(), e1 = new THREE.Vector3(...v[1]).sub(new THREE.Vector3(...v[0])), e2 = new THREE.Vector3(...v[2]).sub(new THREE.Vector3(...v[0]))
  const ccw = e1.cross(e2).dot(new THREE.Vector3(...n)) > 0
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex(ccw ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])
  return g
}
/** 端面矩形：at＝方位角，dir＝法線朝角度增減方向 */
function cap([ri, ro, y0, y1]: Rect, at: number, dir: 1 | -1) {
  const s = Math.sin(at), c = Math.cos(at), P = (r: number, y: number): P3 => [r * s, y, r * c]
  return quad([P(ri, y0), P(ro, y0), P(ro, y1), P(ri, y1)], [dir * c, 0, -dir * s])
}
const seg = (arc: Arc) => Math.max(6, Math.round(arc.len * 9))
/** 多個矩形截面的扇形環合併成一個幾何；face 給 false 時只做四周曲面 */
export function rings(rects: Rect[], arc: Arc = FULL, face = true) {
  const out: THREE.BufferGeometry[] = []
  for (const [ri, ro, y0, y1] of rects) {
    const c = [[ri, y0], [ro, y0], [ro, y1], [ri, y1]].map(([r, y]) => new THREE.Vector2(r, y))
    for (let i = 0; i < 4; i++) out.push(new THREE.LatheGeometry([c[i], c[(i + 1) % 4]], seg(arc), arc.from, arc.len))
    if (face && arc.len < 6.28) out.push(cap([ri, ro, y0, y1], arc.from, -1), cap([ri, ro, y0, y1], arc.from + arc.len, 1))
  }
  return mergeGeometries(out)
}
/** 只做兩端切面（和曲面分開上色用） */
export function faces(rects: Rect[], arc: Arc) {
  if (arc.len >= 6.28) return new THREE.BufferGeometry()
  return mergeGeometries(rects.flatMap(r => [cap(r, arc.from, -1), cap(r, arc.from + arc.len, 1)]))
}
/** 沿圓周放射排列的小塊（墊塊、撐條）：[寬(切向), 高, 深(徑向)]，半徑 r、中心高 ys */
export function radial(a: P3, r: number, ys: number[], n: number, arc: Arc = FULL, off = 0) {
  const out: THREE.BufferGeometry[] = []
  for (let i = 0; i < n; i++) {
    const th = off + i / n * Math.PI * 2, rel = (((th - arc.from) % 6.2832) + 6.2832) % 6.2832
    if (arc.len < 6.28 && (rel > arc.len - a[0] / r || rel < a[0] / r)) continue
    for (const y of ys) out.push(new THREE.BoxGeometry(...a).translate(0, 0, r).rotateY(th).translate(0, y, 0))
  }
  return mergeGeometries(out)
}
/** 傘裙瓷套輪廓：大小傘交替、上端略收；回傳封閉的旋轉輪廓（內徑 ri） */
export function sheds(ri: number, core: number, big: number, small: number, y0: number, y1: number, n: number, taper = .16) {
  const p: [number, number][] = [[ri, y0], [core * 1.04, y0]], step = (y1 - y0) / n
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step, k = 1 - taper * i / n, c = core * k
    p.push([c, y + step * .1], [big * k, y + step * .2], [big * k, y + step * .28], [c, y + step * .5], [c, y + step * .6], [small * k, y + step * .68], [small * k, y + step * .74], [c, y + step * .9])
  }
  p.push([core * (1 - taper), y1], [ri, y1])
  return p
}

/* 固定不動的小件合併成一個幾何，省繪製呼叫 */
export const merged = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g))
export const bx = (a: P3, p: P3, rz = 0, ry = 0) => new THREE.BoxGeometry(...a).rotateZ(rz).rotateY(ry).translate(...p)
export const cy = (r: number, h: number, p: P3, axis: 'x' | 'y' | 'z' = 'y', seg = 16) => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (axis === 'x') g.rotateZ(-Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return g.translate(...p) }
export const to = (r: number, t: number, p: P3 = [0, 0, 0]) => new THREE.TorusGeometry(r, t, 8, 40).translate(...p)
/** 把畫面上很小的網格移出陰影運算 */
export function trimShadows(root: THREE.Object3D, min = .24) {
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere!.radius < min) m.castShadow = false })
}
/** 旋轉體：每段各自成面，傘裙邊緣保持銳利（供實例化用） */
export const spun = (pts: [number, number][], seg = 20) => mergeGeometries(pts.slice(1).map((p, i) => new THREE.LatheGeometry([new THREE.Vector2(...pts[i]), new THREE.Vector2(...p)], seg)))
export const ball = (r: number, p: P3) => new THREE.SphereGeometry(r, 18, 12).translate(...p)
