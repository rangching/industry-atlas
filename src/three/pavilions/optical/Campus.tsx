import { useContext, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Box, Ctx, Mover, Part, Person, Slab, reduced, type V3 } from '../../kit'
import { Plate } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Baked, Bag, range } from './bag'

/* 光模組廠剖面（概念示意）。單層無塵廠房，約 34 × 16 m；依流程繞成 U 形：
   後排左→右：磊晶、光晶片製程、貼晶、打線；前排右→左：主動對準耦合、老化、光電測試、包裝出貨 */

/* ---------- 共用小件（寫進 Bag） ---------- */
/** 落地機櫃：踢腳、門縫、把手、散熱縫；前面朝 +z */
function cab(b: Bag, x: number, z: number, w: number, h: number, d: number, doors = 1) {
  b.box('graphite', [w * .94, .1, d * .9], [x, .05, z]).box('white', [w, h - .1, d], [x, .1 + (h - .1) / 2, z], .04)
  for (const i of range(doors)) { const dw = w / doors, cx = x - w / 2 + dw * (i + .5); b.box('shell', [dw - .07, h - .24, .02], [cx, .1 + (h - .1) / 2, z + d / 2 + .006], .008).box('chrome', [.03, .22, .035], [cx + dw * .32, h * .58, z + d / 2 + .034], .008)
    for (const k of range(5)) b.box('graphite', [dw * .5, .016, .006], [cx, .24 + k * .05, z + d / 2 + .018]) }
}
/** 螢幕支臂與顯示器 */
function monitor(b: Bag, x: number, y: number, z: number, w = .44) {
  b.box('darksteel', [.05, .26, .05], [x, y + .13, z - .03]).box('graphite', [w, w * .62, .05], [x, y + .34, z], .012).box('cyan', [w * .86, w * .46, .006], [x, y + .34, z + .027])
}
/** 警示燈塔 */
function tower(b: Bag, x: number, y: number, z: number) {
  b.cyl('darksteel', [.025, .025, .3], [x, y + .15, z], 'y', 8).cyl('lime', [.055, .055, .08], [x, y + .34, z], 'y', 12).cyl('amber', [.055, .055, .07], [x, y + .42, z], 'y', 12).cyl('red', [.055, .055, .06], [x, y + .49, z], 'y', 12)
}
/** 工作桌：桌面與四腳 */
function bench(b: Bag, x: number, z: number, w: number, d: number, h = .85, top: 'alu' | 'graphite' | 'white' = 'alu') {
  b.box(top, [w, .07, d], [x, h, z], .015).box('grey', [w - .2, .05, d - .2], [x, .25, z])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('steel', [.06, h - .03, .06], [x + sx * (w / 2 - .07), (h - .03) / 2, z + sz * (d / 2 - .07)])
}
/** 顯微鏡：底座、立柱、鏡筒與兩支目鏡 */
function scope(b: Bag, x: number, y: number, z: number) {
  b.box('graphite', [.3, .05, .34], [x, y + .025, z], .012).box('darksteel', [.07, .46, .07], [x, y + .28, z - .12]).box('white', [.16, .16, .26], [x, y + .46, z - .02], .03)
  b.cyl('chrome', [.045, .03, .2], [x, y + .3, z + .06], 'y', 14)
  for (const s of [-1, 1]) b.add('graphite', new THREE.CylinderGeometry(.033, .028, .2, 10), [x + s * .045, y + .59, z + .08], [.7, 0, 0])
}
/** 椅子 */
function chair(b: Bag, x: number, z: number) {
  b.cyl('graphite', [.22, .22, .07], [x, .5, z], 'y', 16).box('graphite', [.36, .4, .06], [x, .82, z + .2], .03).cyl('steel', [.035, .035, .4], [x, .28, z], 'y', 8)
  for (const a of range(5)) b.box('steel', [.26, .035, .05], [x + Math.cos(a * 1.2566) * .13, .07, z - Math.sin(a * 1.2566) * .13], 0, [0, a * 1.2566, 0])
}

/* ---------- 螢幕畫面：眼圖、光譜、監控 ---------- */
function drawScreen(kind: 'eye' | 'spectrum' | 'ui') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d')!
  g.fillStyle = '#0b1b20'; g.fillRect(0, 0, 512, 320); g.strokeStyle = '#2a4a52'; g.lineWidth = 2
  for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke() } for (let y = 0; y <= 320; y += 53) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke() }
  g.lineWidth = 3
  if (kind === 'eye') { // PAM4 眼圖：四個準位之間的轉換疊在一起
    const L = [60, 127, 194, 260]; g.strokeStyle = 'rgba(120,240,190,.5)'; g.lineWidth = 2.2
    for (const a of L) for (const m of L) for (const e of L) { const j = ((a * 3 + m * 5 + e) % 11) - 5; g.beginPath(); g.moveTo(0, a + j); g.bezierCurveTo(70 + j, a + j, 90 + j, m - j, 160, m + j / 2); g.lineTo(352, m - j / 2); g.bezierCurveTo(422 - j, m - j, 442 - j, e + j, 512, e + j); g.stroke() }
  } else if (kind === 'spectrum') {
    g.strokeStyle = '#ffd35c'; g.beginPath()
    for (let x = 0; x <= 512; x += 3) { let v = 0; for (const [m, h] of [[130, 150], [220, 230], [310, 240], [400, 170]]) v = Math.max(v, h * Math.exp(-(((x - m) / 9) ** 2))); const y = 292 - v - 14 * Math.abs(Math.sin(x * 1.7) * Math.sin(x * .37)); x ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.stroke()
  } else {
    g.fillStyle = '#7fe0c0'; for (let i = 0; i < 6; i++) g.fillRect(24, 30 + i * 44, 90 + ((i * 97) % 180), 16)
    g.fillStyle = '#ffd35c'; for (let i = 0; i < 8; i++) { const h = 40 + ((i * 53) % 150); g.fillRect(310 + i * 22, 290 - h, 14, h) }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
function Screen({ kind, a, p }: { kind: 'eye' | 'spectrum' | 'ui'; a: [number, number]; p: V3 }) {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: drawScreen(kind), transparent: true }), [kind])
  const dim = useContext(Ctx) === 'dim'; m.opacity = dim ? .12 : 1
  useEffect(() => () => { m.map!.dispose(); m.dispose() }, [m])
  return <mesh material={m} position={p} raycast={() => null}><planeGeometry args={a} /></mesh>
}

/* ---------- 磊晶區：MOCVD 反應器、氣體櫃、手套箱、尾氣處理 ---------- */
function Epi() {
  return <Part id="epi-room" explode={[-1.6, 0, -.8]} label={[-13.2, 3.1, -4.6]} view={[.1, .85, 1]} dist={14}>
    <Baked make={b => {
      for (const x of [-14.6, -11.2]) {
        cab(b, x, -4.4, 2.2, 1.15, 1.7, 3)
        // 反應腔：厚壁圓筒、法蘭螺栓、圓頂、觀察窗
        b.cyl('steel', [.62, .62, .7], [x - .35, 1.5, -4.4], 'y', 36).cyl('darksteel', [.74, .74, .09], [x - .35, 1.18, -4.4], 'y', 36).cyl('darksteel', [.74, .74, .09], [x - .35, 1.88, -4.4], 'y', 36)
        b.add('alu', new THREE.SphereGeometry(.6, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), [x - .35, 1.92, -4.4]).cyl('steel', [.16, .16, .26], [x - .35, 2.62, -4.4], 'y', 20).cyl('darksteel', [.22, .22, .05], [x - .35, 2.76, -4.4], 'y', 20)
        for (const i of range(14)) { const a = i / 14 * 6.283; b.cyl('chrome', [.03, .03, .05], [x - .35 + Math.cos(a) * .68, 1.95, -4.4 + Math.sin(a) * .68], 'y', 6) }
        b.cyl('darksteel', [.17, .17, .1], [x - .35, 1.52, -3.75], 'z', 20).cyl('amber', [.11, .11, .11], [x - .35, 1.52, -3.74], 'z', 20)
        // 氣路面板與管線
        b.box('white', [.7, 1.15, .5], [x + .72, 1.72, -4.75], .04).box('graphite', [.56, .3, .02], [x + .72, 1.98, -4.49])
        for (const i of range(4)) for (const j of range(3)) b.cyl('chrome', [.045, .045, .06], [x + .5 + i * .145, 1.5 - j * .14, -4.47], 'z', 10)
        for (const i of range(4)) b.path('steel', [[x + .48 + i * .14, 2.3, -4.75], [x + .48 + i * .14, 2.9 - i * .07, -4.75], [x - .35, 2.9 - i * .07, -4.75 + i * .1], [x - .35, 2.74, -4.4]], .025, .12)
        b.path('alu', [[x - .9, 1.5, -4.7], [x - 1.15, 1.5, -4.9], [x - 1.15, 3.2, -4.9], [x - 1.15, 3.2, -7.7]], .15, .3, 12)
        monitor(b, x + .75, 1.15, -3.8); tower(b, x + .95, 2.3, -4.75)
      }
      // 氣體櫃：鋼瓶立在櫃內
      for (const i of range(5)) { const x = -16.2 + i * 1.0; b.box('white', [.86, 2.2, .1], [x, 1.1, -7.65], .02).box('white', [.06, 2.2, .7], [x - .41, 1.1, -7.3], .01).box('white', [.06, 2.2, .7], [x + .41, 1.1, -7.3], .01).box('white', [.88, .08, .72], [x, 2.22, -7.3], .02).box('yellow', [.86, .14, .02], [x, 2.05, -6.94])
        for (const dx of [-.18, .18]) b.cyl(i % 2 ? 'steel' : 'enamelDark', [.15, .15, 1.35], [x + dx, .72, -7.3], 'y', 20).ball(i % 2 ? 'steel' : 'enamelDark', .148, [x + dx, 1.39, -7.3], 10).cyl('brass', [.04, .04, .14], [x + dx, 1.56, -7.3], 'y', 8).path('steel', [[x + dx, 1.62, -7.3], [x + dx, 1.82, -7.3], [x, 1.82, -7.5], [x, 2.55, -7.5]], .022, .08) }
      b.path('steel', [[-16.2, 2.55, -7.5], [-10.4, 2.55, -7.5], [-10.4, 2.55, -5.6], [-10.45, 2.3, -4.9]], .05, .15, 10)
      // 尾氣洗滌塔
      b.cyl('enamel', [.55, .55, 2.0], [-9.4, 1.1, -6.9], 'y', 28).ball('enamel', .54, [-9.4, 2.1, -6.9], 14).cyl('darksteel', [.62, .62, .12], [-9.4, .08, -6.9], 'y', 28)
      for (const y of [.6, 1.3, 1.9]) b.ring('steel', .56, .028, [-9.4, y, -6.9])
      b.path('alu', [[-9.4, 2.5, -6.9], [-9.4, 3.2, -6.9], [-10.05, 3.2, -7.2], [-12.35, 3.2, -7.2]], .15, .3, 12)
      // 手套箱
      bench(b, -10.3, -2.45, 2.2, .9, .8, 'white')
      b.box('steel', [2.2, .09, .9], [-10.3, .89, -2.45], .02).box('steel', [2.2, .09, .9], [-10.3, 1.72, -2.45], .02).box('steel', [.09, .8, .9], [-11.36, 1.3, -2.45], .02).box('steel', [.09, .8, .9], [-9.24, 1.3, -2.45], .02).box('steel', [2.1, .8, .05], [-10.3, 1.3, -2.87], .01)
      for (const x of [-10.75, -9.85]) { b.ring('darksteel', .2, .045, [x, 1.27, -1.99], [0, 0, 0]).path('rubber', [[x, 1.27, -2.0], [x, 1.22, -2.28], [x + (x < -10.3 ? .15 : -.15), 1.12, -2.55]], .09, .2, 10).ball('rubber', .1, [x + (x < -10.3 ? .17 : -.17), 1.12, -2.58]) }
      b.cyl('steel', [.22, .22, .5], [-8.95, 1.25, -2.45], 'x', 20).cyl('darksteel', [.26, .26, .06], [-8.7, 1.25, -2.45], 'x', 20)
      cab(b, -15.9, -2.4, .9, 1.7, .7)
    }} />
    <Box a={[2.06, .76, .03]} p={[-10.3, 1.3, -2.03]} m="glass" />
    <Person p={[-12.7, 0, -2.6]} r={2.9} /><Person p={[-10.3, 0, -1.55]} r={Math.PI} />
  </Part>
}
/* ---------- 光晶片製程：黃光曝光、塗膠、蝕刻、爐管 ---------- */
function Fab() {
  return <Part id="chip-fab" explode={[-.5, 0, -1.8]} label={[-3.6, 3.3, -4.8]} view={[0, .9, 1]} dist={15}>
    {/* 黃光區琥珀玻璃隔間 */}
    <Box a={[4.4, 2.3, .05]} p={[-5.75, 1.15, -7.3]} m="amberglass" /><Box a={[.05, 2.3, 4.8]} p={[-7.95, 1.15, -4.9]} m="amberglass" /><Box a={[.05, 2.3, 4.8]} p={[-3.55, 1.15, -4.9]} m="amberglass" />
    <Box a={[1.3, 1.2, .05]} p={[-7.3, .6, -2.5]} m="amberglass" /><Box a={[1.3, 1.2, .05]} p={[-4.2, .6, -2.5]} m="amberglass" />
    <Baked make={b => {
      for (const x of [-7.95, -3.55]) for (const z of [-7.3, -5.7, -4.1, -2.5]) b.box('alu', [.09, 2.35, .09], [x, 1.175, z], .015)
      for (const x of [-7.95, -3.55]) b.box('alu', [.1, .09, 4.9], [x, 2.36, -4.9], .015); b.box('alu', [4.5, .09, .1], [-5.75, 2.36, -7.3], .015)
      for (const x of [-6.65, -4.85]) b.box('alu', [.07, 1.25, .07], [x, .62, -2.5], .012)
      // 曝光機：本體、鏡筒、光罩平台
      b.box('white', [2.1, .9, 1.5], [-6.5, .52, -6.2], .07).box('graphite', [1.9, .09, 1.35], [-6.5, .05, -6.2])
      b.box('white', [.5, 1.35, 1.3], [-7.25, 1.6, -6.2], .05).box('white', [.5, 1.35, 1.3], [-5.75, 1.6, -6.2], .05).box('shell', [2.0, .42, 1.35], [-6.5, 2.42, -6.2], .08)
      b.cyl('alu', [.3, .3, .5], [-6.5, 1.96, -6.05], 'y', 28).cyl('turned', [.22, .14, .55], [-6.5, 1.45, -6.05], 'y', 28).cyl('lens', [.11, .11, .03], [-6.5, 1.16, -6.05], 'y', 20)
      b.box('darksteel', [.9, .09, .8], [-6.5, 1.02, -6.05], .02).cyl('chrome', [.27, .27, .025], [-6.5, 1.08, -6.05], 'y', 32)
      monitor(b, -5.2, .95, -5.65); tower(b, -5.75, 2.3, -6.6)
      // 塗膠顯影台：三個旋轉塗佈杯與熱板
      bench(b, -5.7, -3.5, 3.6, .9, .85, 'white')
      for (const x of [-7.0, -6.1, -5.2]) b.cyl('steel', [.34, .28, .16], [x, .97, -3.5], 'y', 32).ring('white', .32, .03, [x, 1.05, -3.5]).cyl('chrome', [.19, .19, .02], [x, 1.07, -3.5], 'y', 32).path('darksteel', [[x - .3, .9, -3.82], [x - .3, 1.32, -3.82], [x, 1.32, -3.5], [x, 1.18, -3.5]], .022, .07)
      for (const z of [-3.7, -3.32]) b.box('graphite', [.42, .08, .32], [-4.4, .93, z], .015).box('chrome', [.34, .012, .24], [-4.4, .976, z])
    }} />
    {/* 電漿蝕刻機 */}
    <Baked make={b => {
      for (const x of [-2.2, .1]) {
        cab(b, x, -3.3, 1.5, .85, 1.4, 2)
        b.cyl('alu', [.55, .55, .5], [x, 1.12, -3.45], 'y', 32).cyl('darksteel', [.64, .64, .08], [x, 1.4, -3.45], 'y', 32)
        b.add('amberglass', new THREE.SphereGeometry(.4, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), [x, 1.44, -3.45])
        for (const y of [1.55, 1.66]) b.ring('copper', .4 - (y - 1.55) * .9, .028, [x, y, -3.45])
        for (const i of range(10)) { const a = i / 10 * 6.283; b.cyl('chrome', [.028, .028, .045], [x + Math.cos(a) * .59, 1.46, -3.45 + Math.sin(a) * .59], 'y', 6) }
        b.cyl('euv', [.13, .13, .03], [x, 1.46, -3.45], 'y', 20).box('steel', [.5, .28, .45], [x, 1.05, -2.72], .04).box('graphite', [.32, .05, .02], [x, 1.05, -2.49])
        b.path('steel', [[x, 1.82, -3.45], [x, 2.35, -3.45], [x, 2.35, -4.1], [x, 1.5, -4.1]], .05, .15, 10).box('white', [.6, .55, .4], [x, 1.12, -4.2], .03)
        monitor(b, x + .52, .82, -2.82, .36); tower(b, x - .6, .85, -3.9)
      }
      // 水平爐管：三層石英管、加熱線圈與晶舟送入機
      for (const x of [-2.55, .35]) b.box('white', [.16, 2.4, 1.1], [x, 1.2, -6.6], .03)
      for (const [i, y] of [.62, 1.32, 2.02].entries()) {
        b.cyl('glass', [.2, .2, 2.75], [-1.1, y, -6.6], 'x', 24)
        for (const k of range(11)) b.ring('copper', .25, .035, [-2.1 + k * .2, y, -6.6], [0, Math.PI / 2, 0])
        b.cyl('darksteel', [.29, .29, .16], [-2.45, y, -6.6], 'x', 24).cyl('darksteel', [.29, .29, .16], [.24, y, -6.6], 'x', 24).cyl(i === 1 ? 'warm' : 'steel', [.12, .12, .05], [.34, y, -6.6], 'x', 20)
      }
      b.box('white', [.8, 2.4, 1.1], [-2.98, 1.2, -6.6], .05).box('graphite', [.5, .3, .02], [-2.98, 1.8, -6.04]).box('cyan', [.38, .2, .02], [-2.98, 1.8, -6.03])
      b.box('steel', [1.4, .06, .14], [1.15, 1.3, -6.6], .01).box('grey', [.14, 1.28, .14], [1.7, .64, -6.6])
      for (const k of range(12)) b.cyl('chrome', [.14, .14, .012], [.75 + k * .045, 1.48, -6.6], 'x', 20)
    }} />
    <Person p={[-4.3, 0, -4.9]} r={-1.9} /><Person p={[-1.1, 0, -2.1]} r={Math.PI} />
  </Part>
}
/* ---------- 貼晶區：貼片機與顯微鏡台 ---------- */
function DieBond() {
  return <Part id="die-bond" explode={[.5, 0, -1.8]} label={[5, 3.0, -4.6]} view={[0, .9, 1]} dist={12}>
    <Baked make={b => {
      for (const [i, x] of [2.6, 4.9, 7.2].entries()) {
        cab(b, x, -5.4, 1.9, .9, 1.5, 2)
        b.box('graphite', [1.85, .12, 1.45], [x, .96, -5.4], .02)
        for (const s of [-1, 1]) b.box('white', [.16, .7, .3], [x + s * .82, 1.37, -5.75], .03).box('steel', [.07, .06, 1.3], [x + s * .82, 1.74, -5.4], .012)
        const hx = x + [-.25, .15, .35][i]
        b.box('alu', [1.85, .18, .2], [x, 1.82, -5.45], .03).box('enamel', [.3, .42, .3], [hx, 1.72, -5.2], .04).cyl('chrome', [.035, .035, .26], [hx, 1.4, -5.15], 'y', 10).cyl('brass', [.02, .008, .1], [hx, 1.23, -5.15], 'y', 8)
        // 晶圓框：藍膜上排滿晶粒
        b.cyl('steel', [.42, .42, .035], [x - .35, 1.05, -5.1], 'y', 36).cyl('blue', [.36, .36, .012], [x - .35, 1.073, -5.1], 'y', 36)
        for (const u of range(7)) for (const v of range(7)) if ((u - 3) ** 2 + (v - 3) ** 2 < 11) b.box('ink', [.065, .012, .065], [x - .35 + (u - 3) * .085, 1.085, -5.1 + (v - 3) * .085])
        b.box('darksteel', [.55, .08, .4], [x + .45, 1.06, -5.1], .012); for (const k of range(3)) b.box('gold', [.11, .012, .3], [x + .3 + k * .15, 1.106, -5.1])
        monitor(b, x + .55, 1.02, -5.95, .52); tower(b, x - .82, 1.77, -5.95)
      }
      for (const x of [3.1, 6.5]) { bench(b, x, -2.55, 2.4, .8); scope(b, x - .55, .885, -2.6); scope(b, x + .55, .885, -2.6); b.box('graphite', [.3, .03, .22], [x, .9, -2.4]).box('gold', [.06, .015, .06], [x, .925, -2.4]); chair(b, x - .55, -1.85) }
      // 後牆料架：料盒
      for (const y of [.5, 1.2, 1.9]) b.box('steel', [6.6, .05, .5], [4.9, y, -7.55])
      for (const x of range(7)) b.box('steel', [.05, 1.95, .5], [1.6 + x * 1.1, .975, -7.55])
      for (const y of [.66, 1.36, 2.06]) for (const i of range(14)) if ((i + Math.round(y * 10)) % 5) b.box(i % 3 ? 'enamel' : 'blue', [.36, .24, .36], [1.9 + i * .45, y, -7.55], .03)
    }} />
    <Person p={[2.55, 0, -1.8]} r={Math.PI} /><Person p={[7.9, 0, -3.9]} r={-2.4} />
  </Part>
}
/* ---------- 打線區：兩排打線機 ---------- */
const WB: [number, number][] = [-6.0, -3.5].flatMap(z => range(5).map(i => [9.8 + i * 1.5, z] as [number, number]))
function Heads() { // 打線頭快速上下點
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.children.forEach((c, i) => (c.position.y = Math.abs(Math.sin(clock.elapsedTime * 7 + i * 1.7)) * .06)) })
  return <group ref={g}>{WB.map(([x, z], i) => <group key={i}><Box a={[.09, .09, .42]} p={[x, 1.33, z + .07]} m="steel" /><Box a={[.045, .2, .045]} p={[x, 1.21, z + .26]} m="brass" /></group>)}</group>
}
function WireBond() {
  return <Part id="wire-bond" explode={[1.8, 0, -.8]} label={[12.8, 2.9, -4.6]} view={[-.15, .95, 1]} dist={12}>
    <Baked make={b => {
      for (const [x, z] of WB) {
        cab(b, x, z, 1.12, .82, 1.05)
        b.box('graphite', [1.05, .08, 1.0], [x, .86, z], .015).box('white', [.5, .52, .34], [x, 1.16, z - .3], .06).box('enamel', [.3, .16, .34], [x, 1.45, z - .2], .04)
        b.box('darksteel', [.46, .07, .32], [x, .93, z + .25], .012).box('gold', [.26, .015, .14], [x, .972, z + .25]).box('ink', [.08, .02, .06], [x, .99, z + .25])
        // 金線捲、顯微鏡、螢幕
        b.cyl('gold', [.085, .085, .05], [x - .3, 1.52, z - .28], 'x', 20).cyl('chrome', [.11, .11, .012], [x - .335, 1.52, z - .28], 'x', 20).cyl('chrome', [.11, .11, .012], [x - .265, 1.52, z - .28], 'x', 20).path('gold', [[x - .3, 1.6, z - .28], [x - .12, 1.66, z - .1], [x, 1.42, z + .24]], .006, .08, 4)
        b.box('darksteel', [.05, .2, .05], [x + .26, 1.52, z - .2]).add('graphite', new THREE.CylinderGeometry(.05, .04, .34, 12), [x + .22, 1.66, z - .06], [.75, 0, 0])
        monitor(b, x + .34, 1.0, z - .42, .34); tower(b, x - .45, .9, z - .45)
      }
      for (const z of [-7.55]) { for (const x of range(3)) cab(b, 10.6 + x * 2.0, z, 1.6, 1.8, .6, 2) }
      for (const z of [-6.0, -3.5]) b.box('yellow', [7.7, .012, .06], [12.8, .016, z + .85])
    }} />
    <Heads />
    <Person p={[10.55, 0, -2.45]} r={Math.PI} /><Person p={[13.55, 0, -4.95]} r={Math.PI} />
  </Part>
}
/* ---------- 主動對準耦合線：六軸平台、UV 固化燈、操作員 ---------- */
function hexapod(b: Bag, x: number, y: number, z: number) {
  b.cyl('darksteel', [.3, .3, .06], [x, y + .03, z], 'y', 6).cyl('anod', [.21, .21, .05], [x, y + .34, z], 'y', 6)
  for (const i of range(3)) for (const s of [-1, 1]) {
    const a = i * 2.094 + s * .62, c = i * 2.094 + s * .2, A: V3 = [x + Math.cos(a) * .25, y + .06, z + Math.sin(a) * .25], B: V3 = [x + Math.cos(c) * .17, y + .32, z + Math.sin(c) * .17]
    b.tube('chrome', [A, B], .022, 8).tube('graphite', [A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]], .034, 8).ball('brass', .038, A).ball('brass', .038, B)
  }
  b.box('alu', [.2, .1, .16], [x, y + .42, z], .02).box('ink', [.09, .03, .08], [x, y + .485, z]).box('steel', [.05, .12, .08], [x - .24, y + .45, z])
  b.box('steel', [.2, .035, .06], [x - .16, y + .52, z]).tube('yellow', [[x - .2, y + .53, z], [x - .5, y + .6, z - .12], [x - .66, y + .2, z - .25], [x - .7, y, z - .3]], .016, 6)
}
function Align() {
  return <Part id="alignment-line" explode={[1.8, 0, 1]} label={[12.6, 3.0, 4.4]} view={[.05, .9, 1]} dist={12.5}>
    <Baked make={b => {
      for (const x of [9.4, 12.5, 15.6]) {
        b.box('graphite', [2.4, .18, 1.5], [x, .82, 4.2], .025)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl('alu', [.09, .09, .7], [x + sx * 1.02, .37, 4.2 + sz * .55], 'y', 16).cyl('rubber', [.12, .12, .05], [x + sx * 1.02, .74, 4.2 + sz * .55], 'y', 16)
        for (const u of range(15)) for (const v of range(9)) b.cyl('chrome', [.018, .018, .006], [x - 1.05 + u * .15, .913, 3.6 + v * .15], 'y', 6)
        hexapod(b, x - .15, .915, 4.35)
        // 固定端：透鏡座與被耦合的元件
        b.box('alu', [.3, .32, .26], [x + .45, 1.08, 4.35], .02).box('pcb', [.34, .03, .2], [x + .3, 1.27, 4.35]).box('ink', [.1, .03, .1], [x + .2, 1.3, 4.35])
        // UV 固化燈臂
        for (const s of [-1, 1]) { b.path('darksteel', [[x + .1 + s * .65, .91, 3.75], [x + .1 + s * .65, 1.75, 3.75], [x + .1 + s * .18, 1.75, 4.2]], .024, .12).add('steel', new THREE.CylinderGeometry(.05, .07, .18, 12), [x + .1 + s * .17, 1.65, 4.25], [.45, 0, s * .35]).ball('euv', .045, [x + .1 + s * .14, 1.55, 4.3]) }
        monitor(b, x + .75, .9, 3.75, .7); monitor(b, x - .75, .9, 3.75, .5)
        b.box('white', [.4, .22, .32], [x + .9, 1.02, 4.6], .02); for (const k of range(3)) b.cyl('graphite', [.035, .035, .04], [x + .78 + k * .12, 1.02, 4.78], 'z', 10)
        chair(b, x - .1, 5.55)
      }
      for (const x of range(4)) cab(b, 8.9 + x * 2.2, 7.1, 1.5, 1.0, .6, 2)
    }} />
    {[9.4, 12.5, 15.6].map(x => <Screen key={x} kind="ui" a={[.6, .32]} p={[x + .75, 1.24, 3.782]} />)}
    <Person p={[9.3, 0, 5.45]} r={Math.PI} /><Person p={[15.5, 0, 5.45]} r={Math.PI} />
  </Part>
}
/* ---------- 老化測試區：高溫老化櫃牆，抽屜式，指示燈 ---------- */
const OV = range(5).map(i => -.1 + i * 1.55)
function Lamps() { // 指示燈輪流閃
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.visible = Math.sin(clock.elapsedTime * 3) > -.5 })
  return <group ref={g}><Baked shadow={false} make={b => { for (const x of OV) for (const j of range(6)) if ((j + Math.round(x * 3)) % 3 === 0) b.box('amber', [.05, .05, .02], [x + .54, .42 + j * .34, 3.905]) }} /></group>
}
function BurnIn() {
  return <Part id="burn-in" explode={[.4, 0, 1.8]} label={[3, 3.3, 3.4]} view={[.05, .55, 1]} dist={12}>
    <Baked make={b => {
      for (const x of OV) {
        b.box('graphite', [1.42, .12, 1.0], [x, .06, 3.35]).box('white', [1.5, 2.3, 1.1], [x, 1.27, 3.3], .05)
        for (const j of range(6)) { const y = .42 + j * .34; b.box('shell', [1.3, .3, .05], [x, y, 3.865], .012).box('chrome', [.6, .045, .06], [x - .12, y + .07, 3.91], .015).box('graphite', [.2, .11, .012], [x - .42, y - .07, 3.894]).box('lime', [.045, .045, .016], [x + .44, y, 3.898])
          for (const k of range(5)) b.box('graphite', [.018, .1, .01], [x + .06 + k * .05, y - .06, 3.894]) }
        b.box('grey', [1.3, .09, .9], [x, 2.47, 3.3], .02); for (const k of range(7)) b.box('graphite', [1.0, .012, .045], [x, 2.518, 2.95 + k * .11])
        b.cyl('alu', [.17, .17, .35], [x, 2.65, 2.95], 'y', 20)
      }
      // 排熱風管與線槽
      b.cyl('alu', [.24, .24, 7.9], [3.0, 2.98, 2.95], 'x', 24); for (const x of range(6)) b.cyl('darksteel', [.265, .265, .06], [-.7 + x * 1.5, 2.98, 2.95], 'x', 24)
      b.path('alu', [[6.9, 2.98, 2.95], [7.25, 2.98, 2.95], [7.25, 3.4, 2.95]], .2, .3, 14)
      for (const y of [0, .12]) b.box('steel', [7.9, .02, .06], [3.0, 2.62 + y, 2.5]); for (const k of range(30)) b.box('steel', [.03, .02, .3], [-.8 + k * .26, 2.62, 2.62])
      // 待測托盤推車
      for (const x of [1.0, 4.6]) { for (const y of [.35, .75, 1.15]) { b.box('steel', [1.5, .04, .8], [x, y, 6.0], .008); for (const i of range(4)) for (const j of range(2)) b.box('alu', [.24, .07, .28], [x - .52 + i * .35, y + .055, 5.82 + j * .36], .012).box('gold', [.14, .012, .03], [x - .52 + i * .35, y + .096, 5.93 + j * .36]) }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('darksteel', [.04, 1.15, .04], [x + sx * .73, .65, 6.0 + sz * .38]).cyl('rubber', [.08, .08, .06], [x + sx * .73, .08, 6.0 + sz * .38], 'x', 14) }
    }} />
    <Lamps />
    <Plate lines={['BURN-IN  85 °C']} a={[1.3, .16]} p={[3.0, 2.33, 3.862]} />
    <Person p={[2.7, 0, 5.2]} r={Math.PI + .3} />
  </Part>
}
/* ---------- 光電測試區：示波器眼圖、光譜儀、衰減器、交換器測試架、光纖線盤 ---------- */
function Test() {
  return <Part id="optical-test" explode={[-.4, 0, 1.8]} label={[-5.4, 3.1, 2.6]} view={[.05, .7, 1]} dist={11.5}>
    <Baked make={b => {
      const f = new Bag()
      bench(f, -5.6, 3.2, 4.6, 1.15, .85, 'white')
      // 示波器
      f.box('shell', [1.5, 1.0, .5], [-7.0, 1.4, 3.1], .05).box('graphite', [1.1, .74, .03], [-7.14, 1.44, 3.36], .008)
      for (const j of range(4)) f.cyl('graphite', [.055, .055, .07], [-6.42, 1.75 - j * .2, 3.39], 'z', 14)
      for (const k of range(4)) f.cyl('chrome', [.035, .035, .08], [-7.55 + k * .27, .99, 3.39], 'z', 10)
      // 光譜儀
      f.box('enamel', [1.25, .72, .55], [-5.45, 1.26, 3.05], .05).box('graphite', [.84, .54, .03], [-5.6, 1.3, 3.335], .008)
      for (const j of range(3)) f.cyl('graphite', [.045, .045, .06], [-4.97, 1.44 - j * .15, 3.35], 'z', 14)
      // 衰減器與功率計
      for (const [i, x] of [-4.45, -3.85].entries()) { f.box('white', [.48, .3, .42], [x, 1.04 + 0 * i, 3.15], .025).box('graphite', [.26, .11, .02], [x - .06, 1.1, 3.37]).box(i ? 'amber' : 'lime', [.18, .05, .012], [x - .06, 1.1, 3.385]).cyl('chrome', [.055, .055, .08], [x + .14, .99, 3.4], 'z', 16) }
      // 待測模組治具與光纖線盤
      for (const x of [-6.1, -4.7]) { f.box('pcb', [.62, .04, .42], [x, .91, 3.55]).box('alu', [.4, .09, .14], [x, .975, 3.55], .02).box('gold', [.06, .02, .12], [x + .23, .945, 3.55]) }
      for (const x of [-7.55, -3.55]) f.cyl('white', [.24, .24, .025], [x, .9, 3.45], 'y', 28).cyl('white', [.24, .24, .025], [x, 1.02, 3.45], 'y', 28).cyl('yellow', [.18, .18, .1], [x, .96, 3.45], 'y', 28)
      f.tube('yellow', [[-7.37, .96, 3.5], [-7.0, .9, 3.75], [-6.55, .9, 3.72], [-6.3, .97, 3.55]], .02).tube('yellow', [[-5.9, .97, 3.55], [-5.5, .9, 3.75], [-5.0, 1.0, 3.6], [-4.45, .99, 3.44]], .02).tube('yellow', [[-3.85, .99, 3.44], [-3.7, .9, 3.62], [-3.55, .95, 3.62]], .02)
      chair(f, -6.6, 4.35); chair(f, -4.6, 4.35)
      for (const [m, gs] of f.m) for (const g of gs) b.add(m, g, [0, 0, 2.3])
      // 交換器測試架：三座開放機架
      for (const x of [-7.5, -5.6, -3.7]) {
        for (const sx of [-.66, .66]) for (const sz of [-.4, .4]) b.box('darksteel', [.07, 2.3, .07], [x + sx, 1.15, 2.5 + sz], .012)
        b.box('darksteel', [1.4, .07, .9], [x, 2.32, 2.5], .012).box('darksteel', [1.4, .1, .9], [x, .08, 2.5], .012)
        for (const j of range(6)) { const y = .38 + j * .32; b.box(j % 3 === 2 ? 'graphite' : 'alu', [1.24, .2, .74], [x, y, 2.5], .015)
          for (const k of range(12)) b.box('ink', [.06, .055, .012], [x - .48 + k * .077, y + .03, 2.875]).box('ink', [.06, .055, .012], [x - .48 + k * .077, y - .045, 2.875])
          b.box(j % 2 ? 'lime' : 'cyan', [.03, .03, .012], [x + .55, y, 2.878]) }
        for (const k of range(5)) b.tube('yellow', [[x - .44 + k * .18, 1.41, 2.89], [x - .34 + k * .2, 1.1, 3.12], [x - .3 + k * .15, .74, 2.9]], .016, 5)
      }
      for (const y of [2.55]) b.box('steel', [5.3, .04, .26], [-5.6, y, 2.5], .008)
      b.path('yellow', [[-8.1, 2.4, 2.5], [-8.1, 2.62, 2.5], [-3.2, 2.62, 2.5], [-3.2, 2.4, 2.5]], .03, .12)
    }} />
    <Screen kind="eye" a={[1.04, .68]} p={[-7.14, 1.44, 5.678]} /><Screen kind="spectrum" a={[.78, .48]} p={[-5.6, 1.3, 5.652]} />
    <Person p={[-6.6, 0, 6.6]} r={Math.PI} /><Person p={[-2.3, 0, 4.2]} r={-2.2} />
  </Part>
}
/* ---------- 包裝出貨：真空包裝、紙箱、棧板、料架、搬運車 ---------- */
function pallet(b: Bag, x: number, z: number, layers: number, seed: number) {
  for (const k of range(5)) b.box('wood', [1.2, .03, .16], [x, .17, z - .42 + k * .21])
  for (const s of [-.52, 0, .52]) b.box('wood', [.13, .09, 1.0], [x + s, .11, z]).box('wood', [.13, .025, 1.0], [x + s, .045, z])
  for (const j of range(layers)) for (const i of range(3)) for (const k of range(2)) if (j < layers - 1 || (i + k + seed) % 3) {
    const y = .345 + j * .32, cx = x - .38 + i * .38, cz = z - .23 + k * .46
    b.box('wood', [.355, .3, .43], [cx, y, cz], .012).box('brass', [.07, .304, .434], [cx, y, cz]).box('white', [.16, .1, .006], [cx, y - .03, cz + .218])
  }
}
function Shipping() {
  return <Part id="shipping" explode={[-1.8, 0, 1]} label={[-13.4, 2.8, 4.2]} view={[.15, .9, 1]} dist={12}>
    <Baked make={b => {
      // 真空包裝機與輸送滾輪
      cab(b, -11.4, 2.9, 1.7, .85, 1.1, 2)
      b.box('steel', [1.65, .08, 1.05], [-11.4, .9, 2.9], .015).box('rubber', [.9, .03, .5], [-11.4, .955, 2.9], .01).box('chrome', [.94, .05, .06], [-11.4, .97, 2.62], .012)
      b.box('white', [1.0, .05, .7], [-11.4, 1.66, 2.45], .02); for (const s of [-.46, .46]) b.box('steel', [.05, .76, .05], [-11.4 + s, 1.3, 2.42])
      for (const i of range(3)) b.box('alu', [.2, .05, .28], [-11.65 + i * .26, .995, 2.95], .012)
      monitor(b, -10.75, .93, 2.55, .34)
      bench(b, -13.4, 2.9, 1.8, .9); for (const i of range(4)) b.box('wood', [.3, .14, .4], [-14.05 + i * .42, .96, 2.9], .01).box('alu', [.2, .008, .28], [-14.05 + i * .42, 1.036, 2.9])
      pallet(b, -15.7, 5.9, 3, 0); pallet(b, -14.1, 5.9, 4, 1); pallet(b, -12.5, 5.9, 2, 2)
      // 成品料架
      for (const x of [-16.6, -15.4, -14.2, -13.0]) for (const z of [1.65, 2.25]) if (x < -14) b.box('blue', [.07, 2.4, .07], [x - .1, 1.2, z - .1])
      for (const y of [.35, 1.15, 1.95]) b.box('orange', [2.4, .06, .72], [-15.5, y, 1.85], .01)
      for (const [j, y] of [.56, 1.36, 2.16].entries()) for (const i of range(5)) if ((i + j) % 4 !== 3) b.box('wood', [.4, .36, .55], [-16.45 + i * .47, y, 1.85], .012).box('white', [.18, .12, .006], [-16.45 + i * .47, y, 2.128])
    }} />
    <Box a={[1.0, .26, .62]} p={[-11.4, 1.5, 2.48]} m="glass" />
    <Person p={[-13.3, 0, 3.75]} r={Math.PI} /><Person p={[-10.4, 0, 4.0]} r={-2.4} />
  </Part>
}

/* ---------- 廠房、走道、無人搬運車 ---------- */
const LOOP: V3[] = [[-15.6, .02, -.75], [15.8, .02, -.75], [15.8, .02, .75], [-15.6, .02, .75], [-15.6, .02, -.75]]
function Building() {
  return <group raycast={() => null}>
    <Slab a={[34.6, .36, 16.6]} p={[0, -.18, 0]} grid={1.2} />
    <Baked shadow={false} make={b => {
      b.box('cut', [34.6, .36, .012], [0, -.18, 8.306]).box('cut', [.012, .36, 16.6], [17.306, -.18, 0])
      // 走道與各區色帶
      for (const z of [-1.35, 1.35]) b.box('yellow', [32.6, .008, .09], [0, .008, z])
      b.box('slab', [32.6, .004, .03], [0, .006, 0])
      for (const [x, z, w, m] of [[-12.75, -1.62, 8.1, 'teal'], [-3.75, -1.62, 9.1, 'yellow'], [4.75, -1.62, 7.1, 'blue'], [12.9, -1.62, 8.6, 'copper'], [12.4, 1.62, 9.0, 'green'], [3.2, 1.62, 8.6, 'orange'], [-5.4, 1.62, 8.0, 'blue'], [-13.5, 1.62, 7.4, 'teal']] as const) b.box(m, [w - .4, .009, .14], [x, .009, z])
    }} />
    {/* 後牆與左牆：踢腳、窗帶、牆柱，切面塗紅 */}
    <Baked make={b => {
      b.box('shell', [34.6, 3.6, .22], [0, 1.8, -8.19]).box('shell', [.22, 3.6, 16.6], [-17.19, 1.8, 0])
      for (const x of range(12)) b.box('white', [.24, 3.6, .14], [-17 + x * 3.09, 1.8, -8.02], .02)
      for (const z of range(6)) b.box('white', [.14, 3.6, .24], [-17.02, 1.8, -7.9 + z * 3.2], .02)
      b.box('enamel', [34.3, .2, .03], [0, .1, -8.06]).box('enamel', [.03, .2, 16.4], [-17.06, .1, 0])
      b.box('cut', [34.6, .02, .22], [0, 3.61, -8.19]).box('cut', [.22, .02, 16.6], [-17.19, 3.61, 0]).box('cut', [.22, 3.6, .012], [-17.19, 1.8, 8.306]).box('cut', [.012, 3.6, .22], [17.306, 1.8, -8.19])
    }} />
    <Baked shadow={false} make={b => {
      for (const x of range(11)) b.box('lens', [2.6, .8, .02], [-15.45 + x * 3.09, 2.55, -8.07])
      for (const x of range(11)) b.box('alu', [2.72, .05, .05], [-15.45 + x * 3.09, 2.98, -8.06]).box('alu', [2.72, .05, .05], [-15.45 + x * 3.09, 2.12, -8.06]).box('alu', [.04, .86, .05], [-15.45 + x * 3.09, 2.55, -8.06])
    }} />
    {/* 後側頂部：桁架、風管、風機過濾單元 */}
    <Baked make={b => {
      for (const x of range(12)) b.box('grey', [.12, .2, 1.7], [-17 + x * 3.09, 3.5, -7.3], .02)
      b.box('grey', [34.3, .14, .12], [0, 3.52, -6.5], .02).box('alu', [33.6, .34, .5], [0, 3.82, -7.6], .05)
      for (const x of range(11)) b.box('white', [2.1, .14, 1.0], [-15.45 + x * 3.09, 3.52, -7.25], .02)
    }} />
    {/* 區域間矮玻璃隔屏 */}
    <Baked make={b => {
      for (const [x, z] of [[-8.3, -4.9], [1.2, -4.9], [8.6, -4.9], [7.6, 4.9], [-1.55, 4.9], [-9.35, 4.9]]) { for (const dz of [-2.9, -1, 1, 2.9]) b.box('alu', [.08, 1.15, .08], [x, .575, z + dz], .012); b.box('alu', [.08, .06, 5.9], [x, 1.17, z], .012).box('glass', [.025, .85, 5.75], [x, .66, z]) }
    }} />
    <Plate lines={['EPI → CHIP → DIE BOND → WIRE BOND']} a={[5.4, .28]} p={[-4, -.18, 8.315]} />
    <Plate lines={['SHIP ← TEST ← BURN-IN ← ALIGN']} a={[5.0, .28]} p={[5, -.18, 8.315]} />
  </group>
}
function Agvs() {
  return <group raycast={() => null}>{range(5).map(i => <Mover key={i} path={LOOP} speed={1.3} offset={i / 5}>
    <Baked make={b => {
      b.box('enamel', [.62, .2, .95], [0, .19, 0], .07).box('graphite', [.66, .07, .99], [0, .1, 0], .025).box('alu', [.54, .03, .8], [0, .305, 0], .008)
      for (const x of [-.29, .29]) for (const z of [-.32, .32]) b.cyl('rubber', [.09, .09, .07], [x, .09, z], 'x', 14)
      b.cyl('graphite', [.07, .07, .07], [0, .345, .34], 'y', 16).box('lime', [.2, .035, .01], [0, .2, .482])
      for (const x of [-.13, .13]) for (const z of [-.2, .08]) b.box('pcb', [.2, .03, .22], [x, .34, z]).box('alu', [.11, .06, .17], [x, .385, z], .012).box('gold', [.07, .016, .03], [x, .36, z + .1])
    }} />
  </Mover>)}</group>
}
const Scene = () => <group><Building /><Epi /><Fab /><DieBond /><WireBond /><Align /><BurnIn /><Test /><Shipping /><Agvs /></group>
const def: SceneDef = { Scene, pos: [8, 29, 33], target: [0, 0, .4], radius: 22, ground: -.37, aspect: 1.6 }
export default def
