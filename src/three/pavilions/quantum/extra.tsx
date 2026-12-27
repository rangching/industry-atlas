/* 第 4 批共用的小元件：跟著拆解位移、只在收合時顯示、螺旋管、流向珠 */
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ctx, Mesh, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { useStage } from '../../../store'

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** 拆解時跟著移動的內容（零件內的次零件，或不可點的背景） */
export function Slide({ by, children }: { by: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  useFrame((_, dt) => { const t = useStage.getState().explode; k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt); g.current!.position.set(by[0] * k.current, by[1] * k.current, by[2] * k.current) })
  return <group ref={g}>{children}</group>
}
/** 連接兩個零件的管線：拆解後兩端分開，所以只在收合時顯示 */
export const Joined = ({ children }: { children: ReactNode }) => useStage(s => s.explode < .05) ? <group raycast={() => null}>{children}</group> : null
class Coil extends THREE.Curve<THREE.Vector3> {
  constructor(private r: number, private h: number, private n: number) { super() }
  getPoint(t: number, o = new THREE.Vector3()) { const a = t * this.n * Math.PI * 2; return o.set(Math.cos(a) * this.r, (t - .5) * this.h, Math.sin(a) * this.r) }
}
export function Helix({ r, h, n, d, p, m = 'steel' }: { r: number; h: number; n: number; d: number; p?: V3; m?: MatName }) {
  return <Mesh g={geo(`H${r}/${h}/${n}/${d}`, () => new THREE.TubeGeometry(new Coil(r, h, n), n * 28, d, 8))} p={p} m={m} />
}
/** 附屬設備：不是獨立零件，但跟著所屬零件高亮，選其他零件時一起淡出 */
export function Aux({ id, children }: { id: string; children: ReactNode }) {
  const state = useStage(s => s.part === id || s.lit.includes(id) ? 'on' : s.part != null || s.lit.length ? 'dim' : 'normal') as 'on' | 'dim' | 'normal'
  return <Ctx.Provider value={state}><group onClick={e => { if (e.delta < 6) { e.stopPropagation(); useStage.getState().select(id) } }}>{children}</group></Ctx.Provider>
}
/** 流向珠：沿折線 pts 依序移動，一條路徑只用一次繪製 */
export function Flow({ pts, n, r, m, speed = .45 }: { pts: V3[]; n: number; r: number; m: MatName; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), k = useRef(0), o = useMemo(() => new THREE.Object3D(), [])
  const path = useMemo(() => { const c = new THREE.CurvePath<THREE.Vector3>(); pts.slice(1).forEach((q, i) => c.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...q)))); return c }, [pts])
  useFrame((_, dt) => {
    if (!reduced) k.current = (k.current + dt * speed / path.getLength()) % 1
    for (let i = 0; i < n; i++) { path.getPoint((i / n + k.current) % 1, o.position); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), undefined, n]} material={useMat(m)} frustumCulled={false} />
}
