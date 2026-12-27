import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import { Track } from './Overlay'
import type CC from 'camera-controls'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useStage, usePrefs, useT } from '../store'
import { disposeGeometries, reduced, registry, type V3 } from './kit'
import { disposeMaterials } from './kit/materials'
import type { PartInfo } from '../data/schema'

export type SceneDef = { Scene: ComponentType; pos: V3; target: V3; radius: number }

function Env() {
  const { gl, scene } = useThree(), theme = usePrefs(s => s.theme)
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), rt = pm.fromScene(room, .04)
    scene.environment = rt.texture
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); room.dispose() }
  }, [gl, scene])
  useEffect(() => { scene.environmentIntensity = theme === 'dark' ? .38 : .5 }, [scene, theme])
  return null
}
function Lights({ radius }: { radius: number }) {
  const dark = usePrefs(s => s.theme) === 'dark', r = radius
  return <>
    <hemisphereLight args={[dark ? '#9fc3cc' : '#ffffff', dark ? '#0d2026' : '#93a2a4', dark ? .5 : .62]} />
    <directionalLight position={[r * .7, r * 1.5, r * .9]} intensity={dark ? 1.7 : 1.95} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.03}
      shadow-camera-left={-r} shadow-camera-right={r} shadow-camera-top={r} shadow-camera-bottom={-r} shadow-camera-near={.1} shadow-camera-far={r * 4} />
  </>
}
const spread = (e: number) => 1 + e * .28
const tmp = new THREE.Box3(), sph = new THREE.Sphere(), v = new THREE.Vector3()
function Rig({ def }: { def: SceneDef }) {
  const ref = useRef<CC>(null), size = useThree(s => s.size)
  const part = useStage(s => s.part), explode = useStage(s => s.explode)
  const fit = size.width / size.height < 1 ? 1.45 : size.width / size.height < 1.35 ? 1.15 : 1
  const home = (anim: boolean) => {
    const t = new THREE.Vector3(...def.target), q = new THREE.Vector3(...def.pos).sub(t).multiplyScalar(fit * spread(useStage.getState().explode)).add(t)
    ref.current?.setLookAt(q.x, q.y, q.z, t.x, t.y, t.z, anim && !reduced)
  }
  const last = useRef(0)
  useEffect(() => { home(false) }, [def])
  useEffect(() => { if (!part) home(true) }, [part, fit])
  useEffect(() => { // 拆解時只拉遠，不重設使用者轉好的角度
    const c = ref.current; if (c && !part) c.dollyTo(c.distance * spread(explode) / spread(last.current), !reduced); last.current = explode
  }, [explode])
  useEffect(() => {
    if (!part) return
    const timer = setTimeout(() => {
      const r = registry.get(part); if (!r) return
      tmp.setFromObject(r.obj).getBoundingSphere(sph)
      const d = (r.dist ?? Math.max(sph.radius * 2.5, 1.6)) * fit, dir = v.set(...r.dir).normalize()
      const c = sph.center
      ref.current?.setLookAt(c.x + dir.x * d, c.y + dir.y * d, c.z + dir.z * d, c.x, c.y, c.z, !reduced)
    }, explode > 0 ? 500 : 30)
    return () => clearTimeout(timer)
  }, [part, explode, fit])
  useEffect(() => {
    const f = (e: Event) => { const c = ref.current; if (!c) return; const k = (e as CustomEvent<string>).detail
      if (k === 'home') home(true); if (k === 'in') c.dolly(c.distance * .22, true); if (k === 'out') c.dolly(-c.distance * .28, true)
      if (k === 'left') c.rotate(-.35, 0, true); if (k === 'right') c.rotate(.35, 0, true); if (k === 'up') c.rotate(0, -.2, true); if (k === 'down') c.rotate(0, .2, true) }
    window.addEventListener('stage-cam', f); return () => window.removeEventListener('stage-cam', f)
  })
  return <CameraControls ref={ref} makeDefault minDistance={def.radius * .06} maxDistance={def.radius * 5} maxPolarAngle={Math.PI * .495} smoothTime={.35} />
}
/** 零件標號：編號對應右側零件清單，滑過或選取時顯示名稱 */
function Pin({ info, n }: { info: PartInfo; n: number }) {
  const { b } = useT()
  const active = useStage(s => s.part === info.id || s.hover === info.id || s.lit.includes(info.id)), other = useStage(s => s.part != null && s.part !== info.id)
  return <button type="button" className="pin" data-k={info.id} data-on={active || undefined} data-off={(other && !active) || undefined} aria-label={b(info.name)} tabIndex={-1}
    onClick={() => useStage.getState().select(info.id)}
    onPointerEnter={() => useStage.setState({ hover: info.id })} onPointerLeave={() => useStage.setState({ hover: null })}>
    <i>{n}</i>{active && <span>{b(info.name)}</span>}</button>
}
const pinAt = (k: string, out: THREE.Vector3) => { const r = registry.get(k); if (!r) return false; out.copy(r.anchor).applyMatrix4(r.obj.matrixWorld); return true }
function Ready() {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 3) (window as never as Record<string, unknown>).__stageReady = true })
  useEffect(() => () => { (window as never as Record<string, unknown>).__stageReady = false }, [])
  return null
}
export default function Stage({ def, parts }: { def: SceneDef; parts: PartInfo[] }) {
  const [awake, setAwake] = useState(true), box = useRef<HTMLDivElement>(null), pins = useRef<HTMLDivElement>(null)
  useEffect(() => { // 捲出畫面或分頁隱藏時停止算圖
    const io = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { threshold: .02 }); io.observe(box.current!)
    return () => io.disconnect()
  }, [])
  useEffect(() => () => { setTimeout(() => { if (!document.querySelector('canvas')) { disposeGeometries(); disposeMaterials() } }, 300) }, [])
  const cam = useMemo(() => ({ fov: 32, near: def.radius * .01, far: def.radius * 12, position: def.pos }), [def])
  return <div className="canvas" ref={box}>
    <Canvas shadows dpr={[1, 1.75]} camera={cam} frameloop={awake ? 'always' : 'never'} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={e => { if (e.type === 'click') useStage.getState().select(null) }}>
      <Env /><Lights radius={def.radius} />
      <Suspense fallback={null}><def.Scene /><Track overlay={pins} where={pinAt} /><Ready /></Suspense>
      <Rig def={def} />
    </Canvas>
    <div className="pins" ref={pins}>{parts.map((p, i) => <Pin key={p.id} info={p} n={i + 1} />)}</div>
  </div>
}
export const webglOK = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')) } catch { return false } }
