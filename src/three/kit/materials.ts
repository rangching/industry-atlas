import * as THREE from 'three'
import { capPatch, disposeTextures, finishTex, type Finish, type Section } from './studio'
/** 全站共用材質：[顏色, 金屬度, 粗糙度, 加工紋理, 清漆]。cut＝剖面紅（實體剖視教具的慣例：切開的面漆成紅色） */
type Def = [string, number, number, Finish?, number?]
const DEF = {
  steel: ['#c3c6c8', 1, .42, 'brushed'], darksteel: ['#7f868a', 1, .5, 'cast'], chrome: ['#e6e9ea', 1, .09], alu: ['#e6e8e8', .9, .58, 'cast'], turned: ['#d3d5d6', 1, .36, 'turned'],
  white: ['#eef0ec', 0, .42, 'smudge', .5], shell: ['#dfe3df', 0, .5, 'smudge', .35], grey: ['#9ba4a5', 0, .55, 'cast'], graphite: ['#2b3336', 0, .5, 'cast', .2], anod: ['#3b4246', .85, .42, 'cast'],
  enamel: ['#7fa995', 0, .36, 'smudge', .7], enamelDark: ['#3f6a5a', 0, .4, 'smudge', .6],
  floor: ['#d9dcd8', 0, .7, 'cast'], slab: ['#a4aba9', 0, .9, 'cast'], ink: ['#123038', .2, .6],
  cut: ['#c5301b', 0, .6], copper: ['#e9a283', 1, .34, 'brushed'], gold: ['#f2c35f', .85, .36, 'brushed'], brass: ['#dfc277', 1, .34, 'turned'],
  zerodur: ['#d9a55c', 0, .14, undefined, 1], magnetN: ['#b9bcbb', 1, .3, 'brushed'], magnetS: ['#8d8577', 1, .38, 'brushed'],
  teal: ['#2d8f8b', .15, .45], blue: ['#2c6ea6', 0, .4, undefined, .4], green: ['#3f8a5f', 0, .5], yellow: ['#efb91f', 0, .45, undefined, .4], orange: ['#e0762a', 0, .45, undefined, .4],
  rubber: ['#1d2224', 0, .85, 'cast'], pcb: ['#1f5a45', .15, .5], skin: ['#eef2f1', 0, .75], wood: ['#a98a64', 0, .85], grass: ['#8aa77f', 0, 1], concrete: ['#c2c6c2', 0, .92, 'cast'], water: ['#4d93a8', .1, .15],
} as const satisfies Record<string, Def>
const GLOW = { euv: '#8f6bff', laser: '#ff8a1f', amber: '#ffb42e', cyan: '#39d0d8', lime: '#8ddf5a', warm: '#fff1cf', red: '#ff3b30' } as const
const GLASS = { glass: ['#cfe6ea', .26], amberglass: ['#f2b13c', .34], lens: ['#a9d4ee', .5], fluid: ['#57b6cf', .5] } as const
export type MatName = keyof typeof DEF | keyof typeof GLOW | keyof typeof GLASS
export type PartState = 'normal' | 'hover' | 'on' | 'dim'
const cache = new Map<string, THREE.Material>()
/** sec 有值時，材質會依該零件的剖面切開；key 為剖面代號 */
export function mat(name: MatName, state: PartState = 'normal', sec?: { key: string; s: Section } | null): THREE.Material {
  const key = name + state + (sec ? '#' + sec.key : '')
  const hit = cache.get(key); if (hit) return hit
  let m: THREE.MeshPhysicalMaterial
  if (name in DEF) {
    const [color, metalness, roughness, fin, coat] = DEF[name as keyof typeof DEF] as Def
    m = new THREE.MeshPhysicalMaterial({ color, metalness, roughness: fin ? Math.min(1, roughness * 1.35) : roughness, clearcoat: coat ?? 0, clearcoatRoughness: .22 })
    if (fin) m.roughnessMap = finishTex(fin)
  } else if (name in GLOW) { const c = GLOW[name as keyof typeof GLOW]; m = new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.5, roughness: .5 }) }
  else { const [c, o] = GLASS[name as keyof typeof GLASS]; m = new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: .05, metalness: 0, specularIntensity: 1, depthWrite: false, side: THREE.DoubleSide }) }
  if (state === 'hover' && !(name in GLOW)) { m.emissive.set('#ff8a5c'); m.emissiveIntensity = .14 }
  if (state === 'dim') { m.transparent = true; m.opacity = Math.min(m.opacity, 1) * .13; m.depthWrite = false; m.emissiveIntensity *= .3 }
  if (sec) { if (state === 'dim') { m.clippingPlanes = sec.s.planes; m.clipIntersection = true } else capPatch(m, sec.s) }
  cache.set(key, m)
  return m
}
/** 剖面元件卸載時，釋放它專用的材質 */
export function dropSection(key: string) { for (const [k, m] of cache) if (k.endsWith('#' + key)) { m.dispose(); cache.delete(k) } }
/** 離開館別時釋放 GPU 資源 */
export function disposeMaterials() { cache.forEach(m => m.dispose()); cache.clear(); disposeTextures() }
