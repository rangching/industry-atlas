import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Ball, Beam, Box, Cyl, Many, Part, Pipe, Ring, Slab, reduced, type MatName, type V3 } from '../../kit'
import { Aim, Bellows, Bolts, Cabinet, Chain, Cut, Flange, Frame, Plate, Strut, Turbo, Turn, Vessel, disc, tube } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { useStage } from '../../../store'

/* EUV 微影機剖面（概念示意，非原廠圖）。樓上左→右：光源腔、照明與投影、晶圓傳送；樓下：驅動雷射與真空泵。
   簡化：晶圓與鏡片放大，錫滴改成在畫面平面內落下，反射鏡皆在同一平面。 */
const DROP: V3 = [-3.55, 1.95, 0]          // 錫滴被擊中的位置
const IF: V3 = [-1.72, 2.75, 0]            // 中間焦點
const RET: V3 = [2.05, 4.28, 0]            // 光罩面（朝下）
const WAF: V3 = [2.05, .98, 0]             // 晶圓面
const FACET: V3 = [-.25, 3.32, 0], PUPIL: V3 = [-.72, 4.02, 0], GRAZE: V3 = [1.12, 3.72, 0]
const M: V3[] = [[2.5, 2.2, 0], [1.72, 3.28, 0], [2.62, 2.95, 0], [1.5, 2.5, 0], [2.42, 1.62, 0], [1.72, 2.02, 0]]
const SUB = -3.3                           // 廠務層地面
const AX = new THREE.Vector3(...IF).sub(new THREE.Vector3(...DROP)).normalize()
const on = (k: number): V3 => new THREE.Vector3(...DROP).addScaledVector(AX, k).toArray() as V3
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const toward = (a: V3, b: V3, c: V3): V3 => { // 反射鏡法線＝入射與反射方向的角平分線
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c)
  return A.sub(B).normalize().add(C.sub(B).normalize()).toArray() as V3
}
/** 凹面反射鏡：琥珀色低膨脹玻璃陶瓷基材、拋光多層膜鏡面、三點柔性支撐、固定到後方結構 */
function Mirror({ p, w, dir, back = -.68 }: { p: V3; w: number; dir: V3; back?: number }) {
  const body = useMemo<[number, number][]>(() => [[0, -.15], [w * .86, -.15], [w, -.1], [w, .02], ...range(7).map(i => { const r = w * .96 * (1 - i / 6); return [r, .16 * r * r / w - .006] as [number, number] })], [w])
  const face = useMemo<[number, number][]>(() => [...range(9).map(i => { const r = w * .94 * i / 8; return [r, .16 * r * r / w + .004] as [number, number] }), [w * .94, .1 * w - .01], [0, -.01]], [w])
  return <Aim p={p} dir={dir}>
    <Turn pts={body} m="zerodur" /><Turn pts={face} m="chrome" />
    <Turn pts={tube(w * 1.1, w * 1.015, .05)} p={[0, -.08, 0]} m="darksteel" /><Bolts n={12} R={w * 1.055} size={.009} h={.012} p={[0, -.055, 0]} m="chrome" />
    {[.5, 2.6, 4.7].map(k => <Box key={k} a={[.05, .1, .07]} p={[Math.cos(k) * w * 1.1, -.1, Math.sin(k) * w * 1.1]} r={[0, -k, 0]} m="brass" bevel={.01} />)}
    <Turn pts={disc(w * .62, .05)} p={[0, -.18, 0]} m="alu" />
    <Box a={[w * .7, .07, -back - w * .4]} p={[0, -.2, (back - w * .4) / 2]} m="alu" bevel={.015} />
  </Aim>
}

function DriveLaser() {
  const X = range(5).map(i => -4.96 + i * 1.2) // 五級放大
  return <Part id="drive-laser" explode={[-.6, 0, 2.8]} label={[-3.95, SUB + 1.95, .3]} view={[-.22, .13, 1]} dist={6.8}>
    <Box a={[6.25, .14, 1.5]} p={[-2.45, SUB + .07, 0]} m="enamelDark" bevel={.03} />
    {X.map((x, i) => <group key={i} position={[x, SUB + .14, 0]}>
      <Cut at={[0, .82, .08]} b={[0, 1, 0]}><Vessel a={[1.14, 1.5, 1.3]} th={.055} p={[0, .75, 0]} m="white" bevel={.04} /></Cut>
      <Box a={[1.02, .5, .025]} p={[0, .4, .655]} m="white" bevel={.01} /><Many a={[.6, .016, .012]} at={range(6).map(k => [-.1, .26 + k * .045, .672] as V3)} m="graphite" />
      <Box a={[.16, .022, .03]} p={[.35, .56, .68]} m="chrome" bevel={.008} /><Box a={[1.02, .05, .02]} p={[0, .73, .655]} m="enamel" />
      {/* 放大器：折疊的方形放電管、電極與散熱鰭 */}
      <Box a={[.98, .08, 1.06]} p={[0, .74, -.02]} m="alu" bevel={.01} />
      {[.92, 1.2].map((y, n) => <group key={y} position={[0, y, -.14 - n * .12]}><Cyl a={[.075, .075, .94]} axis="x" m="glass" /><Cyl a={[.032, .032, 1.06]} axis="x" m="laser" shadow={false} />
        {[-.33, -.11, .11, .33].map(q => <Turn key={q} pts={tube(.115, .078, .09)} p={[q, 0, 0]} axis="x" m={n ? 'copper' : 'brass'} seg={28} />)}<Many a={[.012, .2, .26]} at={range(14).map(k => [-.39 + k * .06, -.0, -.14] as V3)} m="alu" /></group>)}
      <Cyl a={[.13, .13, .34]} axis="x" p={[.26, 1.2, -.44]} m="blue" />
      <Plate lines={[`AMP ${i + 1}`, 'CO₂  10.6 µm']} a={[.36, .15]} p={[-.3, .6, .671]} />
      {i < 4 && <Cyl a={[.1, .1, .12]} axis="x" p={[.6, 1.06, -.2]} m="steel" />}
    </group>)}
    <Pipe pts={[[-5.3, SUB + 1.78, -.35], [.45, SUB + 1.78, -.35]]} d={.04} m="blue" /><Pipe pts={[[-5.3, SUB + 1.78, -.5], [.45, SUB + 1.78, -.5]]} d={.04} m="orange" />
    {X.map(x => <group key={x}><Cyl a={[.02, .02, .16]} p={[x - .3, SUB + 1.7, -.35]} m="steel" /><Cyl a={[.02, .02, .16]} p={[x + .3, SUB + 1.7, -.5]} m="steel" /></group>)}
    {/* 光束傳輸管：由樓下穿過樓板，往上送到光源腔 */}
    <Box a={[.42, .42, .42]} p={[-5.78, SUB + 1.2, 0]} m="alu" bevel={.03} /><Cyl a={[.12, .12, .3]} axis="x" p={[-5.5, SUB + 1.2, 0]} m="steel" />
    <Cut at={[0, 0, 0]}><Turn pts={tube(.13, .1, 2.82)} p={[-5.78, SUB + 2.82, 0]} m="steel" /></Cut>
    <Cyl a={[.035, .035, 2.9]} p={[-5.78, SUB + 2.82, 0]} m="laser" shadow={false} />{[SUB + 1.45, SUB + 2.4, .06, .85].map(y => <Flange key={y} r={.2} ri={.13} h={.05} n={8} p={[-5.78, y, 0]} />)}
  </Part>
}
function TinSource() {
  const drops = useRef<THREE.Group>(null), flash = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (reduced) return
    const t = clock.elapsedTime * .9
    drops.current!.children.forEach((c, i) => { const k = (t + i / 6) % 1; c.position.set(-.86 + k * .86, 0, 0) }) // 慢動作：實機每秒數萬滴
    const f = (t * 6) % 1; flash.current!.scale.setScalar(.6 + .7 * Math.max(0, 1 - f * 2.4))
  })
  const wall: [number, number][] = [[1.22, -1.02], [1.22, .3], [.32, 1.62], [.32, 1.86], [.25, 1.86], [.25, 1.58], [1.14, .27], [1.14, -1.02]]
  return <Part id="tin-source" explode={[-1.5, .1, 0]} label={[-2.75, 3.35, .2]} view={[.05, .22, 1]} dist={6.2}>
    <Aim p={DROP} dir={AX.toArray() as V3}>
      <Cut at={[0, 0, -.02]}>
        <Turn pts={wall} m="alu" seg={88} /><Turn pts={[[.17, -1.16], [1.38, -1.16], [1.38, -1.03], [.17, -1.03]]} m="steel" seg={88} /><Turn pts={tube(1.38, 1.2, .1)} p={[0, -.97, 0]} m="steel" seg={88} />
        {[-.55, -.1].map(y => <Turn key={y} pts={tube(1.29, 1.2, .07)} p={[0, y, 0]} m="enamel" seg={88} />)}<Turn pts={tube(.46, .25, .09)} p={[0, 1.8, 0]} m="steel" />
        <Bolts n={36} R={1.31} size={.026} h={.03} p={[0, -.92, 0]} /><Bolts n={14} R={.41} size={.018} h={.02} p={[0, 1.845, 0]} />
      </Cut>
      {/* 氫氣保護環：沿腔壁吹氣，減少錫附著 */}
      <Ring a={[1.06, .028]} r={[Math.PI / 2, 0, 0]} p={[0, .18, 0]} m="copper" /><Ring a={[.72, .024]} r={[Math.PI / 2, 0, 0]} p={[0, .78, 0]} m="copper" />
      {/* 錫滴產生器（上）與回收筒（下） */}
      <group position={[-1.22, 0, 0]}><Turn pts={disc(.24, .12)} axis="x" p={[.02, 0, 0]} m="steel" /><Turn pts={[[0, -.6], [.17, -.6], [.17, -.05], [0, -.05]]} axis="x" m="brass" /><Turn pts={disc(.21, .1)} axis="x" p={[-.35, 0, 0]} m="darksteel" /><Turn pts={[[0, 0], [.09, 0], [.05, .28], [.018, .36], [0, .36]]} axis="x" p={[.06, 0, 0]} m="steel" /></group>
      <group position={[.98, 0, 0]}><Turn pts={[[.1, -.3], [.13, -.3], [.17, .2], [.14, .2]]} axis="x" m="darksteel" /></group><Turn pts={disc(.2, .4)} axis="x" p={[1.36, 0, 0]} m="darksteel" />
      <group ref={drops}>{range(6).map(i => <Ball key={i} a={.03} p={[-.86 + i * .15, 0, 0]} m="chrome" shadow={false} />)}</group>
      <group ref={flash}><Ball a={.11} m="euv" shadow={false} /><Ball a={.2} m="glass" shadow={false} /></group>
      <Beam from={[0, -1.6, 0]} to={[0, -.05, 0]} d={.03} m="laser" />
      <Turn pts={tube(.2, .13, .4)} p={[0, -1.34, 0]} m="steel" />
    </Aim>
    {/* 轉向鏡箱與支架 */}
    <Box a={[.5, .5, .5]} p={[-5.72, 1.08, 0]} r={[0, 0, .2]} m="alu" bevel={.04} /><Bolts n={8} R={.17} size={.014} p={[-5.72, 1.08, .25]} r={[Math.PI / 2, 0, 0]} />
    <Pipe pts={[[-5.5, 1.12, 0], [-5.2, 1.2, 0], on(-1.55)]} d={.14} bend={.1} m="steel" />
    <Box a={[2.7, .14, 1.9]} p={[-3.9, .1, 0]} m="enamelDark" bevel={.03} />
    {[-.72, .72].map(z => <group key={z}><Strut from={[-4.7, .17, z] as V3} to={[-4.35, .75, z * .8]} d={.05} m="enamel" /><Strut from={[-3, .17, z]} to={[-3.25, .85, z * .8]} d={.05} m="enamel" /><Strut from={[-3.9, .17, z]} to={[-3.8, .62, z * .75]} d={.05} m="enamel" /></group>)}
    <Pipe pts={[[-3.95, 3.35, 0], [-4.05, 3.75, 0], [-4.05, 3.75, -1.55], [-4.05, .1, -1.55]]} d={.045} bend={.14} m="copper" /><Pipe pts={[[-3.2, 2.9, -.75], [-3.2, 3.3, -1.3], [-3.2, .1, -1.55]]} d={.1} m="steel" />
    <Plate lines={['EUV SOURCE', '13.5 nm']} a={[.62, .11]} p={[-3.9, .1, .957]} />
  </Part>
}
function Collector() {
  const prof = useMemo<[number, number][]>(() => { const f = (r: number) => .52 * r * r; const R = range(15).map(i => .15 + i * .062); return [...R.map(r => [r, f(r)] as [number, number]), ...R.map(r => [r + (r > .9 ? .02 : 0), f(r) - .1] as [number, number]).reverse()] }, [])
  const skin = useMemo<[number, number][]>(() => { const R = range(15).map(i => .155 + i * .061); return [...R.map(r => [r, .52 * r * r + .012] as [number, number]), ...R.map(r => [r, .52 * r * r + .002] as [number, number]).reverse()] }, [])
  return <Part id="collector" explode={[-1.5, 2.6, 0]} label={on(-.75).map((n, i) => n + [-.05, -.45, .3][i]) as V3} view={[.75, .3, 1]} dist={3.6}>
    <Aim p={on(-.62)} dir={AX.toArray() as V3}>
      <Cut at={[0, 0, .06]} b={[-1, 0, 0]}><Turn pts={prof} m="alu" seg={96} /><Turn pts={tube(1.09, 1.0, .06)} p={[0, .5, 0]} m="steel" seg={96} /></Cut>
      <Cut at={[0, 0, .06]} b={[-1, 0, 0]}><Turn pts={skin} m="chrome" seg={96} /></Cut>
      <Turn pts={tube(.17, .13, .22)} p={[0, -.03, 0]} m="brass" />
      <Cut at={[0, 0, .06]} b={[-1, 0, 0]}>
      {range(9).map(k => k / 9 * 6.283 + .2).map(k => <Box key={k} a={[.05, .16, .08]} p={[Math.cos(k) * .72, .14, Math.sin(k) * .72]} r={[0, -k, 0]} m="anod" bevel={.01} />)}
      {[.45, .75].map(r => <Ring key={r} a={[r, .022]} r={[Math.PI / 2, 0, 0]} p={[0, .52 * r * r - .115, 0]} m="copper" />)}
      </Cut>
    </Aim>
  </Part>
}
function Illuminator() {
  const facets = useMemo(() => { const o: V3[] = []; for (let i = -6; i <= 6; i++) for (let j = -2; j <= 2; j++) if ((i * .057) ** 2 + (j * .135) ** 2 < .125) o.push([i * .057, .015, j * .135]); return o }, [])
  const pupils = useMemo(() => { const o: V3[] = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = (i + (j % 2 ? .5 : 0)) * .056, z = j * .049; if (x * x + z * z < .115) o.push([x, .015, z]) } return o }, [])
  return <Part id="illuminator" explode={[-.5, 2.5, 0]} label={[-.95, 4.62, .2]} view={[-.2, .16, 1]} dist={5}>
    {/* 光學平台：背板加肋 */}
    <Cut at={[0, 0, -.02]}><Vessel a={[2.24, 2.3, 1.6]} th={.09} p={[-.32, 3.47, 0]} m="enamel" bevel={.05} /></Cut>
    <Box a={[1.9, .06, .1]} p={[-.32, 2.95, -.66]} m="enamelDark" /><Box a={[1.9, .06, .1]} p={[-.32, 3.9, -.66]} m="enamelDark" /><Box a={[.06, 1.9, .1]} p={[.42, 3.47, -.66]} m="enamelDark" />
    {([[FACET, toward(IF, FACET, PUPIL), facets, [.05, .03, .125], 'field'], [PUPIL, toward(FACET, PUPIL, GRAZE), pupils, [.044, .03, .04], 'pupil']] as [V3, V3, V3[], V3, string][]).map(([p, n, at, a, id]) => <Aim key={id} p={p} dir={n}>
      <Turn pts={disc(.44, .1)} p={[0, -.055, 0]} m="alu" /><Many a={a} at={at} m="chrome" /><Turn pts={tube(.47, .4, .05)} p={[0, .0, 0]} m="anod" /><Bolts n={18} R={.435} size={.01} h={.012} p={[0, .025, 0]} m="chrome" />
      <Many shape="cyl" a={[.012, .012, .12]} at={at.filter((_, i) => i % 3 === 0).map(q => [q[0], -.16, q[2]] as V3)} m="copper" /><Turn pts={disc(.36, .05)} p={[0, -.24, 0]} m="anod" /><Box a={[.3, .08, .5]} p={[0, -.26, -.42]} m="alu" bevel={.015} /></Aim>)}
    <Mirror p={GRAZE} w={.2} dir={toward(PUPIL, GRAZE, RET)} />
  </Part>
}
function ReticleStage() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (!reduced) g.current!.position.z = Math.sin(clock.elapsedTime * 1.3) * .14 }) // 掃描曝光，光罩與晶圓反向運動
  return <Part id="reticle-stage" explode={[.4, 3, 0]} label={[3.05, 4.9, .4]} view={[.5, -.1, 1]} dist={3.9}>
    <Box a={[1.95, .16, 1.9]} p={[2.05, 5.2, -.1]} m="enamel" bevel={.03} />{[[-.8, .6], [.8, .6], [-.8, -.8], [.8, -.8]].map(([x, z]) => <group key={`${x}${z}`}><Cyl a={[.07, .07, .3]} p={[2.05 + x, 5.4, z]} m="steel" /><Turn pts={disc(.11, .04)} p={[2.05 + x, 5.29, z]} m="darksteel" seg={24} /></group>)}
    {/* 線性馬達：磁軌與線圈 */}
    {[1.25, 2.85].map(x => <group key={x}><Box a={[.22, .2, 1.8]} p={[x, 5.02, -.1]} m="anod" bevel={.015} /><Many a={[.16, .05, .075]} at={range(18).map(i => [x, 4.9, -.92 + i * .097] as V3)} m="copper" /></group>)}
    <group ref={g}>
      <Box a={[1.62, .13, .86]} p={[2.05, 4.8, 0]} m="white" bevel={.025} />{[1.25, 2.85].map(x => <Box key={x} a={[.2, .06, .8]} p={[x, 4.83, 0]} m="magnetN" bevel={.01} />)}
      <Box a={[.92, .22, .72]} p={[2.05, 4.63, 0]} m="alu" bevel={.03} /><Many a={[.02, .15, .74]} at={[-.38, -.28, .28, .38].map(x => [2.05 + x, 4.62, 0] as V3)} m="anod" />
      <Box a={[.62, .09, .62]} p={[2.05, 4.48, 0]} m="zerodur" bevel={.012} /><Box a={[.54, .045, .54]} p={[2.05, 4.41, 0]} m="ink" bevel={.006} /><Box a={[.4, .008, .34]} p={[2.05, 4.384, 0]} m="gold" />
      <Many a={[.012, .004, .3]} at={range(13).map(i => [1.88 + i * .028, 4.378, 0] as V3)} m="graphite" />
      <Bolts n={4} R={.4} size={.02} p={[2.05, 4.865, 0]} m="chrome" />
    </group>
    <Box a={[.14, .32, .2]} p={[3, 4.97, -.55]} m="anod" bevel={.015} /><Box a={[.3, .05, .2]} p={[2.86, 4.6, -.55]} m="anod" bevel={.01} /><Box a={[.1, .22, .2]} p={[2.76, 4.7, -.5]} m="anod" bevel={.01} /><Chain p={[2.95, 4.72, -.55]} len={.42} r={.1} n={16} />
  </Part>
}
function Projection() {
  const chain = [RET, ...M, WAF]
  return <Part id="projection" explode={[2.2, 1.6, 1.2]} label={[3.2, 3.1, .3]} view={[.3, .12, 1]} dist={4.4}>
    <Cut at={[0, 0, -.03]}>
      <Vessel a={[1.96, 2.42, 1.6]} th={.1} p={[2.1, 2.36, 0]} m="shell" bevel={.07} />{[1.62, 2.36, 3.1].map(y => <Frame key={y} a={[2.14, .07, 1.78]} th={.13} p={[2.1, y, 0]} m="shell" />)}
    </Cut>
    <Box a={[1.7, .05, .08]} p={[2.1, 2.76, -.66]} m="alu" /><Box a={[1.7, .05, .08]} p={[2.1, 1.88, -.66]} m="alu" />
    {M.map((p, i) => <Mirror key={i} p={p} w={[.22, .19, .2, .22, .24, .34][i]} dir={toward(chain[i], p, chain[i + 2])} />)}
    {/* 量測框架：三個隔振器托住鏡組 */}
    {[1.2, 3].map(x => <group key={x}><Turn pts={disc(.12, .16)} p={[x, 1.22, -.62]} m="rubber" seg={32} /><Turn pts={disc(.15, .04)} p={[x, 1.32, -.62]} m="steel" seg={32} /></group>)}
  </Part>
}
/** EUV 光路：拆解後各零件分開，光路只在收合時顯示 */
function LightPath() {
  const show = useStage(s => s.explode < .05 && (!s.part || !['drive-laser', 'wafer-handler'].includes(s.part)))
  const chain = [DROP, IF, FACET, PUPIL, GRAZE, RET, ...M, WAF]
  return show ? <group raycast={() => null}>{chain.slice(1).map((q, i) => <Beam key={i} from={chain[i]} to={q} d={i < 1 ? .026 : .014} m="euv" />)}</group> : null
}
function Wafer({ p, done = false }: { p: V3; done?: boolean }) {
  const dies = useMemo(() => { const o: V3[][] = [[], [], []]; for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) if ((i * .064) ** 2 + (j * .08) ** 2 < .15) o[(i * 7 + j * 3 + 60) % 3].push([i * .064, .011, j * .08]); return o }, [])
  return <group position={p}><Turn pts={disc(.44, .016)} m="chrome" seg={72} />{dies.map((d, i) => <Many key={i} a={[.056, .003, .072]} at={d} m={(done ? ['teal', 'blue', 'gold'] : ['magnetN', 'teal', 'blue'])[i] as MatName} />)}</group>
}
function WaferStage() {
  const A = useRef<THREE.Group>(null), B = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime; A.current!.position.set(Math.sin(t * .35) * .13, 0, -Math.sin(t * 1.3) * .16); B.current!.position.set(Math.sin(t * .8) * .08, 0, Math.cos(t * .5) * .12) })
  const mags = useMemo(() => { const o: V3[][] = [[], []]; for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) o[(i + j) % 2].push([.98 + i * .1425, .512, -.96 + j * .1425]); return o }, [])
  const Chuck = ({ done }: { done?: boolean }) => <>
    <Box a={[1.12, .13, 1.12]} p={[0, .63, 0]} m="anod" bevel={.025} /><Many a={[.2, .06, .02]} at={[-.36, 0, .36].map(x => [x, .63, .566] as V3)} m="copper" />
    <Box a={[1.04, .17, 1.04]} p={[0, .81, 0]} m="zerodur" bevel={.018} /><Box a={[.98, .1, .008]} p={[0, .81, .521]} m="chrome" /><Box a={[.008, .1, .98]} p={[.521, .81, 0]} m="chrome" /><Box a={[.008, .1, .98]} p={[-.521, .81, 0]} m="chrome" />
    <Turn pts={disc(.475, .03)} p={[0, .91, 0]} m="graphite" /><Many shape="cyl" a={[.03, .03, .02]} at={[[-.45, .905, .45], [.45, .905, .45], [-.45, .905, -.45], [.45, .905, -.45]]} m="gold" /><Wafer p={[0, .935, 0]} done={done} /></>
  return <Part id="wafer-stage" explode={[.6, 0, 3.1]} label={[2.95, .78, .75]} view={[.25, .6, 1]} dist={5.4}>
    <Box a={[3.95, .2, 2.12]} p={[2.72, .36, 0]} m="ink" bevel={.03} /><Box a={[3.85, .04, 2.04]} p={[2.72, .475, 0]} m="steel" />
    <Many a={[.134, .03, .134]} at={mags[0]} m="magnetN" /><Many a={[.134, .03, .134]} at={mags[1]} m="magnetS" />
    <group position={[2.05, 0, 0]}><group ref={A}><Chuck done /></group></group><group position={[3.85, 0, 0]}><group ref={B}><Chuck /></group></group>
    {/* 量測頭：對準與高度感測 */}
    <Box a={[.62, .3, .5]} p={[3.85, 1.95, -.35]} m="enamel" bevel={.03} /><Box a={[.14, .5, .14]} p={[3.85, 2.2, -.9]} m="enamelDark" /><Box a={[.14, .14, .5]} p={[3.85, 2, -.72]} m="enamelDark" />
    <Turn pts={[[0, 0], [.07, 0], [.13, .2], [.13, .55], [0, .55]]} p={[3.85, 1.3, -.2]} m="turned" seg={36} /><Turn pts={disc(.075, .02)} p={[3.85, 1.29, -.2]} m="lens" seg={28} />
    {[-.22, .22].map(x => <Turn key={x} pts={disc(.05, .3)} p={[3.85 + x, 1.66, -.2]} m="blue" seg={24} />)}
    <Beam from={[3.85, 1.29, -.2]} to={[3.85, .95, -.2]} d={.008} m="cyan" />
  </Part>
}
function Vacuum() {
  const X0 = -1.65, X1 = 4.85
  const ports: [number, number, number][] = [[-1.15, 1.5, .24], [-.4, 1.5, .24], [.35, 1.5, .24], [3.85, 3.4, .36], [3.85, 4.5, .22]]
  return <Part id="vacuum" explode={[0, 0, -3]} label={[4.1, 5.2, .45]} view={[.3, .28, 1]} dist={11}>
    <Cut at={[0, 0, .42]}><Vessel a={[6.5, 5.5, 2.75]} th={.13} p={[1.6, 2.95, -.05]} m="alu" bevel={.08} /><Turn pts={tube(.52, .3, .24)} axis="x" p={[X0 - .06, 2.78, 0]} m="steel" />
      {/* 合上時看得到的檢修門：門框、把手、觀景窗 */}
      {[[-.45, 1.9], [1.6, 1.9], [3.65, 1.9]].map(([x, w], i) => <group key={x} position={[x, 0, 1.335]}><Box a={[w, 4.7, .06]} p={[0, 3, 0]} m="white" bevel={.025} /><Box a={[w - .3, .07, .03]} p={[0, 4.75, .04]} m="enamel" bevel={.01} /><Box a={[w - .3, 1.1, .025]} p={[0, 1.3, .035]} m="shell" bevel={.01} /><Many a={[w - .7, .02, .012]} at={range(9).map(k => [0, 1 + k * .075, .052] as V3)} m="graphite" />
        <Box a={[.05, .55, .06]} p={[w / 2 - .16, 2.95, .055]} m="chrome" bevel={.015} />{i === 1 && <><Box a={[1.1, .72, .04]} p={[-.1, 3.65, .035]} m="graphite" bevel={.015} /><Box a={[.98, .6, .02]} p={[-.1, 3.65, .052]} m="ink" bevel={.008} /></>}</group>)}</Cut>
    {/* 腔體後壁：檢修口、加強肋、冷卻水管與線槽 */}
    {ports.map(([x, y, r]) => <group key={`${x}${y}`}><Flange r={r * 1.25} ri={0} h={.05} n={16} axis="z" p={[x, y, -1.26]} /><Turn pts={disc(r * .85, .03)} axis="z" p={[x, y, -1.225]} m="chrome" seg={48} /></group>)}
    {[-.75, 1.05, 3.2, 4.45].map(x => <Box key={x} a={[.07, 5.1, .09]} p={[x, 2.95, -1.25]} m="steel" bevel={.015} />)}
    <Pipe pts={[[4.66, .4, -1.14], [4.66, 5.3, -1.14], [-1.4, 5.3, -1.14]]} d={.035} m="blue" /><Pipe pts={[[4.56, .4, -1.14], [4.56, 5.2, -1.14], [-1.4, 5.2, -1.14]]} d={.035} m="orange" />
    <Box a={[1.9, .1, .12]} p={[-.55, .85, -1.2]} m="graphite" /><Many a={[1.86, .016, .016]} at={range(4).map(i => [-.55, .93 + i * .02, -1.2] as V3)} m="yellow" />
    {/* 前置真空歧管（照明光學下方） */}
    <Cyl a={[.2, .2, 1.9]} axis="x" p={[-.45, .72, -.55]} m="steel" />{[-1.25, -.45, .35].map(x => <Flange key={x} r={.27} ri={.2} h={.06} n={12} axis="x" p={[x, .72, -.55]} />)}{[-.85, -.05].map(x => <Turbo key={x} p={[x, 1.72, -.55]} r={[Math.PI, 0, 0]} s={.95} />)}
    {/* 頂部：加強肋、分子泵、電控箱 */}
    {[-1.3, .1, 1.5, 2.9, 4.5].map(x => <Box key={x} a={[.09, .16, 1.75]} p={[x, 5.77, -.5]} m="alu" bevel={.02} />)}
    <Turbo p={[-.6, 5.7, -.45]} /><Turbo p={[3.7, 5.7, -.45]} />
    <Box a={[1.05, .42, .9]} p={[.8, 5.9, -.6]} m="white" bevel={.03} /><Many a={[.7, .014, .012]} at={range(6).map(i => [.8, 5.8 + i * .04, -.146] as V3)} m="graphite" /><Box a={[1.05, .42, .9]} p={[2.2, 5.9, -.6]} m="white" bevel={.03} /><Many a={[.7, .014, .012]} at={range(6).map(i => [2.2, 5.8 + i * .04, -.146] as V3)} m="graphite" />
    <Pipe pts={[[-.34, 6.1, -.45], [-.1, 6.1, -.45], [-.1, 6.1, -1.2], [4.2, 6.1, -1.2], [4.2, 6.1, -.45], [3.96, 6.1, -.45]]} d={.05} bend={.12} m="steel" />
    {/* 底座與氣墊隔振 */}
    <Box a={[6.5, .1, 2.6]} p={[1.6, .15, -.05]} m="enamelDark" bevel={.02} />{range(5).map(i => <Turn key={i} pts={disc(.13, .1)} p={[X0 + .35 + i * (X1 - X0 - .7) / 4, .05, .95]} m="rubber" seg={28} />)}
    <Plate lines={['VACUUM CHAMBER', '0.33 NA']} a={[.6, .085]} p={[4.2, .15, 1.257]} />
  </Part>
}
/** 廠務層：乾式真空泵、氫氣處理、冷卻水，經樓板接到樓上 */
function Subfab() {
  return <group onClick={e => { if (e.delta < 6) { e.stopPropagation(); useStage.getState().select('vacuum') } }}>
    {[1.75, 2.75, 3.75].map((x, i) => <group key={x} position={[x, SUB, .1]}><Cabinet a={[.85, 1.05, 1.2]} p={[0, 0, 0]} m="enamel" /><Box a={[.3, .13, .02]} p={[-.18, .88, .625]} m="ink" /><Box a={[.24, .07, .02]} p={[-.18, .89, .632]} m="cyan" shadow={false} />
      <Turn pts={disc(.15, .06)} p={[0, 1.08, -.1]} m="steel" seg={32} /><Bellows r={.12} len={.3} p={[0, 1.26, -.1]} n={7} /><Pipe pts={[[0, 1.4, -.1], [0, 1.75, -.1], [0, 1.75, -.6], [-.2 + i * -.6, 1.75, -.6], [-.2 + i * -.6, 3.1, -.6]]} d={.09} bend={.18} m="steel" /></group>)}
    <Cabinet a={[1.1, 1.9, 1.2]} p={[5.15, SUB, .1]} m="white" /><Cabinet a={[1.1, 1.9, 1.2]} p={[6.35, SUB, .1]} m="white" />
    <Plate lines={['H₂ ABATEMENT']} a={[.6, .1]} p={[5.0, SUB + 1.65, .74]} /><Plate lines={['CHILLER']} a={[.4, .1]} p={[6.2, SUB + 1.65, .74]} />
    <Pipe pts={[[5.15, SUB + 1.9, -.1], [5.15, SUB + 2.35, -.1], [5.15, SUB + 2.35, -.75], [2.4, SUB + 2.35, -.75]]} d={.07} m="yellow" />
    <Pipe pts={[[6.2, SUB + 1.9, .1], [6.2, -.3, .1]]} d={.05} m="blue" /><Pipe pts={[[6.45, SUB + 1.9, .1], [6.45, -.3, .1]]} d={.05} m="orange" />
  </group>
}
function Handler() {
  const arm = useRef<THREE.Group>(null), fore = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (reduced) return; const t = clock.elapsedTime * .7; arm.current!.rotation.y = .5 + Math.sin(t) * .8; fore.current!.rotation.y = -1.1 - Math.sin(t * 1.0 + .6) * .5 })
  const Foup = ({ p }: { p: V3 }) => <group position={p}><Box a={[.52, .48, .5]} m="amberglass" bevel={.05} /><Many shape="cyl" a={[.2, .2, .007]} at={range(11).map(i => [0, -.18 + i * .036, 0] as V3)} m="chrome" />
    <Turn pts={disc(.1, .05)} p={[0, .27, 0]} m="graphite" seg={24} /><Box a={[.24, .03, .24]} p={[0, .3, 0]} m="graphite" bevel={.01} /><Box a={[.54, .04, .52]} p={[0, -.255, 0]} m="graphite" bevel={.012} /></group>
  return <Part id="wafer-handler" explode={[2.2, 0, .3]} label={[5.7, 2.95, .3]} view={[.02, .5, 1]} dist={6}>
    <Cut at={[0, .95, .3]} b={[0, 1, 0]}><Vessel a={[1.55, 2.5, 2.5]} th={.07} p={[5.75, 1.37, 0]} m="white" bevel={.05} /></Cut>
    <Box a={[1.6, .1, 2.55]} p={[5.75, .06, 0]} m="graphite" /><Box a={[1.36, .6, .025]} p={[5.75, .5, 1.258]} m="white" bevel={.01} /><Box a={[.2, .022, .03]} p={[6.2, .72, 1.285]} m="chrome" bevel={.008} /><Plate lines={['WAFER HANDLER']} a={[.62, .1]} p={[5.5, .68, 1.273]} />
    <Turn pts={tube(.34, .24, .2)} axis="x" p={[4.95, 1.05, -.2]} m="steel" />
    <Box a={[1.36, .06, 2.3]} p={[5.75, .93, 0]} m="alu" />
    <group position={[5.75, .96, -.1]}><Turn pts={[[0, 0], [.24, 0], [.24, .05], [.17, .08], [.17, .42], [0, .42]]} m="alu" /><Bolts n={10} R={.21} size={.012} h={.014} p={[0, .05, 0]} />
      <group ref={arm} position={[0, .47, 0]}><Turn pts={disc(.12, .1)} m="white" seg={36} /><Box a={[.46, .075, .15]} p={[.23, 0, 0]} m="white" bevel={.03} />
        <group ref={fore} position={[.46, .08, 0]}><Turn pts={disc(.085, .1)} m="anod" seg={32} /><Box a={[.36, .05, .11]} p={[.18, .02, 0]} m="white" bevel={.02} /><Box a={[.3, .014, .03]} p={[.46, .055, .055]} m="darksteel" /><Box a={[.3, .014, .03]} p={[.46, .055, -.055]} m="darksteel" /><Turn pts={disc(.2, .01)} p={[.54, .068, 0]} m="chrome" seg={48} /></group></group></group>
    {[-.78, 0, .78].map(z => <group key={z}><Box a={[.62, .78, .68]} p={[6.86, .4, z]} m="white" bevel={.03} /><Box a={[.56, .03, .6]} p={[6.86, .8, z]} m="alu" /><Box a={[.05, 1, .62]} p={[6.56, 1.3, z]} m="anod" bevel={.01} /><Foup p={[6.86, 1.09, z]} /><Box a={[.02, .05, .3]} p={[7.175, .62, z]} m="lime" /></group>)}
  </Part>
}
function Building() {
  return <group raycast={() => null}>
    <Slab a={[14.4, .34, 4.2]} p={[.85, -.17, -.25]} m="concrete" grid={.6} /><Box a={[14.4, .34, .012]} p={[.85, -.17, 1.857]} m="cut" />
    {[-5.95, 1.05, 7.65].map(x => <group key={x}><Box a={[.36, -SUB - .34, .36]} p={[x, (SUB - .34) / 2, -1.95]} m="concrete" bevel={.02} /></group>)}
    <Slab a={[14.4, .16, 4.2]} p={[.85, SUB - .08, -.25]} m="floor" /><Box a={[14.4, .16, .012]} p={[.85, SUB - .08, 1.857]} m="cut" />
  </group>
}
function Scene() {
  return <group><Building /><Subfab /><DriveLaser /><TinSource /><Collector /><Illuminator /><ReticleStage /><Projection /><WaferStage /><Vacuum /><Handler /><LightPath /></group>
}
const def: SceneDef = { Scene, pos: [-4.4, 4.6, 23], target: [.75, 1.05, 0], aspect: 1.36, radius: 11, ground: SUB - .165 }
export default def
