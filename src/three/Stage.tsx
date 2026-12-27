import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import { Track } from './Overlay'
import type CC from 'camera-controls'
import { Post } from './Post'
import { studioEnv, untonemap } from './kit/studio'
import { useStage, usePrefs, useT } from '../store'
import { calm, disposeGeometries, registry, setStill, type V3 } from './kit'
import { disposeMaterials } from './kit/materials'
import type { PartInfo } from '../data/schema'

export type SceneDef = { Scene: ComponentType; pos: V3; target: V3; radius: number; ground?: number; aspect?: number }

export const WALL = { light: '#f0f3f2', dark: '#1a2a2f' }
/** 攝影棚：背景與網頁同色，地板往遠處融進背景，金屬靠柔光箱反射出輪廓 */
export function Studio({ radius, ground, intensity = 1 }: { radius: number; ground?: number; intensity?: number }) {
  const { gl, scene } = useThree(), dark = usePrefs(s => s.theme) === 'dark', r = radius
  const bg = useMemo(() => untonemap(dark ? WALL.dark : WALL.light), [dark])
  useEffect(() => {
    const rt = studioEnv(gl, dark); scene.environment = rt.texture; scene.environmentIntensity = (dark ? .62 : .78) * intensity; scene.background = bg
    return () => { scene.environment = null; scene.background = null; rt.dispose() }
  }, [gl, scene, dark, bg, intensity])
  const floor = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: dark ? '#24363c' : '#eceeee', roughness: .95, envMapIntensity: .3 })
    m.onBeforeCompile = sh => {
      sh.uniforms.uBg = { value: bg }; sh.uniforms.uFar = { value: r }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW;').replace('#include <project_vertex>', '#include <project_vertex>\nvFW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBg; uniform float uFar; varying vec3 vFW;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uBg, smoothstep(uFar * .7, uFar * 2.2, length(vFW.xz)));\n#include <tonemapping_fragment>')
    }
    return m
  }, [dark, bg, r])
  useEffect(() => () => floor.dispose(), [floor])
  return <>
    <hemisphereLight args={['#ffffff', dark ? '#16262b' : '#d6d6cd', dark ? .25 : .35]} />
    <directionalLight position={[-r * .5, r * 1.35, r * 1.05]} color="#fffaf4" intensity={dark ? 1.7 : 2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.03} shadow-radius={3}
      shadow-camera-left={-r} shadow-camera-right={r} shadow-camera-top={r} shadow-camera-bottom={-r} shadow-camera-near={.1} shadow-camera-far={r * 4} />
    <directionalLight position={[r, r * .7, -r * 1.2]} color="#dbe8ff" intensity={dark ? 1.1 : .8} />
    {ground != null && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ground, 0]} receiveShadow material={floor} raycast={() => null}><circleGeometry args={[r * 5, 64]} /></mesh>}
  </>
}
const spread = (e: number) => 1 + e * .28
const tmp = new THREE.Box3(), sph = new THREE.Sphere(), v = new THREE.Vector3()
function Rig({ def }: { def: SceneDef }) {
  const ref = useRef<CC>(null), size = useThree(s => s.size), camera = useThree(s => s.camera)
  const part = useStage(s => s.part), explode = useStage(s => s.explode)
  const low = size.height < 480 // 手機的矮畫面：上方檢視按鈕佔的比例變大，拉遠一點並往下移，頂端才不會被蓋住
  const fit = Math.min(2, Math.max(low ? 1.12 : 1, (def.aspect ?? 1.65) / (size.width / size.height))) // aspect：預設鏡位剛好放得下的長寬比
  const home = (anim: boolean) => {
    const t = new THREE.Vector3(...def.target), q = new THREE.Vector3(...def.pos).sub(t).multiplyScalar(fit * spread(useStage.getState().explode)).add(t)
    if (low) { const up = 26 / size.height * 2 * q.distanceTo(t) * Math.tan((camera as THREE.PerspectiveCamera).fov * Math.PI / 360); q.y += up; t.y += up }
    ref.current?.setLookAt(q.x, q.y, q.z, t.x, t.y, t.z, anim && !calm)
  }
  const last = useRef(0)
  useEffect(() => { home(false) }, [def])
  useEffect(() => { if (!part) home(true) }, [part, fit])
  useEffect(() => { // 拆解時只拉遠，不重設使用者轉好的角度
    const c = ref.current; if (c && !part) c.dollyTo(c.distance * spread(explode) / spread(last.current), !calm); last.current = explode
  }, [explode])
  useEffect(() => {
    if (!part) return
    const timer = setTimeout(() => {
      const r = registry.get(part); if (!r) return
      tmp.setFromObject(r.obj).getBoundingSphere(sph)
      const d = (r.dist ?? Math.max(sph.radius * 2.5, 1.6)) * Math.min(fit, 1.45), dir = v.set(...r.dir).normalize()
      const c = sph.center
      ref.current?.setLookAt(c.x + dir.x * d, c.y + dir.y * d, c.z + dir.z * d, c.x, c.y, c.z, !calm)
    }, explode > 0 ? 500 : 30)
    return () => clearTimeout(timer)
  }, [part, explode, fit])
  useEffect(() => {
    const f = (e: Event) => { const c = ref.current; if (!c) return; const k = (e as CustomEvent<string>).detail
      if (k === 'home') home(true); if (k === 'in') c.dolly(c.distance * .22, true); if (k === 'out') c.dolly(-c.distance * .28, true)
      if (k === 'left') c.rotate(-.35, 0, true); if (k === 'right') c.rotate(.35, 0, true); if (k === 'up') c.rotate(0, -.2, true); if (k === 'down') c.rotate(0, .2, true) }
    window.addEventListener('stage-cam', f); return () => window.removeEventListener('stage-cam', f)
  })
  useFrame(({ camera }) => { // 近裁切面跟著距離走，深度精度夠，接觸陰影才不會出現條紋
    const c = ref.current; if (!c) return; const n = Math.max(def.radius * .008, (c.distance - def.radius * 1.5) * .6, c.distance * .04)
    if (Math.abs(camera.near / n - 1) > .15) { camera.near = n; camera.updateProjectionMatrix() }
  })
  return <CameraControls ref={ref} makeDefault minDistance={def.radius * .06} maxDistance={def.radius * 5} maxPolarAngle={Math.PI * .495} smoothTime={.35} />
}
/** 零件標號：編號對應右側零件清單，滑過或選取時顯示名稱 */
function Pin({ info, n }: { info: PartInfo; n: number }) {
  const { b } = useT()
  const stop = useStage(s => s.tour != null && s.part === info.id ? s.tour + 1 : 0) // 導覽中顯示站號，和右側「第幾站」一致
  const active = useStage(s => s.part === info.id || s.hover === info.id || s.lit.includes(info.id)), other = useStage(s => s.part != null && s.part !== info.id)
  return <button type="button" className="pin" data-k={info.id} data-on={active || undefined} data-off={(other && !active) || undefined} aria-label={b(info.name)} tabIndex={-1}
    onClick={() => useStage.getState().select(info.id)}
    onPointerEnter={() => useStage.setState({ hover: info.id })} onPointerLeave={() => useStage.setState({ hover: null })}>
    <i>{stop || n}</i>{active && <span>{b(info.name)}</span>}</button>
}
const pinAt = (k: string, out: THREE.Vector3) => { const r = registry.get(k); if (!r) return false; out.copy(r.anchor).applyMatrix4(r.obj.matrixWorld); return true }
function Ready() {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 3) (window as never as Record<string, unknown>).__stageReady = true })
  useEffect(() => () => { (window as never as Record<string, unknown>).__stageReady = false }, [])
  return null
}
export default function Stage({ def, parts }: { def: SceneDef; parts: PartInfo[] }) {
  const still = usePrefs(s => s.still); useEffect(() => setStill(still), [still])
  const [awake, setAwake] = useState(true), box = useRef<HTMLDivElement>(null), pins = useRef<HTMLDivElement>(null)
  useEffect(() => { // 捲出畫面或分頁隱藏時停止算圖
    const io = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { threshold: .02 }); io.observe(box.current!)
    return () => io.disconnect()
  }, [])
  useEffect(() => () => { setTimeout(() => { if (!document.querySelector('canvas')) { disposeGeometries(); disposeMaterials() } }, 300) }, [])
  const cam = useMemo(() => ({ fov: 32, near: def.radius * .01, far: def.radius * 12, position: def.pos }), [def])
  return <div className="canvas" ref={box}>
    <Canvas shadows dpr={[1, 1.75]} camera={cam} frameloop={awake ? 'always' : 'never'} gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, localClippingEnabled: true } as never}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; gl.toneMapping = THREE.NeutralToneMapping }}
      onPointerMissed={e => { if (e.type === 'click') useStage.getState().select(null) }}>
      <Studio radius={def.radius} ground={def.ground} /><Post radius={def.radius} />
      <Suspense fallback={null}><def.Scene /><Track overlay={pins} where={pinAt} /><Ready /></Suspense>
      <Rig def={def} />
    </Canvas>
    <div className="pins" ref={pins}>{parts.map((p, i) => <Pin key={p.id} info={p} n={i + 1} />)}</div>
  </div>
}
export const webglOK = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')) } catch { return false } }
