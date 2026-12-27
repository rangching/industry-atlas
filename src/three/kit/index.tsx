/* 共用零件庫。座標：y 向上，單位公尺（示意）。所有幾何都是程式建模。 */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useStage } from '../../store'
import { mat, type MatName, type PartState } from './materials'
import type { Section } from './studio'
export { mat, type MatName } from './materials'

export type V3 = [number, number, number]
type Base = { p?: V3; r?: V3; s?: number | V3; m?: MatName; shadow?: boolean }
export const Ctx = createContext<PartState>('normal')
export const SecCtx = createContext<{ key: string; s: Section } | null>(null)
export const useMat = (name: MatName) => mat(name, useContext(Ctx), useContext(SecCtx))
/** 系統設定要求減少動態 */
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** 零件動畫是否停住：系統要求，或讀者按了「暫停動畫」。匯入端在 useFrame 裡讀到的是即時值 */
export let reduced = calm
export const setStill = (on: boolean) => { reduced = on || calm }

/* ---------- 幾何快取：相同尺寸共用一份 ---------- */
const geos = new Map<string, THREE.BufferGeometry>()
export function geo(key: string, make: () => THREE.BufferGeometry) { let g = geos.get(key); if (!g) geos.set(key, (g = make())); return g }
export function disposeGeometries() { geos.forEach(g => g.dispose()); geos.clear() }

export function Mesh({ g, p, r, s, m = 'steel', shadow = true }: Base & { g: THREE.BufferGeometry }) {
  return <mesh geometry={g} material={useMat(m)} position={p} rotation={r} scale={s} castShadow={shadow} receiveShadow />
}
/** 方塊；bevel>0 時倒角（近看的主機零件才用） */
export function Box({ a, bevel = 0, ...o }: Base & { a: V3; bevel?: number }) {
  return <Mesh g={geo(`b${a}/${bevel}`, () => bevel ? new RoundedBoxGeometry(a[0], a[1], a[2], 2, Math.min(bevel, ...a.map(v => v / 2.05))) : new THREE.BoxGeometry(...a))} {...o} />
}
/** 圓柱：a=[上半徑, 下半徑, 高]；axis 指定軸向 */
export function Cyl({ a, seg = 28, axis = 'y', open = false, r, ...o }: Base & { a: V3; seg?: number; axis?: 'x' | 'y' | 'z'; open?: boolean }) {
  const rot: V3 = r ?? (axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0])
  return <Mesh g={geo(`c${a}/${seg}${open}`, () => new THREE.CylinderGeometry(a[0], a[1], a[2], seg, 1, open))} r={rot} {...o} />
}
export function Ball({ a, ...o }: Base & { a: number }) { return <Mesh g={geo(`s${a}`, () => new THREE.SphereGeometry(a, 24, 16))} {...o} /> }
export function Ring({ a, seg = 40, arc = Math.PI * 2, ...o }: Base & { a: [number, number]; seg?: number; arc?: number }) {
  return <Mesh g={geo(`t${a}/${seg}/${arc}`, () => new THREE.TorusGeometry(a[0], a[1], 10, seg, arc))} {...o} />
}
/** 旋轉體：profile 為 [半徑, 高] 點列；arc<2π 可做剖開的殼 */
export function Lathe({ profile, arc = Math.PI * 2, start = 0, seg = 48, ...o }: Base & { profile: [number, number][]; arc?: number; start?: number; seg?: number }) {
  return <Mesh g={geo(`l${JSON.stringify(profile)}${arc}/${start}/${seg}`, () => {
    const g = new THREE.LatheGeometry(profile.map(q => new THREE.Vector2(...q)), seg, start, arc); return g
  })} {...o} />
}
/** 拉伸平面輪廓：pts 為 xy 點列，depth 沿 z */
export function Prism({ pts, depth, ...o }: Base & { pts: [number, number][]; depth: number }) {
  return <Mesh g={geo(`x${JSON.stringify(pts)}${depth}`, () => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g
  })} {...o} />
}
/** 管線：直角轉彎、圓角過渡 */
export function Pipe({ pts, d = .08, bend = .3, ...o }: Base & { pts: V3[]; d?: number; bend?: number }) {
  return <Mesh g={geo(`p${JSON.stringify(pts)}${d}/${bend}`, () => {
    const v = pts.map(q => new THREE.Vector3(...q)), path = new THREE.CurvePath<THREE.Vector3>()
    let prev = v[0]
    for (let i = 1; i < v.length - 1; i++) {
      const inn = v[i].clone().sub(v[i - 1]), out = v[i + 1].clone().sub(v[i])
      const k = Math.min(bend, inn.length() / 2, out.length() / 2)
      const a = v[i].clone().addScaledVector(inn.normalize(), -k), b = v[i].clone().addScaledVector(out.normalize(), k)
      path.add(new THREE.LineCurve3(prev, a)); path.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); prev = b
    }
    path.add(new THREE.LineCurve3(prev, v[v.length - 1]))
    return new THREE.TubeGeometry(path as never, Math.max(8, (v.length - 1) * 10), d, 10)
  })} {...o} />
}
/** 光束或細線段 */
export function Beam({ from, to, d = .02, m = 'laser' }: { from: V3; to: V3; d?: number; m?: MatName }) {
  const { mid, q, len } = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a)
    return { mid: a.clone().add(b).multiplyScalar(.5), len: dir.length(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()) }
  }, [from.join(), to.join()])
  return <mesh geometry={geo('beam', () => new THREE.CylinderGeometry(1, 1, 1, 10))} material={useMat(m)} position={mid} quaternion={q} scale={[d, len, d]} />
}
/** 大量相同方塊（機櫃、地板格、孔位） */
export function Many({ a, at, m = 'steel', shadow = false, shape = 'box' }: { a: V3; at: V3[]; m?: MatName; shadow?: boolean; shape?: 'box' | 'cyl' }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    at.forEach((q, i) => { o.position.set(...q); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) })
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [at])
  const g = shape === 'box' ? geo(`b${a}/0`, () => new THREE.BoxGeometry(...a)) : geo(`c${a}/16`, () => new THREE.CylinderGeometry(a[0], a[1], a[2], 16))
  return <instancedMesh ref={ref} args={[g, undefined, at.length]} material={useMat(m)} castShadow={shadow} receiveShadow />
}
/** 中空箱體。剖視時拿掉 open 指定的面，開口邊緣露出紅色切面 */
export function Shell({ a, th = .12, open = ['z+'], m = 'shell', p }: { a: V3; th?: number; open?: ('x+' | 'x-' | 'y+' | 'z+' | 'z-')[]; m?: MatName; p?: V3 }) {
  const cut = useStage(s => s.cut), [w, h, d] = a, off = (f: string) => cut && open.includes(f as never)
  const faces: [string, V3, V3][] = [
    ['x+', [th, h, d], [w / 2 - th / 2, 0, 0]], ['x-', [th, h, d], [-w / 2 + th / 2, 0, 0]],
    ['y+', [w, th, d], [0, h / 2 - th / 2, 0]], ['y-', [w, th, d], [0, -h / 2 + th / 2, 0]],
    ['z+', [w, h, th], [0, 0, d / 2 - th / 2]], ['z-', [w, h, th], [0, 0, -d / 2 + th / 2]],
  ]
  const e = .012, rim: [V3, V3][] = []
  if (off('z+') || off('z-')) for (const s of [off('z+') && 1, off('z-') && -1]) if (s) {
    const z = s * (d / 2 + e / 2)
    if (!off('y+')) rim.push([[w, th, e], [0, h / 2 - th / 2, z]]); rim.push([[w, th, e], [0, -h / 2 + th / 2, z]])
    if (!off('x+')) rim.push([[th, h, e], [w / 2 - th / 2, 0, z]]); if (!off('x-')) rim.push([[th, h, e], [-w / 2 + th / 2, 0, z]])
  }
  if (off('y+')) {
    const y = h / 2 + e / 2
    if (!off('z+')) rim.push([[w, e, th], [0, y, d / 2 - th / 2]]); if (!off('z-')) rim.push([[w, e, th], [0, y, -d / 2 + th / 2]])
    if (!off('x+')) rim.push([[th, e, d], [w / 2 - th / 2, y, 0]]); if (!off('x-')) rim.push([[th, e, d], [-w / 2 + th / 2, y, 0]])
  }
  for (const s of [1, -1]) if (off(s > 0 ? 'x+' : 'x-')) {
    const x = s * (w / 2 + e / 2)
    if (!off('y+')) rim.push([[e, th, d], [x, h / 2 - th / 2, 0]]); rim.push([[e, th, d], [x, -h / 2 + th / 2, 0]])
    if (!off('z+')) rim.push([[e, h, th], [x, 0, d / 2 - th / 2]]); if (!off('z-')) rim.push([[e, h, th], [x, 0, -d / 2 + th / 2]])
  }
  return <group position={p}>
    {faces.filter(f => !off(f[0])).map(([k, s, q]) => <Box key={k} a={s} p={q} m={m} />)}
    {rim.map(([s, q], i) => <Box key={'r' + i} a={s} p={q} m="cut" shadow={false} />)}
  </group>
}

/* ---------- 可點選零件 ---------- */
export type Registered = { obj: THREE.Group; anchor: THREE.Vector3; dir: V3; dist?: number }
export const registry = new Map<string, Registered>()
/**
 * 一個可點選、可爆炸位移、可高亮的零件。id 必須等於資料檔 parts[].id。
 * explode：爆炸時的位移；label：標號相對位置；view：飛到零件時相機從哪個方向看；dist：相機距離（省略則依大小計算）
 */
export function Part({ id, explode = [0, 0, 0], label = [0, 0, 0], view = [.6, .45, 1], dist, p, children }: { id: string; explode?: V3; label?: V3; view?: V3; dist?: number; p?: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  const state = useStage(s => {
    const on = s.part === id || s.lit.includes(id), focus = s.part != null || s.lit.length > 0
    return on ? 'on' : s.hover === id ? 'hover' : focus ? 'dim' : 'normal'
  }) as PartState
  const home = p ?? [0, 0, 0]
  useEffect(() => { registry.set(id, { obj: g.current!, anchor: new THREE.Vector3(...label), dir: view, dist }); return () => { registry.delete(id) } }, [id])
  useFrame((_, dt) => {
    const t = useStage.getState().explode
    k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt)
    g.current!.position.set(home[0] + explode[0] * k.current, home[1] + explode[1] * k.current, home[2] + explode[2] * k.current)
  })
  const stop = (f: () => void) => (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); f() }
  return <Ctx.Provider value={state}>
    <group ref={g} onClick={stop(() => useStage.getState().select(id))}
      onPointerOver={e => { e.stopPropagation(); useStage.setState({ hover: id }) }}
      onPointerOut={() => useStage.getState().hover === id && useStage.setState({ hover: null })}>{children}</group>
  </Ctx.Provider>
}

/* ---------- 動態 ---------- */
/** 沿折線等速移動的物件（天車、輸送帶、訊號脈衝）；loop 閉合路徑 */
export function Mover({ path, speed = 1, offset = 0, face = true, children }: { path: V3[]; speed?: number; offset?: number; face?: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const { pts, cum } = useMemo(() => {
    const pts = path.map(q => new THREE.Vector3(...q)), cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    return { pts, cum }
  }, [path])
  const dist = useRef(offset * cum[cum.length - 1])
  useFrame((_, dt) => {
    const L = cum[cum.length - 1]
    if (!reduced) dist.current = (dist.current + Math.min(dt, .1) * speed) % L
    let i = 1; while (i < cum.length - 1 && cum[i] < dist.current) i++
    const u = (dist.current - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    g.current!.position.lerpVectors(pts[i - 1], pts[i], u)
    if (face) g.current!.rotation.y = Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
  })
  return <group ref={g}>{children}</group>
}
export function Spin({ speed = 1, axis = 'y', p, children }: { speed?: number; axis?: 'x' | 'y' | 'z'; p?: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (!reduced) g.current!.rotation[axis] += Math.min(dt, .1) * speed })
  return <group ref={g} position={p}>{children}</group>
}

/* ---------- 場景小物 ---------- */
/** 穿無塵衣或工作服的人員，約 1.7 m */
export function Person({ p, r = 0, suit = 'skin', helmet }: { p: V3; r?: number; suit?: MatName; helmet?: MatName }) {
  return <group position={p} rotation={[0, r, 0]}>
    <Cyl a={[.17, .2, .62]} p={[0, 1.08, 0]} m={suit} seg={14} />
    <Cyl a={[.08, .09, .78]} p={[-.1, .39, 0]} m={suit} seg={10} /><Cyl a={[.08, .09, .78]} p={[.1, .39, 0]} m={suit} seg={10} />
    <Cyl a={[.055, .06, .6]} p={[-.25, 1.06, .06]} r={[-.35, 0, -.12]} m={suit} seg={8} /><Cyl a={[.055, .06, .6]} p={[.25, 1.06, .06]} r={[-.35, 0, .12]} m={suit} seg={8} />
    <Ball a={.145} p={[0, 1.55, 0]} m={helmet ?? suit} /><Box a={[.19, .07, .05]} p={[0, 1.56, .12]} m="graphite" bevel={.02} />
  </group>
}
/** 一般機台：外殼、面板、螢幕、警示燈塔 */
export function Tool({ a, p, r = 0, m = 'white', accent = 'teal', tower = true }: { a: V3; p: V3; r?: number; m?: MatName; accent?: MatName; tower?: boolean }) {
  const [w, h, d] = a
  return <group position={p} rotation={[0, r, 0]}>
    <Box a={[w, h, d]} p={[0, h / 2 + .06, 0]} m={m} bevel={.05} /><Box a={[w * .96, .12, d * .96]} p={[0, .06, 0]} m="graphite" />
    <Box a={[w * .9, .05, .02]} p={[0, h * .3, d / 2 + .005]} m={accent} /><Box a={[w * .28, h * .2, .03]} p={[w * .26, h * .66, d / 2 + .01]} m="graphite" />
    <Box a={[w * .23, h * .14, .02]} p={[w * .26, h * .67, d / 2 + .03]} m="cyan" shadow={false} />
    <Many a={[.02, h * .5, .02]} at={[[-w * .2, h * .6, d / 2 + .005], [-w * .42, h * .6, d / 2 + .005]]} m="grey" />
    {tower && <><Cyl a={[.02, .02, .3]} p={[-w * .42, h + .2, d * .35]} m="darksteel" seg={8} /><Cyl a={[.04, .04, .08]} p={[-w * .42, h + .38, d * .35]} m="lime" seg={10} /></>}
  </group>
}
/** 地板：厚板加格線 */
export function Slab({ a, p, m = 'floor', grid = 0 }: { a: V3; p: V3; m?: MatName; grid?: number }) {
  const lines = useMemo(() => {
    const out: V3[] = [], o2: V3[] = []
    if (grid) { for (let x = -a[0] / 2 + grid; x < a[0] / 2 - .01; x += grid) out.push([x, 0, 0]); for (let z = -a[2] / 2 + grid; z < a[2] / 2 - .01; z += grid) o2.push([0, 0, z]) }
    return [out, o2] as const
  }, [grid, a.join()])
  return <group position={p}><Box a={a} m={m} />
    {grid > 0 && <group position={[0, a[1] / 2 + .003, 0]}><Many a={[.02, .006, a[2]]} at={lines[0]} m="slab" /><Many a={[a[0], .006, .02]} at={lines[1]} m="slab" /></group>}
  </group>
}
