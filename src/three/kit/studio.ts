/* 攝影棚環境光、金屬加工紋理、剖面著色器。
   作法改寫自 machine skill 的 lab-kit（MIT License, Copyright (c) 2026 Air Supply Technologies Inc.） */
import * as THREE from 'three'

/* ---------- 加工紋理：同時當粗糙度與微凹凸 ---------- */
export type Finish = 'turned' | 'brushed' | 'cast' | 'smudge'
const TEX = new Map<string, THREE.Texture>()
const rng = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
export function finishTex(kind: Finish): THREE.Texture {
  const hit = TEX.get(kind); if (hit) return hit
  const S = 256, c = document.createElement('canvas'), R = rng(kind.length * 977 + 5); c.width = c.height = S
  const g = c.getContext('2d')!; g.fillStyle = kind === 'smudge' ? '#a0a0a0' : '#b4b4b4'; g.fillRect(0, 0, S, S)
  if (kind === 'turned') for (let y = 0; y < S; y++) { const v = 160 + R() * 60 + Math.sin(y * .9) * 12 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, S, 1) }
  if (kind === 'brushed') for (let i = 0; i < 1500; i++) { const v = 130 + R() * 110 | 0, x = R() * S, y = R() * S, w = 30 + R() * 160; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(x, y, w, 1); g.fillRect(x - S, y, w, 1) }
  if (kind === 'cast' || kind === 'smudge') {
    for (let i = 0; i < 170; i++) { const v = 130 + R() * 100 | 0, r = 5 + R() * 30, x = R() * S, y = R() * S, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.3)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    if (kind === 'cast') { const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const n = (R() - .5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n } g.putImageData(d, 0, 0) }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
  t.repeat.set(...({ turned: [1, 3], brushed: [1, 1], cast: [2, 2], smudge: [1, 1] } as Record<Finish, [number, number]>)[kind])
  TEX.set(kind, t); return t
}
/* 銘牌與面板文字：畫在貼圖上 */
export function plateTex(lines: string[], fg: string, bg: string, w: number, h: number): THREE.Texture {
  const key = [lines, fg, bg, w, h].join('|'), hit = TEX.get(key); if (hit) return hit
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(32, Math.round(512 * h / w)); const g = c.getContext('2d')!
  g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.fillStyle = fg; g.textBaseline = 'middle'
  const lh = c.height / lines.length
  lines.forEach((l, i) => { let s = lh * (i ? .46 : .6); g.font = `${i ? 600 : 800} ${s}px Archivo, sans-serif`; const m = g.measureText(l).width; if (m > 460) { s *= 460 / m; g.font = `${i ? 600 : 800} ${s}px Archivo, sans-serif` } g.fillText(l, 26, lh * (i + .54)) })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(key, t); return t
}
export function disposeTextures() { TEX.forEach(t => t.dispose()); TEX.clear() }

/* ---------- 剖面：移除 a、b 兩個方向都超過 at 的區域，切開的實體塗紅 ---------- */
export type Section = { planes: THREE.Plane[]; a: { value: THREE.Vector4 }; b: { value: THREE.Vector4 } }
export const newSection = (): Section => ({ planes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e5), new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e5)], a: { value: new THREE.Vector4(0, 0, -1, 1e5) }, b: { value: new THREE.Vector4(0, 0, -1, 1e5) } })
export function setPlane(s: Section, i: 0 | 1, dir: THREE.Vector3, at: THREE.Vector3) {
  const p = s.planes[i]; p.normal.copy(dir).negate(); p.constant = dir.dot(at); (i ? s.b : s.a).value.set(p.normal.x, p.normal.y, p.normal.z, p.constant)
}
const CAP = new THREE.Color(.56, .075, .04)
/** 封閉實體的背面只會從切口看見，所以把背面畫成切面：平面法線＋紅漆＋極淡斜線 */
export function capPatch(m: THREE.MeshPhysicalMaterial, s: Section) {
  m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide; m.clippingPlanes = s.planes; m.clipIntersection = true; m.clipShadows = true
  m.onBeforeCompile = sh => {
    sh.uniforms.uCutA = s.a; sh.uniforms.uCutB = s.b; sh.uniforms.uCap = { value: CAP }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 cw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ncw = instanceMatrix * cw;\n#endif\nvCutW = (modelMatrix * cw).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vCutW; uniform vec4 uCutA; uniform vec4 uCutB; uniform vec3 uCap;
void cutRay(vec4 P, vec3 ro, vec3 rd, inout float t1, inout int id, int k) { float dn = dot(P.xyz, rd); if (dn > 1e-6) { float th = -(dot(P.xyz, ro) + P.w) / dn; if (th < t1) { t1 = th; id = k; } } }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
bool isCap = false; vec3 capN = uCutA.xyz; vec3 capP = vCutW;
if (!gl_FrontFacing && uCutA.w < 1e4) { isCap = true; vec3 rd = normalize(vCutW - cameraPosition); float t1 = 1e9; int id = -1;
  cutRay(uCutA, cameraPosition, rd, t1, id, 0); cutRay(uCutB, cameraPosition, rd, t1, id, 1);
  if (id == 1) capN = uCutB.xyz; capP = cameraPosition + rd * min(t1, 1e4); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (isCap) { float h = abs(fract(dot(capP, vec3(5.0, 5.0, 5.0))) - 0.5); diffuseColor.rgb = uCap * (1.0 + 0.1 * smoothstep(0.42, 0.5, h)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (isCap) roughnessFactor = 0.6;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (isCap) metalnessFactor = 0.0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (isCap) { normal = normalize((viewMatrix * vec4(-capN, 0.0)).xyz); if (dot(normal, normalize(vViewPosition)) < 0.0) normal = -normal; }')
  }
  m.customProgramCacheKey = () => 'cap'
}

/* ---------- 攝影棚：頂部大柔光箱、側邊條燈、黑旗，讓金屬有輪廓 ---------- */
export function studioEnv(gl: THREE.WebGLRenderer, dark: boolean) {
  const s = new THREE.Scene(), own: { dispose(): void }[] = []
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { own.push(g, m); const o = new THREE.Mesh(g, m); s.add(o); return o }
  add(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: dark ? '#39474b' : '#a9adab', side: THREE.BackSide }))
  const f = add(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: dark ? '#2a3437' : '#d3d5d1' })); f.rotation.x = -Math.PI / 2; f.position.y = -2
  const box = (w: number, h: number, x: number, y: number, z: number, k: number, tint: [number, number, number] = [1, 1, 1]) => { const o = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0) }
  const k = dark ? .75 : 1
  box(14, 10, 0, 14, 2, 2.8 * k); box(4, 14, -12, 4, 8, 4.5 * k, [1, .96, .9]); box(2.2, 14, 13, 5, -6, 6 * k, [.88, .94, 1]); box(2.2, 14, -11, 5, -9, 3.5 * k); box(8, 3, 6, 1.5, 12, 1.5 * k)
  box(5, 16, 12, 4, 7, .12); box(4, 16, -13, 4, -2, .08); box(16, 3, 0, -1, -14, .1)
  const pm = new THREE.PMREMGenerator(gl), rt = pm.fromScene(s, .02); pm.dispose(); own.forEach(o => o.dispose())
  return rt
}
/** 找出經過 Neutral 色調映射後剛好等於指定 CSS 顏色的線性值，讓 3D 背景和網頁同色 */
export function untonemap(css: string): THREE.Color {
  const map = (c: number[]) => { const x = Math.min(...c), off = x < .08 ? x - 6.25 * x * x : .04, r = c.map(v => v - off), p = Math.max(...r); if (p < .76) return r; const np = 1 - .0576 / (p + .24 - .76), g = 1 - 1 / (.15 * (p - np) + 1); return r.map(v => v * (np / p) * (1 - g) + np * g) }
  const t = new THREE.Color(css).toArray() as number[]; let x = [...t]
  for (let i = 0; i < 80; i++) { const y = map(x); x = x.map((v, k) => Math.max(0, v + (t[k] - y[k]) * .8)) }
  return new THREE.Color(...(x as [number, number, number]))
}
