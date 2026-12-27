import { Ball, Beam, Box, Cyl, Many, Mover, Part, Person, Pipe, Ring, Shell, Slab, Spin, Tool, type MatName, type V3 } from '../../kit'
import type { SceneDef } from '../../Stage'
import { Slide, range } from './extra'

/* 量子運算中心剖面（概念示意）。樓下：氦氣處理、冷凍機房、控制機櫃、古典超級電腦；樓上：晶片製作、離子阱光學、軟體、量子通訊。
   簡化：冷凍機放大約 1.4 倍，房間並排成一列。 */
const F = 5.4, H = 4.3 // 二樓樓板高度、二樓淨高
const Zone = ({ x, w, m, y = 0 }: { x: number; w: number; m: MatName; y?: number }) => <><Box a={[w, .02, .16]} p={[x, y + .03, 4.75]} m={m} shadow={false} /><Box a={[w, .02, .16]} p={[x, y + .03, -4.55]} m={m} shadow={false} /></>
/** 隔間牆：實牆下半、玻璃上半，前緣露出紅色切面 */
const Wall = ({ x, y, h }: { x: number; y: number; h: number }) => <group position={[x, y, 0]}><Box a={[.12, 1.1, 9.6]} p={[0, .55, -.2]} m="shell" /><Box a={[.05, h - 1.3, 9.6]} p={[0, 1.1 + (h - 1.3) / 2, -.2]} m="glass" shadow={false} /><Box a={[.12, .2, 9.6]} p={[0, h - .1, -.2]} m="shell" /><Box a={[.125, 1.1, .02]} p={[0, .55, 4.61]} m="cut" /><Box a={[.125, .2, .02]} p={[0, h - .1, 4.61]} m="cut" /><Many a={[.1, h - 1.3, .06]} at={range(5).map(i => [0, 1.1 + (h - 1.3) / 2, -4.9 + i * 2.35] as V3)} m="grey" /></group>
/** 伺服器機櫃列 */
const Racks = ({ p, n, m = 'graphite', led = 'cyan', r = 0 }: { p: V3; n: number; m?: MatName; led?: MatName; r?: number }) => <group position={p} rotation={[0, r, 0]}>
  <Many a={[.72, 2.2, 1.1]} at={range(n).map(i => [i * .78, 1.12, 0] as V3)} m={m} shadow /><Many a={[.6, .05, .02]} at={range(n * 9).map(i => [Math.floor(i / 9) * .78, .35 + (i % 9) * .22, .56] as V3)} m="grey" /><Many a={[.05, .05, .02]} at={range(n * 9).map(i => [Math.floor(i / 9) * .78 + .22, .42 + (i % 9) * .22, .56] as V3)} m={led} /></group>
const Desk = ({ p, r = 0, n = 2 }: { p: V3; r?: number; n?: number }) => <group position={p} rotation={[0, r, 0]}><Box a={[1.7, .06, .8]} p={[0, .74, 0]} m="wood" bevel={.02} /><Many a={[.06, .72, .7]} at={[[-.78, .36, 0], [.78, .36, 0]]} m="grey" shadow />
  {range(n).map(i => <group key={i} position={[(i - (n - 1) / 2) * .72, 0, -.2]}><Box a={[.66, .42, .04]} p={[0, 1.12, 0]} m="graphite" bevel={.015} /><Box a={[.6, .36, .01]} p={[0, 1.12, .026]} m="ink" /><Many a={[.4, .018, .006]} at={range(5).map(k => [-.06 + (k % 2) * .06, 1.24 - k * .06, .034] as V3)} m={i ? 'lime' : 'cyan'} /><Box a={[.05, .2, .05]} p={[0, .86, -.02]} m="grey" /></group>)}
  <Box a={[.46, .025, .16]} p={[0, .78, .2]} m="white" /><Cyl a={[.24, .24, .07]} p={[0, .48, .85]} m="teal" /><Box a={[.42, .5, .06]} p={[0, .82, 1.06]} m="teal" bevel={.02} /><Cyl a={[.03, .03, .45]} p={[0, .23, .85]} m="grey" seg={10} /><Ring a={[.2, .025]} r={[Math.PI / 2, 0, 0]} p={[0, .04, .85]} m="graphite" seg={20} /></group>

/** 冷凍機：外殼打開的一台露出分層冷盤，其他合上 */
function Fridge({ x, z = 0, open = false }: { x: number; z?: number; open?: boolean }) {
  return <group position={[x, 0, z]}>
    <Many a={[.13, 3.7, .13]} at={[[-1.05, 1.85, -.95], [1.05, 1.85, -.95], [-1.05, 1.85, .95], [1.05, 1.85, .95]]} m="enamel" shadow /><Many a={[2.23, .14, .13]} at={[[0, 3.63, -.95], [0, 3.63, .95]]} m="enamel" shadow /><Many a={[.13, .14, 1.9]} at={[[-1.05, 3.63, 0], [1.05, 3.63, 0]]} m="enamel" shadow />
    <Cyl a={[.92, .92, .1]} p={[0, 3.76, 0]} m="alu" /><Cyl a={[.2, .22, .3]} p={[-.35, 3.96, .15]} m="alu" /><Box a={[.3, .16, .26]} p={[-.35, 4.18, .15]} m="graphite" bevel={.03} /><Cyl a={[.07, .07, .28]} axis="x" p={[-.62, 4.18, .15]} m="blue" /><Cyl a={[.1, .1, .5]} p={[.05, 4.02, -.25]} m="steel" />
    {open ? <>
      {([[3.2, .74, 'alu'], [2.7, .68, 'gold'], [2.2, .6, 'gold'], [1.72, .54, 'gold'], [1.2, .54, 'gold']] as const).map(([y, r, m]) => <Cyl key={y} a={[r, r, .05]} seg={48} p={[0, y, 0]} m={m} />)}
      {([[3.46, .5], [2.95, .46], [2.45, .42], [1.96, .38], [1.46, .38]] as const).map(([y, h], k) => <group key={y}><Many shape="cyl" a={[.016, .016, h]} at={range(4).map(i => [Math.cos(i * 1.57 + .5) * (.58 - k * .03), y, Math.sin(i * 1.57 + .5) * (.58 - k * .03)] as V3)} m="steel" /><Many shape="cyl" a={[.01, .01, h]} at={range(8).map(i => [.12 + (i % 4) * .08, y, .24 + Math.floor(i / 4) * .12] as V3)} m="copper" /></group>)}
      <Cyl a={[.07, .07, 1]} p={[-.3, 3.2, .15]} m="steel" /><Cyl a={[.13, .13, .1]} p={[-.3, 2.78, .15]} m="copper" /><Cyl a={[.18, .18, .24]} p={[-.05, 2.35, -.1]} m="steel" />{range(5).map(i => <Ring key={i} a={[.15, .014]} seg={24} r={[Math.PI / 2, 0, 0]} p={[-.1, 1.84 + i * .07, .05]} m="chrome" />)}<Cyl a={[.16, .16, .26]} p={[-.05, 1.36, .1]} m="copper" /><Cyl a={[.24, .24, .5]} p={[0, .88, 0]} m="darksteel" /><Box a={[.24, .24, .04]} p={[0, .88, .24]} m="gold" />
      {/* 拆下的外殼放在旁邊台車上 */}
    </> : <><Cyl a={[.82, .82, 3]} seg={48} p={[0, 2.22, 0]} m="white" /><Cyl a={[.82, .6, .16]} seg={48} p={[0, .64, 0]} m="white" />{[3.55, 2.3, .85].map(y => <Cyl key={y} a={[.86, .86, .07]} seg={48} p={[0, y, 0]} m={y === 2.3 ? 'alu' : 'enamel'} />)}<Many a={[.05, .16, .05]} at={range(10).map(i => [Math.cos(i * .628) * .87, 2.3, Math.sin(i * .628) * .87] as V3)} m="steel" /><Box a={[.46, .2, .03]} p={[0, 2.85, .82]} m="enamelDark" /></>}
  </group>
}
function GasHandling() {
  return <Part id="gas-handling" explode={[0, 0, .9]} label={[-11.8, 3.1, 2]} view={[-.16, .2, 1]} dist={12.5}><Zone x={-11.6} w={4.3} m="yellow" />
    {/* 氦氣儲槽、壓縮機、冷阱與循環面板 */}
    {[-13, -11.9].map(x => <group key={x} position={[x, 0, -3.2]}><Cyl a={[.44, .44, 2.3]} p={[0, 1.55, 0]} m="white" /><Ball a={.44} s={[1, .5, 1]} p={[0, 2.7, 0]} m="white" /><Ball a={.44} s={[1, .4, 1]} p={[0, .4, 0]} m="white" />{[.9, 2.2].map(y => <Ring key={y} a={[.445, .025]} r={[Math.PI / 2, 0, 0]} p={[0, y, 0]} m="enamel" />)}<Cyl a={[.05, .05, .3]} p={[0, 3, 0]} m="brass" /><Many a={[.08, .4, .08]} at={[[-.3, .2, .2], [.3, .2, .2], [0, .2, -.3]]} m="graphite" /></group>)}
    {range(3).map(i => <group key={i} position={[-13 + i * 1.25, 0, 2.5]}><Box a={[1, 1.35, 1]} p={[0, .74, 0]} m="enamel" bevel={.04} /><Box a={[.92, .08, .9]} p={[0, .04, 0]} m="graphite" /><Box a={[.42, .2, .02]} p={[-.18, 1.18, .51]} m="ink" /><Box a={[.32, .1, .02]} p={[-.18, 1.18, .52]} m="cyan" shadow={false} /><Many a={[.6, .025, .02]} at={range(6).map(k => [0, .3 + k * .07, .505] as V3)} m="graphite" /><Many shape="cyl" a={[.04, .04, .16]} at={[[-.2, 1.48, 0], [.2, 1.48, 0]]} m="brass" /></group>)}
    <Box a={[2.1, 2.1, .3]} p={[-10.55, 1.2, -2.2]} m="white" bevel={.03} />{range(12).map(i => <group key={i} position={[-11.3 + (i % 4) * .5, .85 + Math.floor(i / 4) * .55, -2.02]}><Cyl a={[.09, .09, .05]} axis="z" m={i % 3 ? 'chrome' : 'graphite'} seg={18} /><Box a={[.02, .14, .03]} p={[0, 0, .035]} m={i % 3 ? 'red' : 'yellow'} /></group>)}<Many a={[.025, .55, .025]} at={range(8).map(i => [-11.3 + (i % 4) * .5, 1.12 + Math.floor(i / 4) * .55, -2.03] as V3)} m="copper" />
    {[-10.9, -10].map(x => <group key={x}><Cyl a={[.24, .24, .85]} p={[x, .5, -.9]} m="alu" /><Cyl a={[.13, .13, .25]} p={[x, 1.02, -.9]} m="graphite" /></group>)}
    <Pipe pts={[[-13, 3.1, -3.2], [-13, 4.2, -3.2], [-9.6, 4.2, -3.2], [-9.6, 4.2, -1.4]]} d={.07} m="yellow" /><Pipe pts={[[-11.9, 3.1, -3.2], [-11.9, 3.95, -3.2], [-10.5, 3.95, -3.2], [-10.5, 2.2, -2.2]]} d={.06} m="copper" />
    {range(3).map(i => <Pipe key={i} pts={[[-13.2 + i * 1.25, 1.55, 2.5], [-13.2 + i * 1.25, 3.9 + i * .16, 2.5], [-9.6, 3.9 + i * .16, 2.5]]} d={.045} m="steel" />)}
    <Person p={[-9.9, 0, .7]} r={-2.4} suit="blue" helmet="yellow" /></Part>
}
function FridgeHall() {
  return <Part id="fridge-hall" explode={[0, 0, .9]} label={[-5.6, 4.5, .9]} view={[-.05, .16, 1]} dist={13.5}><Zone x={-5.1} w={8.4} m="teal" />
    <Fridge x={-7.8} z={-.6} /><Fridge x={-5.1} z={-.6} open /><Fridge x={-2.4} z={-.6} />
    {/* 拆下的真空外罩放在台車上 */}
    <group position={[-3.9, 0, 3]}><Box a={[1.5, .12, 1.5]} p={[0, .3, 0]} m="enamelDark" bevel={.03} /><Many shape="cyl" a={[.1, .1, .1]} at={[[-.6, .12, -.6], [.6, .12, -.6], [-.6, .12, .6], [.6, .12, .6]]} m="rubber" /><Cyl a={[.66, .66, 1.25]} open seg={48} p={[0, 1, 0]} m="white" /><Cyl a={[.6, .6, 1.2]} open seg={48} p={[0, 1, 0]} m="alu" /><Cyl a={[.62, .62, .05]} p={[0, .42, 0]} m="white" /><Ring a={[.66, .035]} r={[Math.PI / 2, 0, 0]} p={[0, 1.62, 0]} m="steel" /></group>
    {/* 量子位元控制線的架空線槽 */}
    <Box a={[9.4, .08, .5]} p={[-4.3, 4.62, -.7]} m="steel" /><Many a={[9.3, .035, .035]} at={range(6).map(i => [-4.3, 4.7, -.88 + i * .07] as V3)} m="blue" />{[-7.6, -4.9, -2.2].map(x => <group key={x}>{[0, .08, .16].map(k => <Pipe key={k} pts={[[x + k, 4.6, -.6], [x + k, 3.82, -.4]]} d={.02} m="blue" />)}</group>)}
    <Person p={[-6.4, 0, 2.9]} r={2.8} /><Person p={[-2.5, 0, 3.2]} r={-2.4} /><Desk p={[-8, 0, 3.1]} r={Math.PI} n={2} /></Part>
}
function Control() {
  return <Part id="control-racks" explode={[0, 0, .9]} label={[1.4, 2.8, .6]} view={[.02, .18, 1]} dist={10.5}><Zone x={1.5} w={4.1} m="blue" />
    {range(4).map(i => <group key={i} position={[.1 + i * .95, 0, -.6]}><Box a={[.86, 2.4, .95]} p={[0, 1.24, 0]} m="enamel" bevel={.02} /><Box a={[.76, 2.24, .02]} p={[0, 1.25, .48]} m="white" />{range(7).map(k => <group key={k} position={[0, .38 + k * .3, .5]}><Box a={[.7, .24, .03]} m={(['white', 'enamelDark', 'shell'] as const)[(k + i) % 3]} /><Many shape="box" a={[.035, .035, .03]} at={range(8).map(j => [-.28 + j * .055, 0, .025] as V3)} m="gold" /><Box a={[.13, .12, .012]} p={[.24, 0, .02]} m={k % 3 ? 'cyan' : 'lime'} shadow={false} /></group>)}</group>)}
    <Racks p={[.1, 0, -3.5]} n={4} m="white" led="lime" />
    {range(4).map(i => <Pipe key={i} pts={[[.1 + i * .95, 2.45, -.6], [.1 + i * .95, 4.68, -.7]]} d={.05} m={i % 2 ? 'blue' : 'graphite'} />)}
    <Box a={[1.3, .06, .7]} p={[2.6, .9, 2.6]} m="alu" /><Many a={[.05, .88, .05]} at={[[2, .44, 2.3], [3.2, .44, 2.3], [2, .44, 2.9], [3.2, .44, 2.9]]} m="grey" /><Box a={[.8, .46, .4]} p={[2.6, 1.17, 2.55]} m="white" bevel={.03} /><Box a={[.46, .32, .02]} p={[2.47, 1.18, 2.76]} m="ink" /><Many a={[.02, .1, .01]} at={range(13).map(i => [2.29 + i * .03, 1.18 + Math.sin(i) * .08, 2.775] as V3)} m="lime" /><Person p={[1.4, 0, 2.6]} r={1.7} /></Part>
}
function Hpc() {
  return <Part id="hpc-room" explode={[0, 0, .9]} label={[8.6, 2.9, .4]} view={[.2, .2, 1]} dist={14}><Zone x={8.6} w={9.4} m="green" />
    {[-3.2, -.4, 2.3].map((z, i) => <Racks key={z} p={[4.7, 0, z]} n={i === 2 ? 6 : 9} led={i % 2 ? 'cyan' : 'lime'} />)}
    <Box a={[7, .3, .5]} p={[7.8, 2.6, -1.8]} m="glass" shadow={false} /><Box a={[7.2, .1, .45]} p={[7.9, 3.4, -.4]} m="steel" /><Many a={[7.1, .04, .04]} at={range(5).map(i => [7.9, 3.48, -.55 + i * .07] as V3)} m="yellow" /><Many a={[.03, 1.5, .03]} at={range(4).map(i => [5 + i * 1.9, 4.2, -.4] as V3)} m="grey" />
    {[-3, -1, 1].map(z => <group key={z} position={[12.55, 0, z]}><Box a={[1, 2.3, 1.5]} p={[0, 1.2, 0]} m="white" bevel={.04} /><Many a={[.02, .03, 1.1]} at={range(9).map(i => [-.51, .4 + i * .1, 0] as V3)} m="graphite" /><Box a={[.02, .2, .4]} p={[-.51, 1.85, 0]} m="cyan" /></group>)}
    <Pipe pts={[[12.4, 2.4, -3], [12.4, 3.8, -3], [12.4, 3.8, 2.3], [4.8, 3.8, 2.3], [4.8, 2.3, 2.3]]} d={.09} m="blue" /><Pipe pts={[[12.7, 2.4, -3], [12.7, 4.05, -3], [12.7, 4.05, 2.55], [5.2, 4.05, 2.55], [5.2, 2.3, 2.3]]} d={.09} m="orange" />
    <Person p={[10.4, 0, 3]} r={-1.4} suit="blue" /></Part>
}
function ChipLab() {
  return <Part id="chip-lab" explode={[0, 3.4, -.6]} label={[-10.8, F + 3.1, .6]} view={[-.08, .45, 1]} dist={14}><Zone x={-10.2} w={7.1} m="yellow" y={F} />
    {/* 黃光區：電子束曝光 */}
    <Shell a={[3.2, 3.1, 5]} p={[-12, F + 1.6, -1.6]} open={['z+', 'y+']} m="amberglass" th={.05} /><Box a={[1.5, 1, 1.4]} p={[-12.2, F + .55, -2.2]} m="white" bevel={.05} /><Cyl a={[.3, .36, 1]} p={[-12.2, F + 1.5, -2.2]} m="steel" /><Cyl a={[.2, .26, .6]} p={[-12.2, F + 2.25, -2.2]} m="alu" /><Cyl a={[.34, .34, .08]} p={[-12.2, F + 1.95, -2.2]} m="copper" /><Tool a={[.9, 1.7, .9]} p={[-11, F, -2.3]} accent="yellow" />
    {/* 超高真空蒸鍍與約瑟夫森接面氧化 */}
    <group position={[-8.6, F, -2.2]}><Box a={[2.6, .75, 1.2]} p={[0, .4, 0]} m="enamel" bevel={.04} />{[-.75, .65].map(x => <group key={x} position={[x, 1.35, 0]}><Ball a={.52} m="steel" />{[0, 90, 180].map(d => <group key={d} rotation={[0, 0, d * Math.PI / 180]}><Cyl a={[.17, .17, .3]} p={[.55, 0, 0]} axis="x" m="steel" /><Cyl a={[.24, .24, .07]} p={[.7, 0, 0]} axis="x" m="alu" /></group>)}<Cyl a={[.2, .2, .2]} axis="z" p={[0, 0, .52]} m="steel" /><Cyl a={[.16, .16, .03]} axis="z" p={[0, 0, .63]} m="ink" /><Cyl a={[.13, .13, .5]} p={[0, .72, 0]} m="blue" /></group>)}</group>
    {/* 打線與封裝台 */}
    <Box a={[3.4, .08, .9]} p={[-9, F + .82, 1.9]} m="alu" /><Many a={[.07, .8, .07]} at={[[-10.6, F + .4, 1.6], [-7.4, F + .4, 1.6], [-10.6, F + .4, 2.2], [-7.4, F + .4, 2.2]]} m="grey" /><Box a={[.6, .5, .55]} p={[-9.9, F + 1.1, 1.85]} m="white" bevel={.04} /><Cyl a={[.05, .05, .5]} r={[.5, 0, 0]} p={[-9.9, F + 1.5, 2]} m="graphite" /><Box a={[.5, .06, .5]} p={[-8.7, F + .9, 1.9]} m="gold" bevel={.02} /><Box a={[.26, .04, .26]} p={[-8.7, F + .95, 1.9]} m="ink" /><Cyl a={[.2, .2, .02]} p={[-7.9, F + .88, 1.9]} m="chrome" /><Many a={[.05, .01, .05]} at={range(16).map(i => [-8 + (i % 4) * .07, F + .9, 1.79 + Math.floor(i / 4) * .07] as V3)} m="teal" />
    <Person p={[-9.4, F, 3.1]} r={Math.PI} /><Person p={[-11.6, F, 2.1]} r={2.7} /></Part>
}
function IonLab() {
  const y = F + 1.02
  return <Part id="ion-lab" explode={[0, 3.4, -.6]} label={[-3.2, F + 2.6, .4]} view={[-.05, .62, 1]} dist={11.5}><Zone x={-3.1} w={6.5} m="copper" y={F} />
    {/* 光學桌：雷射經鏡組導入離子阱真空腔 */}
    <Box a={[4.8, .26, 2.2]} p={[-3.1, F + .86, .1]} m="ink" bevel={.03} /><Many shape="cyl" a={[.17, .17, .72]} at={[[-5.1, F + .36, -.7], [-1.1, F + .36, -.7], [-5.1, F + .36, .9], [-1.1, F + .36, .9]]} m="white" shadow />
    <Many shape="cyl" a={[.012, .012, .004]} at={range(300).map(i => [-5.3 + (i % 25) * .183, y - .028, -.8 + Math.floor(i / 25) * .165] as V3)} m="grey" />
    <group position={[-1.7, y, .1]}><Cyl a={[.34, .34, .34]} seg={8} p={[0, .4, 0]} m="steel" /><Cyl a={[.42, .42, .06]} seg={8} p={[0, .6, 0]} m="alu" /><Cyl a={[.06, .1, .24]} p={[0, .1, 0]} m="graphite" />{[0, 90, 180, 270].map(d => <group key={d} rotation={[0, d * Math.PI / 180, 0]}><Cyl a={[.13, .13, .12]} axis="x" p={[.4, .4, 0]} m="alu" /><Cyl a={[.095, .095, .02]} axis="x" p={[.47, .4, 0]} m="lens" /></group>)}<Cyl a={[.1, .1, .4]} p={[0, .82, 0]} m="blue" /><Cyl a={[.14, .14, .3]} axis="z" p={[0, .4, -.62]} m="darksteel" /></group>
    {([[-5, -.55, 'laser'], [-5, .1, 'cyan'], [-5, .75, 'euv']] as const).map(([x, z, m], i) => <group key={z}><Box a={[.7, .24, .3]} p={[x, y + .32, z]} m="white" bevel={.03} /><Box a={[.5, .2, .2]} p={[x, y + .1, z]} m="graphite" /><Beam from={[x + .35, y + .4, z]} to={[i === 1 ? -2.2 : -3 + i * .4, y + .4, z]} d={.012} m={m} />{i !== 1 && <><Beam from={[-3 + i * .4, y + .4, z]} to={[-3 + i * .4, y + .4, .1]} d={.012} m={m} /></>}
      {[-4, -3.6].map(q => <group key={q}><Cyl a={[.02, .03, .34]} p={[q, y + .16, z]} m="steel" seg={10} /><Cyl a={[.1, .1, .04]} axis="x" p={[q, y + .4, z]} m="lens" /><Ring a={[.105, .016]} seg={20} r={[0, Math.PI / 2, 0]} p={[q, y + .4, z]} m="graphite" /></group>)}</group>)}
    {[[-3, -.55], [-2.2, .75], [-3, .1], [-2.6, .1]].map(([x, z]) => <group key={`${x}${z}`}><Cyl a={[.02, .03, .34]} p={[x, y + .16, z]} m="steel" seg={10} /><Box a={[.03, .17, .17]} p={[x, y + .4, z]} r={[0, .78, 0]} m="chrome" /></group>)}
    {/* 桌上方層架放雷射控制器 */}
    <Many a={[.07, 1.5, .07]} at={[[-5.3, F + 1.75, -.9], [-.9, F + 1.75, -.9]]} m="grey" /><Box a={[4.6, .06, .5]} p={[-3.1, F + 2.5, -.9]} m="alu" />{range(5).map(i => <group key={i} position={[-4.8 + i * .85, F + 2.68, -.9]}><Box a={[.7, .28, .42]} m={i % 2 ? 'white' : 'enamel'} bevel={.02} /><Box a={[.24, .1, .01]} p={[-.14, .02, .215]} m="cyan" /></group>)}
    <Tool a={[1.4, 1.9, .9]} p={[-5.1, F, -3.6]} accent="copper" /><Racks p={[-3, F, -3.7]} n={3} led="laser" /><Person p={[-3.9, F, 2.4]} r={Math.PI + .2} /><Person p={[-1.2, F, 2.5]} r={-2.8} /></Part>
}
function Software() {
  return <Part id="software-lab" explode={[0, 3.4, -.6]} label={[3.5, F + 2.5, .3]} view={[.05, .5, 1]} dist={12.5}><Zone x={3.6} w={6.4} m="blue" y={F} />
    <Box a={[4.4, 1.9, .1]} p={[3.6, F + 2.2, -4.3]} m="graphite" bevel={.03} /><Box a={[4.2, 1.7, .02]} p={[3.6, F + 2.2, -4.24]} m="ink" />
    {/* 量子電路圖：橫線是量子位元，方塊是閘 */}
    <Many a={[3.8, .018, .01]} at={range(5).map(i => [3.6, F + 1.6 + i * .3, -4.225] as V3)} m="grey" /><Many a={[.2, .2, .02]} at={([[-1.6, 0], [-1.6, 2], [-1.1, 3], [-.6, 1], [-.1, 4], [.4, 0], [.9, 2], [1.4, 3], [1.4, 1]] as const).map(([x, i]) => [3.6 + x, F + 1.6 + i * .3, -4.215] as V3)} m="cyan" /><Many a={[.018, .3, .015]} at={([[-1.35, .5], [-.35, 2.5], [.65, 1.5], [1.15, 3.5]] as const).map(([x, i]) => [3.6 + x, F + 1.6 + i * .3, -4.215] as V3)} m="amber" />
    <Many shape="box" a={[.09, .09, .02]} at={([[-1.35, 0], [-1.35, 1], [-.35, 2], [-.35, 3], [.65, 1], [.65, 2], [1.15, 3], [1.15, 4]] as const).map(([x, i]) => [3.6 + x, F + 1.6 + i * .3, -4.21] as V3)} m="amber" />
    {[-1.7, 1.2].map(z => [1.9, 4.2].map(x => <Desk key={`${x}${z}`} p={[x, F, z]} />))}<Person p={[4.2, F, -3]} r={Math.PI} suit="teal" /><Person p={[5.9, F, 1.4]} r={-1.4} suit="blue" />
    <Cyl a={[.5, .5, .05]} p={[5.9, F + .74, 3.2]} m="wood" /><Cyl a={[.05, .05, .72]} p={[5.9, F + .36, 3.2]} m="grey" /><Cyl a={[.3, .3, .04]} p={[5.9, F + .03, 3.2]} m="graphite" /></Part>
}
function Qkd() {
  const fib: V3[] = [[8.2, F + 1.2, -.9], [8.9, F + 1.2, -.9], [8.9, F + 1.62, -.9], [11.4, F + 1.62, -.9], [11.4, F + 1.2, -.9], [12.2, F + 1.2, -.9]]
  return <Part id="qkd-link" explode={[0, 3.4, -.6]} label={[10.2, F + 2.4, .2]} view={[.18, .42, 1]} dist={16}><Zone x={10.2} w={6} m="teal" y={F} />
    {/* 兩端收發機以光纖相連，中間是一捆長光纖 */}
    <Box a={[5.4, .1, 1.4]} p={[10.2, F + .86, -.9]} m="alu" bevel={.02} /><Many a={[.08, .8, .08]} at={[[7.7, F + .4, -1.4], [12.7, F + .4, -1.4], [7.7, F + .4, -.4], [12.7, F + .4, -.4]]} m="grey" />
    {([[8, 'blue'], [12.4, 'orange']] as const).map(([x, m]) => <group key={x} position={[x, F + 1.2, -.9]}><Box a={[.75, .56, .9]} m="white" bevel={.04} /><Box a={[.66, .06, .02]} p={[0, .18, .455]} m={m} /><Box a={[.36, .2, .02]} p={[-.1, -.04, .455]} m="ink" /><Many a={[.03, .03, .02]} at={range(6).map(i => [-.22 + i * .05, -.04 + (i % 2) * .05, .468] as V3)} m={m === 'blue' ? 'cyan' : 'amber'} /></group>)}
    <group position={[10.2, F + 1.36, -.9]}><Cyl a={[.42, .42, .5]} axis="z" m="yellow" /><Cyl a={[.55, .55, .04]} axis="z" p={[0, 0, .27]} m="glass" /><Cyl a={[.55, .55, .04]} axis="z" p={[0, 0, -.27]} m="glass" /><Cyl a={[.1, .1, .62]} axis="z" m="graphite" /></group>
    <Pipe pts={fib} d={.016} bend={.12} m="yellow" />{range(4).map(i => <Mover key={i} path={fib} speed={.9} offset={i / 4} face={false}><Ball a={.05} m={i % 2 ? 'cyan' : 'amber'} shadow={false} /></Mover>)}
    {/* 單光子偵測器小型冷凍機與後量子密碼測試機架 */}
    <Cyl a={[.34, .34, 1.1]} p={[8.2, F + .6, -3.4]} m="alu" /><Cyl a={[.38, .38, .08]} p={[8.2, F + 1.18, -3.4]} m="enamel" /><Cyl a={[.1, .1, .4]} p={[8.2, F + 1.4, -3.4]} m="steel" /><Racks p={[9.6, F, -3.7]} n={4} led="amber" /><Desk p={[10.6, F, 1.8]} /><Person p={[8.6, F, 1.2]} r={2.6} suit="blue" />
    {/* 屋頂自由空間光學望遠鏡 */}
    <group position={[11.4, F + H + .22, -2]}><Cyl a={[1.2, 1.25, .7]} p={[0, .35, 0]} m="white" /><Ring a={[1.2, .05]} r={[Math.PI / 2, 0, 0]} p={[0, .72, 0]} m="enamel" /><Spin speed={.05}><Cyl a={[.3, .34, .5]} p={[0, .95, 0]} m="grey" /><group position={[0, 1.45, 0]} rotation={[-.7, 0, 0]}><Cyl a={[.36, .36, 1.4]} axis="z" p={[0, 0, .2]} m="white" /><Cyl a={[.38, .38, .1]} axis="z" p={[0, 0, .85]} m="enamel" /><Cyl a={[.31, .31, .04]} axis="z" p={[0, 0, .89]} m="lens" /><Cyl a={[.08, .08, .5]} axis="z" p={[0, .46, .1]} m="graphite" /></group></Spin></group></Part>
}
function Building() {
  return <group raycast={() => null}>
    <Slab a={[27.6, .3, 10]} p={[0, -.15, 0]} grid={.6} /><Box a={[27.6, .3, .02]} p={[0, -.15, 5.01]} m="cut" />
    <Box a={[27.6, F - .3, .14]} p={[0, (F - .3) / 2, -4.94]} m="shell" /><Box a={[.14, F - .3, 10]} p={[-13.73, (F - .3) / 2, 0]} m="shell" /><Box a={[.145, F - .3, .02]} p={[-13.73, (F - .3) / 2, 5.01]} m="cut" />
    <Wall x={-9.4} y={0} h={F - .3} /><Wall x={-.65} y={0} h={F - .3} /><Wall x={3.85} y={0} h={F - .3} />
    <Slide by={[0, 3.4, -1.2]}>
      <Slab a={[27.6, .3, 10]} p={[0, F - .15, 0]} grid={.6} /><Box a={[27.6, .3, .02]} p={[0, F - .15, 5.01]} m="cut" />
      <Box a={[27.6, H, .14]} p={[0, F + H / 2, -4.94]} m="shell" /><Box a={[.14, H, 10]} p={[-13.73, F + H / 2, 0]} m="shell" /><Box a={[.145, H, .02]} p={[-13.73, F + H / 2, 5.01]} m="cut" />
      {[-6.55, .3, 7.05].map(x => <Wall key={x} x={x} y={F} h={H} />)}
      {/* 只留後半片屋頂，前半剖開 */}
      <Slab a={[27.6, .22, 3.4]} p={[0, F + H + .11, -3.3]} m="shell" /><Box a={[27.6, .22, .02]} p={[0, F + H + .11, -1.59]} m="cut" />
      <Many a={[3.6, .05, 1.5]} at={range(6).map(i => [-12 + i * 3.8, F + H + .32, -3.4] as V3)} m="ink" shadow /><Many a={[3.5, .012, .02]} at={range(24).map(i => [-12 + (i % 6) * 3.8, F + H + .35, -3.95 + Math.floor(i / 6) * .37] as V3)} m="grey" />
    </Slide>
  </group>
}
const Scene = () => <group><Box a={[34, .1, 14]} p={[0, -.36, .6]} m="concrete" /><Building /><GasHandling /><FridgeHall /><Control /><Hpc /><ChipLab /><IonLab /><Software /><Qkd /></group>
const def: SceneDef = { Scene, pos: [-7.5, 12.5, 32.5], target: [0, 5.1, 0], radius: 24, aspect: 1.8 }
export default def
