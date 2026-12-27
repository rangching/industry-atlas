/* 本館自用幾何：合併網格、可變形齒環（柔輪）、螺旋螺紋。全部是封閉實體，剖開時才能露出紅色切面 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { geo, type V3 } from '../../kit'

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const TAU = Math.PI * 2

/** 合併成一個網格的小零件清單：[幾何, 位置, 旋轉] */
export type Item = [THREE.BufferGeometry, V3?, V3?]
const q = new THREE.Quaternion(), e = new THREE.Euler()
export const merged = (key: string, items: () => Item[]) => geo('hm:' + key, () => mergeGeometries(items().map(([g, p, r]) => {
  const x = g.index ? g.toNonIndexed() : g.clone()
  if (r) x.applyQuaternion(q.setFromEuler(e.set(...r)))
  if (p) x.translate(...p)
  return x
})))
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
export const cyl = (r: number, h: number, seg = 14) => new THREE.CylinderGeometry(r, r, h, seg)
export const rbox = (w: number, h: number, d: number, b: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(b, w / 2.05, h / 2.05, d / 2.05))
/** 巢狀關節的座標轉換：父矩陣 × 平移 × 旋轉 */
export const chain = (parent: THREE.Matrix4, p: V3, r: V3 = [0, 0, 0]) => parent.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)))

/* ---------- 齒形 ---------- */
/** u：以齒距為 1 的相位，0 在中心。中心回傳 top、兩齒之間回傳 bottom，齒面為斜線 */
export function trapezoid(u: number, top: number, bottom: number, a = .16, b = .32) {
  const d = Math.abs((((u + .5) % 1) + 1) % 1 - .5)
  return d <= a ? top : d >= b ? bottom : top + (bottom - top) * (d - a) / (b - a)
}

/** 半徑隨角度變化的旋轉體（柔輪、波產生器外圈）。profile 為 (r, z) 逆時針封閉輪廓；
 *  tooth=1 的點加上齒形；s 是橢圓變形量的比例（杯底固定處為 0） */
export type PP = [r: number, z: number, tooth?: number, s?: number]
export function deformRing(profile: PP[], n: number, teeth: (theta: number) => number, w: number) {
  const P = profile.length, pos = new Float32Array(n * P * 18), r0 = new Float32Array((n + 1) * P), sv = profile.map(p => p[3] ?? 1)
  const cs = new Float32Array(n + 1), sn = new Float32Array(n + 1), c2 = new Float32Array(n + 1), s2 = new Float32Array(n + 1)
  for (let i = 0; i <= n; i++) {
    const t = (i % n) / n * TAU
    cs[i] = Math.cos(t); sn[i] = Math.sin(t); c2[i] = Math.cos(2 * t); s2[i] = Math.sin(2 * t)
    profile.forEach((p, j) => (r0[i * P + j] = p[0] + (p[2] ? teeth(t) : 0)))
  }
  const g = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(pos, 3); g.setAttribute('position', attr)
  let k = 0, C = 0, S = 0
  const put = (i: number, j: number) => {
    const r = r0[i * P + j] + w * sv[j] * (c2[i] * C + s2[i] * S) // w·cos2(θ−φ)
    pos[k++] = r * cs[i]; pos[k++] = r * sn[i]; pos[k++] = profile[j][1]
  }
  const update = (phi: number) => {
    k = 0; C = Math.cos(2 * phi); S = Math.sin(2 * phi)
    for (let i = 0; i < n; i++) for (let j = 0; j < P; j++) {
      const m = (j + 1) % P
      put(i, j); put(i + 1, j); put(i + 1, m); put(i, j); put(i + 1, m); put(i, m)
    }
    attr.needsUpdate = true; g.computeVertexNormals()
  }
  update(0); g.computeBoundingSphere()
  return { g, update }
}

/** 螺紋桿：沿 y 軸，半徑在 r±depth/2 之間螺旋起伏，兩端封口 */
export const screwGeo = (r: number, depth: number, pitch: number, len: number, seg = 36) => geo(`hm:screw${r}/${depth}/${pitch}/${len}`, () => {
  const K = Math.ceil(len / pitch * 8), pos: number[] = []
  const at = (i: number, k: number) => {
    const t = i / seg * TAU, y = -len / 2 + len * k / K, f = (((y / pitch - i / seg) % 1) + 1) % 1
    const R = r + depth * (Math.min(1, Math.max(0, (1 - Math.abs(2 * f - 1)) * 1.6 - .3)) - .5)
    return [R * Math.sin(t), y, R * Math.cos(t)] as const
  }
  for (let i = 0; i < seg; i++) {
    for (let k = 0; k < K; k++) pos.push(...at(i, k), ...at(i + 1, k), ...at(i + 1, k + 1), ...at(i, k), ...at(i + 1, k + 1), ...at(i, k + 1))
    pos.push(0, len / 2, 0, ...at(i, K), ...at(i + 1, K), 0, -len / 2, 0, ...at(i + 1, 0), ...at(i, 0))
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2))
  return g
})

/** 內齒圈：外圓 R，內緣齒形（齒槽中心在 2πj/z），沿 z 拉伸 */
export const ringGearGeo = (R: number, rp: number, z: number, add: number, ded: number, depth: number) => geo(`hm:ring${R}/${rp}/${z}/${depth}`, () => {
  const n = z * 16, pts = range(n).map(i => { const t = i / n * TAU, r = rp + trapezoid(t / TAU * z, ded, -add, .2, .34); return new THREE.Vector2(r * Math.cos(t), r * Math.sin(t)) })
  const sh = new THREE.Shape(range(96).map(i => new THREE.Vector2(R * Math.cos(i / 96 * TAU), R * Math.sin(i / 96 * TAU))))
  sh.holes.push(new THREE.Path(pts.reverse()))
  return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
})
/** 橢圓波產生器：外緣 r + w·cos2θ，中央軸孔 */
export const camGeo = (r: number, w: number, hole: number, depth: number) => geo(`hm:cam${r}/${w}/${depth}`, () => {
  const sh = new THREE.Shape(range(120).map(i => { const t = i / 120 * TAU, R = r + w * Math.cos(2 * t); return new THREE.Vector2(R * Math.cos(t), R * Math.sin(t)) }))
  sh.holes.push(new THREE.Path(range(48).map(i => new THREE.Vector2(hole * Math.cos(-i / 48 * TAU), hole * Math.sin(-i / 48 * TAU)))))
  for (const a of [Math.PI / 2, -Math.PI / 2]) sh.holes.push(new THREE.Path(range(32).map(i => { const t = -i / 32 * TAU; return new THREE.Vector2(.42 * r * Math.cos(t) * 1.3 + .58 * r * Math.cos(a), .17 * r * Math.sin(t) + .58 * r * Math.sin(a)) })))
  return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
})
/** 外齒輪（加工區與總裝線用） */
export const spurGeo = (r: number, z: number, depth: number, hole = r * .3) => geo(`hm:spur${r}/${z}/${depth}`, () => {
  const m = 2 * r / z, n = z * 8, sh = new THREE.Shape(range(n).map(i => { const t = i / n * TAU, R = r + trapezoid(t / TAU * z, m * .8, -m * .9, .18, .34); return new THREE.Vector2(R * Math.cos(t), R * Math.sin(t)) }))
  sh.holes.push(new THREE.Path(range(20).map(i => new THREE.Vector2(hole * Math.cos(-i / 20 * TAU), hole * Math.sin(-i / 20 * TAU)))))
  return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
})
