/* 本館自用小元件：合併網格、拆解位移、背景淡出、殼件與關節鼓 */
import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { Ctx, Mesh, reduced, useMat, type MatName, type V3 } from '../../kit'
import { useStage } from '../../../store'
import { cyl, merged, range, TAU, type Item } from './geom'

export function Merge({ k, items, m = 'steel', p, r, s, shadow = true }: { k: string; items: () => Item[]; m?: MatName; p?: V3; r?: V3; s?: number | V3; shadow?: boolean }) {
  return <Mesh g={merged(k, items)} m={m} p={p} r={r} s={s} shadow={shadow} />
}
/** 小零件不投影子：陰影看不出差別，繪製次數少很多。min 為外接球半徑門檻 */
export function Lean({ min, children }: { min: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useLayoutEffect(() => { g.current!.traverse(o => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh) return
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
    if ((m.geometry.boundingSphere?.radius ?? 1) < min) m.castShadow = false
  }) }, [min])
  return <group ref={g}>{children}</group>
}
/** 拆解時沿 by 位移（模型內部分層、跟著某零件一起移開的手臂） */
export function Shift({ by, children }: { by: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  useFrame((_, dt) => {
    const t = useStage.getState().explode
    k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt)
    g.current!.position.set(by[0] * k.current, by[1] * k.current, by[2] * k.current)
  })
  return <group ref={g}>{children}</group>
}
/** 不屬於任何零件的機身：選到某個零件時跟著淡出，內部零件才看得清楚 */
export function Back({ children }: { children: ReactNode }) {
  const dim = useStage(s => s.part != null || s.lit.length > 0), outer = useContext(Ctx)
  return <Ctx.Provider value={dim ? 'dim' : outer}>{children}</Ctx.Provider>
}
/** 殼件的封閉輪廓：stations 為 [高, 外徑]，壁厚 th */
export const shellPts = (st: [number, number][], th: number): [number, number][] =>
  [...st.map(([y, r]) => [r, y] as [number, number]), ...[...st].reverse().map(([y, r]) => [r - th, y] as [number, number])]
/** 兩點間的方向與長度 */
export const span = (a: V3, b: V3) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return { d, L: Math.hypot(...d) } }

/** 中空環的封閉幾何（四個面各自旋轉，稜線保持銳利） */
const ringGeo = (ro: number, ri: number, h: number) => {
  const c = [[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2], [ri, -h / 2]].map(q => new THREE.Vector2(q[0], q[1]))
  return mergeGeometries(c.slice(1).map((q, i) => new THREE.LatheGeometry([c[i], q], 36)))
}
/** 關節鼓：鼓身、兩端淺綠端蓋、螺栓圈、中心蓋（同色合併，減少繪製次數） */
export function Drum({ p, axis = 'x', r, w, cap = 'enamel' }: { p: V3; axis?: 'x' | 'y' | 'z'; r: number; w: number; cap?: MatName }) {
  const rot: V3 = axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0], k = `dr${r}/${w}`
  const ends = (f: (s: number) => Item[]) => [1, -1].flatMap(f)
  return <group position={p} rotation={rot}>
    <Merge k={k + 'w'} items={() => [[cyl(r, w * .82, 36)]]} m="white" />
    <Merge k={k + 'd'} items={() => [[ringGeo(r * 1.02, r * .94, w * .07)], ...ends(s => [[cyl(r * .2, w * .08, 16), [0, s * w * .52, 0]]])]} m="darksteel" />
    <Merge k={k + 'a'} items={() => ends(s => [[cyl(r * .9, w * .1, 32), [0, s * w * .45, 0]], ...range(8).map(i => { const a = i / 8 * TAU; return [cyl(r * .065, r * .06, 6), [r * .74 * Math.cos(a), s * (w * .5 + r * .025), r * .74 * Math.sin(a)]] as Item })])} m="alu" />
    <Merge k={k + 'e'} items={() => ends(s => [[ringGeo(r * .6, r * .3, w * .06), [0, s * w * .52, 0]]])} m={cap} shadow={false} />
  </group>
}
/** 馬達定子線圈與轉子磁鐵（沿 z 軸） */
export const coils = (n: number, R: number, w: number, t: number, len: number): Item[] =>
  range(n).map(i => { const a = i / n * TAU; return [new THREE.BoxGeometry(t, w, len), [R * Math.cos(a), R * Math.sin(a), 0], [0, 0, a]] as Item })
/** 大量球體（滾珠），位置每格更新 */
export function Balls({ n, r, m = 'chrome', at }: { n: number; r: number; m?: MatName; at: (i: number, t: number, out: THREE.Vector3) => void }) {
  const ref = useRef<THREE.InstancedMesh>(null), o = useRef(new THREE.Object3D()), mat = useMat(m)
  const place = (t: number) => {
    for (let i = 0; i < n; i++) { at(i, t, o.current.position); o.current.updateMatrix(); ref.current!.setMatrixAt(i, o.current.matrix) }
    ref.current!.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => { place(0); ref.current!.computeBoundingSphere() }, [])
  useFrame(({ clock }) => { if (!reduced) place(clock.elapsedTime) })
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} material={mat} frustumCulled={false}><sphereGeometry args={[r, 14, 10]} /></instancedMesh>
}
