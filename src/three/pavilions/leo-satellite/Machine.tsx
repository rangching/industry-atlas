import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Many, Part, Pipe, Prism, Ring, Spin, reduced, type V3 } from '../../kit'
import { Aim, Bolts, Cut, Flange, Plate, Strut, Turn, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'
import { Blanket, Cone, Dish, Honeycomb, ManyG, Slide, SmallNoShadow, range } from './bits'

/* 低軌通訊衛星（通用外形的教學模型，非任何實際產品）。
   本體座標：+z＝對地面（天線）、−z＝天頂、±x＝兩翼太陽能板。整星以分離環坐在展示支架上，對地面微微前傾。
   太陽電池面繞翼軸轉到幾乎和對地面垂直（追日，示意太陽在側上方），支架旁的兩支箭頭標出地球與太陽方向。
   剖開：拿掉右前上角（x＞0、z＞0），露出電腦與電池（上層）、反作用輪與推進劑瓶（下層）。 */
const W = 3.9, H = 2.5, D = 1.3, T = .08          // 本體寬、高、深、板厚
const TILT = .1                                     // 對地面前傾角（rad）
const FLOOR = -2.75
const CX = -.05, CZ = .05                           // 本體剖切面位置
const RING_X = -.45                                 // 分離環中心
const SUN = -1.5                                    // 兩翼繞翼軸的轉角：電池面由 +z（對地）轉向上方追日

/** 對地面右半的外觀：檢修蓋（門縫、螺絲、把手）、百葉散熱窗、遙測天線、銘牌（剖開時一併移除） */
function Hatches() {
  const z = D / 2 + .002, cut = useStage(s => s.cut)
  const slats = useMemo(() => range(11).map(i => [.72, -.86 + i * .062, z + .012] as V3), [])
  const screw = useMemo(() => new THREE.CylinderGeometry(.016, .016, .012, 8).rotateX(Math.PI / 2), [])
  const boxes: [number, number, number, number][] = [[1.0, .48, 1.66, .98], [.72, -.55, .98, .82], [1.56, -.55, .56, .82]]
  const at = useMemo(() => boxes.flatMap(([x, y, w, h]) => [-1, 0, 1].flatMap(i => [-1, 1].map(j => [x + i * (w / 2 - .06), y + j * (h / 2 - .06), z + .016] as V3))), [])
  return <>
    {boxes.map(([x, y, w, h]) => <group key={`${x}${y}`}><Box a={[w + .026, h + .026, .006]} p={[x, y, z]} m="graphite" /><Box a={[w, h, .014]} p={[x, y, z + .004]} m="white" bevel={.006} /></group>)}
    <ManyG g={screw} at={at} m="darksteel" />
    <Box a={[.84, .7, .006]} p={[.72, -.55, z + .012]} m="graphite" /><Many a={[.82, .03, .02]} at={slats} m="alu" />
    {[.36, 1.64].map(x => <group key={x}><Box a={[.035, .28, .035]} p={[x, .48, z + .055]} m="chrome" bevel={.012} />{[-.12, .12].map(y => <Box key={y} a={[.03, .03, .05]} p={[x, .48 + y, z + .03]} m="chrome" />)}</group>)}
    <Box a={[.035, .24, .035]} p={[1.74, -.55, z + .05]} m="chrome" bevel={.012} />
    {!cut && <Plate lines={['EQUIPMENT BAY', 'ACCESS PANEL']} a={[.54, .16]} p={[1.0, .55, z + .014]} />}
    <Flange r={.11} h={.035} n={8} axis="z" p={[.2, 1.08, z + .012]} m="alu" /><Turn pts={[[0, 0], [.06, 0], [.045, .04], [0, .055]]} axis="z" p={[.2, 1.08, z + .02]} m="gold" seg={28} />
  </>
}

/* ---------- 本體：蜂巢夾層板、隔熱毯、散熱面、分離環 ---------- */
function Structure() {
  const rim = useMemo(() => {
    const o: V3[] = []
    for (let i = 0; i <= 16; i++) { const x = -W / 2 + .08 + i * (W - .16) / 16; o.push([x, H / 2 - .06, D / 2 + .006], [x, -H / 2 + .06, D / 2 + .006]) }
    for (let j = 1; j <= 9; j++) { const y = -H / 2 + .06 + j * (H - .12) / 10; o.push([-W / 2 + .06, y, D / 2 + .006], [W / 2 - .06, y, D / 2 + .006]) }
    return o
  }, [])
  const screws = useMemo(() => new THREE.CylinderGeometry(.017, .017, .012, 8).rotateX(Math.PI / 2), [])
  const osr = useMemo(() => range(9).flatMap(i => range(4).map(j => [-.72 + i * .085, H / 2 + .012, -.56 + j * .105] as V3)), [])
  const sh = D / 2 - .011, ih = D / 2 - T + .011    // 外、內面板中心
  return <Part id="structure" label={[-.08, -1.14, .72]} view={[.3, .26, 1]} dist={6.4}>
    {/* 對地面蜂巢板：外蒙皮、蜂巢芯、內蒙皮錯開切，切口露出六角格 */}
    <Cut at={[CX - .2, 0, CZ]} a={[1, 0, 0]} b={[0, 0, 1]}>
      <Box a={[W, H, .022]} p={[0, 0, sh]} m="white" />
      <ManyG g={screws} at={rim} m="darksteel" />
      <Hatches />
    </Cut>
    <Cut at={[CX + .08, 0, CZ]} a={[1, 0, 0]} b={[0, 0, 1]}>
      <Box a={[W / 2 + CX - .2, H - .02, D / 2 - sh + .02 + .016]} p={[(-W / 2 + CX - .2) / 2, 0, (sh + ih) / 2]} m="grey" />
      <Honeycomb w={.3} h={H - .04} d={sh - ih - .02} r={.075} m="brass" p={[CX - .05, 0, (sh + ih) / 2]} />
      <Box a={[.3, H - .04, .004]} p={[CX - .05, 0, ih + .013]} m="graphite" />
      <Box a={[W / 2 - CX - .08, H - .02, sh - ih - .02]} p={[(W / 2 + CX + .08) / 2, 0, (sh + ih) / 2]} m="grey" />
      <Box a={[W, H, .022]} p={[0, 0, ih]} m="alu" />
    </Cut>
    {/* 頂、底、右側板（右前部切開）；背板、左側板完整 */}
    <Cut at={[CX, 0, CZ]} a={[1, 0, 0]} b={[0, 0, 1]}>
      {[1, -1].map(s => <Box key={s} a={[W, T, D - T * 2]} p={[0, s * (H / 2 - T / 2), 0]} m="alu" bevel={.012} />)}
      <Box a={[T, H - T * 2, D - T * 2]} p={[W / 2 - T / 2, 0, 0]} m="alu" bevel={.012} />
    </Cut>
    <Box a={[W, H, T]} p={[0, 0, -D / 2 + T / 2]} m="alu" bevel={.012} />
    <Box a={[T, H - T * 2, D - T * 2]} p={[-W / 2 + T / 2, 0, 0]} m="alu" bevel={.012} />
    {/* 內部：中層甲板、角柱、加強肋 */}
    <Box a={[W / 2 - T + .02, .045, D - T * 2 - .1]} p={[(W / 2 - T - .02) / 2, .08, -.05]} m="alu" bevel={.006} />
    <Box a={[.05, H - T * 2, D - T * 2]} p={[-.14, 0, 0]} m="grey" bevel={.008} />
    {[[W / 2 - .13, -D / 2 + .13], [.02, -D / 2 + .13]].map(([x, z]) => <Box key={x} a={[.07, H - T * 2, .07]} p={[x, 0, z]} m="darksteel" bevel={.01} />)}
    <Many a={[.03, H - .3, .02]} at={[.5, 1.0, 1.5].map(x => [x, 0, -D / 2 + T + .012] as V3)} m="steel" />
    {/* 隔熱毯 */}
    <Blanket a={[D - .04, H - .06]} p={[-W / 2 - .002, 0, 0]} r={[0, -Math.PI / 2, 0]} />
    <Blanket a={[D / 2 + CZ - .05, H - .08]} p={[W / 2 + .002, 0, (-D / 2 + CZ) / 2]} r={[0, Math.PI / 2, 0]} />
    <Blanket a={[1.66, .24]} p={[-1.05, -1.08, D / 2 + .003]} />
    <Blanket a={[1.66, .1]} p={[-1.05, 1.18, D / 2 + .003]} amp={.016} />
    <Blanket a={[1.0, D / 2 - .03]} p={[.4, H / 2 + .002, -D / 4 - .005]} r={[-Math.PI / 2, 0, 0]} />
    {/* 散熱面：鏡面散熱片拼貼 */}
    <Box a={[.8, .012, .46]} p={[-.38, H / 2 + .004, -.4]} m="alu" /><Many a={[.078, .008, .096]} at={osr} m="chrome" />
    {/* 分離環：與火箭接合的鋁環、釋放機構、彈簧座 */}
    <group position={[RING_X, -H / 2, 0]}>
      <Turn pts={[[.46, -.14], [.58, -.14], [.58, -.11], [.53, -.085], [.53, -.035], [.58, -.012], [.58, 0], [.46, 0]]} m="steel" seg={72} />
      <Bolts n={24} R={.555} size={.012} h={.012} p={[0, -.152, 0]} m="darksteel" />
      {range(4).map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return <group key={i} position={[Math.cos(a) * .42, -.04, Math.sin(a) * .42]}><Cyl a={[.035, .035, .08]} m="brass" seg={14} /><Cyl a={[.018, .018, .05]} p={[0, -.055, 0]} m="chrome" seg={10} /></group> })}
    </group>
    <Plate lines={['COMM PAYLOAD BUS', 'DISPLAY MODEL']} a={[.6, .16]} p={[-.55, -1.08, D / 2 + .046]} />
  </Part>
}

/* ---------- 太陽能板：雙翼、鉸鏈、匯流條、電池片；右翼外板角落剖開露出蜂巢 ---------- */
const PW = 1.08, PH = 2.12, YOKE = .36
function Panel({ peel = false }: { peel?: boolean }) {
  const { cells, lines } = useMemo(() => {
    const cells: V3[] = [], lines: V3[] = []
    for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) {
      const x = (i - 2) * .2, y = (j - 5.5) * .163
      cells.push([x, y, .031]); lines.push([x - .045, y, .0375], [x + .045, y, .0375])
    }
    return { cells, lines }
  }, [])
  const face = <>
    <Box a={[PW, PH, .014]} p={[0, 0, .021]} m="white" />
    <Many a={[.19, .153, .008]} at={cells} m="ink" /><Many a={[.006, .15, .003]} at={lines} m="steel" />
    {[1, -1].map(s => <Box key={s} a={[PW - .08, .022, .012]} p={[0, s * (PH / 2 - .045), .036]} m="copper" />)}
    <Box a={[.014, PH - .1, .01]} p={[-PW / 2 + .03, 0, .036]} m="copper" />
  </>
  return <group>
    {peel ? <Cut at={[.02, -.12, 0]} a={[1, 0, 0]} b={[0, -1, 0]}>{face}</Cut> : face}
    {peel ? <Honeycomb w={PW - .05} h={PH - .05} d={.028} r={.05} /> : <Box a={[PW - .03, PH - .03, .026]} m="grey" />}
    {/* 背面蒙皮、邊框與加強肋 */}
    <Box a={[PW, PH, .012]} p={[0, 0, -.02]} m="graphite" />
    {[1, -1].map(s => <Box key={'h' + s} a={[PW + .02, .03, .062]} p={[0, s * PH / 2, 0]} m="alu" bevel={.006} />)}
    {[1, -1].map(s => <Box key={'v' + s} a={[.03, PH, .062]} p={[s * PW / 2, 0, 0]} m="alu" bevel={.006} />)}
    {[-.55, 0, .55].map(y => <Box key={y} a={[PW - .06, .05, .02]} p={[0, y, -.035]} m="darksteel" />)}
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => <Cyl key={`${x}${y}`} a={[.035, .035, .08]} axis="z" p={[x * (PW / 2 - .09), y * (PH / 2 - .09), -.01]} m="brass" seg={14} />)}
  </group>
}
function Wing({ s }: { s: 1 | -1 }) {
  const x = (i: number) => s * (YOKE + .03 + PW / 2 + i * (PW + .07))
  return <group>
    {/* 驅動機構與 V 形支臂 */}
    <Turn pts={[[0, -.07], [.17, -.07], [.17, .02], [.12, .07], [0, .07]]} axis="x" s={[1, s, 1]} p={[s * .05, 0, 0]} m="steel" seg={32} />
    <Cyl a={[.07, .07, .12]} axis="x" p={[s * .14, 0, 0]} m="brass" />
    {[1, -1].map(k => <Strut key={k} from={[s * .18, 0, 0]} to={[s * (YOKE + .03), k * .72, 0]} d={.026} m="alu" />)}
    <Cyl a={[.022, .022, 1.5]} p={[s * (YOKE + .02), 0, 0]} m="alu" seg={12} />
    {[0, 1].map(i => <group key={i} position={[x(i), 0, 0]}><Panel peel={s > 0 && i === 1} /></group>)}
    {/* 板間鉸鏈與展開彈簧 */}
    {[-.72, .72].map(y => <group key={y} position={[x(0) + s * (PW / 2 + .035), y, 0]}>
      <Cyl a={[.035, .035, .26]} m="steel" seg={16} />{[-.08, 0, .08].map(k => <Cyl key={k} a={[.044, .044, .045]} p={[0, k, 0]} m={k ? 'darksteel' : 'brass'} seg={16} />)}
      <Box a={[.1, .05, .03]} p={[0, .15, 0]} m="alu" /><Box a={[.1, .05, .03]} p={[0, -.15, 0]} m="alu" /></group>)}
    <Pipe pts={[[s * .2, -.1, -.05], [s * (YOKE + .1), -.9, -.06], [x(1) + s * PW * .3, -.9, -.06]]} d={.016} bend={.1} m="orange" />
  </group>
}
function SolarArray() {
  return <Part id="solar-array" explode={[-.9, 0, -.2]} label={[-3.15, .2, .5]} view={[.35, .8, .7]} dist={11}>
    <group position={[-W / 2, 0, -.3]}><group rotation={[SUN, 0, 0]}><Wing s={-1} /></group></group>
    <Slide by={[1.8, 0, 0]}><group position={[W / 2, 0, -.3]}><group rotation={[SUN, 0, 0]}><Wing s={1} /></group></group></Slide>
  </Part>
}

/* ---------- 相位陣列：冷板、波束成形晶片層、射頻電路板、貼片天線層；左下角階梯剖開 ---------- */
const AW = 1.6, AH = 1.92
const BEAM_Y = [-.75, -.45, -.62, -.95], BEAM_X = [.35, .6, .15, .48]   // 輪流指向的四個角度
function Beamsteer() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const s = useStage.getState(), o = g.current!
    o.visible = s.explode < .05 && (!s.part || s.part === 'phased-array')
    if (reduced) return
    const i = Math.floor(clock.elapsedTime / 2.6) % 4                 // 每 2.6 秒換一個指向
    o.rotation.y = THREE.MathUtils.damp(o.rotation.y, BEAM_Y[i], 4, dt)
    o.rotation.x = THREE.MathUtils.damp(o.rotation.x, BEAM_X[i], 4, dt)
  })
  return <group ref={g} position={[0, 0, .24]} rotation={[BEAM_X[0], BEAM_Y[0], 0]}><Cone r0={.05} r1={.36} len={2.3} color="#2fbfd0" opacity={.08} /><Cone r0={.02} r1={.17} len={2.5} color="#2fbfd0" opacity={.11} /></group>
}
function PhasedArray() {
  const L = useMemo(() => {
    const patch: V3[] = [], via: V3[] = [], chip: V3[] = [], pad: V3[] = [], trace: V3[] = [], trace2: V3[] = [], fin: V3[] = []
    for (let i = 0; i < 18; i++) for (let j = 0; j < 24; j++) { const x = -AW / 2 + .08 + i * (AW - .16) / 17, y = -AH / 2 + .07 + j * (AH - .14) / 23; patch.push([x, y, .206]); via.push([x, y, .216]) }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 11; j++) {
      const x = -AW / 2 + .1 + i * (AW - .2) / 8, y = -AH / 2 + .1 + j * (AH - .2) / 10
      chip.push([x, y, .112]); for (const k of [-.035, 0, .035]) pad.push([x + k, y + .053, .102], [x + k, y - .053, .102])
    }
    for (let j = 0; j < 26; j++) trace.push([0, -AH / 2 + .05 + j * .073, .158]); for (let i = 0; i < 17; i++) trace2.push([-AW / 2 + .07 + i * .0915, 0, .158])
    for (let j = 0; j < 13; j++) fin.push([0, -AH / 2 + .1 + j * .143, .01])
    return { patch, via, chip, pad, trace, trace2, fin }
  }, [])
  const corner = (k: number): V3 => [-AW / 2 + k, -AH / 2 + k, 0]
  const zones: [V3, V3][] = [...[0, 1, 2, 3].map(i => [[.016, AH, .006], [-AW / 2 + .03 + i * (AW - .06) / 3, 0, .207]] as [V3, V3]), ...[0, 1, 2, 3, 4].map(j => [[AW, .016, .006], [0, -AH / 2 + .02 + j * (AH - .04) / 4, .207]] as [V3, V3])]
  return <Part id="phased-array" p={[-1.04, .09, D / 2]} explode={[-.35, .1, .9]} label={[-.5, .72, .3]} view={[-.62, .2, 1]} dist={4.7}>
    {/* 散熱冷板 */}
    <Box a={[AW + .08, AH + .08, .03]} p={[0, 0, .045]} m="alu" bevel={.008} /><Many a={[AW + .04, .05, .034]} at={L.fin} m="darksteel" />
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => <Cyl key={`${x}${y}`} a={[.028, .028, .06]} axis="z" p={[x * (AW / 2 + .01), y * (AH / 2 + .01), .07]} m="brass" seg={12} />)}
    <Slide by={[0, 0, .3]}>
      <Cut at={corner(.42)} a={[-1, 0, 0]} b={[0, -1, 0]}>
        <Box a={[AW, AH, .026]} p={[0, 0, .085]} m="pcb" />
        <Many a={[.095, .095, .026]} at={L.chip} m="ink" /><Many a={[.014, .02, .008]} at={L.pad} m="gold" />
        <Many a={[.03, .03, .005]} at={L.chip.map(q => [q[0] - .02, q[1] + .02, .128] as V3)} m="chrome" />
      </Cut>
    </Slide>
    <Slide by={[0, 0, .65]}>
      <Cut at={corner(.74)} a={[-1, 0, 0]} b={[0, -1, 0]}>
        <Box a={[AW, AH, .022]} p={[0, 0, .146]} m="green" />
        <Many a={[AW - .06, .008, .004]} at={L.trace} m="copper" /><Many a={[.008, AH - .06, .004]} at={L.trace2} m="copper" />
      </Cut>
    </Slide>
    <Slide by={[0, 0, 1.05]}>
      <Cut at={corner(1.06)} a={[-1, 0, 0]} b={[0, -1, 0]}>
        <Box a={[AW, AH, .022]} p={[0, 0, .19]} m="white" />
        <Many a={[.056, .056, .012]} at={L.patch} m="gold" /><Many a={[.014, .014, .006]} at={L.via} m="brass" />
        {zones.map(([a, p], i) => <Box key={i} a={a} p={p} m="enamelDark" />)}
      </Cut>
    </Slide>
    {/* 層間支柱 */}
    {[[1, 1], [1, -1], [-1, 1]].map(([x, y]) => <Cyl key={`${x}${y}`} a={[.014, .014, .15]} axis="z" p={[x * (AW / 2 - .02), y * (AH / 2 - .02), .12]} m="steel" seg={8} />)}
    <Beamsteer />
  </Part>
}

/* ---------- 饋線天線：雙軸轉台、拋物面、副反射面、饋源、波導 ---------- */
function GatewayAntenna() {
  const az = useRef<THREE.Group>(null), el = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime * .35; az.current!.rotation.y = -.25 + Math.sin(t) * .28; el.current!.rotation.x = .9 + Math.sin(t * 1.4) * .16 })
  const R = .5, f = .3
  return <Part id="gateway-antenna" p={[-1.38, H / 2, .02]} explode={[-.3, 1.15, .1]} label={[-.55, .98, .1]} view={[.85, .28, .75]} dist={3.3}>
    <Flange r={.22} h={.05} n={12} p={[0, .025, 0]} m="alu" />
    <Turn pts={[[0, .05], [.14, .05], [.14, .22], [.12, .24], [0, .24]]} m="enamel" seg={36} /><Turn pts={disc(.155, .035)} p={[0, .1, 0]} m="steel" seg={36} />
    <group ref={az} position={[0, .24, 0]} rotation={[0, -.25, 0]}>
      <Turn pts={disc(.15, .05)} p={[0, .02, 0]} m="steel" seg={36} />
      <Box a={[.46, .06, .14]} p={[0, .07, 0]} m="alu" bevel={.015} />
      {[1, -1].map(s => <group key={s}><Box a={[.05, .34, .13]} p={[s * .22, .26, 0]} m="alu" bevel={.015} /><Cyl a={[.075, .075, .08]} axis="x" p={[s * .26, .4, 0]} m="darksteel" /><Cyl a={[.03, .03, .03]} axis="x" p={[s * .31, .4, 0]} m="brass" /></group>)}
      <group ref={el} position={[0, .4, 0]} rotation={[.9, 0, 0]}>
        <Cyl a={[.035, .035, .46]} axis="x" m="steel" />
        <Turn pts={[[0, -.02], [.13, -.02], [.13, .1], [0, .1]]} m="alu" seg={36} />
        <group position={[0, .11, 0]}>
          <Dish R={R} f={f} />
          {range(8).map(i => <group key={i} rotation={[0, i * Math.PI / 4, 0]}><Beam from={[.11, -.035, 0]} to={[R * .9, (R * .9) ** 2 / (4 * f) - .032, 0]} d={.011} m="alu" /></group>)}
          {/* 饋源喇叭、副反射面與三支撐桿 */}
          <Turn pts={[[0, 0], [.04, 0], [.045, .08], [.075, .15], [.062, .15], [.035, .09], [0, .09]]} m="brass" seg={32} />
          <Turn pts={[[0, .3], [.09, .34], [.092, .365], [0, .37]]} m="chrome" seg={32} />
          {range(3).map(i => { const a = i / 3 * Math.PI * 2 + .5; return <Beam key={i} from={[Math.cos(a) * R * .92, (R * .92) ** 2 / (4 * f), Math.sin(a) * R * .92]} to={[Math.cos(a) * .07, .362, Math.sin(a) * .07]} d={.009} m="steel" /> })}
        </group>
        {/* 波導：由饋源背面彎出接到轉軸 */}
        <Pipe pts={[[0, -.02, -.06], [0, -.1, -.1], [.2, -.1, -.1], [.2, 0, -.02]]} d={.022} bend={.05} m="copper" />
      </group>
    </group>
    <Pipe pts={[[.17, .46, -.06], [.19, .2, -.19], [.14, .05, -.19]]} d={.022} bend={.08} m="copper" /><Box a={[.1, .07, .08]} p={[.14, .04, -.2]} m="brass" bevel={.012} />
  </Part>
}

/* ---------- 雷射鏈路終端：粗瞄轉台、望遠鏡（剖開）、次鏡、折鏡與偵測盒 ---------- */
function LaserTerminal() {
  const az = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) az.current!.rotation.y = -.38 + Math.sin(clock.elapsedTime * .3) * .12 })
  const prim = useMemo<[number, number][]>(() => [...range(8).map(i => { const r = .045 + i * .023; return [r, -.3 + r * r * 1.3] as [number, number] }), [.206, -.33], [.045, -.33]], [])
  return <Part id="laser-terminal" p={[1.25, H / 2, -.27]} explode={[.55, 1.05, 0]} label={[.05, 1.0, 0]} view={[.02, .22, 1]} dist={2.9}>
    <Flange r={.28} h={.05} n={14} p={[0, .025, 0]} m="alu" />
    <Turn pts={[[0, .05], [.2, .05], [.2, .14], [0, .14]]} m="darksteel" seg={40} />
    <group ref={az} position={[0, .14, 0]} rotation={[0, -.38, 0]}>
      <Turn pts={[[0, 0], [.21, 0], [.21, .09], [.17, .12], [0, .12]]} m="enamel" seg={40} />
      {/* 俯仰軸支臂（只留後側一支，前方敞開看得到鏡筒剖面） */}
      <Box a={[.12, .42, .06]} p={[0, .3, -.285]} m="alu" bevel={.02} /><Cyl a={[.085, .085, .07]} axis="z" p={[0, .46, -.3]} m="steel" />
      <Box a={[.12, .06, .34]} p={[0, .13, -.12]} m="enamel" bevel={.015} />
      {/* 望遠鏡：軸向朝右略上 */}
      <group position={[0, .46, 0]} rotation={[0, 0, -1.22]}>
        <Cut at={[0, 0, .01]}>
          <Turn pts={tube(.245, .215, .72)} m="white" seg={56} />
          <Turn pts={tube(.27, .215, .05)} p={[0, .36, 0]} m="anod" seg={56} />
          <Turn pts={[[.035, -.42], [.255, -.42], [.255, -.36], [.035, -.36]]} m="anod" seg={56} />
          {[.08, .22].map(y => <Turn key={y} pts={tube(.215, .185, .012)} p={[0, y, 0]} m="graphite" seg={48} />)}
          <Turn pts={tube(.262, .24, .07)} p={[0, -.02, 0]} m="steel" seg={56} />
          <Turn pts={[[0, -.6], [.11, -.6], [.11, -.42], [.085, -.42], [.085, -.575], [0, -.575]]} m="blue" seg={32} />
        </Cut>
        <Turn pts={prim} m="chrome" seg={56} />
        <Turn pts={[[0, .2], [.07, .235], [.07, .26], [0, .26]]} m="chrome" seg={28} />
        {range(3).map(i => { const a = i / 3 * Math.PI * 2 + 2.6; return <Beam key={i} from={[Math.cos(a) * .215, .27, Math.sin(a) * .215]} to={[0, .25, 0]} d={.006} m="darksteel" /> })}
        {/* 折鏡與光路 */}
        <Turn pts={disc(.045, .012)} p={[0, -.49, 0]} r={[0, 0, .78]} m="chrome" seg={24} />
        <Turn pts={disc(.035, .03)} p={[-.065, -.49, 0]} r={[0, 0, Math.PI / 2]} m="gold" seg={20} />
        {[1, -1].map(s => <group key={s}><Beam from={[s * .15, .66, 0]} to={[s * .15, -.27, 0]} d={.006} m="laser" /><Beam from={[s * .15, -.27, 0]} to={[s * .035, .22, 0]} d={.006} m="laser" /></group>)}
        <Beam from={[0, .22, 0]} to={[0, -.49, 0]} d={.008} m="laser" /><Beam from={[0, -.49, 0]} to={[-.06, -.49, 0]} d={.008} m="laser" />
      </group>
    </group>
    <Pipe pts={[[-.16, .2, -.12], [-.3, .12, -.14], [-.3, .02, -.1]]} d={.022} bend={.07} m="graphite" />
  </Part>
}

/* ---------- 星象儀：一對，遮光罩內有擋光環（左邊那支剖開） ---------- */
function Tracker({ cut }: { cut?: boolean }) {
  const body = <>
    <Turn pts={[[.095, .06], [.11, .06], [.19, .5], [.175, .5]]} m={cut ? 'white' : 'graphite'} seg={44} />
    <Turn pts={tube(.202, .17, .03)} p={[0, .5, 0]} m="alu" seg={44} />
    {[.17, .27, .37].map(y => { const r = .095 + (y - .06) * .18; return <Turn key={y} pts={[[r * .6, y + .012], [r, y - .012], [r, y], [r * .6, y + .022]]} m="anod" seg={40} /> })}
    <Turn pts={tube(.11, .07, .11)} p={[0, .005, 0]} m="alu" seg={36} />
  </>
  return <group>
    {cut ? <Cut at={[0, 0, .005]}>{body}</Cut> : body}
    <Turn pts={[[0, .02], [.07, .02], [.04, .05], [0, .058]]} m="lens" seg={28} />
    <Box a={[.24, .17, .24]} p={[0, -.135, 0]} m="alu" bevel={.025} /><Flange r={.13} h={.025} n={8} p={[0, -.045, 0]} m="steel" />
    <Box a={[.14, .09, .012]} p={[0, -.14, .126]} m="graphite" /><Many a={[.02, .02, .02]} at={[[-.04, -.14, .133], [0, -.14, .133], [.04, -.14, .133]]} m="gold" />
  </group>
}
function StarTracker() {
  return <Part id="star-tracker" p={[.16, H / 2, -.43]} explode={[0, 1.55, -.3]} label={[-.02, .93, 0]} view={[.05, .42, 1]} dist={2.5}>
    <Box a={[.74, .05, .3]} p={[0, .03, 0]} m="enamel" bevel={.012} /><Bolts n={4} R={.34} size={.018} h={.015} p={[0, .055, 0]} s={[1, 1, .35]} />
    {[1, -1].map(s => <group key={s}>
      <Box a={[.2, .12, .22]} p={[s * .19, .1, 0]} m="enamelDark" bevel={.015} />
      <group position={[s * .2, .36, 0]} rotation={[-1.25, 0, -s * .34]}><Tracker cut={s < 0} /></group>
    </group>)}
    <Pipe pts={[[0, .08, -.05], [0, .12, -.17], [0, .0, -.17]]} d={.018} bend={.05} m="graphite" />
  </Part>
}

/* ---------- 反作用輪：四顆斜置成金字塔；面向觀眾那顆剖開 ---------- */
const RW = .22
function Flywheel() {
  return <Spin speed={2.4}>
    <Turn pts={[[.14, -.04], [.185, -.04], [.185, .04], [.14, .04]]} m="brass" seg={48} />
    {range(5).map(i => <group key={i} rotation={[0, i / 5 * Math.PI * 2, 0]}><Box a={[.1, .018, .03]} p={[.098, 0, 0]} m="steel" bevel={.006} /></group>)}
    <Turn pts={tube(.06, .022, .045)} m="steel" seg={32} /><Turn pts={tube(.11, .095, .022)} p={[0, -.022, 0]} m="magnetS" seg={36} />
    <Bolts n={8} R={.163} size={.009} h={.008} p={[0, .04, 0]} m="chrome" />
  </Spin>
}
function Wheel({ cut }: { cut?: boolean }) {
  const h = .075
  const shell: [number, number][] = [[0, -h - .02], [RW, -h - .02], [RW, h], [RW - .01, h + .012], [0, h + .02], [0, h - .006], [RW - .024, h - .012], [RW - .024, -h], [0, -h]]
  const body = <>
    <Turn pts={shell} m={cut ? 'alu' : 'white'} seg={56} />
    <Turn pts={tube(RW + .03, RW - .005, .024)} p={[0, -h - .006, 0]} m="steel" seg={56} /><Bolts n={10} R={RW + .016} size={.01} h={.012} p={[0, -h + .006, 0]} />
  </>
  return <group>
    {cut ? <Cut at={[-.03, .0, -.03]} a={[0, 1, 0]}>{body}</Cut> : body}
    {cut ? <>
      <Flywheel />
      {/* 馬達定子線圈、軸承滾珠、轉軸 */}
      {range(9).map(i => { const a = i / 9 * Math.PI * 2; return <Cyl key={i} a={[.015, .015, .04]} p={[Math.cos(a) * .078, -.035, Math.sin(a) * .078]} m="copper" seg={10} /> })}
      <Cyl a={[.018, .018, .17]} m="chrome" seg={16} />
      {[.04, -.058].map(y => <group key={y} position={[0, y, 0]}>{range(8).map(i => { const a = i / 8 * Math.PI * 2; return <Ball key={i} a={.01} p={[Math.cos(a) * .034, 0, Math.sin(a) * .034]} m="chrome" shadow={false} /> })}<Turn pts={tube(.052, .044, .02)} m="darksteel" seg={28} /></group>)}
    </> : <>
      <Turn pts={disc(.075, .02)} p={[0, h + .024, 0]} m="enamel" seg={28} /><Bolts n={6} R={.15} size={.01} h={.01} p={[0, h + .014, 0]} />
    </>}
    <Box a={[.07, .05, .05]} p={[0, -.03, -RW - .012]} m="graphite" bevel={.01} />
  </group>
}
function ReactionWheels() {
  const tilt = .95, o = .39
  const set: { n: V3; cut?: boolean }[] = [{ n: [0, Math.cos(tilt), Math.sin(tilt)], cut: true }, { n: [Math.sin(tilt), Math.cos(tilt), 0] }, { n: [-Math.sin(tilt), Math.cos(tilt), 0] }, { n: [0, Math.cos(tilt), -Math.sin(tilt)] }]
  return <Part id="reaction-wheel" p={[.57, -.78, -.03]} explode={[.3, -.3, 1.75]} label={[-.42, .42, .5]} view={[.14, .5, 1]} dist={2.5}>
    <Box a={[.98, .05, .9]} p={[0, -.37, 0]} m="enamelDark" bevel={.012} />{[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => <Cyl key={`${x}${z}`} a={[.025, .025, .06]} p={[x * .43, -.345, z * .39]} m="brass" seg={6} />)}
    {/* 金字塔座 */}
    <Cyl a={[.13, .4, .44]} seg={4} r={[0, Math.PI / 4, 0]} p={[0, -.13, 0]} m="enamel" />
    {set.map(({ n, cut }, i) => <group key={i}>
      <Beam from={[0, -.02, 0]} to={[n[0] * (o - .1), n[1] * (o - .1), n[2] * (o - .1)]} d={.06} m="alu" />
      <Aim p={[n[0] * o, n[1] * o, n[2] * o]} dir={n}><Wheel cut={cut} /></Aim>
    </group>)}
  </Part>
}

/* ---------- 電力推進：複材氣瓶、閥與管路、霍爾推進器（剖開）、中空陰極 ---------- */
const THR: V3 = [1.83, -1.55, .18]                  // 推進器中心
const AXIS: V3 = [.66, -.3, .69]                    // 噴口方向
function Tank() {
  const prof = (r: number, t: number, L: number): [number, number][] => {
    const arc = (R: number) => range(9).map(i => { const a = i / 8 * Math.PI / 2; return [Math.sin(a) * R, L / 2 + Math.cos(a) * R * .7] as [number, number] })
    const up = arc(r), dn = arc(r - t)
    return [...up, ...up.map(([x, y]) => [x, -y] as [number, number]).reverse(), ...dn.map(([x, y]) => [x, -y] as [number, number]), ...dn.map(([x, y]) => [x, y] as [number, number]).reverse()]
  }
  return <group>
    <Cut at={[0, 0, .02]} b={[1, 0, 0]}>
      <Turn pts={prof(.29, .035, .42)} m="graphite" seg={56} />
      <Turn pts={prof(.253, .022, .42)} m="alu" seg={56} />
      {[-.16, -.08, 0, .08, .16].map(y => <Turn key={y} pts={tube(.297, .286, .022)} p={[0, y, 0]} m="anod" seg={56} />)}
    </Cut>
    {/* 兩端接頭 */}
    {[1, -1].map(s => <group key={s}><Turn pts={disc(.07, .06)} p={[0, s * .42, 0]} m="steel" seg={24} /><Cyl a={[.03, .03, .08]} p={[0, s * .47, 0]} m="brass" seg={12} /></group>)}
    {/* 固定帶與座 */}
    {[-.24, .24].map(y => <group key={y}><Turn pts={tube(.312, .29, .04)} p={[0, y, 0]} m="steel" seg={48} /><Box a={[.09, .05, .26]} p={[0, y, -.4]} m="darksteel" bevel={.01} /></group>)}
  </group>
}
function Thruster() {
  const plume = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) plume.current!.scale.setScalar(1 + Math.sin(clock.elapsedTime * 9) * .04) })
  return <Aim p={[0, 0, 0]} dir={AXIS}>
    <Cut at={[.0, 0, .0]} a={[1, 0, 0]} b={[0, 0, 1]}>
      <Turn pts={[[0, -.19], [.24, -.19], [.25, -.17], [.25, -.12], [0, -.12]]} m="darksteel" seg={56} />
      <Turn pts={tube(.215, .185, .2)} p={[0, -.02, 0]} m="alu" seg={56} />
      <Turn pts={tube(.25, .185, .03)} p={[0, .095, 0]} m="steel" seg={56} />
      {/* 陶瓷放電通道內外壁與底部陽極 */}
      <Turn pts={tube(.185, .16, .19)} p={[0, .015, 0]} m="white" seg={56} />
      <Turn pts={tube(.1, .078, .19)} p={[0, .015, 0]} m="white" seg={56} />
      <Turn pts={tube(.16, .1, .025)} p={[0, -.085, 0]} m="copper" seg={56} />
      <Turn pts={[[0, -.12], [.03, -.12], [.03, .075], [.075, .08], [.075, .11], [0, .11]]} m="steel" seg={40} />
      {/* 內磁線圈 */}
      {range(6).map(i => <Turn key={i} pts={tube(.07, .032, .024)} p={[0, -.098 + i * .029, 0]} m="copper" seg={32} />)}
    </Cut>
    <Ring a={[.13, .018]} r={[Math.PI / 2, 0, 0]} p={[0, .045, 0]} m="euv" />
    <Bolts n={4} R={.228} size={.012} h={.012} p={[0, .11, 0]} m="chrome" />
    {/* 外磁線圈 ×4 */}
    {range(4).map(i => { const a = i / 4 * Math.PI * 2 + Math.PI / 4; return <group key={i} position={[Math.cos(a) * .262, -.02, Math.sin(a) * .262]}>
      <Cyl a={[.018, .018, .22]} m="steel" seg={10} />{range(6).map(k => <Turn key={k} pts={disc(.048, .022)} p={[0, -.068 + k * .027, 0]} m="copper" seg={20} />)}
      <Turn pts={disc(.04, .02)} p={[0, .105, 0]} m="darksteel" seg={20} /></group> })}
    {/* 中空陰極：斜向噴口中心 */}
    <group position={[-.33, .06, 0]} rotation={[0, 0, -.6]}>
      <Turn pts={[[0, -.14], [.042, -.14], [.042, .03], [.026, .06], [.026, .11], [.012, .11], [.012, .07], [0, .07]]} m="turned" seg={28} />
      <Turn pts={tube(.052, .04, .04)} p={[0, -.05, 0]} m="copper" seg={28} /><Turn pts={disc(.012, .008)} p={[0, .112, 0]} m="euv" seg={14} />
    </group>
    <group ref={plume} position={[0, .11, 0]} rotation={[-Math.PI / 2, 0, 0]}><Cone r0={.12} r1={.24} len={.45} color="#7a5cff" opacity={.07} /><Cone r0={.05} r1={.1} len={.6} color="#7a5cff" opacity={.1} /></group>
  </Aim>
}
function Propulsion() {
  const tank: V3 = [1.52, -.6, -.1]
  return <Part id="propulsion" explode={[1.15, -.1, 1.15]} label={[2.12, -1.78, .35]} view={[.55, .06, 1]} dist={3.3}>
    <group position={tank}><Tank /></group>
    {/* 閥座：調壓閥、電磁閥、管路 */}
    <Box a={[.42, .07, .2]} p={[1.44, -1.135, .27]} m="alu" bevel={.012} />
    {[1.3, 1.44, 1.58].map((x, i) => <group key={x} position={[x, -1.04, .27]}><Cyl a={[.042, .042, .09]} m={i ? 'brass' : 'steel'} seg={14} /><Cyl a={[.028, .028, .04]} p={[0, .06, 0]} m="anod" seg={12} /></group>)}
    <Pipe pts={[[1.52, -1.08, -.1], [1.52, -1.13, .08], [1.3, -1.11, .27], [1.58, -1.11, .27]]} d={.018} bend={.05} m="chrome" />
    <Pipe pts={[[1.58, -1.11, .27], [1.7, -1.16, .25], [1.7, -1.35, .12]]} d={.018} bend={.07} m="chrome" />
    <Pipe pts={[[1.44, -1.11, .27], [1.46, -1.25, .42], [1.64, -1.264, .408]]} d={.012} bend={.07} m="chrome" />
    {/* 推進器支架 */}
    <Box a={[.3, .05, .34]} p={[1.66, -H / 2 - .025, .05]} m="enamelDark" bevel={.01} />
    <Strut from={[1.55, -H / 2 - .03, -.05]} to={[THR[0] - .13, THR[1] + .05, THR[2] - .13]} d={.03} m="enamel" />
    <Strut from={[1.75, -H / 2 - .03, .15]} to={[THR[0] - .13, THR[1] + .05, THR[2] - .13]} d={.03} m="enamel" />
    <group position={THR}><Thruster /></group>
  </Part>
}

/* ---------- 電腦與電源：插卡機箱、電源分配盒、鋰電池組、線束 ---------- */
function CardCage() {
  const cards = range(5).map(i => -.25 + i * .125)
  return <group>
    <Cut at={[0, .2, -.1]} a={[0, 0, 1]} b={[0, 1, 0]}>
      <Box a={[.04, .62, .6]} p={[-.33, 0, 0]} m="anod" bevel={.008} />
    </Cut>
    <Box a={[.04, .62, .6]} p={[.33, -.0, 0]} s={[1, .22, 1]} m="anod" bevel={.008} />
    <Box a={[.7, .62, .035]} p={[0, 0, -.31]} m="anod" bevel={.008} />
    <Box a={[.7, .035, .62]} p={[0, -.31, 0]} m="alu" bevel={.008} />
    {[.29, -.27].map(y => [.26, -.24].map(z => <Box key={`${y}${z}`} a={[.68, .025, .035]} p={[0, y, z]} m="alu" />))}
    {cards.map((x, i) => <group key={i} position={[x, -.01, 0]}>
      <Box a={[.014, .55, .52]} m="pcb" />
      <Box a={[.02, .13, .13]} p={[.016, .08 - (i % 3) * .08, .04]} m="ink" /><Box a={[.008, .07, .07]} p={[.028, .08 - (i % 3) * .08, .04]} m="chrome" />
      <Many a={[.018, .05, .08]} at={[[.015, -.16, -.12], [.015, -.16, 0], [.015, .2, -.12], [.015, .2, .12]]} m="graphite" />
      <Many a={[.012, .022, .014]} at={range(9).map(k => [.012, -.24, -.18 + k * .045] as V3)} m="gold" />
      <Box a={[.07, .56, .025]} p={[0, 0, .27]} m="alu" bevel={.006} />
      <Cyl a={[.026, .026, .05]} axis="z" p={[0, .12, .3]} m="gold" seg={14} /><Cyl a={[.026, .026, .05]} axis="z" p={[0, -.05, .3]} m="gold" seg={14} />
      <Box a={[.02, .02, .012]} p={[0, .22, .286]} m="lime" shadow={false} />
    </group>)}
  </group>
}
function Battery() {
  const at = useMemo(() => range(4).flatMap(i => range(2).map(j => [-.21 + i * .14, 0, -.09 + j * .18] as V3)), [])
  return <group>
    <Box a={[.62, .05, .42]} p={[0, -.23, 0]} m="graphite" bevel={.012} />
    <Many shape="cyl" a={[.062, .062, .4]} at={at} m="teal" />
    <Many shape="cyl" a={[.05, .05, .02]} at={at.map(q => [q[0], .21, q[2]] as V3)} m="chrome" /><Many shape="cyl" a={[.064, .064, .025]} at={at.map(q => [q[0], .1, q[2]] as V3)} m="graphite" />
    {[-.09, .09].map(z => <Box key={z} a={[.5, .012, .035]} p={[0, .228, z]} m="copper" />)}
    <Box a={[.3, .02, .36]} p={[0, .262, 0]} m="pcb" /><Many a={[.05, .022, .06]} at={[[-.08, .28, .06], [.02, .28, -.08], [.09, .28, .08]]} m="ink" />
    {[-.3, .3].map(x => <Box key={x} a={[.025, .5, .42]} p={[x, 0, 0]} m="alu" bevel={.008} />)}
  </group>
}
function Avionics() {
  return <Part id="avionics" explode={[.35, .45, 2.1]} label={[1.72, .92, .5]} view={[.62, .42, 1]} dist={3}>
    <group position={[.52, .43, -.07]} rotation={[0, -.5, 0]}><CardCage /></group>
    <group position={[1.44, .36, .04]}><Battery /></group>
    {/* 電源分配盒 */}
    <group position={[1.43, .87, -.05]}>
      <Box a={[.66, .2, .46]} m="enamel" bevel={.025} /><Many a={[.03, .022, .4]} at={range(8).map(i => [-.24 + i * .068, .11, 0] as V3)} m="enamelDark" />
      {[-.2, -.06, .08, .22].map(x => <group key={x}><Cyl a={[.035, .035, .05]} axis="z" p={[x, 0, .25]} m="gold" seg={14} /><Cyl a={[.022, .022, .07]} axis="z" p={[x, 0, .29]} m="graphite" seg={12} /></group>)}
    </group>
    {/* 線束 */}
    {[-.2, -.06, .08].map((x, i) => <Pipe key={x} pts={[[1.43 + x, .87, .26], [1.43 + x, .75, .4], [.55 + i * .1, .75, .38], [.45 + i * .12, .55, .25]]} d={.016} bend={.09} m={(['orange', 'graphite', 'grey'] as const)[i]} />)}
    <Pipe pts={[[1.65, .87, .26], [1.75, .72, .34], [1.62, .63, .12]]} d={.022} bend={.07} m="orange" />
    <Pipe pts={[[.32, .5, .24], [.14, .3, .36], [.14, .1, .4]]} d={.02} bend={.09} m="graphite" /><Cyl a={[.045, .045, .03]} p={[.14, .115, .4]} m="rubber" seg={16} />
  </Part>
}

/* ---------- 展示支架與地台（不可點） ---------- */
function Stand() {
  const z = -Math.sin(TILT) * 1.55
  return <group position={[RING_X, 0, z]} raycast={() => null}>
    <Turn pts={[[0, 0], [1.3, 0], [1.3, .08], [1.24, .14], [0, .14]]} p={[0, FLOOR, 0]} m="enamelDark" seg={72} />
    <Turn pts={tube(1.14, 1.0, .03)} p={[0, FLOOR + .15, 0]} m="alu" seg={72} />
    <Turn pts={[[0, 0], [.62, 0], [.62, .07], [.5, .1], [0, .1]]} p={[0, FLOOR + .14, 0]} m="alu" seg={56} /><Bolts n={12} R={.55} size={.026} h={.025} p={[0, FLOOR + .22, 0]} />
    <Turn pts={[[0, 0], [.27, 0], [.2, .16], [.17, .74], [.24, .8], [.24, .84], [0, .84]]} p={[0, FLOOR + .24, 0]} m="enamel" seg={48} />
    {range(4).map(i => <group key={i} rotation={[0, i * Math.PI / 2 + Math.PI / 4, 0]}><Strut from={[.56, FLOOR + .24, 0]} to={[.21, FLOOR + .72, 0]} d={.032} m="steel" /></group>)}
    {/* 斜置解說牌 */}
    <group position={[0, FLOOR + .27, 1.2]} rotation={[-.75, 0, 0]}>
      <Box a={[.98, .26, .04]} m="alu" bevel={.012} /><Plate lines={['LOW EARTH ORBIT', 'COMMUNICATION SATELLITE']} a={[.92, .21]} p={[0, 0, .022]} />
    </group>
    {[-.35, .35].map(x => <Box key={x} a={[.05, .16, .05]} p={[x, FLOOR + .19, 1.16]} m="darksteel" />)}
  </group>
}
/** 方向指示柱（不可點）：藍箭頭指向地球（天線面），黃箭頭指向太陽（電池面） */
const ARROW: [number, number][] = [[-.07, 0], [.07, 0], [.07, .6], [.19, .6], [0, .96], [-.19, .6], [-.07, .6]]
function Compass() {
  return <group position={[-2.75, FLOOR, .9]} raycast={() => null}>
    <Turn pts={disc(.4, .1)} p={[0, .05, 0]} m="enamelDark" seg={40} />
    <Cyl a={[.05, .05, .76]} p={[0, .46, 0]} m="alu" seg={16} /><Ball a={.11} p={[0, .86, 0]} m="chrome" />
    <Prism pts={ARROW} depth={.07} p={[0, .86, 0]} r={[Math.PI / 2, 0, 0]} m="blue" />
    <Prism pts={ARROW} depth={.07} p={[0, .86, 0]} m="yellow" />
    <Box a={[1.3, .14, .34]} p={[0, .07, .52]} m="enamelDark" bevel={.02} />
    <group position={[0, .27, .52]} rotation={[-.6, 0, 0]}>
      <Box a={[1.3, .44, .04]} m="alu" bevel={.012} /><Plate lines={['藍箭頭：地球 EARTH', '黃箭頭：太陽 SUN']} a={[1.24, .39]} p={[0, 0, .022]} />
    </group>
  </group>
}
/** 支架頂端的轉接錐（跟著衛星一起傾斜，頂面貼合分離環） */
const Adapter = () => <group position={[RING_X, -H / 2 - .14, 0]} raycast={() => null}>
  <Turn pts={[[0, 0], [.58, 0], [.58, -.05], [.27, -.28], [0, -.28]]} m="alu" seg={64} />
  <Bolts n={16} R={.6} size={.016} h={.02} p={[0, -.04, 0]} />
  <Turn pts={tube(.62, .55, .035)} p={[0, -.022, 0]} m="darksteel" seg={64} />
</group>

function Scene() {
  return <SmallNoShadow min={.3}>
    <Stand /><Compass />
    <group rotation={[TILT, 0, 0]}>
      <Adapter /><Structure /><SolarArray /><PhasedArray /><GatewayAntenna /><LaserTerminal /><StarTracker /><ReactionWheels /><Propulsion /><Avionics />
    </group>
  </SmallNoShadow>
}
const def: SceneDef = { Scene, pos: [2.45, 2.7, 11.9], target: [0, -.2, 0], aspect: 1.5, radius: 7.5, ground: FLOOR - .002 }
export default def
