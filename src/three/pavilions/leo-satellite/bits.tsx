/* 本館共用的小幾何：蜂巢芯、摺皺隔熱毯、任意幾何的大量實例、拋物面、淡光錐、拆解滑移 */
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useStage } from '../../../store'
import { Mesh, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { Turn } from '../../kit/solid'

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** 蜂巢芯：w×h 範圍內的六角格壁（每格只建 3 邊，相鄰格共用），厚度 d 沿 z */
export function Honeycomb({ w, h, d, r = .06, m = 'alu', p }: { w: number; h: number; d: number; r?: number; m?: MatName; p?: V3 }) {
  const g = geo(`hc${w}/${h}/${d}/${r}`, () => {
    const out: THREE.BufferGeometry[] = [], dx = Math.sqrt(3) * r, dy = 1.5 * r, t = r * .14
    for (let j = 0; j * dy <= h + r; j++) for (let i = 0; i * dx <= w + dx; i++) {
      const cx = -w / 2 + i * dx + (j % 2 ? dx / 2 : 0), cy = -h / 2 + j * dy
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI / 3, x = cx + Math.cos(a) * dx / 2, y = cy + Math.sin(a) * dx / 2
        if (Math.abs(x) > w / 2 - t || Math.abs(y) > h / 2 - t) continue
        out.push(new THREE.BoxGeometry(t, r, d).rotateZ(a).translate(x, y, 0))
      }
    }
    return mergeGeometries(out)
  })
  return <Mesh g={g} m={m} p={p} />
}

/** 多層隔熱毯：細分平面加固定亂數起伏，平面著色做出金色摺皺；面向 +z */
export function Blanket({ a, p, r, m = 'gold', amp = .028 }: { a: [number, number]; p: V3; r?: V3; m?: MatName; amp?: number }) {
  const g = geo(`bk${a}/${amp}`, () => {
    const nx = Math.max(2, Math.round(a[0] / .13)), ny = Math.max(2, Math.round(a[1] / .13))
    const pl = new THREE.PlaneGeometry(a[0], a[1], nx, ny), q = pl.attributes.position
    let s = Math.round(a[0] * 977 + a[1] * 131) >>> 0
    const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
    for (let i = 0; i < q.count; i++) {
      const edge = Math.abs(q.getX(i)) > a[0] / 2 - .01 || Math.abs(q.getY(i)) > a[1] / 2 - .01
      q.setZ(i, edge ? .004 : .006 + R() * amp)
    }
    const flat = pl.toNonIndexed(); flat.computeVertexNormals(); return flat
  })
  return <Mesh g={g} m={m} p={p} r={r} />
}

/** 任意幾何的大量實例；at 為位置，rot 為各自的尤拉角（省略＝不轉） */
export function ManyG({ g, at, rot, m, shadow = false }: { g: THREE.BufferGeometry; at: V3[]; rot?: V3[]; m: MatName; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    at.forEach((q, i) => { o.position.set(...q); o.rotation.set(...(rot?.[i] ?? [0, 0, 0])); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) })
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [at, rot])
  return <instancedMesh ref={ref} args={[g, undefined, at.length]} material={useMat(m)} castShadow={shadow} receiveShadow />
}

/** 拋物面反射器：開口朝 +y，頂點在原點，焦距 f；封閉薄殼，附邊框 */
export function Dish({ R, f, th = .025, m = 'white', rim = 'alu', seg = 64 }: { R: number; f: number; th?: number; m?: MatName; rim?: MatName; seg?: number }) {
  const pts = useMemo(() => {
    const rs = range(13).map(i => R * i / 12)
    return [...rs.map(r => [r, r * r / (4 * f) - th] as [number, number]), ...rs.map(r => [r, r * r / (4 * f)] as [number, number]).reverse()]
  }, [R, f, th])
  const top = R * R / (4 * f)
  return <><Turn pts={pts} m={m} seg={seg} /><Turn pts={[[R - th * .6, top - th * 1.2], [R + th, top - th * 1.2], [R + th, top + th * .5], [R - th * .6, top + th * .5]]} m={rim} seg={seg} /></>
}

/** 多根圓桿合併成單一網格（塔架、三腳架、拉索），減少 draw call */
export function Rods({ segs, d, m, shadow = true }: { segs: [V3, V3][]; d: number; m: MatName; shadow?: boolean }) {
  const g = geo(`rods${d}/${JSON.stringify(segs)}`, () => mergeGeometries(segs.map(([a, b]) => {
    const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), len = v.length()
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())
    const mid = A.addScaledVector(v, .5)
    return new THREE.CylinderGeometry(d, d, len, 8).applyQuaternion(q).translate(mid.x, mid.y, mid.z)
  })))
  return <Mesh g={g} m={m} shadow={shadow} />
}

/** 小零件不投影：陰影那一趟少畫很多次，外觀幾乎沒差（接觸陰影由後製補） */
export function SmallNoShadow({ min, children }: { min: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useEffect(() => {
    g.current!.traverse(o => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.castShadow) return
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      if (mesh.geometry.boundingSphere!.radius < min) mesh.castShadow = false
    })
  })
  return <group ref={g}>{children}</group>
}

/** 半透明光錐材質（示意波束、羽流），模組層級共用一份 */
const glows = new Map<string, THREE.MeshBasicMaterial>()
export function glow(color: string, opacity: number) {
  const k = color + opacity; let m = glows.get(k)
  if (!m) glows.set(k, (m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })))
  return m
}
/** 由原點沿 +z 張開的開口錐 */
export function Cone({ r0, r1, len, color, opacity }: { r0: number; r1: number; len: number; color: string; opacity: number }) {
  const g = geo(`cone${r0}/${r1}/${len}`, () => new THREE.CylinderGeometry(r1, r0, len, 36, 1, true).rotateX(Math.PI / 2).translate(0, 0, len / 2))
  return <mesh geometry={g} material={glow(color, opacity)} raycast={() => null} />
}

/** 隨「拆解」滑桿位移的子群組（用在一個零件內部還要再分層的地方） */
export function Slide({ by, children }: { by: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(useStage.getState().explode)
  useFrame((_, dt) => {
    const t = useStage.getState().explode
    k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt)
    g.current!.position.set(by[0] * k.current, by[1] * k.current, by[2] * k.current)
  })
  useEffect(() => { k.current = useStage.getState().explode }, [])
  return <group ref={g}>{children}</group>
}
