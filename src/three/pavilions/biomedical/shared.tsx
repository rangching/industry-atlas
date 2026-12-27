/* 本館專用元件：螢幕貼圖、放射狀凸點、弧形板、氣泡與細胞群、量杯狀液體 */
import { useContext, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { Ctx, Mesh, geo, reduced, useMat, type MatName, type V3 } from '../../kit'
import { usePrefs } from '../../../store'

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
type P2 = [number, number]
type Base = { p?: V3; r?: V3; s?: number | V3; m?: MatName; shadow?: boolean }
/** 圓筒外壁的凸點（夾套點焊）。keep(角度, 高) 回傳 false 就不放 */
export function Dimples({ R, y0, y1, rows, n, size = .03, keep, id, ...o }: Base & { R: number; y0: number; y1: number; rows: number; n: number; size?: number; id: string; keep?: (a: number, y: number) => boolean }) {
  return <Mesh g={geo('dim' + id, () => mergeGeometries(range(rows).flatMap(j => range(n).flatMap(i => {
    const a = (i + (j % 2) / 2) / n * Math.PI * 2, y = y0 + (y1 - y0) * j / (rows - 1); if (keep && !keep(a, y)) return []
    return [new THREE.CylinderGeometry(size * .7, size, .014, 10).rotateX(Math.PI / 2).translate(0, 0, R).rotateY(Math.PI / 2 - a).translate(0, y, 0)]
  }))))} {...o} />
}
/** 環形扇區的厚板（封閉實體）：弧形門、弧形窗框。角度以 +x 為 0、往 +z 為正 */
export function Arc({ ri, ro, h, from, to, ...o }: Base & { ri: number; ro: number; h: number; from: number; to: number }) {
  return <Mesh g={geo(`arc${ri}/${ro}/${h}/${from}/${to}`, () => {
    const N = 40, at = (R: number, i: number) => { const a = -(from + (to - from) * i / N); return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R) }
    const sh = new THREE.Shape([...range(N + 1).map(i => at(ro, i)), ...range(N + 1).map(i => at(ri, N - i))])
    return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).translate(0, 0, -h / 2).rotateX(-Math.PI / 2)
  })} {...o} />
}
/** 圓柱液體；front 為正面切平的 z（剖開時讓液面與剖面齊平），null＝完整圓柱 */
export function Liquid({ R, h, front, m = 'amberglass', ...o }: Base & { R: number; h: number; front: number | null }) {
  return <Mesh shadow={false} m={m} g={geo(`liq${R}/${h}/${front}`, () => {
    if (front == null) return new THREE.CylinderGeometry(R, R, h, 72)
    const t = Math.asin(front / R), N = 64, pts = range(N + 1).map(i => { const a = -t + (Math.PI + 2 * t) * i / N; return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R) }) // shape 的 y 轉成 −z
    return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false }).translate(0, 0, -h / 2).rotateX(-Math.PI / 2)
  })} {...o} />
}
/** 群體動畫（氣泡、細胞）：每一格由 place(i, 時間, 位置) 決定位置，回傳大小 */
/** box：給鏡頭對焦用的範圍；不給就依實際位置計算 */
export function Swarm({ n, size, m, place, box }: { n: number; size: number; m: MatName; box?: [V3, V3]; place: (i: number, t: number, out: THREE.Vector3) => number }) {
  const ref = useRef<THREE.InstancedMesh>(null), o = useMemo(() => new THREE.Object3D(), []), first = useRef(true)
  useEffect(() => { if (box) ref.current!.boundingBox = new THREE.Box3(new THREE.Vector3(...box[0]), new THREE.Vector3(...box[1])) }, [])
  useFrame(({ clock }) => {
    if (reduced && !first.current) return; first.current = false
    for (let i = 0; i < n; i++) { o.scale.setScalar(place(i, reduced ? 3 : clock.elapsedTime, o.position)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo('sw' + size, () => new THREE.SphereGeometry(size, 10, 8)), undefined, n]} material={useMat(m)} frustumCulled={false} raycast={() => null} />
}
/** 固定的亂數（0–1），讓每次載入畫面都一樣 */
export const rnd = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) }

/* 螢幕：畫在貼圖上。內容只有示意曲線，不放會被誤認為真實設定的數值 */
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, zh: boolean) => void
export function Screen({ a, p, r, draw, id }: { a: P2; p: V3; r?: V3; draw: Draw; id: string }) {
  const zh = usePrefs(s => s.lang) === 'zh', lit = useContext(Ctx) !== 'dim'
  const m = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * a[1] / a[0]); const g = c.getContext('2d')!; g.fillStyle = '#10272c'; g.fillRect(0, 0, c.width, c.height); draw(g, c.width, c.height, zh)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .55, roughness: .3 })
  }, [id, zh])
  useEffect(() => { m.transparent = !lit; m.opacity = lit ? 1 : .12; m.emissiveIntensity = lit ? .55 : .1; m.needsUpdate = true }, [lit, m]); useEffect(() => () => { m.map?.dispose(); m.dispose() }, [m])
  return <mesh geometry={geo(`N${a}`, () => new THREE.PlaneGeometry(...a))} material={m} position={p} rotation={r} raycast={() => null} />
}
export const FONT = '"Noto Sans TC","PingFang TC",Archivo,sans-serif'
export const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, c = '#eaf5f2', w = 700) => { g.font = `${w} ${size}px ${FONT}`; g.fillStyle = c; g.textBaseline = 'middle'; g.fillText(s, x, y) }
/** 趨勢曲線畫面 */
export const trend = (title: [string, string], rows: [string, string][]): Draw => (g, w, h, zh) => {
  const u = w / 640; text(g, zh ? title[0] : title[1], 24 * u, h * .08 + 4, 30 * u)
  const top = h * .17, rh = (h - top - 14) / rows.length
  rows.forEach(([n, c], i) => {
    const y = top + rh * i; g.fillStyle = '#17363c'; g.fillRect(20 * u, y + 4, w - 40 * u, rh - 10); text(g, n, 36 * u, y + rh / 2, Math.min(30 * u, rh * .4), c)
    g.strokeStyle = c; g.lineWidth = 4 * u; g.beginPath(); for (let k = 0; k <= 80; k++) { const x = 170 * u + (w - 210 * u) * k / 80, v = Math.sin(k * .21 + i * 2) * .1 + Math.sin(k * .53 + i) * .07 + (i % 2 ? -.18 + .4 * (1 - Math.exp(-k / 22)) : .05); k ? g.lineTo(x, y + rh * (.52 - v)) : g.moveTo(x, y + rh * (.52 - v)) } g.stroke()
  })
}
/** 招牌：館名隨介面語言切換 */
export const Sign = ({ n, zh, en, a, p }: { n: number; zh: string; en: string; a: P2; p: V3 }) => <Screen id={'sign' + n} a={a} p={p} draw={(g, w, h, z) => { g.fillStyle = '#2b6753'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, h * .9, h); text(g, String(n), h * .27, h * .54, h * .66, '#2b6753', 900); let s = h * .5; g.font = `700 ${s}px ${FONT}`; const m = g.measureText(z ? zh : en).width, room = w - h * 1.35; if (m > room) s *= room / m; text(g, z ? zh : en, h * 1.12, h * .54, s, '#fff') }} />
