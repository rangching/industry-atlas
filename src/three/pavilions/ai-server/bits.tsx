/* 本館自用：合併幾何（大量小零件只算一次繪製）、水珠流動、風扇、燈號與拆解輔助 */
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Ctx, Mesh, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { useStage } from '../../../store'
import type { PartState } from '../../kit/materials'

type Ax = 'x' | 'y' | 'z'
type Geo = THREE.BufferGeometry
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const flat = (g: Geo) => (g.index ? g.toNonIndexed() : g)
const axis = (g: Geo, a: Ax) => (a === 'x' ? g.rotateZ(-Math.PI / 2) : a === 'z' ? g.rotateX(Math.PI / 2) : g)
/** 方塊（bevel>0 倒角） */
export const bx = (a: V3, p: V3, bevel = 0): Geo => flat(bevel ? new RoundedBoxGeometry(a[0], a[1], a[2], 2, Math.min(bevel, Math.min(...a) / 2.05)) : new THREE.BoxGeometry(...a)).translate(...p)
/** 圓柱 */
export const cy = (r: number, h: number, p: V3, a: Ax = 'y', seg = 16): Geo => flat(axis(new THREE.CylinderGeometry(r, r, h, seg), a)).translate(...p)
/** 圓環，a 為環的軸向 */
export const tor = (R: number, t: number, p: V3, a: Ax = 'z', seg = 24): Geo => { const g = new THREE.TorusGeometry(R, t, 6, seg); if (a === 'y') g.rotateX(Math.PI / 2); if (a === 'x') g.rotateY(Math.PI / 2); return flat(g).translate(...p) }
/** 圓角折線的取樣點 */
function sample(pts: V3[], bend: number) {
  const v = pts.map(q => new THREE.Vector3(...q)), out = [v[0]]
  for (let i = 1; i < v.length - 1; i++) {
    const inn = v[i].clone().sub(v[i - 1]), o = v[i + 1].clone().sub(v[i]), k = Math.min(bend, inn.length() / 2, o.length() / 2)
    const c = new THREE.QuadraticBezierCurve3(v[i].clone().addScaledVector(inn.normalize(), -k), v[i], v[i].clone().addScaledVector(o.normalize(), k))
    out.push(...c.getPoints(5))
  }
  out.push(v[v.length - 1])
  return out.filter((p, i) => !i || p.distanceToSquared(out[i - 1]) > 1e-8)
}
/** 線纜與軟管：只在轉角加點，比固定分段省很多面 */
export function tube(pts: V3[], r: number, bend = .08, radial = 6): Geo {
  const s = sample(pts, bend), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
  const t = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1), bi = new THREE.Vector3(), d = new THREE.Vector3()
  s.forEach((p, i) => {
    t.copy(s[Math.min(i + 1, s.length - 1)]).sub(s[Math.max(i - 1, 0)]).normalize()
    if (Math.abs(n.dot(t)) > .99) n.set(1, 0, 0)
    n.addScaledVector(t, -n.dot(t)).normalize(); bi.crossVectors(t, n)
    for (let k = 0; k <= radial; k++) { const a = k / radial * Math.PI * 2; d.copy(n).multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a)); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); nor.push(d.x, d.y, d.z); uv.push(k / radial, i / s.length) }
  })
  const W = radial + 1
  for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < radial; k++) { const a = i * W + k, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  return flat(g)
}
/** 合併後的一整批零件：k 為快取鍵 */
export function M({ k, make, m = 'steel', shadow = true }: { k: string; make: () => Geo[]; m?: MatName; shadow?: boolean }) {
  return <Mesh g={geo('ais:' + k, () => mergeGeometries(make()))} m={m} shadow={shadow} />
}
/** 水珠沿折線等速前進 */
export function Flow({ paths, m = 'cyan', r = .016, gap = .3, speed = .35 }: { paths: V3[][]; m?: MatName; r?: number; gap?: number; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), t = useRef(0)
  const beads = useMemo(() => paths.flatMap(path => {
    const s = sample(path, .06), cum = [0]; for (let i = 1; i < s.length; i++) cum.push(cum[i - 1] + s[i].distanceTo(s[i - 1]))
    const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / gap))
    return range(n).map(i => ({ s, cum, L, d: i * L / n }))
  }), [paths, gap])
  const o = useMemo(() => new THREE.Object3D(), [])
  const place = () => {
    beads.forEach((b, i) => { const d = (b.d + t.current) % b.L; let k = 1; while (k < b.cum.length - 1 && b.cum[k] < d) k++
      o.position.lerpVectors(b.s[k - 1], b.s[k], (d - b.cum[k - 1]) / (b.cum[k] - b.cum[k - 1] || 1)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) })
    ref.current!.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => { place(); ref.current!.computeBoundingSphere(); ref.current!.computeBoundingBox() }, [beads])
  useFrame((_, dt) => { if (reduced) return; t.current += Math.min(dt, .1) * speed; place() })
  return <instancedMesh ref={ref} args={[geo('ais:bead' + r, () => new THREE.IcosahedronGeometry(r, 1)), undefined, beads.length]} material={useMat(m)} frustumCulled={false} />
}
/** 一批同步旋轉的軸流風扇（軸向 z） */
export function Fans({ at, r = .055, speed = 5, m = 'grey' }: { at: V3[]; r?: number; speed?: number; m?: MatName }) {
  const ref = useRef<THREE.InstancedMesh>(null), a = useRef(0), o = useMemo(() => new THREE.Object3D(), [])
  const g = geo('ais:fan' + r, () => mergeGeometries([cy(r * .28, .016, [0, 0, 0], 'z'), ...range(7).map(i => flat(new THREE.BoxGeometry(r * .72, r * .34, .003)).rotateX(.6).translate(r * .6, 0, 0).rotateZ(i / 7 * Math.PI * 2))]))
  const place = () => { at.forEach((q, i) => { o.position.set(...q); o.rotation.z = a.current + i; o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) }); ref.current!.instanceMatrix.needsUpdate = true }
  useLayoutEffect(() => { place(); ref.current!.computeBoundingSphere(); ref.current!.computeBoundingBox() }, [at])
  useFrame((_, dt) => { if (reduced) return; a.current -= Math.min(dt, .1) * speed; place() })
  return <instancedMesh ref={ref} args={[g, undefined, at.length]} material={useMat(m)} />
}
export function Blink({ rate = 1, phase = 0, children }: { rate?: number; phase?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.visible = ((clock.elapsedTime * rate + phase) % 1) < .72 })
  return <group ref={g}>{children}</group>
}
/** 依某個狀態值緩慢移動或旋轉 */
function useEase(read: () => number, apply: (g: THREE.Group, k: number) => void) {
  const g = useRef<THREE.Group>(null), k = useRef(read())
  useFrame((_, dt) => { const t = read(); k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 6, dt); apply(g.current!, k.current) })
  return g
}
/** 拆解時在零件內部再分層拉開 */
export function Lift({ by, p = [0, 0, 0], children }: { by: V3; p?: V3; children: ReactNode }) {
  const g = useEase(() => useStage.getState().explode, (o, k) => o.position.set(p[0] + by[0] * k, p[1] + by[1] * k, p[2] + by[2] * k))
  return <group ref={g}>{children}</group>
}
/** 抽屜：剖開時沿 +z 拉出 */
export function Drawer({ out, children }: { out: number; children: ReactNode }) {
  const g = useEase(() => (useStage.getState().cut ? 1 : 0), (o, k) => { o.position.z = out * k })
  return <group ref={g}>{children}</group>
}
/** 門片：拆解時繞鉸鏈打開 */
export function Hinge({ at, angle, children }: { at: V3; angle: number; children: ReactNode }) {
  const g = useEase(() => useStage.getState().explode, (o, k) => { o.rotation.y = angle * k })
  return <group ref={g} position={at}><group position={[-at[0], -at[1], -at[2]]}>{children}</group></group>
}
/** 同一零件的另一群（例如下層托盤）：跟著高亮與拆解，點它等於點該零件，但不影響該零件的鏡頭中心 */
export function Follow({ of, explode, children }: { of: string; explode: V3; children: ReactNode }) {
  const state = useStage(s => {
    const on = s.part === of || s.lit.includes(of), focus = s.part != null || s.lit.length > 0
    return on ? 'on' : s.hover === of ? 'hover' : focus ? 'dim' : 'normal'
  }) as PartState
  return <Ctx.Provider value={state}>
    <group onClick={e => { if (e.delta > 6) return; e.stopPropagation(); useStage.getState().select(of) }}
      onPointerOver={e => { e.stopPropagation(); useStage.setState({ hover: of }) }} onPointerOut={() => useStage.getState().hover === of && useStage.setState({ hover: null })}>
      <Lift by={explode}>{children}</Lift></group>
  </Ctx.Provider>
}
