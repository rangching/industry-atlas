/* 航空外形用的放樣實體：外皮、翼面、導管都是封閉實體，剖開時才有紅色切面 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Mesh, geo, type MatName, type V3 } from '../../kit'

export type Surf = (u: number, v: number) => V3
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), W = new THREE.Vector3()
/** 一片曲面；want 指出哪一側朝外，法線與繞行方向都照它決定 */
function sheet(f: Surf, want: Surf, nu: number, nv: number, flat = false) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], e = 1e-3
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, p = f(u, v), u1 = Math.min(1, u + e), u0 = Math.max(0, u - e), v1 = Math.min(1, v + e), v0 = Math.max(0, v - e)
    A.set(...f(u1, v)).sub(B.set(...f(u0, v))); C.set(...f(u, v1)).sub(B.set(...f(u, v0))); N.crossVectors(A, C); W.set(...want(u, v))
    if (N.length() < 1e-9) N.copy(W); if (N.dot(W) < 0) N.negate(); N.normalize()
    pos.push(...p); nor.push(N.x, N.y, N.z); uv.push(u, v)
  }
  const at = (i: number, j: number) => i * (nv + 1) + j, V = (k: number, o: THREE.Vector3) => o.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { W.set(...want((i + .5) / nu, (j + .5) / nv))
    for (const t of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]]) { V(t[0], A); V(t[1], B).sub(A); V(t[2], C).sub(A); if (B.cross(C).dot(W) < 0) idx.push(t[0], t[2], t[1]); else idx.push(...t) } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  g = g.toNonIndexed(); if (flat) g.computeVertexNormals(); return g
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
/** 外面與內面之間的封閉實體；u 沿長度、v 繞截面 */
export function solid(o: Surf, i: Surf, nu: number, nv: number, loop = true) {
  const e = .02, mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  const gs = [sheet(o, (u, v) => sub(o(u, v), i(u, v)), nu, nv), sheet(i, (u, v) => sub(i(u, v), o(u, v)), nu, nv)]
  for (const q of [0, 1]) gs.push(sheet((u, v) => mix(o(q, v), i(q, v), u), (_, v) => sub(i(q, v), i(Math.abs(q - e), v)), 1, nv, true))
  if (!loop) for (const q of [0, 1]) gs.push(sheet((u, v) => mix(o(v, q), i(v, q), u), (_, v) => sub(o(v, q), o(v, Math.abs(q - e))), 1, nu, true))
  return mergeGeometries(gs)
}
export function Solid({ k, make, m, p, r }: { k: string; make: () => THREE.BufferGeometry; m: MatName; p?: V3; r?: V3 }) { return <Mesh g={geo('S' + k, make)} m={m} p={p} r={r} /> }

/* ---------- 機身：沿 x 的超橢圓截面 ---------- */
export type Row = [x: number, yc: number, hw: number, hh: number]
/** 分段三次內插，斜率取相鄰平均 */
export function spline(T: Row[]) {
  const s = T.map((r, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)]; return [0, 1, 2, 3].map(k => (b[k] - a[k]) / (b[0] - a[0])) })
  return (x: number) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], t = Math.min(1, Math.max(0, (x - a[0]) / h)), t2 = t * t, t3 = t2 * t
    const f = (k: number) => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * s[i][k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * s[i + 1][k]; return { yc: f(1), hw: f(2), hh: f(3) } }
}
const pw = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** (2 / n)
/** 截面上角度 a 的點：a＝0 在正上方，往 +z 為正；off 為向外偏移 */
export const around = (q: { yc: number; hw: number; hh: number }, x: number, a: number, off = 0, n = 2.25): V3 => [x, q.yc + Math.max(.001, q.hh + off) * pw(Math.cos(a), n), Math.max(.001, q.hw + off) * pw(Math.sin(a), n)]
export type Prof = ReturnType<typeof spline>
/** 機身外皮的一段；a0～a1 可留開口 */
export function Skin({ f, id, x, off = 0, t = .03, a = [0, Math.PI * 2], m, seg = 10 }: { f: Prof; id: string; x: [number, number]; off?: number; t?: number; a?: [number, number]; m: MatName; seg?: number }) {
  const mk = (o: number): Surf => (u, v) => { const X = x[0] + (x[1] - x[0]) * u; return around(f(X), X, a[0] + (a[1] - a[0]) * v, o) }, full = a[1] - a[0] > 6.28
  return <Solid k={`${id}${x}/${off}/${t}/${a}`} m={m} make={() => solid(mk(off), mk(off - t), seg, full ? 64 : 48, full)} />
}

/* ---------- 翼面：展向沿 +z，厚度沿 y，對稱翼型 ---------- */
export type WingDef = { z: [number, number]; le: [number, number]; ch: [number, number]; tc: number; y?: number }
const half = (c: number, t: number) => 5 * t * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4)
/** 翼面的一塊：展向 s0～s1、弦向 c0～c1；t 為蒙皮厚度，0 代表實心 */
export function Panel({ w, s, c, t = 0, inset = 0, m, side = 1 }: { w: WingDef; s: [number, number]; c: [number, number]; t?: number; inset?: number; m: MatName; side?: 1 | -1 }) {
  const pt = (d: number, solidIn: boolean): Surf => (u, v) => { const S = s[0] + (s[1] - s[0]) * u, ch = w.ch[0] + (w.ch[1] - w.ch[0]) * S, le = w.le[0] + (w.le[1] - w.le[0]) * S
    const g = d / ch, a = c[0] + (c[0] < .01 ? Math.max(0, g * 1.4) : 0), C = a + (c[1] - a) * (.5 + .5 * Math.cos(v * Math.PI * 2)), up = v <= .5 ? 1 : -1
    return [le + C * ch, (w.y ?? 0) + (solidIn ? 0 : up * Math.max(.0015, half(Math.min(1, C), w.tc) * ch - d)), side * (w.z[0] + (w.z[1] - w.z[0]) * S)] }
  return <Solid k={`w${JSON.stringify(w)}${s}/${c}/${t}/${inset}/${side}`} m={m} make={() => solid(pt(inset, false), pt(inset + t, t === 0), 6, 40, false)} />
}
/** 一圈葉片，繞 x 軸；stagger 為安裝角 */
export function Blades({ n, r, chord, x, stagger = .6, twist = .35, th = .008, m = 'steel' }: { n: number; r: [number, number]; chord: number; x: number; stagger?: number; twist?: number; th?: number; m?: MatName }) {
  return <Mesh g={geo(`V${n}/${r}/${chord}/${stagger}/${twist}/${th}`, () => { const one = new THREE.BoxGeometry(chord, r[1] - r[0], th, 3, 4, 1), p = one.attributes.position
    for (let i = 0; i < p.count; i++) { const q = p.getY(i) / (r[1] - r[0]) + .5, X = p.getX(i), a = stagger + twist * (q - .5), bow = (1 - (2 * X / chord) ** 2) * chord * .1, Z = p.getZ(i) * (1.15 - Math.abs(X / chord) * 1.5) + bow; p.setXYZ(i, X * Math.cos(a) - Z * Math.sin(a), r[0] + q * (r[1] - r[0]), X * Math.sin(a) + Z * Math.cos(a)) }
    one.computeVertexNormals(); return mergeGeometries(Array.from({ length: n }, (_, i) => one.clone().rotateX(i / n * Math.PI * 2))) })} m={m} p={[x, 0, 0]} />
}
