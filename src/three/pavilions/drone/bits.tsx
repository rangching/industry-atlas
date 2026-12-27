/* 無人機館自用幾何：圓角放樣實體、碳纖維、翼型槳葉、同步零件。單位公尺（示意，整體放大） */
import { useContext, useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Ctx, Mesh, geo, reduced, type MatName, type V3 } from '../../kit'
import type { PartState } from '../../kit/materials'
import { useStage } from '../../../store'

type P2 = [number, number]
type Base = { p?: V3; r?: V3; s?: number | V3; m?: MatName; shadow?: boolean }
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/* ---------- 圓角矩形放樣：profile 是 [內縮量, 高] 的封閉輪廓，掃一圈成封閉厚殼（可被 Cut 剖開） ---------- */
function outline(w: number, d: number, r: number, i: number) {
  const W = Math.max(.004, w - i * 2), D = Math.max(.004, d - i * 2), rr = Math.max(.001, Math.min(r - i, W / 2, D / 2)), o: P2[] = []
  ;[[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => { for (let k = 0; k <= 6; k++) { const a = (q + k / 6) * Math.PI / 2; o.push([sx * (W / 2 - rr) + Math.cos(a) * rr, sz * (D / 2 - rr) + Math.sin(a) * rr]) } })
  o.push(o[0]); return o
}
export function loftGeo(w: number, d: number, r: number, prof: P2[]) {
  return geo(`L${w}/${d}/${r}/${JSON.stringify(prof)}`, () => {
    const n = prof.length, V = (i: number) => new THREE.Vector2(...prof[i % n])
    const crease = (i: number) => V(i).sub(V(i + n - 1)).normalize().dot(V(i + 1).sub(V(i)).normalize()) < .8
    const s0 = Math.max(0, range(n).findIndex(crease)), runs: P2[][] = [[prof[s0]]]
    for (let k = 1; k <= n; k++) { const j = (s0 + k) % n; runs[runs.length - 1].push(prof[j]); if (k < n && crease(j)) runs.push([prof[j]]) }
    const strips = runs.map(run => {
      const rows = run.map(([i, y]) => outline(w, d, r, i).map(([x, z]) => [x, y, z])), K = rows[0].length, idx: number[] = []
      for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < K - 1; b++) { const p = a * K + b, q = p + K; idx.push(p, q, p + 1, p + 1, q, q + 1) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(rows.flatMap((_, a) => range(K).flatMap(b => [b / (K - 1), a / (rows.length - 1)])), 2)); g.setIndex(idx); g.computeVertexNormals()
      return g
    })
    const g = mergeGeometries(strips), P = g.attributes.position, I = g.index!, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); let vol = 0
    for (let i = 0; i < I.count; i += 3) { A.fromBufferAttribute(P, I.getX(i)); B.fromBufferAttribute(P, I.getX(i + 1)); C.fromBufferAttribute(P, I.getX(i + 2)); vol += A.dot(B.cross(C)) }
    if (vol < 0) { for (let i = 0; i < I.count; i += 3) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t) } const N = g.attributes.normal.array as Float32Array; for (let i = 0; i < N.length; i++) N[i] *= -1 }
    return g
  })
}
export function Loft({ a, rr, prof, ...o }: Base & { a: P2; rr: number; prof: P2[] }) { return <Mesh g={loftGeo(a[0], a[1], rr, prof)} {...o} /> }
/** 實心圓角板（底面在 y=0） */
export const slabProf = (w: number, h: number, c = .02): P2[] => [[w / 2, 0], [c, 0], [0, c], [0, h - c], [c, h], [w / 2, h]]
export function RSlab({ a, rr = .1, c = .02, ...o }: Base & { a: V3; rr?: number; c?: number }) { return <Loft a={[a[0], a[2]]} rr={rr} prof={slabProf(Math.min(a[0], a[2]), a[1], c)} {...o} /> }
/** 上蓋式厚殼：底部開口，頂部圓滑收邊 */
export const lidProf = (w: number, h: number, t: number, e: number): P2[] => [[0, 0], [0, h - e], [e * .35, h - e * .35], [e, h], [w / 2, h], [w / 2, h - t], [e, h - t], [t + e * .25, h - e * .4 - t * .6], [t, h - e - t * .4], [t, 0]]
/** 盒式厚殼：上下皆封閉 */
export const boxProf = (w: number, h: number, t: number, c = .03): P2[] => [[w / 2, 0], [c, 0], [0, c], [0, h - c], [c, h], [w / 2, h], [w / 2, h - t], [t, h - t], [t, t], [w / 2, t]]

/* ---------- 兩點之間的圓桿 ---------- */
const UP = new THREE.Vector3(0, 1, 0)
function span(from: V3, to: V3) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), len = d.length()
  return { p: a.add(b).multiplyScalar(.5).toArray() as V3, len, r: new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).toArray().slice(0, 3) as V3 }
}
export function Rod({ from, to, d, m = 'steel' }: { from: V3; to: V3; d: number; m?: MatName }) {
  const s = span(from, to)
  return <Mesh g={geo(`rod${d}/${s.len.toFixed(4)}`, () => new THREE.CylinderGeometry(d, d, s.len, 20))} p={s.p} r={s.r} m={m} />
}

/* ---------- 碳纖維：斜紋編織貼圖 ---------- */
const carbon = new Map<PartState, THREE.MeshPhysicalMaterial>()
let weave: THREE.CanvasTexture | null = null
function carbonMat(state: PartState) {
  const hit = carbon.get(state); if (hit) return hit
  if (!weave) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const h = (i + j) % 4 < 2; g.fillStyle = h ? '#3d464b' : '#161a1d'; g.fillRect(i * 8, j * 8, 8, 8); g.fillStyle = 'rgba(255,255,255,.07)'; for (let k = 1; k < 8; k += 2) h ? g.fillRect(i * 8, j * 8 + k, 8, 1) : g.fillRect(i * 8 + k, j * 8, 1, 8) }
    weave = new THREE.CanvasTexture(c); weave.colorSpace = THREE.SRGBColorSpace; weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(5, 9); weave.anisotropy = 8
  }
  const m = new THREE.MeshPhysicalMaterial({ map: weave, roughness: .38, metalness: .15, clearcoat: .8, clearcoatRoughness: .18 })
  if (state === 'hover') { m.emissive.set('#ff8a5c'); m.emissiveIntensity = .14 }
  if (state === 'dim') { m.transparent = true; m.opacity = .13; m.depthWrite = false }
  carbon.set(state, m); return m
}
export function Carbon({ from, to, d }: { from: V3; to: V3; d: number }) {
  const s = span(from, to), state = useContext(Ctx)
  return <mesh geometry={geo(`cf${d}/${s.len.toFixed(4)}`, () => new THREE.CylinderGeometry(d, d, s.len, 24))} material={carbonMat(state)} position={s.p} rotation={s.r} castShadow receiveShadow />
}

/* ---------- 槳葉：沿 +x，翼型剖面（NACA 厚度＋弧線），扭轉角 β＝atan(螺距／2πr)，弦長向翼尖收窄 ---------- */
export const R_PROP = 2.5
const PITCH = 1.9
/** ccw：正向繞 y 轉（前緣朝 -z）；否則為鏡像槳 */
export function bladeGeo(ccw: boolean, r0: number, r1: number) {
  return geo(`blade${ccw}/${r0}/${r1}`, () => {
    const NS = 26, NC = 16, pos: number[] = [], idx: number[] = [], K = NC * 2 + 1
    const chord = (r: number) => r < .7 ? .2 + (r - .18) / .52 * .26 : r < 2.3 ? .46 - (r - .7) / 1.6 * .25 : .21 * Math.sqrt(Math.max(.12, 1 - ((r - 2.3) / .21) ** 2))
    for (let i = 0; i <= NS; i++) {
      const r = r0 + (r1 - r0) * i / NS, c = chord(r), root = Math.min(1, Math.max(0, (r - .18) / .4))
      const beta = Math.atan(PITCH / (2 * Math.PI * Math.max(r, .42))) * (.55 + .45 * root), th = .11 + .4 * (1 - root), cam = .045 * root
      const sweep = r > 2 ? (r - 2) ** 2 * .22 : 0 // 翼尖後掠
      for (let k = 0; k < K; k++) {
        const up = k <= NC, u = .5 - .5 * Math.cos(Math.PI * (up ? 1 - k / NC : (k - NC) / NC))
        const t = 5 * th * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4)
        const s = (u - .36) * c + sweep, y = (4 * cam * u * (1 - u) + (up ? t : -t)) * c
        pos.push(r, -s * Math.sin(beta) + y * Math.cos(beta), (s * Math.cos(beta) + y * Math.sin(beta)) * (ccw ? 1 : -1))
      }
    }
    const tri = (a: number, b: number, c: number) => ccw ? idx.push(a, b, c) : idx.push(a, c, b)
    for (let i = 0; i < NS; i++) for (let k = 0; k < K - 1; k++) { const p = i * K + k, q = p + K; tri(p, p + 1, q); tri(p + 1, q + 1, q) }
    for (const [i, flip] of [[0, false], [NS, true]] as const) for (let k = 1; k < NC; k++) { const a = i * K + k, b = i * K + k + 1, c = i * K + K - 1 - k, d = i * K + K - 2 - k; flip ? (tri(a, c, b), tri(b, c, d)) : (tri(a, b, c), tri(b, d, c)) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    return g
  })
}

/* ---------- 和可點選零件同步（亮暗、拆解、點選），但不佔標號；用在同款的另外三組 ---------- */
export function Twin({ id, explode = [0, 0, 0], children }: { id: string; explode?: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  const state = useStage(s => (s.part === id || s.lit.includes(id) ? 'on' : s.hover === id ? 'hover' : s.part != null || s.lit.length > 0 ? 'dim' : 'normal')) as PartState
  useFrame((_, dt) => { const t = useStage.getState().explode; k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt); g.current!.position.set(explode[0] * k.current, explode[1] * k.current, explode[2] * k.current) })
  useEffect(() => () => { if (useStage.getState().hover === id) useStage.setState({ hover: null }) }, [id])
  return <Ctx.Provider value={state}><group ref={g} onClick={e => { if (e.delta > 6) return; e.stopPropagation(); useStage.getState().select(id) }}
    onPointerOver={e => { e.stopPropagation(); useStage.setState({ hover: id }) }} onPointerOut={() => useStage.getState().hover === id && useStage.setState({ hover: null })}>{children}</group></Ctx.Provider>
}
