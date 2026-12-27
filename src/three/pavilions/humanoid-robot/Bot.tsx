/* 園區用的簡化人形機器人（約 1.75 m）。一台只用少量合併網格；stage 表示組裝進度：0 骨架、1 裝上雙腿、2 裝上軀幹與手臂、3 完整 */
import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { reduced, type V3 } from '../../kit'
import { Merge } from './bits'
import { box, chain, cyl, rbox, type Item } from './geom'

const cap = (r: number, L: number) => new THREE.CapsuleGeometry(r, Math.max(.01, L - r * 2), 4, 10)
const X: V3 = [0, 0, Math.PI / 2]
type Pose = [shoulder: number, elbow: number] // 手臂：肩前擺、肘彎曲（弧度）

function Thigh() { return <group><Merge k="bt-thigh" items={() => [[cap(.078, .4), [0, -.22, 0]]]} m="white" /><Merge k="bt-hipj" items={() => [[cyl(.072, .17), [0, 0, 0], X], [cyl(.062, .18), [0, -.43, 0], X]]} m="darksteel" /></group> }
function Shin() {
  return <group><Merge k="bt-shin" items={() => [[cap(.064, .39), [0, -.21, 0]], [rbox(.13, .07, .25, .03), [0, -.455, .045]]]} m="white" />
    <Merge k="bt-ankle" items={() => [[cyl(.045, .15), [0, -.42, 0], X], [box(.14, .025, .27), [0, -.496, .045]]]} m="graphite" /></group>
}
export function Leg({ x, hip, knee }: { x: number; hip?: (g: THREE.Group | null) => void; knee?: (g: THREE.Group | null) => void }) {
  return <group position={[x, .935, 0]} ref={hip}><Thigh /><group position={[0, -.43, 0]} ref={knee}><Shin /></group></group>
}
export function Arm({ s, pose = [.08, .2], shoulder, elbow }: { s: number; pose?: Pose; shoulder?: (g: THREE.Group | null) => void; elbow?: (g: THREE.Group | null) => void }) {
  return <group position={[s * .3, 1.42, 0]} rotation={[-pose[0], 0, s * .05]} ref={shoulder}>
    <Merge k="bt-sh" items={() => [[cyl(.065, .13), [0, 0, 0], X], [cyl(.042, .09), [0, -.3, 0], X]]} m="darksteel" /><Merge k="bt-upper" items={() => [[cap(.052, .26), [0, -.155, 0]]]} m="white" />
    <group position={[0, -.3, 0]} rotation={[-pose[1], 0, 0]} ref={elbow}><Merge k="bt-fore" items={() => [[cap(.044, .25), [0, -.14, 0]]]} m="white" /><Merge k="bt-hand" items={() => [[rbox(.07, .11, .045, .018), [0, -.32, 0]], [cyl(.035, .03), [0, -.26, 0]]]} m="graphite" /></group>
  </group>
}
function Trunk({ stage }: { stage: number }) {
  return <group>
    <Merge k="bt-pelvis" items={() => [[rbox(.34, .15, .2, .05), [0, .98, 0]]]} m="white" />
    <Merge k="bt-spine" items={() => [[cyl(.04, .46), [0, 1.24, -.03]], [box(.5, .035, .05), [0, 1.42, -.03]], [cyl(.085, .08), [0, 1.085, 0]]]} m="darksteel" />
    {stage < 2 && <Merge k="bt-board" items={() => [[box(.24, .2, .02), [0, 1.27, .03]]]} m="pcb" />}
    {stage >= 2 && <><Merge k="bt-chest" items={() => [[rbox(.44, .36, .27, .1), [0, 1.33, 0]], [rbox(.22, .1, .19, .04), [0, 1.14, 0]]]} m="white" />
      <Merge k="bt-stripe" items={() => [[box(.3, .025, .012), [0, 1.42, .137]], [box(.11, .11, .012), [0, 1.3, .137]]]} m="enamel" /></>}
    {stage >= 3 && <><Merge k="bt-head" items={() => [[new THREE.SphereGeometry(.125, 20, 14), [0, 1.66, 0]]]} m="white" />
      <Merge k="bt-face" items={() => [[rbox(.17, .07, .07, .03), [0, 1.67, .09]], [cyl(.045, .08), [0, 1.52, 0]]]} m="graphite" /></>}
  </group>
}
type Mats = 'white' | 'darksteel' | 'graphite' | 'enamel' | 'pcb'
/** 依組裝進度與姿勢產生整台機器人的幾何（依材質分組） */
function botGeo(stage: number, arms: [Pose, Pose], bend: number) {
  const out: Record<Mats, THREE.BufferGeometry[]> = { white: [], darksteel: [], graphite: [], enamel: [], pcb: [] }
  const root = new THREE.Matrix4(), up = chain(root, [0, -bend * .06, 0])
  const add = (k: Mats, g: THREE.BufferGeometry, m: THREE.Matrix4, p: V3) => out[k].push(g.applyMatrix4(chain(m, p)))
  const drum = (r: number, L: number) => cyl(r, L).rotateZ(Math.PI / 2)
  add('white', rbox(.34, .15, .2, .05), up, [0, .98, 0])
  add('darksteel', cyl(.04, .46), up, [0, 1.24, -.03]); add('darksteel', box(.5, .035, .05), up, [0, 1.42, -.03]); add('darksteel', cyl(.085, .08), up, [0, 1.085, 0])
  if (stage < 2) add('pcb', box(.24, .2, .02), up, [0, 1.27, .03])
  else { add('white', rbox(.44, .36, .27, .1), up, [0, 1.33, 0]); add('white', rbox(.22, .1, .19, .04), up, [0, 1.14, 0]); add('enamel', box(.3, .025, .012), up, [0, 1.42, .137]); add('enamel', box(.11, .11, .012), up, [0, 1.3, .137]) }
  if (stage >= 3) { add('white', new THREE.SphereGeometry(.125, 18, 12), up, [0, 1.66, 0]); add('graphite', rbox(.17, .07, .07, .03), up, [0, 1.67, .09]); add('graphite', cyl(.045, .08), up, [0, 1.52, 0]) }
  if (stage >= 2) [-1, 1].forEach((s, i) => {
    const a = chain(up, [s * .3, 1.42, 0], [-arms[i][0], 0, s * .05]), f = chain(a, [0, -.3, 0], [-arms[i][1], 0, 0])
    add('darksteel', drum(.065, .13), a, [0, 0, 0]); add('darksteel', drum(.042, .09), a, [0, -.3, 0]); add('white', cap(.052, .26), a, [0, -.155, 0])
    add('white', cap(.044, .25), f, [0, -.14, 0]); add('graphite', rbox(.07, .11, .045, .018), f, [0, -.32, 0]); add('graphite', cyl(.035, .03), f, [0, -.26, 0])
  })
  if (stage >= 1) [-.11, .11].forEach(x => {
    const h = chain(root, [x, .935, 0], [-bend * .35, 0, 0]), k = chain(h, [0, -.43, 0], [bend * .7, 0, 0])
    add('white', cap(.078, .4), h, [0, -.22, 0]); add('darksteel', drum(.072, .17), h, [0, 0, 0]); add('darksteel', drum(.062, .18), h, [0, -.43, 0])
    add('white', cap(.064, .39), k, [0, -.21, 0]); add('white', rbox(.13, .07, .25, .03), k, [0, -.455, .045]); add('graphite', drum(.045, .15), k, [0, -.42, 0]); add('graphite', box(.14, .025, .27), k, [0, -.496, .045])
  })
  return out
}
export function Bot({ p, r = 0, stage = 3, arms = [[.08, .2], [.08, .2]], bend = 0 }: { p: V3; r?: number; stage?: number; arms?: [Pose, Pose]; bend?: number }) {
  const key = `bot${stage}/${arms}/${bend}`
  return <group position={p} rotation={[0, r, 0]}>{(['white', 'darksteel', 'graphite', 'enamel', 'pcb'] as Mats[]).map(m => {
    const used = m === 'white' || m === 'darksteel' || (m === 'pcb' ? stage < 2 : m === 'enamel' ? stage >= 2 : stage >= 1)
    return used && <Merge key={m} k={key + m} items={() => botGeo(stage, arms, bend)[m].map(g => [g] as Item)} m={m} />
  })}</group>
}
/** 走路中的機器人：髖、膝、肩依步態週期擺動 */
export function Walker({ rate = 3.4 }: { rate?: number }) {
  const hips = useRef<THREE.Group[]>([]), knees = useRef<THREE.Group[]>([]), arms = useRef<THREE.Group[]>([])
  useFrame(({ clock }) => {
    const t = reduced ? .9 : clock.elapsedTime * rate
    for (let i = 0; i < 2; i++) {
      const a = t + i * Math.PI
      if (hips.current[i]) { hips.current[i].rotation.x = Math.sin(a) * .34; knees.current[i].rotation.x = Math.max(0, Math.cos(a)) * -.02 + Math.max(0, Math.sin(a + 2.2)) * .6 }
      if (arms.current[i]) arms.current[i].rotation.x = Math.sin(a + Math.PI) * .3 // 手臂與同側腿反向
    }
  })
  return <group><Trunk stage={3} />
    {[-1, 1].map((s, i) => <group key={s}><Leg x={s * .11} hip={g => { if (g) hips.current[i] = g }} knee={g => { if (g) knees.current[i] = g }} /><Arm s={s} shoulder={g => { if (g) arms.current[i] = g }} pose={[0, .35]} /></group>)}
  </group>
}
