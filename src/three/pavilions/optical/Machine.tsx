import { useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Box, Cyl, Mover, Part, reduced, type MatName, type V3 } from '../../kit'
import { Cut, Frame, Plate } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Baked, range, type Bag } from './bag'

/* 可插拔光模組剖面（概念示意，約放大 60 倍）。長軸沿 x：-x 光纖接口，+x 金手指。
   高度基準：底座 0、模組底 .62、電路板面 .935、上下殼分模面 1.0、光軸 1.08、上蓋內面 1.58 */
const AX = 1.08
const TXZ = [-.12, 0, .12, .24]          // 發射四通道在晶片與 V 溝的 z
const RXZ = [-.68, -.58, -.48, -.38]     // 接收四通道
const LX = [-.96, -.82, -.68, -.54]      // 四顆雷射的 x
const TXF = [3, 2, 1, 0].map(k => .11 + k * .045) // MPO 插芯內的光纖位置
const RXF = [0, 1, 2, 3].map(k => -.245 + k * .045)

/** 拆解時抬升（或平移）的子群組 */
function Lift({ by, children }: { by: V3; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), k = useRef(0)
  useFrame((_, dt) => {
    const t = useStage.getState().explode; k.current = reduced ? t : THREE.MathUtils.damp(k.current, t, 7, dt)
    g.current!.position.set(by[0] * k.current, by[1] * k.current, by[2] * k.current)
  })
  return <group ref={g}>{children}</group>
}

/* ---------- 外殼、拉環、展示座 ---------- */
function Housing() {
  return <Part id="housing" label={[2.05, .76, 1.04]} view={[-.4, .55, 1]} dist={12.5}>
    {/* 展示座與支架 */}
    <Box a={[9.0, .12, 2.9]} p={[.35, .06, 0]} m="white" bevel={.05} />
    <Baked make={b => {
      b.box('enamelDark', [8.8, .025, .05], [.35, .13, 1.34]).box('enamelDark', [8.8, .025, .05], [.35, .13, -1.34])
      for (const x of [-1.85, 1.75]) {
        b.box('alu', [.55, .05, 1.1], [x, .145, 0], .015).cyl('steel', [.09, .11, .42], [x, .37, 0], 'y', 24).box('alu', [.62, .06, 1.5], [x, .59, 0], .015)
        for (const dx of [-.2, .2]) for (const z of [-.42, .42]) b.cyl('darksteel', [.035, .035, .035], [x + dx, .185, z], 'y', 6)
        for (const z of [-.66, .66]) b.box('rubber', [.5, .03, .1], [x, .605, z], .008)
      }
    }} />
    <Plate lines={['OPTICAL TRANSCEIVER  ×60', 'CONCEPT MODEL']} a={[1.6, .12]} p={[.1, .06, 1.452]} />

    {/* 下殼：鋅合金壓鑄盆與前端插座 */}
    <Baked make={b => {
      b.box('alu', [5.3, .12, 2.0], [.3, .68, 0], .035)
      for (const s of [1, -1]) {
        b.box('alu', [5.2, .27, .1], [.25, .865, s * .95], .02)
        b.box('alu', [.95, .12, .58], [-2.825, .94, s * .71], .015)
        // 側邊滑軌與卡榫
        b.box('steel', [1.55, .09, .025], [-2.5, .82, s * 1.015], .006).box('darksteel', [.9, .022, .012], [-2.6, .82, s * 1.031])
        b.box('darksteel', [.16, .1, .06], [-.7, .84, s * 1.015], .02).box('darksteel', [.3, .05, .025], [-.35, .76, s * 1.008], .008)
        for (const x of [-.0, .55, 1.1, 1.65]) b.box('steel', [.22, .012, .006], [x, .905, s * 1.003])
      }
      b.box('alu', [.95, .28, 2.0], [-2.825, .76, 0], .03)
      for (const s of [1, -1]) {
        for (const x of [-1.9, -.2, 2.55]) b.cyl('steel', [.045, .045, .014], [x, .7, s * 1.004], 'z', 16).cyl('graphite', [.018, .018, .016], [x, .7, s * 1.005], 'z', 6)
        for (const i of range(7)) b.box('alu', [.035, .2, .02], [-3.15 + i * .09, .76, s * 1.004], .006)
      }
      b.box('alu', [.1, .125, 1.8], [2.9, .8, 0], .01)
    }} />
    <Plate lines={['4×100G PAM4 · 1310 nm', 'CLASS 1 LASER PRODUCT']} a={[1.15, .2]} p={[1.0, .775, 1.003]} />

    {/* 拉環：淺綠膠柄，沿兩側接到滑軌 */}
    <Baked make={b => {
      for (const s of [1, -1]) {
        b.box('enamel', [.62, .07, .07], [-3.45, .82, s * 1.05], .02)
        b.box('enamel', [.07, 1.0, .07], [-3.93, 1.26, s * 1.05], .02, [0, 0, .22])
        b.box('enamel', [.3, .07, .07], [-3.83, .82, s * 1.05], .025)
        b.cyl('chrome', [.028, .028, .03], [-3.25, .82, s * 1.09], 'z', 10)
      }
      b.box('enamel', [.2, .09, 2.17], [-4.07, 1.76, 0], .04)
      for (const z of range(9)) b.box('enamelDark', [.13, .012, .05], [-4.07, 1.808, -.64 + z * .16], .004)
    }} />

    {/* 上蓋：剖開前側上半 */}
    <Lift by={[0, 1.9, 0]}>
      <Cut at={[0, .988, -.14]} b={[0, 1, 0]}>
        <Baked make={b => {
          b.box('alu', [5.3, .11, 2.0], [.3, 1.635, 0], .035)
          for (const s of [1, -1]) {
            b.box('alu', [5.2, .59, .1], [.25, 1.295, s * .95], .02)
            b.box('alu', [.95, .31, .58], [-2.825, 1.155, s * .71], .015)
          }
          b.box('alu', [.95, .39, 2.0], [-2.825, 1.485, 0], .03)
          b.box('alu', [.1, .66, 1.8], [2.9, 1.275, 0], .01)
          b.box('alu', [.1, .38, 1.8], [-2.3, 1.4, 0], .01)
          b.box('alu', [.44, .36, .52], [.7, 1.42, 0], .02) // 上蓋內側散熱凸台
          b.box('alu', [.5, .28, .34], [-.82, 1.47, .63], .015) // 雷射區上方凸台
          for (const s of [1, -1]) b.box('steel', [4.6, .045, .07], [.05, 1.71, s * .95], .012) // 鎖扣滑軌
        }} />
        {/* 散熱鰭片 */}
        <Baked make={b => { for (const i of range(12)) b.box('alu', [3.3, .17, .06], [-.45, 1.775, -.825 + i * .15], .012) }} />
        <Baked shadow={false} make={b => {
          for (const x of [-2.75, 2.55]) for (const z of [-.72, .72]) { b.cyl('steel', [.085, .085, .02], [x, 1.695, z], 'y', 20).box('graphite', [.09, .012, .018], [x, 1.708, z]).box('graphite', [.018, .012, .09], [x, 1.708, z]) }
          // EMI 彈片
          for (const i of range(11)) b.box('chrome', [.2, .012, .09], [2.14, 1.705, -.75 + i * .15], .004, [0, 0, .09])
          for (const s of [1, -1]) for (const i of range(5)) b.box('chrome', [.2, .07, .012], [2.14, 1.12 + i * .11, s * 1.006], .004, [0, s * .05, 0])
          b.box('steel', [.26, .02, 1.85], [2.3, 1.69, 0], .005)
        }} />
      </Cut>
      <Plate lines={['400G DR4 MODULE', 'S/N 000-CONCEPT']} a={[.72, .3]} p={[1.6, 1.692, -.53]} r={[-Math.PI / 2, 0, 0]} />
    </Lift>
  </Part>
}

/* ---------- 光纖接口：插座內的多芯接頭、光纜與收線盤 ---------- */
const CABLE: V3[] = [[-3.98, AX, 0], [-4.35, AX, 0], [-4.9, 1.0, -.1], [-5.3, .72, -.4], [-5.44, .45, -.8], [-5.43, .31, -1.2]]
const SPOOL: V3 = [-4.9, 0, -1.2]
function FiberPort() {
  return <Part id="fiber-port" explode={[-1.7, .25, 0]} label={[-3.62, 1.52, .25]} view={[-.3, .75, 1]} dist={4.6}>
    <Cut at={[0, AX, .0]} b={[0, 1, 0]} reach={.8}>
      <Baked make={b => {
        // 接頭外殼（中空，剖面看得到插芯與光纖）
        for (const s of [1, -1]) b.box('teal', [1.05, .07, .78], [-3.02, AX + s * .148, 0], .02).box('teal', [1.05, .23, .08], [-3.02, AX, s * .35], .02)
        b.box('white', [.17, .22, .62], [-2.445, AX, 0], .012)
        for (const s of [1, -1]) b.box('blue', [.34, .05, .82], [-3.34, AX + s * .175, 0], .014).box('blue', [.34, .31, .05], [-3.34, AX, s * .39], .014)
        b.box('graphite', [.14, .3, .74], [-3.54, AX, 0], .02)
      }} />
      <Baked make={b => { b.cyl('yellow', [.07, .2, .42], [-3.8, AX, 0], 'x', 24); for (const i of range(4)) b.cyl('yellow', [.19 - i * .03, .19 - i * .03, .03], [-3.66 - i * .1, AX, 0], 'x', 24) }} />
    </Cut>
    {/* 12 芯光纖與導針（不受剖面影響） */}
    <Baked shadow={false} make={b => {
      for (const i of range(12)) { const z = (i - 5.5) * .045; b.tube(i < 4 || i > 7 ? 'cyan' : 'glass', [[-3.95, AX, z * .2], [-3.55, AX, z * .5], [-3.0, AX, z], [-2.355, AX, z]], .0085, 5) }
      for (const z of [-.285, .285]) b.cyl('chrome', [.022, .022, .34], [-2.5, AX, z], 'x', 12).ball('chrome', .022, [-2.33, AX, z])
    }} />
    {/* 光纜尾段與收線盤 */}
    <Baked make={b => {
      b.tube('yellow', CABLE, .06, 10)
      const [x, , z] = SPOOL
      b.cyl('white', [.66, .66, .06], [x, .03, z], 'y', 40).cyl('white', [.66, .66, .05], [x, .44, z], 'y', 40).cyl('alu', [.33, .33, .4], [x, .25, z], 'y', 32)
      b.cyl('enamel', [.1, .1, .12], [x, .52, z], 'y', 20).cyl('chrome', [.04, .04, .04], [x, .6, z], 'y', 8)
      for (const y of [.11, .18, .25, .32]) for (const R of [.39, .46, .53]) if (y < .3 || R < .5) b.ring('yellow', R, .034, [x, y, z])
      b.ring('yellow', .53, .06, [x, .31, z])
      for (const a of range(6)) b.box('graphite', [.14, .008, .05], [x + Math.cos(a * 1.047) * .24, .47, z - Math.sin(a * 1.047) * .24], 0, [0, a * 1.047, 0])
    }} />
    {/* 備用接頭：端面朝外，看得到纖芯陣列與導針 */}
    <Box a={[.5, .05, .36]} p={[-3.05, .145, 1.25]} m="alu" bevel={.012} /><Cyl a={[.05, .06, .13]} p={[-3.05, .225, 1.25]} m="steel" />
    <group position={[-3.05, .45, 1.25]} rotation={[0, 1.02, 0]}>
      <Baked make={b => {
        b.box('steel', [.36, .04, .34], [0, -.165, 0], .012)
        b.box('teal', [.42, .28, .72], [.05, 0, 0], .03).box('blue', [.14, .34, .8], [.24, 0, 0], .025).box('white', [.08, .2, .6], [-.2, 0, 0], .008)
        b.cyl('yellow', [.05, .11, .3], [.44, 0, 0], 'x', 16).tube('yellow', [[.55, 0, 0], [.72, -.03, 0], [.83, -.16, -.05], [.86, -.29, -.08]], .045, 8)
      }} />
      <Baked shadow={false} make={b => {
        for (const i of range(12)) b.cyl('cyan', [.016, .016, .006], [-.242, 0, (i - 5.5) * .037], 'x', 10)
        for (const z of [-.255, .255]) b.cyl('chrome', [.026, .026, .1], [-.29, 0, z], 'x', 12).ball('chrome', .026, [-.34, 0, z])
      }} />
    </group>
    <Plate lines={['MPO-12 END FACE']} a={[.56, .09]} p={[-2.45, .122, 1.33]} r={[-Math.PI / 2, 0, 0]} />
  </Part>
}

/* ---------- 透鏡與耦合：V 溝光纖陣列、透鏡陣列、隔離器、稜鏡 ---------- */
function vgroove(b: Bag, zs: number[], z0: number, z1: number) {
  const pts: [number, number][] = [[-z1, .985], [-z0, .985], [-z0, 1.085]]
  for (const z of [...zs].sort((a, c) => c - a)) pts.push([-z - .042, 1.085], [-z, 1.05], [-z + .042, 1.085])
  pts.push([-z1, 1.085])
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: .3, bevelEnabled: false })
  g.rotateY(Math.PI / 2); b.add('anod', g, [-2.3, 0, 0])
}
function LensCoupling() {
  return <Part id="lens-coupling" explode={[-.85, .8, 0]} label={[-2.1, 1.14, .4]} view={[.35, 1.05, 1]} dist={2.5}>
    <Baked make={b => {
      b.box('alu', [.66, .25, 1.24], [-2.02, .86, -.22], .008)
      vgroove(b, TXZ, -.2, .32); vgroove(b, RXZ, -.76, -.3)
      for (const z of [-.8, .37]) b.cyl('darksteel', [.028, .028, .03], [-1.74, .99, z], 'y', 6).cyl('darksteel', [.028, .028, .03], [-2.32, .99, z], 'y', 6)
      // 隔離器磁環外框（中空）
      for (const y of [1.0, 1.165]) b.box('darksteel', [.11, .035, .52], [-1.76, y, .06], .008)
      for (const z of [-.19, .31]) b.box('darksteel', [.11, .2, .035], [-1.76, 1.08, z], .008)
      // 稜鏡支柱
      for (const z of [-.77, -.29]) b.box('alu', [.09, .2, .035], [-1.49, 1.07, z], .008)
    }} />
    <Baked shadow={false} make={b => {
      TXZ.forEach((z, i) => b.tube('lens', [[-2.355, AX, TXF[i]], [-2.31, AX, TXF[i]], [-2.2, AX, z], [-1.99, AX, z]], .016, 6))
      RXZ.forEach((z, i) => b.tube('lens', [[-2.355, AX, RXF[i]], [-2.31, AX, RXF[i]], [-2.2, AX, z], [-1.99, AX, z]], .016, 6))
      // 透鏡陣列：玻璃條上排四顆半球
      for (const [zs, x] of [[TXZ, -1.885], [RXZ, -1.85]] as const) {
        b.box('lens', [.035, .13, .47], [x, AX, (zs[0] + zs[3]) / 2], .006)
        for (const z of zs) b.ball('lens', .042, [x + .022, AX, z], 10)
      }
      b.box('amberglass', [.09, .12, .46], [-1.76, 1.083, .06])
      b.box('glass', [.14, .05, .5], [-2.15, 1.125, .06], .006).box('glass', [.14, .05, .44], [-2.15, 1.125, -.53], .006)
      const tri = new THREE.ExtrudeGeometry(new THREE.Shape([[-.075, 1.035], [.075, 1.035], [.075, 1.185]].map(p => new THREE.Vector2(...p))), { depth: .42, bevelEnabled: false })
      b.add('lens', tri, [-1.49, 0, -.74])
    }} />
  </Part>
}

/* ---------- 雷射：TEC 致冷器、陶瓷次載板、四顆雷射晶粒、熱敏電阻 ---------- */
function Laser() {
  return <Part id="laser" explode={[0, .75, 1.35]} label={[-.5, .98, .95]} view={[.25, .85, 1]} dist={2.0}>
    <Baked make={b => {
      b.box('copper', [.76, .022, .46], [-.75, .946, .65], .006)
      b.box('white', [.7, .022, .4], [-.75, .968, .65], .004)
      for (const i of range(9)) for (const j of range(5)) b.box((i + j) % 2 ? 'copper' : 'graphite', [.045, .042, .045], [-1.03 + i * .07, 1.0, .5 + j * .075])
      b.box('white', [.7, .022, .4], [-.75, 1.032, .65], .004)
      b.box('shell', [.66, .022, .34], [-.75, 1.054, .635], .003)
      // 次載板金屬化墊
      for (const x of LX) b.box('gold', [.1, .004, .26], [x, 1.067, .58]).box('gold', [.045, .004, .05], [x + .048, 1.068, .77])
      b.box('gold', [.6, .004, .022], [-.75, 1.067, .782])
    }} />
    <Baked shadow={false} make={b => {
      LX.forEach(x => {
        b.box('graphite', [.07, .028, .2], [x, 1.083, .565], .004).box('gold', [.018, .005, .17], [x, 1.099, .57]).box('cyan', [.016, .012, .006], [x, 1.082, .462])
        b.ball('lens', .026, [x, 1.082, .41], 8)
        b.box('anod', [.06, .022, .045], [x, 1.079, .715], .003)
        for (const d of [-.02, .02]) b.wire([x + d * .3, 1.1, .6 + d * 2], [x + .048 + d * .5, 1.07, .77], .05)
        b.wire([x + .05, 1.07, .785], [x + .05, .943, .842], .06, .004)
      })
      b.box('lens', [.56, .03, .03], [-.75, 1.06, .41])
      // 熱敏電阻與 TEC 引線
      b.ball('ink', .024, [-.46, 1.085, .66]).wire([-.46, 1.085, .66], [-.36, .94, .66], .06, .0035, 'chrome').wire([-.46, 1.085, .66], [-.36, .94, .74], .08, .0035, 'chrome')
      b.wire([-1.1, .975, .72], [-1.22, .94, .76], .08, .011, 'red').wire([-1.1, .975, .58], [-1.22, .94, .58], .08, .011, 'graphite')
      for (const [x, z] of [[-1.22, .76], [-1.22, .58], [-.36, .66], [-.36, .74]]) b.box('gold', [.06, .006, .05], [x, .938, z])
      for (const x of LX) b.box('gold', [.04, .006, .035], [x + .05, .938, .845])
    }} />
  </Part>
}

/* ---------- 調變器：矽光晶片（馬赫–曾德爾分支臂與行波電極）與驅動晶片 ---------- */
const WG_Y = 1.0715
/** 第 i 通道：雷射光由前緣進入，轉向 -x，分成兩臂再合併，由左緣射出 */
const mzStart = (i: number): V3[] => [[LX[i], WG_Y, .355], [LX[i], WG_Y, TXZ[3 - i] + .06], [LX[i] - .02, WG_Y, TXZ[3 - i] + .02], [LX[i] - .06, WG_Y, TXZ[3 - i]], [-1.05, WG_Y, TXZ[3 - i]]]
function Modulator() {
  return <Part id="modulator" explode={[0, 1.05, 0]} label={[-.8, 1.1, .08]} view={[.1, 1.6, 1]} dist={2.35}>
    <Baked make={b => {
      b.box('alu', [1.2, .1, .59], [-1.07, .985, .075], .012)
      b.box('ink', [1.18, .032, .57], [-1.07, 1.051, .075], .003)
      // 驅動晶片
      b.box('shell', [.3, .03, .56], [-.25, .95, .075], .004).box('graphite', [.24, .065, .5], [-.25, .998, .075], .008)
    }} />
    <Baked shadow={false} make={b => {
      for (let i = 0; i < 4; i++) {
        const z = TXZ[3 - i]
        b.path('cyan', mzStart(i), .0065, .05)
        for (const s of [1, -1]) {
          b.tube('cyan', [[-1.05, WG_Y, z], [-1.11, WG_Y, z + s * .027], [-1.16, WG_Y, z + s * .03]], .0055).tube('cyan', [[-1.16, WG_Y, z + s * .03], [-1.46, WG_Y, z + s * .03]], .0055).tube('cyan', [[-1.46, WG_Y, z + s * .03], [-1.51, WG_Y, z + s * .027], [-1.56, WG_Y, z]], .0055)
          b.box('gold', [.29, .006, .012], [-1.31, 1.07, z + s * .047])
        }
        b.tube('cyan', [[-1.56, WG_Y, z], [-1.66, WG_Y, z]], .0065)
        b.box('gold', [.29, .006, .026], [-1.31, 1.07, z])
        // 電極引到晶片右緣的打線墊
        b.path('gold', [[-1.16, 1.07, z + .047], [-1.1, 1.07, z + .058], [-.53, 1.07, z + .058]], .0035)
        b.box('gold', [.05, .006, .035], [-.52, 1.07, z + .058])
        b.wire([-.52, 1.073, z + .058], [-.34, 1.031, z + .03], .06)
        b.wire([-.16, 1.031, z + .02], [-.02, .94, z + .02], .06)
        b.box('gold', [.045, .006, .032], [-.02, .938, z + .02])
      }
      for (const x of range(9)) b.box('gold', [.035, .005, .035], [-1.52 + x * .12, 1.069, -.18])
      for (const x of range(3)) b.box('brass', [.06, .04, .034], [-.34 + x * .09, .955, -.25], .004)
    }} />
  </Part>
}

/* ---------- 光偵測器與放大器：PD 陣列、TIA 晶片、打線 ---------- */
function Photodetector() {
  return <Part id="photodetector" explode={[0, .75, -1.35]} label={[-1.45, 1.38, -.68]} view={[.15, 1.5, 1]} dist={2.1}>
    <Baked make={b => {
      b.box('white', [1.06, .04, .54], [-1.13, .955, -.53], .006)
      b.box('graphite', [.16, .025, .46], [-1.49, .988, -.53], .003)
      b.box('ink', [.32, .05, .46], [-1.07, 1.0, -.53], .006)
      b.box('shell', [.16, .03, .46], [-.72, .99, -.53], .004)
    }} />
    <Baked shadow={false} make={b => {
      for (const z of RXZ) {
        b.ring('gold', .026, .006, [-1.49, 1.003, z]).cyl('lens', [.02, .02, .006], [-1.49, 1.003, z], 'y', 14).box('gold', [.026, .004, .026], [-1.44, 1.002, z])
        b.wire([-1.44, 1.006, z], [-1.2, 1.028, z], .065)
        for (const d of [-.022, .022]) b.box('gold', [.028, .005, .026], [-1.2, 1.028, z + d])
        b.wire([-.95, 1.028, z], [-.76, 1.008, z], .06).box('gold', [.03, .005, .03], [-.95, 1.028, z]).box('gold', [.03, .004, .03], [-.76, 1.007, z])
        b.path('gold', [[-.73, 1.007, z], [-.66, 1.007, z]], .004).wire([-.66, 1.008, z], [-.54, .94, z], .05).box('gold', [.04, .006, .032], [-.54, .938, z])
      }
      for (const x of range(5)) for (const z of [-.745, -.315]) b.box('gold', [.026, .004, .02], [-1.19 + x * .055, 1.027, z])
      for (const x of range(4)) b.box('brass', [.055, .045, .035], [-.9 + x * .085, .958, -.82], .004).box('chrome', [.014, .048, .037], [-.928 + x * .085, .958, -.82])
    }} />
  </Part>
}

/* ---------- 訊號處理晶片：BGA 錫球、基板、黑色封裝、導熱墊 ---------- */
function Dsp() {
  return <Part id="dsp" explode={[0, 1.0, 0]} label={[.72, 1.34, .36]} view={[.45, .8, 1]} dist={3.1}>
    <Baked make={b => { for (const i of range(16)) for (const j of range(15)) if (i < 3 || i > 12 || j < 3 || j > 11) b.ball('chrome', .022, [.15 + i * .0735, .955, -.515 + j * .0735], 6) }} />
    <Cut at={[.72, 1.0, .02]} a={[1, 0, 0]} b={[0, 0, 1]} reach={.7}>
      <Baked make={b => {
        b.box('enamelDark', [1.24, .05, 1.14], [.7, 1.0, 0], .006)
        b.box('graphite', [.86, .11, .86], [.7, 1.08, 0], .012)
        b.box('blue', [.6, .1, .62], [.7, 1.186, 0], .012)
      }} />
    </Cut>
    <Box a={[.4, .024, .4]} p={[.7, 1.037, 0]} m="chrome" />
    <Baked shadow={false} make={b => {
      for (const i of range(11)) for (const s of [1, -1]) { b.box('brass', [.05, .03, .03], [.2 + i * .1, 1.038, s * .505], .003) }
      for (const i of range(7)) for (const x of [.18, 1.22]) b.box('brass', [.03, .03, .055], [x, 1.038, -.33 + i * .11], .003)
      b.cyl('chrome', [.026, .026, .004], [.33, 1.138, -.36], 'y', 12)
      // 周圍去耦電容
      for (const i of range(14)) for (const s of [1, -1]) b.box('wood', [.045, .045, .07], [.1 + i * .09, .958, s * .65], .004).box('chrome', [.047, .047, .016], [.1 + i * .09, .958, s * .65 + .032])
      for (const i of range(9)) b.box('wood', [.07, .045, .045], [1.39, .958, -.48 + i * .12], .004)
      // 電感與時脈振盪器
      for (const z of [-.5, -.16]) { b.box('graphite', [.25, .14, .25], [1.66, 1.005, z], .03).cyl('copper', [.075, .075, .014], [1.66, 1.08, z], 'y', 20).box('chrome', [.04, .02, .28], [1.66, .942, z]) }
      b.box('gold', [.34, .012, .22], [1.66, .941, .25]).box('chrome', [.3, .09, .18], [1.66, .992, .25], .035)
    }} />
    <Plate lines={['PAM4 DSP']} a={[.34, .072]} p={[.47, 1.082, .432]} />
    <Plate lines={['XTAL']} a={[.18, .06]} p={[1.66, 1.038, .25]} r={[-Math.PI / 2, 0, 0]} fg="#23302f" bg="#dfe3df" />
  </Part>
}

/* ---------- 金手指與電路板、插入的主機板連接器 ---------- */
const FZ = range(17).map(i => -.72 + i * .09)
function GoldFinger() {
  return <Part id="gold-finger" explode={[0, .5, 0]} label={[3.25, 1.3, .66]} view={[.7, .85, 1]} dist={6}>
    <Baked make={b => {
      b.box('pcb', [4.6, .07, 1.72], [.62, .9, 0], .004)
      b.box('pcb', [.7, .07, 1.6], [3.27, .9, 0], .004)
    }} />
    <Baked shadow={false} make={b => {
      FZ.forEach((z, i) => {
        const long = i % 2 === 0, len = long ? .46 : .4
        for (const y of [.937, .863]) b.box('gold', [len, .007, .056], [3.615 - (long ? 0 : .012) - len / 2, y, z], .002)
      })
      // 高速差動走線：金手指 → DSP
      for (const s of [1, -1]) for (const i of range(4)) for (const d of [0, .028]) {
        const zf = s * (.12 + i * .17) + d, zd = s * (.08 + i * .11) + d
        b.path('gold', [[3.16, .9375, zf], [2.3 + i * .08, .9375, zf], [1.92 + i * .08, .9375, zd], [1.36, .9375, zd]], .0048, .08, 4)
      }
      for (const s of [1, -1]) for (const i of range(4)) b.path('copper', [[.05, .9375, s * (.08 + i * .1)], [-.1, .9375, s * (.08 + i * .1)]], .0048, .02, 4)
      for (const i of range(5)) b.path('copper', [[2.5 + i * .05, .9375, .34], [2.5 + i * .05, .9375, .08 - i * .02], [2.9, .9375, -.02 - i * .05]], .004, .06, 4)
      // 過孔
      for (const i of range(30)) for (const z of [-.8, .8]) b.cyl('gold', [.018, .018, .006], [-1.55 + i * .15, .937, z], 'y', 8).cyl('ink', [.008, .008, .008], [-1.55 + i * .15, .937, z], 'y', 6)
      for (const i of range(6)) for (const j of range(4)) b.cyl('gold', [.014, .014, .006], [2.55 + i * .07, .937, -.34 + j * .07], 'y', 8)
      // 被動元件
      const rc = (x: number, z: number, along = false) => { b.box(along ? 'graphite' : 'wood', along ? [.035, .025, .07] : [.07, .03, .035], [x, .95, z]).box('chrome', along ? [.037, .027, .014] : [.014, .032, .037], [x + (along ? 0 : .034), .95, z + (along ? .034 : 0)]).box('chrome', along ? [.037, .027, .014] : [.014, .032, .037], [x - (along ? 0 : .034), .95, z - (along ? .034 : 0)]) }
      for (const i of range(8)) { rc(-.45 + i * .06, .5, true); rc(-.45 + i * .06, -.66, true); rc(1.95 + i * .1, -.72) }
      for (const i of range(6)) { rc(-.06, -.42 + i * .17); rc(2.75, -.5 + i * .09); rc(2.5, .6 + i * .03, true) }
    }} />
    {/* 微控制器與電源晶片 */}
    <Baked make={b => {
      const chip = (x: number, z: number, w: number, n: number) => {
        b.box('graphite', [w, .075, w], [x, .985, z], .008)
        for (let i = 0; i < n; i++) { const q = -w / 2 + (i + .5) * w / n; for (const s of [1, -1]) { b.box('chrome', [.018, .014, .06], [x + q, .945, z + s * (w / 2 + .02)]); b.box('chrome', [.06, .014, .018], [x + s * (w / 2 + .02), .945, z + q]) } }
      }
      chip(2.14, .53, .36, 8); chip(2.14, -.45, .26, 5); chip(-.34, -.48, .22, 4)
      b.cyl('lime', [.026, .026, .04], [2.62, .955, .74], 'y', 10)
    }} />
    <Plate lines={['MCU']} a={[.24, .09]} p={[2.14, 1.0235, .53]} r={[-Math.PI / 2, 0, 0]} />
    {/* 主機板與半剖連接器：拆解時留在原位 */}
    <Lift by={[0, -.5, 0]}>
      <Baked make={b => {
        b.box('pcb', [1.5, .07, 2.5], [4.1, .665, 0], .004)
        for (const x of [3.65, 4.55]) for (const z of [-.95, .95]) b.cyl('steel', [.05, .05, .52], [x, .38, z], 'y', 12).cyl('darksteel', [.085, .085, .04], [x, .14, z], 'y', 6).cyl('chrome', [.05, .05, .025], [x, .712, z], 'y', 6)
        for (const i of range(14)) for (const d of [0, .03]) b.path('gold', [[3.98, .702, -.62 + i * .095 + d], [4.2 + (i % 3) * .03, .702, -.62 + i * .095 + d], [4.45, .702, -1.0 + i * .15 + d], [4.82, .702, -1.0 + i * .15 + d]], .004, .06, 4)
        for (const i of range(7)) b.box('wood', [.07, .035, .04], [4.62, .718, -.75 + i * .25], .004)
      }} />
      <Cut at={[0, .5, .02]} b={[0, 1, 0]} reach={1.4}>
        <Baked make={b => {
          b.box('graphite', [.58, .16, 1.86], [3.73, .78, 0], .015)     // 下顎
          b.box('graphite', [.58, .16, 1.86], [3.73, 1.035, 0], .015)   // 上顎
          b.box('graphite', [.26, .1, 1.86], [3.895, .9, 0], .004)
          for (const z of [-.89, .89]) b.box('graphite', [.33, .1, .09], [3.6, .9, z], .004)
          b.box('steel', [.66, .03, 1.96], [3.73, 1.13, 0], .008)
          for (const z of [-.98, .98]) b.box('steel', [.66, .42, .03], [3.73, .93, z], .008)
        }} />
      </Cut>
      <Baked shadow={false} make={b => {
        for (const z of FZ) {
          b.tube('gold', [[3.47, .99, z], [3.56, .944, z], [3.66, .95, z], [3.76, .97, z]], .011, 5)
          b.tube('gold', [[3.47, .822, z], [3.56, .856, z], [3.66, .85, z], [3.76, .83, z]], .011, 5)
          b.path('gold', [[3.95, .9, z], [4.02, .9, z], [4.02, .702, z], [4.09, .702, z]], .01, .03, 5)
        }
      }} />
    </Lift>
  </Part>
}

/* ---------- 共同封裝光引擎（對照模型）：交換晶片四周排十六顆光引擎 ---------- */
const CPO: V3 = [1.0, 0, -4.3]
const CH = .95 // 對照模型展示座加高，才不會被前面的模組擋住
const SIDE = [-.57, -.19, .19, .57]
const EP: [number, number, number][] = [ // [x, z, 朝外角度]，四邊各 4 顆，共 16 顆
  ...SIDE.map(x => [x, -1.0, Math.PI] as [number, number, number]),
  ...SIDE.map(z => [-1.0, z, -Math.PI / 2] as [number, number, number]),
  ...SIDE.map(x => [x, 1.0, 0] as [number, number, number]),
  ...[...SIDE].reverse().map(z => [1.0, z, Math.PI / 2] as [number, number, number]),
]
const PX = range(16).map(i => -1.6875 + i * .225)
const PZ = 1.78
/** 每顆光引擎到面板接頭的光纖帶走線：後排、左排繞左側，前排直走，右排繞右側，互不交叉 */
const ROUTE: V3[][] = EP.map(([x, z], i) => {
  const y = .898 + (i % 3) * .012, to = i < 4 ? PX[3 - i] : PX[i], end: V3[] = [[to, y + .03, PZ - .2], [to, 1.0, PZ - .06]]
  if (i < 4) return [[x, .9, z - .18], [x, y, -1.3 - i * .09], [-1.68 - i * .07, y, -1.3 - i * .09], [-1.68 - i * .07, y, 1.25], ...end]
  if (i < 8) return [[x - .18, .9, z], [-1.55 + (i - 4) * .07, y, z], [-1.55 + (i - 4) * .07, y, 1.25], ...end]
  if (i < 12) return [[x, .9, z + .18], [x, y, z + .36], ...end]
  return [[x + .18, .9, z], [1.34 + (i - 12) * .06, y, z], [1.34 + (i - 12) * .06, y, 1.25], ...end]
})
/** 外置雷射：一條幹線送到晶片外圍的環，再分支進每顆光引擎 */
const R = .76 // 環的半寬，在晶片上蓋與光引擎之間
const LASERFIB: V3[] = [[2.28, .97, .62], [2.28, .98, -.2], [1.8, .97, -.95], [1.05, .95, -.98], [R, .9, -R]]
const LASERRING: V3[] = [[R, .9, -R], [-R, .9, -R], [-R, .9, R], [R, .9, R], [R, .9, -R]]
const STUBS: V3[][] = EP.map(([x, z, a]) => Math.abs(Math.sin(a)) < .5 ? [[x, .9, Math.sign(z) * R], [x, .9, z * .86]] : [[Math.sign(x) * R, .9, z], [x * .86, .9, z]])
function Engine({ x, z, a }: { x: number; z: number; a: number }) {
  return <group position={[x, .852, z]} rotation={[0, a, 0]}>
    <Baked make={b => {
      b.box('white', [.34, .035, .36], [0, .018, 0], .006)
      b.box('ink', [.24, .035, .16], [0, .053, -.06], .004).box('graphite', [.13, .03, .09], [-.06, .05, .09], .004)
      b.box('teal', [.24, .07, .08], [0, .07, .15], .012)
    }} />
    <Baked shadow={false} make={b => { for (const i of range(5)) b.box('gold', [.02, .006, .1], [-.1 + i * .05, .073, -.06]); for (const i of range(3)) b.box('brass', [.035, .022, .025], [.08, .048, .045 + i * .035]) }} />
  </group>
}
function CpoEngine() {
  const led = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) led.current!.visible = Math.sin(clock.elapsedTime * 2.6) > -.3 })
  return <Part id="cpo-engine" explode={[1.6, .35, -1.2]} label={[CPO[0] - 1.45, 1.05 + CH, CPO[2] - .3]} view={[.12, 1.15, 1]} dist={7.6}>
    <group position={CPO}>
      {/* 展示座與大載板 */}
      <Box a={[5.0, .12, 3.9]} p={[.25, .06, .05]} m="white" bevel={.05} />
      <Baked make={b => {
        for (const x of [-1.7, 1.7]) for (const z of [-1.4, 1.4]) b.cyl('steel', [.07, .07, .6 + CH], [x, .42 + CH / 2, z], 'y', 16).cyl('darksteel', [.12, .12, .04], [x, .14, z], 'y', 24)
        for (const x of [-1.7, 1.7]) b.box('alu', [.07, .06, 2.8], [x, .5 + CH / 2, 0], .012)
        b.box('alu', [3.4, .06, .07], [0, .5 + CH / 2, -1.4], .012)
      }} />
      <group position={[0, CH, 0]}>
      <Baked make={b => {
        for (const x of [-1.7, 1.7]) for (const z of [-1.4, 1.4]) b.cyl('chrome', [.05, .05, .03], [x, .815, z], 'y', 6)
        b.box('pcb', [3.9, .08, 3.5], [-.0, .76, .05], .006).box('pcb', [.7, .08, 1.7], [2.3, .76, .75], .006)
        b.box('enamelDark', [2.5, .05, 2.5], [0, .827, 0], .006)
      }} />
      <Baked shadow={false} make={b => {
        for (const [x, z, a] of EP) for (const i of range(5)) { const o = -.1 + i * .05; if (Math.abs(Math.sin(a)) < .5) b.box('copper', [.012, .005, .2], [x + o, .855, z * .72]); else b.box('copper', [.2, .005, .012], [x * .72, .855, z + o]) }
        for (const i of range(22)) for (const s of [1, -1]) { b.box('wood', [.04, .03, .06], [-.6 + i * .057, .868, s * .63], .003) }
        for (const [x, z] of [[-1, 1], [1, 1], [-1, -1]]) for (const d of [0, .17]) b.box('graphite', [.13, .1, .13], [x * (.93 + d), .85, z * 1.1], .02) // 角落電容（右後角留給雷射光纖）
        for (const i of range(20)) b.cyl('chrome', [.025, .025, .06], [-1.45 + i * .15, .83, -1.66], 'y', 8)
      }} />
      {EP.map(([x, z, a], i) => <Lift key={i} by={[Math.sin(a) * .12, .3, Math.cos(a) * .12]}><Engine x={x} z={z} a={a} /></Lift>)}
      {/* 中央交換晶片與半剖上蓋 */}
      <Baked make={b => {
        b.box('shell', [1.14, .04, 1.14], [0, .87, 0], .004)
        b.box('graphite', [.72, .06, .72], [0, .92, 0], .006)
        for (const x of [-.405, .405]) for (const z of [-.25, 0, .25]) b.box('ink', [.075, .045, .2], [x, .912, z], .004)
      }} />
      <Baked shadow={false} make={b => { for (const i of range(9)) for (const j of range(9)) b.box('teal', [.05, .004, .05], [-.28 + i * .07, .952, -.28 + j * .07]) }} />
      <Lift by={[0, .65, 0]}>
        <Cut at={[0, .9, 0]} a={[0, 0, 1]} b={[1, 0, 0]} reach={1.0}>
          <Frame a={[1.16, .1, 1.16]} th={.12} p={[0, .94, 0]} m="alu" />
          <Baked make={b => { b.box('alu', [1.16, .07, 1.16], [0, 1.025, 0], .012); for (const i of range(9)) b.box('alu', [.9, .1, .035], [0, 1.11, -.4 + i * .1], .006) }} />
        </Cut>
      </Lift>
      {/* 光纖帶 */}
      <Baked make={b => {
        for (const r of ROUTE) b.path('yellow', r, .021, .11, 6)
        b.path('blue', LASERFIB, .022, .14, 8).path('blue', LASERRING, .017, .08, 8)
        for (const q of STUBS) b.tube('blue', q, .012, 8)
      }} />
      {/* 前面板接頭 */}
      <Baked make={b => {
        b.box('alu', [3.7, .06, .12], [0, .81, PZ + .04], .015).box('alu', [3.7, .09, .1], [0, 1.135, PZ + .04], .02)
        for (const i of range(17)) b.box('alu', [.04, .3, .08], [-1.8 + i * .225, .97, PZ + .04], .01)
        for (const x of PX) b.box('teal', [.17, .15, .17], [x, 1.0, PZ + .06], .015).box('graphite', [.11, .07, .02], [x, 1.0, PZ + .148]).box('chrome', [.022, .04, .02], [x - .068, 1.0, PZ + .15]).box('chrome', [.022, .04, .02], [x + .068, 1.0, PZ + .15])
      }} />
      {/* 外置雷射模組：可從面板抽換 */}
      <Baked make={b => {
        b.box('steel', [.56, .24, 1.15], [2.28, .93, 1.2], .025)
        for (const i of range(8)) b.box('alu', [.5, .07, .045], [2.28, 1.08, .76 + i * .1], .008)
        b.box('graphite', [.5, .2, .05], [2.28, .93, 1.8], .008).box('enamel', [.3, .05, .12], [2.28, .86, 1.87], .015).cyl('blue', [.05, .05, .1], [2.28, .97, .6], 'z', 12)
      }} />
      <group ref={led}><Box a={[.045, .045, .02]} p={[2.42, .96, 1.832]} m="lime" shadow={false} /></group>
      <Plate lines={['EXT. LASER SOURCE']} a={[.9, .11]} p={[2.563, .93, 1.2]} r={[0, Math.PI / 2, 0]} />
      </group>
      <Plate lines={['CO-PACKAGED OPTICS', 'SWITCH · REFERENCE MODEL (NOT TO SCALE)']} a={[2.3, .11]} p={[.25, .06, 2.002]} />
    </group>
  </Part>
}

/* ---------- 訊號脈衝：暖黃＝電訊號，青＝發射光，紫＝接收光 ---------- */
type Route = { path: V3[]; m: MatName; n: number; speed: number; a: V3 }
const E: V3 = [.075, .02, .03], L: V3 = [.05, .028, .028]
const up = (v: V3, dy = .012): V3 => [v[0], v[1] + dy, v[2]]
const PULSES: Route[] = [
  // 電：金手指 → DSP → 驅動晶片
  { path: [[3.5, .95, .29], [2.38, .95, .29], [2.0, .95, .19], [1.34, .95, .19]], m: 'amber', n: 4, speed: .7, a: E },
  { path: [[1.34, .95, -.19], [2.0, .95, -.19], [2.38, .95, -.29], [3.5, .95, -.29]], m: 'amber', n: 4, speed: .7, a: E },
  { path: [[.1, .95, .18], [-.08, .95, .14], [-.25, 1.05, .14], [-.52, 1.09, .12]], m: 'amber', n: 2, speed: .4, a: E },
  { path: [[-1.0, 1.045, -.48], [-.73, 1.03, -.48], [-.54, .96, -.46], [.1, .95, -.28]], m: 'amber', n: 3, speed: .4, a: E },
  // 發射光：雷射 → 調變器 → 透鏡 → 光纖
  ...[0, 1, 2, 3].map(i => ({ path: [[LX[i], 1.09, .46], ...mzStart(i).map(v => up(v)), [-1.66, 1.084, TXZ[3 - i]], [-1.99, AX, TXZ[3 - i]], [-2.2, AX, TXZ[3 - i]], [-2.32, AX, TXF[3 - i]], [-3.0, AX, TXF[3 - i]]] as V3[], m: 'cyan' as MatName, n: 4, speed: .55, a: L })),
  // 接收光：光纖 → 透鏡 → 稜鏡 → 偵測器
  ...[0, 1, 2, 3].map(i => ({ path: [[-3.0, AX, RXF[i]], [-2.32, AX, RXF[i]], [-2.2, AX, RXZ[i]], [-1.49, AX, RXZ[i]], [-1.49, 1.012, RXZ[i]]] as V3[], m: 'euv' as MatName, n: 2, speed: .55, a: L })),
]
const OUTER: V3[] = CABLE.map(v => [v[0], v[1] + .062, v[2]])
const OUTER_IN: V3[] = [...OUTER].reverse().map(v => [v[0], v[1], v[2] + .05])
function Pulses() {
  const show = useStage(s => s.explode < .05)
  if (!show) return null
  const run = ({ path, m, n, speed, a }: Route, k: number) => range(n).map(i => <Mover key={k + '-' + i} path={path} speed={speed} offset={(i + k * .13) / n % 1}><Box a={[a[2], a[1], a[0]]} m={m} shadow={false} /></Mover>)
  return <group raycast={() => null}>
    {PULSES.map(run)}
    {run({ path: OUTER, m: 'cyan', n: 3, speed: .6, a: [.14, .045, .06] }, 20)}
    {run({ path: OUTER_IN, m: 'euv', n: 2, speed: .6, a: [.14, .045, .06] }, 21)}
    {/* 青＝送出（光引擎→面板），紫＝接收（面板→光引擎） */}
    <group position={[CPO[0], CH, CPO[2]]}>{[0, 2, 4, 6, 9, 11, 13, 15].map((i, k) => { const path = ROUTE[i].map(v => up(v, .022)); return run({ path: k % 2 ? path.reverse() : path, m: k % 2 ? 'euv' : 'cyan', n: 2, speed: .8, a: [.11, .02, .035] }, 30 + i) })}</group>
  </group>
}

function Scene() {
  return <group>
    <Housing /><FiberPort /><LensCoupling /><Laser /><Modulator /><Photodetector /><Dsp /><GoldFinger /><CpoEngine /><Pulses />
  </group>
}
const def: SceneDef = { Scene, pos: [-2.35, 7.2, 11.0], target: [-.1, .85, -1.55], aspect: 1.58, radius: 7, ground: -.002 }
export default def
