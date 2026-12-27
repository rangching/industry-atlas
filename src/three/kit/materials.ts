import * as THREE from 'three'
/** 全站共用材質。cut＝剖面紅（實體剖視教具的慣例：切開的面漆成紅色） */
const DEF = {
  steel: ['#b4bec1', .85, .32], darksteel: ['#4c5a60', .8, .42], chrome: ['#dfe6e8', 1, .12], alu: ['#cdd4d5', .7, .45],
  white: ['#e2e7e6', .05, .55], shell: ['#d5dcdc', .15, .5], grey: ['#87949a', .2, .6], graphite: ['#27343a', .35, .55],
  floor: ['#c3cccd', .05, .8], slab: ['#8d999c', .05, .9], ink: ['#123038', .2, .6],
  cut: ['#b71f0d', 0, .75], copper: ['#c57a4a', .9, .32], gold: ['#d2a94e', .95, .28], brass: ['#b89a55', .9, .35],
  teal: ['#2d8f8b', .15, .5], blue: ['#2f6f9f', .15, .5], green: ['#3f8a5f', .1, .6], yellow: ['#e5b52f', .1, .55], orange: ['#de7a2c', .1, .55],
  rubber: ['#1b2225', 0, .9], pcb: ['#1f5a45', .15, .6], skin: ['#e9efef', 0, .75], wood: ['#a98a64', 0, .85], grass: ['#7f9a78', 0, 1], concrete: ['#a9b1b0', 0, .95], water: ['#4d93a8', .1, .15],
} as const
const GLOW = { euv: '#9a7bff', laser: '#ff4b2b', amber: '#ffb42e', cyan: '#39d0d8', lime: '#8ddf5a', warm: '#fff1cf', red: '#ff3b30' } as const
const GLASS = { glass: ['#bcdfe4', .28], amberglass: ['#f0b940', .22], lens: ['#a9d4ee', .5], fluid: ['#57b6cf', .5] } as const
export type MatName = keyof typeof DEF | keyof typeof GLOW | keyof typeof GLASS
export type PartState = 'normal' | 'hover' | 'on' | 'dim'
const cache = new Map<string, THREE.Material>()
export function mat(name: MatName, state: PartState = 'normal'): THREE.Material {
  const key = name + state
  const hit = cache.get(key); if (hit) return hit
  let m: THREE.MeshStandardMaterial
  if (name in DEF) { const [c, metal, rough] = DEF[name as keyof typeof DEF]; m = new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough }) }
  else if (name in GLOW) { const c = GLOW[name as keyof typeof GLOW]; m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: .5, toneMapped: false }) }
  else { const [c, o] = GLASS[name as keyof typeof GLASS]; m = new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .08, metalness: .1, depthWrite: false, side: THREE.DoubleSide }) }
  if (state === 'hover' && !(name in GLOW)) { m.emissive.set('#ff8a5c'); m.emissiveIntensity = .22 }
  if (state === 'on' && !(name in GLOW)) { m.emissive.set('#ff6a3d'); m.emissiveIntensity = .035 }
  if (state === 'dim') { m.transparent = true; m.opacity = Math.min(m.opacity, 1) * .16; m.depthWrite = false; m.emissiveIntensity *= .3 }
  cache.set(key, m)
  return m
}
/** 離開館別時釋放 GPU 資源 */
export function disposeMaterials() { cache.forEach(m => m.dispose()); cache.clear() }
