/* 合併幾何：把同材質的小零件併成一個網格，減少 draw call（本館自用） */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useMat, type MatName, type V3 } from '../../kit'

const vec = (p: V3) => new THREE.Vector3(...p)
export class Bag {
  m = new Map<MatName, THREE.BufferGeometry[]>()
  add(m: MatName, g: THREE.BufferGeometry, p?: V3, r?: V3) {
    const x = g.index ? g.toNonIndexed() : g
    if (r) x.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)))
    if (p) x.translate(...p)
    let l = this.m.get(m); if (!l) this.m.set(m, (l = [])); l.push(x); return this
  }
  box(m: MatName, a: V3, p: V3, bevel = 0, r?: V3) {
    return this.add(m, bevel ? new RoundedBoxGeometry(a[0], a[1], a[2], 2, Math.min(bevel, ...a.map(v => v / 2.05))) : new THREE.BoxGeometry(...a), p, r)
  }
  /** a=[上半徑, 下半徑, 高]，預設軸向 y */
  cyl(m: MatName, a: V3, p: V3, axis: 'x' | 'y' | 'z' = 'y', seg = 16) {
    return this.add(m, new THREE.CylinderGeometry(a[0], a[1], a[2], seg), p, axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : undefined)
  }
  ball(m: MatName, rad: number, p: V3, seg = 8) { return this.add(m, new THREE.SphereGeometry(rad, seg + 2, seg), p) }
  ring(m: MatName, R: number, d: number, p: V3, r: V3 = [Math.PI / 2, 0, 0]) { return this.add(m, new THREE.TorusGeometry(R, d, 8, 48), p, r) }
  /** 平滑曲線管 */
  tube(m: MatName, pts: V3[], d: number, seg = 6) {
    const c = pts.length === 2 ? new THREE.LineCurve3(vec(pts[0]), vec(pts[1])) : new THREE.CatmullRomCurve3(pts.map(vec), false, 'centripetal')
    return this.add(m, new THREE.TubeGeometry(c, pts.length === 2 ? 1 : pts.length * 12, d, seg))
  }
  /** 折線（直線段，轉角以短弧過渡） */
  path(m: MatName, pts: V3[], d: number, bend = .06, seg = 6) {
    const v = pts.map(vec), path = new THREE.CurvePath<THREE.Vector3>()
    let prev = v[0]
    for (let i = 1; i < v.length - 1; i++) {
      const inn = v[i].clone().sub(v[i - 1]), out = v[i + 1].clone().sub(v[i]), k = Math.min(bend, inn.length() / 2, out.length() / 2)
      const a = v[i].clone().addScaledVector(inn.normalize(), -k), b = v[i].clone().addScaledVector(out.normalize(), k)
      if (prev.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(prev, a)); path.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); prev = b
    }
    path.add(new THREE.LineCurve3(prev, v[v.length - 1]))
    return this.add(m, new THREE.TubeGeometry(path as never, Math.max(2, (v.length - 1) * 16), d, seg))
  }
  /** 打線：兩點間往上拱的細弧線 */
  wire(a: V3, b: V3, h = .07, d = .0045, m: MatName = 'gold') {
    const A = vec(a), B = vec(b), top = Math.max(A.y, B.y) + h
    const c1 = A.clone().setY(top), c2 = A.clone().lerp(B, .72).setY(top)
    return this.add(m, new THREE.TubeGeometry(new THREE.CubicBezierCurve3(A, c1, c2, B), 14, d, 5))
  }
}
function One({ m, g, shadow }: { m: MatName; g: THREE.BufferGeometry; shadow: boolean }) {
  return <mesh geometry={g} material={useMat(m)} castShadow={shadow} receiveShadow />
}
/** 依 make 建一次幾何；make 內不可依賴會變動的值 */
export function Baked({ make, shadow = true }: { make: (b: Bag) => void; shadow?: boolean }) {
  const list = useMemo(() => { const b = new Bag(); make(b); return [...b.m].map(([m, gs]) => [m, mergeGeometries(gs)!] as const) }, [])
  useEffect(() => () => list.forEach(([, g]) => g.dispose()), [list])
  return <>{list.map(([m, g]) => <One key={m} m={m} g={g} shadow={shadow} />)}</>
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
