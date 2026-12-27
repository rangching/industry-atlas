import type { ReactNode } from 'react'
import { Part, type MatName, type V3 } from '../../kit'
import { Cut, Flange, Frame, Plate, Turn, tube as ring } from '../../kit/solid'
import type { SceneDef } from '../../Stage'
import { Blink, Drawer, Fans, Flow, Follow, Hinge, Lift, M, bx, cy, range, tor, tube } from './bits'

/* 液冷 AI 機櫃（概念示意，場景 1 單位＝實物 1/3 公尺）。左：機櫃；右：放大的運算托盤展示台。
   +z 為機櫃正面（冷空氣側），後方是水路、銅纜與匯流排。層數比照 GB200 NVL72（運算 18、交換 9、電源 8），線數為示意。 */
const RX = -1.35                                  // 機櫃中心
const CL = range(8).map(i => 1 + i * .18)         // 下段運算托盤 8 層（各層底面高度）
const SW = range(9).map(i => 2.46 + i * .15)      // 交換托盤 9 層
const CH = range(10).map(i => 3.83 + i * .18)     // 上段運算托盤 10 層
const PL = range(4).map(i => .235 + i * .18), PH = range(4).map(i => 5.65 + i * .1825) // 電源層上下各 4
const PULL = 2, OUT = 1.5                         // 上段第 3 層抽出一截
/** 托盤內冷板位置：左右兩組，各 1 顆 CPU＋2 顆 GPU */
const GPU_X = [-.46, -.16, .16, .46], GZ = .36, CPU_X = [-.31, .31], CZ = .82
const CUP = CH.filter((_, i) => i !== PULL)
const yc = { c: [...CL, ...CH].map(y => y + .093), s: SW.map(y => y + .08), p: [...PL, ...PH].map(y => y + .096) }
const LEVELS = [...yc.c, ...yc.s], PY = CH[PULL] + .093
const S = [-1, 1]
/** 薄板圍成的盒子：剖開後看得到裡面，切面是細紅邊 */
const hb = (w: number, h: number, d: number, x: number, y: number, z: number, th = .014) => [...S.map(s => bx([w, th, d], [x, y + s * (h - th) / 2, z])), ...S.map(s => bx([th, h - th * 2, d], [x + s * (w - th) / 2, y, z])), bx([w - th * 2, h - th * 2, th], [x, y, z - (d - th) / 2])]
/** 右後角剖開：從預設鏡位就看得到銅纜背板與匯流排 */
const Corner = ({ children }: { children: ReactNode }) => <Cut at={[-.12, 3, .12]} a={[1, 0, 0]} b={[0, 0, -1]} reach={1.1}>{children}</Cut>

/* ---------- 運算托盤 ---------- */
function Faces({ k, ys, body = true }: { k: string; ys: number[]; body?: boolean }) {
  const each = (f: (y: number) => ReturnType<typeof bx>[]) => () => ys.flatMap(y => f(y + .093))
  return <>
    {body && <Corner><M k={k + 'b'} m="steel" make={each(y => hb(1.38, .155, 2.35, 0, y, .325))} />
      <M k={k + 'in'} m="pcb" shadow={false} make={each(y => [bx([1.3, .014, 2.25], [0, y - .055, .325])])} /><M k={k + 'cp'} m="copper" shadow={false} make={each(y => [...GPU_X.map(x => bx([.26, .05, .34], [x, y - .022, GZ])), ...CPU_X.map(x => bx([.3, .05, .28], [x, y - .022, CZ])), ...CPU_X.map(x => bx([.02, .02, .9], [x, y - .032, -.3]))])} />
      <M k={k + 'sl'} m="graphite" shadow={false} make={each(y => [...range(9).flatMap(i => [-.038, .046].map(d => bx([.004, .03, .025], [.692, y + d, .55 + i * .065]))), bx([.004, .004, 2.33], [.692, y - .076, .325])])} />
      <M k={k + 'sm'} m="alu" make={each(y => [-.65, .1].map(z => bx([.008, .1, .34], [.694, y + .012, z], .003)))} /></Corner>}
    <M k={k + 'f'} m="alu" make={each(y => [bx([1.5, .174, .045], [0, y, 1.522], .008)])} />
    <M k={k + 'h'} m="chrome" make={each(y => S.flatMap(s => [bx([.17, .024, .022], [s * .6, y, 1.618], .008), ...S.map(q => cy(.01, .07, [s * .6 + q * .07, y, 1.578], 'z', 8)), bx([.012, .05, .006], [s * .723, y + .02, 1.573])]))} />
    <M k={k + 'l'} m="enamel" make={each(y => S.map(s => bx([.05, .135, .03], [s * .723, y, 1.556], .008)))} />
    <M k={k + 'v'} m="graphite" shadow={false} make={each(y => [...range(13).flatMap(i => range(3).map(j => bx([.017, .024, .008], [-.47 + i * .03, y - .04 + j * .04, 1.546]))),
      ...range(4).map(i => bx([.064, .052, .012], [.0 + i * .08, y - .022, 1.547])), bx([.1, .115, .012], [.39, y, 1.546], .004)])} />
    <M k={k + 'g'} m="gold" shadow={false} make={each(y => range(4).map(i => bx([.042, .012, .006], [i * .08, y - .034, 1.555])))} />
    <M k={k + 'w'} m="white" shadow={false} make={each(y => [bx([.3, .026, .006], [.12, y + .05, 1.546]), bx([.075, .014, .008], [.39, y + .03, 1.555])])} />
    <M k={k + 'g1'} m="lime" shadow={false} make={each(y => [bx([.02, .02, .01], [.49, y + .03, 1.548])])} />
    <Blink rate={.8}><M k={k + 'a1'} m="amber" shadow={false} make={each(y => [bx([.02, .02, .01], [.49, y - .025, 1.548])])} /></Blink>
    <Blink rate={1.7} phase={.4}><M k={k + 'a2'} m="cyan" shadow={false} make={each(y => [bx([.02, .02, .01], [.53, y + .03, 1.548])])} /></Blink>
  </>
}
/** 抽出的那一片：掀開上蓋，看得到 4 顆 GPU 與 2 顆 CPU 的冷板、網卡、儲存槽與水管 */
function OpenTray() {
  const y = CH[PULL]
  const tag = (text: string, a: [number, number], x: number, h: number, z: number) => <Plate key={text + x} lines={[text]} a={a} p={[x, y + h, z]} r={[-Math.PI / 2, 0, 0]} />
  return <Drawer out={OUT}>
    <M k="ot-case" m="steel" make={() => [bx([1.38, .014, 2.35], [0, y + .022, .325]), ...S.map(s => bx([.022, .13, 2.35], [s * .679, y + .094, .325])), bx([1.36, .13, .022], [0, y + .094, -.838])]} />
    <M k="ot-in" m="chrome" make={() => S.map(s => bx([.018, .036, 2.3], [s * .7, y + .09, .33]))} />
    <M k="ot-pcb" m="pcb" make={() => [bx([1.3, .012, 2.25], [0, y + .036, .32])]} />
    <M k="ot-sub" m="graphite" make={() => [...GPU_X.map(x => bx([.285, .022, .38], [x, y + .053, GZ], .004)), ...CPU_X.map(x => bx([.32, .022, .31], [x, y + .053, CZ], .004)),
      ...CPU_X.flatMap(x => S.flatMap(s => [-.07, .07].map(d => bx([.05, .03, .09], [x + s * .2, y + .057, CZ + d], .004)))), /* CPU 旁的記憶體顆粒 */
      ...range(4).map(i => bx([.1, .014, .28], [.13 + i * .13, y + .049, 1.26]))]} />
    <M k="ot-cu" m="copper" make={() => [...GPU_X.map(x => bx([.26, .04, .34], [x, y + .084, GZ], .008)), ...CPU_X.map(x => bx([.3, .04, .28], [x, y + .084, CZ], .008))]} />
    <M k="ot-cap" m="turned" make={() => [...GPU_X.map(x => bx([.23, .026, .31], [x, y + .117, GZ], .01)), ...CPU_X.map(x => bx([.27, .026, .25], [x, y + .117, CZ], .01)),
      ...range(4).map(i => bx([.085, .054, .16], [.13 + i * .13, y + .083, 1.22], .006))] /* 網卡散熱片 */} />
    <M k="ot-fit" m="brass" make={() => [...GPU_X.flatMap(x => S.map(s => cy(.025, .04, [x + s * .06, y + .148, GZ - .09], 'y', 6))), ...CPU_X.flatMap(x => S.map(s => cy(.025, .04, [x + s * .07, y + .148, CZ - .07], 'y', 6))),
      ...range(4).map(i => bx([.07, .01, .025], [.13 + i * .13, y + .06, 1.41]))]} />
    <M k="ot-ssd" m="darksteel" make={() => range(6).map(i => bx([.056, .052, .3], [-.52 + i * .075, y + .068, 1.26], .006))} />
    <M k="ot-ssdh" m="enamel" shadow={false} make={() => range(6).map(i => bx([.04, .04, .03], [-.52 + i * .075, y + .068, 1.42], .006))} />
    <M k="ot-ind" m="darksteel" make={() => [...S.flatMap(s => range(11).map(i => bx([.05, .04, .06], [s * .635, y + .062, .35 + i * .1], .006))), ...range(12).map(i => bx([.045, .03, .05], [-.55 + i * .1, y + .057, .61], .004)),
      bx([.47, .012, .08], [-.332, y + .099, 1.2]), bx([.5, .012, .085], [.325, y + .116, 1.22])] /* 供電元件與銘牌壓條 */} />
    <M k="ot-hose" m="rubber" make={() => S.flatMap(s => ([
      [[s * .58, .09, -.84], [s * .58, .16, -.6], [s * .52, .17, -.2], [s * .52, .175, .27], [s * .52, .15, .27]],
      [[s * .4, .15, .27], [s * .4, .175, .27], [s * .22, .175, .27], [s * .22, .15, .27]],
      [[s * .1, .15, .27], [s * .1, .175, .27], [s * .1, .175, .55], [s * .38, .175, .62], [s * .38, .175, .75], [s * .38, .15, .75]],
      [[s * .24, .15, .75], [s * .24, .175, .75], [s * .24, .175, .69], [s * .032, .175, .66], [s * .032, .17, -.3], [s * .14, .09, -.66], [s * .14, .09, -.84]],
    ] as V3[][]).map(path => tube(path.map(([x, h, z]) => [x, y + h, z] as V3), .015, .045)))} />
    <M k="ot-qd" m="brass" make={() => S.flatMap(s => [.58, .14].map(x => cy(.03, .07, [s * x, y + .093, -.875], 'z', 12)))} />
    {GPU_X.map(x => tag('GPU', [.17, .085], x, .1315, GZ + .07))}
    {CPU_X.map(x => tag('CPU', [.17, .08], x, .1315, CZ + .055))}
    {tag('SSD', [.18, .075], -.33, .1065, 1.2)}
    {tag('NIC', [.18, .08], .325, .1235, 1.22)}
    <Faces k="open" ys={[y]} body={false} />
  </Drawer>
}

/* ---------- 交換托盤 ---------- */
function Switches() {
  const each = (f: (y: number) => ReturnType<typeof bx>[]) => () => SW.flatMap(y => f(y + .08))
  return <>
    <Corner><M k="sw-b" m="steel" make={each(y => hb(1.38, .135, 2.35, 0, y, .325))} /><M k="sw-in" m="pcb" shadow={false} make={each(y => [bx([1.3, .014, 2.25], [0, y - .045, .325])])} />
    <M k="sw-sl" m="graphite" shadow={false} make={each(y => range(9).map(i => bx([.004, .06, .025], [.692, y, .55 + i * .065])))} /></Corner>
    {/* 前面板只有散熱孔、管理埠與把手：GPU 之間的互連走後方銅纜 */}
    <M k="sw-f" m="anod" make={each(y => [bx([1.5, .148, .045], [0, y, 1.522], .006)])} />
    <M k="sw-v" m="ink" shadow={false} make={each(y => range(18).flatMap(i => range(3).map(j => bx([.022, .024, .008], [-.54 + i * .042, y - .036 + j * .036, 1.546]))))} />
    <M k="sw-c" m="chrome" make={each(y => [.27, .34].map(x => bx([.053, .046, .016], [x, y - .012, 1.548])))} />
    <M k="sw-o" m="ink" shadow={false} make={each(y => [.27, .34].map(x => bx([.04, .032, .006], [x, y - .012, 1.557])))} />
    <M k="sw-h" m="enamel" make={each(y => S.flatMap(s => [bx([.032, .12, .024], [s * .645, y, 1.63], .009), ...S.map(q => bx([.022, .022, .085], [s * .645, y + q * .048, 1.582]))]))} />
    <M k="sw-k" m="chrome" make={each(y => S.map(s => bx([.04, .1, .025], [s * .723, y, 1.554], .007)))} />
    <M k="sw-mg" m="graphite" make={each(y => [bx([.055, .045, .012], [.45, y - .025, 1.548]), bx([.055, .045, .012], [.54, y - .025, 1.548])])} />
    <M k="sw-w" m="white" shadow={false} make={each(y => [bx([.13, .022, .006], [.48, y + .04, 1.546])])} />
    <Blink rate={2.3}><M k="sw-l1" m="lime" shadow={false} make={each(y => [bx([.012, .012, .008], [.27, y + .032, 1.55])])} /></Blink>
    <Blink rate={1.9} phase={.5}><M k="sw-l2" m="amber" shadow={false} make={each(y => [bx([.012, .012, .008], [.34, y + .032, 1.55])])} /></Blink>
  </>
}

/* 跨櫃光纖：從上段幾片運算托盤前面板的 4 個網卡埠出去，沿左側理線環上到頂部線槽 */
const nicRuns = () => [4, 6, 8].flatMap((l, j) => range(4).map(p => ({ x: p * .08, y: CH[l] + .071, z: 1.655 + p * .012, side: -.79 - j * .013 - p * .003, n: j * 4 + p })))
function Fibers() {
  return <>
    <M k="nic-fib" m="yellow" make={() => nicRuns().map(({ x, y, z, side, n }) => tube([[x, y, 1.55], [x, y, z], [side, y, z], [side, y + .12, z], [side, 6.66, 1.66], [-.74 + n * .013, 6.71, 1.3], [-.74 + n * .013, 6.71, -1.2]], .0055, .05, 5))} />
    <M k="nic-plug" m="blue" make={() => nicRuns().map(({ x, y }) => bx([.03, .022, .07], [x, y, 1.59], .004))} />
    <M k="sw-ring" m="steel" make={() => range(9).map(i => tor(.04, .006, [-.81, 1.5 + i * .57, 1.67], 'y', 16))} />
    <M k="sw-ringa" m="steel" make={() => range(9).map(i => bx([.05, .012, .012], [-.775, 1.5 + i * .57, 1.645]))} />
  </>
}

/* ---------- 電源層：每層 6 個可熱插拔模組 ---------- */
const MX = range(6).map(i => -.6 + i * .24)
function Shelves({ k, ys }: { k: string; ys: number[] }) {
  const each = (f: (x: number, y: number) => ReturnType<typeof bx>[]) => () => ys.flatMap(y => MX.flatMap(x => f(x, y + .096)))
  const fans = ys.flatMap(y => MX.map(x => [x - .028, y + .096, 1.532] as V3))
  return <><Corner>
    <M k={k + 'sh'} m="darksteel" make={() => ys.flatMap(y => [bx([1.5, .012, 2.2], [0, y + .006, .4]), bx([1.5, .01, 2.2], [0, y + .187, .4]), ...S.flatMap(s => [bx([.022, .17, 2.2], [s * .735, y + .096, .4]), bx([.05, .19, .022], [s * .75, y + .096, 1.53], .006)])])} />
    <M k={k + 'sc'} m="chrome" shadow={false} make={() => ys.flatMap(y => S.flatMap(s => [-.06, .06].map(d => cy(.012, .012, [s * .75, y + .096 + d, 1.546], 'z', 8))))} />
    <M k={k + 'b'} m="steel" make={each((x, y) => hb(.226, .165, 2.05, x, y, .42, .01))} />
    <M k={k + 'f'} m="white" make={each((x, y) => [bx([.228, .17, .05], [x, y, 1.495], .012)])} />
    <M k={k + 'r'} m="graphite" make={each((x, y) => [cy(.064, .006, [x - .028, y, 1.521], 'z', 24), bx([.03, .018, .008], [x + .044, y + .055, 1.523])])} />
    <Fans at={fans} />
    <M k={k + 'gr'} m="chrome" shadow={false} make={each((x, y) => [tor(.065, .006, [x - .028, y, 1.543]), tor(.033, .0035, [x - .028, y, 1.546]), bx([.13, .005, .005], [x - .028, y, 1.548]), bx([.005, .13, .005], [x - .028, y, 1.548])])} />
    <M k={k + 'h'} m="enamel" make={each((x, y) => [bx([.022, .14, .022], [x + .082, y, 1.585], .008), ...S.map(q => bx([.018, .018, .07], [x + .082, y + q * .055, 1.548]))])} />
    <M k={k + 'o'} m="orange" make={each((x, y) => [bx([.022, .03, .02], [x + .058, y - .055, 1.53], .004)])} />
    <Blink rate={.6}><M k={k + 'led'} m="lime" shadow={false} make={each((x, y) => [bx([.02, .012, .008], [x + .044, y + .055, 1.527])])} /></Blink>
    <M k={k + 'rear'} m="graphite" make={each((x, y) => [bx([.1, .07, .06], [x, y, -.63])])} />
    <M k={k + 'rbus'} m="copper" make={() => ys.flatMap(y => [bx([1.32, .03, .025], [0, y + .096, -.67])])} />
  </Corner></>
}

/* ---------- 後方：匯流排、分歧管、銅纜束 ---------- */
function BusBar() {
  const all = [...LEVELS, ...yc.p]
  return <>
    <M k="bus-cu" m="copper" make={() => S.map(s => bx([.075, 6.02, .05], [s * .058, 3.33, -1.1], .006))} />
    <M k="bus-ins" m="white" make={() => [bx([.038, 6.08, .085], [0, 3.33, -1.1])]} />
    <M k="bus-bolt" m="chrome" make={() => S.flatMap(s => [.4, 2.55, 4.04, 6.25].map(y => cy(.022, .024, [s * .058, y, -1.132], 'z', 6)))} />
    <M k="bus-clip" m="graphite" make={() => all.map(y => bx([.37, .072, .055], [0, y, -1.045], .01))} />
    <M k="bus-scr" m="chrome" make={() => all.flatMap(y => S.map(s => cy(.017, .02, [s * .165, y, -1.078], 'z', 6)))} />
    <M k="bus-fin" m="brass" make={() => all.flatMap(y => S.map(s => bx([.026, .056, y < .97 || y > 5.65 ? .42 : .2], [s * .058, y, y < .97 || y > 5.65 ? -.83 : -.94])))} />
    <Cut at={[0, 4.75, -1.1]} a={[0, 0, -1]} b={[0, -1, 0]} reach={5}>
      <M k="bus-cov" m="grey" make={() => [bx([.27, 5.86, .016], [0, 3.33, -1.182]), ...S.map(s => bx([.016, 5.86, .09], [s * .127, 3.33, -1.13])), ...range(9).map(i => bx([.29, .045, .022], [0, .75 + i * .65, -1.19], .006))]} />
    </Cut>
    <M k="bus-br" m="darksteel" make={() => [.27, 6.37].flatMap(y => [bx([1.68, .05, .035], [0, y, -1.215], .008), bx([.26, .08, .05], [0, y, -1.175], .008)])} />
  </>
}
function Riser({ s }: { s: -1 | 1 }) {
  const x = s * .66, supply = s < 0, col: MatName = supply ? 'blue' : 'orange'
  return <group position={[x, 0, -1.25]}>
    <Cut at={[0, 3, 0]} a={[1, 0, 0]} b={[0, 0, -1]} reach={.2}>
      <Turn pts={ring(.062, .043, 5.6)} p={[0, 2.86, 0]} m="steel" seg={32} />
      {[.55, 2.3, 3.9, 5.48].map(y => <Turn key={y} pts={ring(.072, .06, .1)} p={[0, y, 0]} m={col} seg={32} />)}
      <Turn pts={[[0, -.04], [.075, -.04], [.075, .03], [.05, .05], [0, .05]]} p={[0, 5.69, 0]} m="steel" seg={32} />
    </Cut>
    <Turn pts={[[0, -2.8], [.038, -2.8], [.038, 2.8], [0, 2.8]]} p={[0, 2.86, 0]} m={supply ? 'fluid' : 'amberglass'} seg={16} />
    <Turn pts={[[0, 0], [.022, 0], [.022, .08], [.035, .08], [.035, .12], [0, .12]]} p={[0, 5.73, 0]} m="brass" seg={6} />
    <Flange r={.14} h={.05} n={8} p={[0, .025, 0]} /><Turn pts={ring(.085, .06, .08)} p={[0, .09, 0]} m="darksteel" seg={32} />
    <Plate lines={[supply ? 'SUPPLY' : 'RETURN']} a={[.22, .075]} p={[0, .42, -.072]} r={[0, Math.PI, 0]} bg={supply ? '#2c6ea6' : '#b9561a'} />
  </group>
}
function Manifold() {
  const hoses = LEVELS.filter(y => Math.abs(y - PY) > .02)
  return <>
    {([-1, 1] as const).map(s => <group key={s}><Riser s={s} />
      <M k={'qd-b' + s} m="brass" make={() => LEVELS.flatMap(y => [cy(.027, .1, [s * .66, y, -1.15], 'z', 12), cy(.035, .022, [s * .66, y, -1.185], 'z', 6)])} />
      <M k={'qd-c' + s} m="chrome" make={() => LEVELS.flatMap(y => [cy(.037, .036, [s * .66, y, -1.105], 'z', 16), tor(.037, .004, [s * .66, y, -1.11], 'z', 16)])} />
      <M k={'qd-r' + s} m={s < 0 ? 'blue' : 'orange'} make={() => LEVELS.map(y => cy(.03, .014, [s * .66, y, -1.079], 'z', 16))} />
      <M k={'qd-h' + s} m="rubber" make={() => hoses.map(y => tube([[s * .66, y, -1.08], [s * .66, y, -.99], [s * .575, y, -.94], [s * .575, y, -.86]], .02, .06))} />
      <M k={'qd-e' + s} m="brass" make={() => hoses.map(y => cy(.03, .034, [s * .575, y, -.862], 'z', 6))} />
      <Flow paths={[s < 0 ? [[s * .66, .1, -1.25], [s * .66, 5.65, -1.25]] : [[s * .66, 5.65, -1.25], [s * .66, .1, -1.25]]]} m={s < 0 ? 'cyan' : 'amber'} r={.024} gap={.3} speed={.45} />
    </group>)}
  </>
}
const CX = .3 // 兩匣銅纜的中心
function cableRuns() {
  return S.flatMap(s => yc.c.flatMap((y, j) => range(8).map(i => {
    const odd = i % 2, x = s * CX + (i - 3.5) * .028, z = -.985 - (j % 8) * .022 - odd * .011
    return { x, y: y + (i % 4 - 1.5) * .009, z, to: yc.s[Math.floor(j * SW.length / yc.c.length)] + (i - 3.5) * .007, odd }
  })))
}
const cables = (odd: number) => cableRuns().filter(c => c.odd === odd).map(c => tube([[c.x, c.y, -.9], [c.x, c.y, c.z], [c.x, c.to, c.z], [c.x, c.to, -.9]], .0082, .065, 4))
function Spine() {
  const conn = LEVELS.filter(y => Math.abs(y - PY) > .02)
  return <>
    <M k="cab0" m="graphite" make={() => cables(0)} />
    <M k="cab1" m="darksteel" make={() => cables(1)} />
    <M k="cab-fer" m="copper" shadow={false} make={() => cableRuns().flatMap(c => [c.y, c.to].map(y => cy(.0115, .03, [c.x, y, -.928], 'z', 6)))} />
    <M k="cab-conn" m="graphite" make={() => S.flatMap(s => conn.map(y => bx([.25, .075, .075], [s * CX, y, -.883], .008)))} />
    <M k="cab-pin" m="gold" make={() => S.flatMap(s => conn.flatMap(y => range(8).map(i => bx([.012, .045, .02], [s * CX + (i - 3.5) * .028, y, -.838]))))} />
    <M k="cab-tie" m="white" make={() => S.flatMap(s => range(15).flatMap(i => { const y = 1.12 + i * .315; return [bx([.27, .028, .008], [s * CX, y, -1.18]), bx([.27, .028, .008], [s * CX, y, -.968]), ...S.map(q => bx([.008, .028, .22], [s * CX + q * .132, y, -1.074]))] }))} />
    <M k="cab-rail" m="steel" make={() => S.flatMap(s => S.map(q => bx([.018, 6.14, .028], [s * CX + q * .145, 3.32, -1.195], .004)))} />
  </>
}

/* ---------- 機櫃本體 ---------- */
function Door({ z }: { z: 1 | -1 }) {
  const Z = z * 1.792, k = z > 0 ? 'df' : 'db'
  return <Hinge at={[-.9, 0, Z]} angle={-z * 1.9}>
    <Cut at={[-.775, 3, z * 1.73]} a={[1, 0, 0]} b={[0, 0, z]} reach={1.9}>
      <M k={k + 'f'} m="white" make={() => [...S.map(s => bx([.1, 6.18, .046], [s * .85, 3.34, Z], .012)), ...[.31, 3.34, 6.37].map(y => bx([1.62, .12, .044], [0, y, Z], .012))]} />
      <M k={k + 'm'} m="darksteel" shadow={false} make={() => [...range(27).map(i => bx([.012, 5.95, .012], [-.78 + i * .06, 3.34, Z])), ...range(49).map(i => bx([1.62, .012, .01], [0, .43 + i * .12, Z]))]} />
      <M k={k + 'h'} m="chrome" make={() => [bx([.05, .55, .035], [.815, 3.34, Z + z * .06], .012), ...[-.23, .23].map(d => bx([.035, .05, .05], [.815, 3.34 + d, Z + z * .033])), cy(.025, .02, [.815, 2.9, Z + z * .03], 'z', 12)]} />
    </Cut>
    <M k={k + 'hg'} m="darksteel" make={() => [.7, 3.34, 5.95].map(y => cy(.026, .26, [-.918, y, Z], 'y', 10))} />
  </Hinge>
}
function SidePanel({ s }: { s: -1 | 1 }) {
  const x = s * .918, k = 'sp' + s
  return <>
    <M k={k} m="white" make={() => [bx([.026, 6.17, 3.35], [x, 3.335, 0], .008)]} />
    <M k={k + 'v'} m="graphite" shadow={false} make={() => [.75, 5.55].flatMap(y => range(9).flatMap(i => [-.62, .62].map(z => bx([.006, .022, .9], [x + s * .013, y + i * .06, z])))).concat([1.9, 4.75].map(y => bx([.005, .014, 3.3], [x + s * .013, y, 0])))} />
    <M k={k + 'l'} m="chrome" make={() => [1.9, 4.75].flatMap(y => [-1.3, 1.3].map(z => cy(.032, .014, [x + s * .015, y - .11, z], 'x', 12)))} />
    <Plate lines={['AI COMPUTE RACK', 'LIQUID COOLED']} a={[1.1, .34]} p={[x + s * .016, 3.35, 0]} r={[0, s * Math.PI / 2, 0]} />
  </>
}
function RackBody() {
  return <>
    <M k="rk-post" m="enamel" make={() => S.flatMap(x => S.map(z => bx([.085, 6.45, .085], [x * .862, 3.33, z * 1.72], .012)))} />
    <M k="rk-hole" m="ink" shadow={false} make={() => S.flatMap(x => range(62).flatMap(i => { const y = .34 + i * .098; return [bx([.028, .042, .004], [x * .862, y, 1.764]), bx([.004, .042, .028], [x * .906, y, 1.72]), bx([.004, .042, .028], [x * .906, y, -1.72]), bx([.028, .042, .004], [x * .862, y, -1.764])] }))} />
    <M k="rk-rail" m="steel" make={() => S.flatMap(x => [bx([.062, 6.3, .03], [x * .768, 3.33, 1.482], .006), bx([.05, 6.3, .03], [x * .768, 3.33, -.7], .006)])} />
    <M k="rk-eia" m="ink" shadow={false} make={() => S.flatMap(x => range(137).map(i => bx([.018, .018, .004], [x * .782, .31 + i * .0445, 1.499])))} />
    <Corner><M k="rk-slide" m="darksteel" make={() => S.flatMap(s => [...CL, ...CH, ...SW].map(y => bx([.022, .05, 2.2], [s * .724, y + .08, .4])))} />
    <M k="rk-slbolt" m="chrome" shadow={false} make={() => [...CL, ...CH, ...SW].flatMap(y => [-.55, .2, .95].map(z => cy(.014, .008, [.737, y + .08, z], 'x', 6)))} /></Corner>
    {([.17, 6.5] as const).map(y => <Frame key={y} a={[1.81, .11, 3.53]} th={.1} p={[0, y, 0]} m="enamel" />)}
    <M k="rk-brace" m="enamelDark" make={() => [...S.flatMap(x => [.27, 6.37].map(y => bx([.045, .05, 3.4], [x * .852, y, 0], .008))), bx([.045, .05, 3.4], [-.852, 3.33, 0], .008)]} />
    <M k="rk-foot" m="rubber" make={() => S.flatMap(x => S.map(z => cy(.085, .032, [x * .78, .016, z * 1.62], 'y', 20)))} />
    <M k="rk-stem" m="chrome" make={() => S.flatMap(x => S.flatMap(z => [cy(.028, .09, [x * .78, .075, z * 1.62], 'y', 10), cy(.05, .028, [x * .78, .1, z * 1.62], 'y', 6)]))} />
    <M k="rk-wheel" m="graphite" make={() => S.flatMap(x => S.map(z => cy(.056, .06, [x * .72, .058, z * 1.34], 'x', 20)))} />
    <M k="rk-fork" m="darksteel" make={() => S.flatMap(x => S.flatMap(z => [...S.map(q => bx([.012, .09, .06], [x * .72 + q * .04, .09, z * 1.34])), cy(.016, .1, [x * .72, .058, z * 1.34], 'x', 8)]))} />
    <SidePanel s={-1} />
    <Cut at={[.5, 3, -1.55]} a={[1, 0, 0]} b={[0, 0, 1]} reach={1.9}><SidePanel s={1} /></Cut>
    <Door z={1} /><Door z={-1} />
    {/* 頂部線槽與進線 */}
    <M k="rk-tray" m="steel" make={() => [...S.flatMap(s => [bx([.025, .13, 2.95], [s * .8, 6.72, -.15], .006), ...[-1.4, 1.1].map(z => bx([.04, .1, .04], [s * .8, 6.6, z]))]), ...range(10).map(i => bx([1.6, .016, .045], [0, 6.664, -1.55 + i * .31]))]} />
    <M k="rk-pwr" m="rubber" make={() => S.flatMap(s => range(3).map(i => tube([[s * (.25 + i * .09), 6.28, -.66], [s * (.25 + i * .09), 6.28, -.84 - i * .04], [s * (.25 + i * .09), 6.71, -.84 - i * .04], [s * (.25 + i * .09), 6.72, -1.55]], .028, .1, 8)))} />
    <M k="rk-jbox" m="grey" make={() => [...S.map(s => bx([.34, .14, .2], [s * .34, 6.74, -1.6], .02)), bx([.24, .09, .12], [-.66, 6.72, -1.24], .012)]} />
    <Plate lines={['AI COMPUTE RACK']} a={[.66, .082]} p={[0, 6.5, 1.767]} />
  </>
}

/* ---------- 右側展示台：放大的運算托盤 ---------- */
const TILT = .44
const Bench = ({ children }: { children: ReactNode }) => <group position={[1.62, 0, .9]} rotation={[0, .3, 0]}><group position={[0, 1.5, 0]} rotation={[TILT, 0, 0]}>{children}</group></group>
const ZA = .62, ZB = -.66 // 兩組模組：前面裸露、後面蓋冷板
function Stand() {
  return <group raycast={() => null}>
    <group position={[1.62, 0, .9]} rotation={[0, .3, 0]}>
      <M k="st-base" m="enamelDark" make={() => [bx([1.7, .08, 1.6], [0, .04, 0], .025)]} />
      <M k="st-col" m="white" make={() => [bx([.62, 1.22, .62], [0, .68, 0], .05)]} />
      <M k="st-trim" m="enamel" make={() => [bx([.66, .07, .66], [0, .14, 0], .012), bx([.66, .07, .66], [0, 1.2, 0], .012)]} />
      <M k="st-bolt" m="chrome" make={() => S.flatMap(x => S.map(z => cy(.035, .025, [x * .72, .09, z * .66], 'y', 6)))} />
      <Plate lines={['ENLARGED VIEW', '2 OF 4 GPUs SHOWN', 'CPUs NOT SHOWN']} a={[.56, .28]} p={[0, .75, .312]} />
    </group>
    <Bench>
      <M k="st-top" m="enamel" make={() => [bx([2.7, .09, 3.14], [0, -.075, 0], .03), bx([.7, .2, .7], [0, -.2, 0], .04)]} />
      <M k="st-lip" m="chrome" make={() => [bx([2.7, .06, .045], [0, -.02, 1.565], .012)]} />
      {/* 托盤機殼、面板與主機板 */}
      <M k="bt-case" m="steel" make={() => [bx([2.44, .03, 2.92], [0, -.014, 0]), ...S.map(s => bx([.035, .15, 2.92], [s * 1.2, .075, 0], .008)), bx([2.4, .12, .035], [0, .06, -1.45], .008)]} />
      <M k="bt-face" m="alu" make={() => [bx([2.56, .17, .07], [0, .075, 1.47], .014)]} />
      <M k="bt-hd" m="chrome" make={() => S.flatMap(s => [bx([.32, .04, .04], [s * 1.0, .075, 1.59], .014), ...S.map(q => cy(.018, .1, [s * 1.0 + q * .13, .075, 1.54], 'z', 10))])} />
      <M k="bt-lt" m="enamelDark" make={() => S.map(s => bx([.08, .14, .05], [s * 1.235, .075, 1.525], .012))} />
      <M k="bt-vent" m="graphite" shadow={false} make={() => [...range(16).flatMap(i => range(3).map(j => bx([.028, .025, .008], [-.78 + i * .048, .04 + j * .038, 1.508]))), ...range(4).map(i => bx([.1, .07, .012], [.12 + i * .13, .06, 1.51]))]} />
      <M k="bt-led" m="lime" shadow={false} make={() => [bx([.035, .025, .012], [.72, .1, 1.508])]} />
      <Blink rate={1.1}><M k="bt-led2" m="amber" shadow={false} make={() => [bx([.035, .025, .012], [.72, .055, 1.508])]} /></Blink>
      <M k="bt-pcb" m="pcb" make={() => [bx([2.3, .03, 2.76], [0, .025, -.02], .004)]} />
      <M k="bt-trace" m="gold" shadow={false} make={() => [...range(22).map(i => bx([.008, .003, .09], [-.52 + i * .05, .0415, -.02])), ...S.flatMap(s => range(14).map(i => bx([.1, .003, .008], [s * 1.1, .0415, -1.0 + i * .045]))), ...S.flatMap(x => [-1.3, 0, 1.3].map(z => cy(.028, .004, [x * 1.1, .042, z], 'y', 16)))]} />
      <M k="bt-ic" m="graphite" make={() => [...range(6).map(i => bx([.14, .035, .1], [-.75 + i * .3, .058, 1.27], .006)), ...S.map(s => bx([.13, .03, .13], [s * 1.04, .056, -.02], .006))]} />
      <M k="bt-qd" m="brass" make={() => S.flatMap(s => [cy(.06, .12, [s * .9, .07, -1.52], 'z', 16), cy(.072, .035, [s * .9, .07, -1.475], 'z', 6)])} />
      {/* 小分歧管：後方供水、右前方回水 */}
      <M k="bt-man" m="alu" make={() => [bx([.36, .1, .15], [-.9, .09, -1.34], .025), bx([.36, .1, .15], [.9, .09, -1.34], .025), bx([.17, .1, .26], [1.06, .09, 1.24], .025)]} />
      <M k="bt-manc" m="blue" make={() => [cy(.052, .02, [-.9, .145, -1.34])]} />
      <M k="bt-manc2" m="orange" make={() => [cy(.052, .02, [1.06, .145, 1.2])]} />
      <M k="bt-rpipe" m="steel" make={() => [tube([[1.1, .09, 1.14], [1.14, .09, 1.02], [1.14, .09, -1.14], [.98, .09, -1.34]], .028, .08, 8)]} />
    </Bench>
  </group>
}
/** 加速器封裝：載板、加強框、中介層、兩顆運算晶粒、八疊 HBM */
function Package({ z, k }: { z: number; k: string }) {
  const hbm: [number, number][] = S.flatMap(s => range(4).map(i => [s * .395, -.285 + i * .19] as [number, number]))
  return <group position={[0, 0, z]}>
    <M k={k + 'sub'} m="graphite" make={() => [bx([1.18, .046, 1.08], [0, .068, 0], .006)]} />
    <M k={k + 'mlcc'} m="brass" shadow={false} make={() => range(15).flatMap(i => S.flatMap(s => [bx([.028, .014, .016], [-.42 + i * .06, .097, s * .44]), ...(i < 13 ? [bx([.016, .014, .028], [s * .48, .097, -.36 + i * .06])] : [])]))} />
    <Lift by={[0, .09, 0]}><Frame a={[1.17, .036, 1.07]} th={.055} p={[0, .109, 0]} m="steel" />
      <M k={k + 'sscr'} m="darksteel" make={() => S.flatMap(x => S.map(q => cy(.022, .014, [x * .556, .134, q * .506], 'y', 6)))} /></Lift>
    <Lift by={[0, .2, 0]}><M k={k + 'int'} m="magnetN" make={() => [bx([.94, .022, .8], [0, .103, 0], .004)]} />
      <M k={k + 'ubump'} m="gold" shadow={false} make={() => S.flatMap(s => range(20).map(i => bx([.012, .004, .014], [s * .455, .116, -.37 + i * .039])))} /></Lift>
    <Lift by={[0, .46, 0]}>
      <M k={k + 'die'} m="chrome" make={() => S.map(s => bx([.3, .07, .64], [s * .166, .149, 0], .004))} />
      <M k={k + 'dieA'} m="anod" shadow={false} make={() => S.flatMap(s => range(3).flatMap(i => range(8).map(j => bx([.076, .002, .062], [s * .166 - .085 + i * .085, .1845, -.262 + j * .075]))))} />
      <M k={k + 'dieB'} m="teal" shadow={false} make={() => S.flatMap(s => range(8).map(j => bx([.012, .002, .062], [s * .045, .1855, -.262 + j * .075])))} />
      <M k={k + 'dieC'} m="gold" shadow={false} make={() => [bx([.012, .004, .6], [0, .183, 0]), ...S.map(s => bx([.01, .002, .6], [s * .305, .1845, 0]))]} />
      {range(8).map(n => <Lift key={n} by={[0, n * .035, 0]}>
        <M k={k + 'hbm' + n} m={n === 7 ? 'anod' : 'graphite'} make={() => hbm.map(([x, q]) => bx([.112, .0058, .158], [x, .1225 + n * .0083, q]))} />
        <M k={k + 'hbg' + n} m="gold" shadow={false} make={() => hbm.map(([x, q]) => bx([.119, .0024, .165], [x, .1182 + n * .0083, q]))} /></Lift>)}
    </Lift>
    {/* 供電：電感、功率級與電容陣列 */}
    <M k={k + 'ind'} m="darksteel" make={() => S.flatMap(s => [.74, .9].flatMap(x => range(6).map(i => bx([.12, .085, .13], [s * x, .083, -.4 + i * .16], .014))))} />
    <M k={k + 'indc'} m="grey" shadow={false} make={() => S.flatMap(s => [.74, .9].flatMap(x => range(6).map(i => bx([.075, .004, .08], [s * x, .127, -.4 + i * .16]))))} />
    <M k={k + 'pwr'} m="graphite" make={() => S.flatMap(s => range(6).map(i => bx([.07, .026, .09], [s * 1.035, .053, -.4 + i * .16], .005)))} />
    <M k={k + 'cap'} m="turned" make={() => S.flatMap(s => range(11).map(i => cy(.025, .066, [s * .635, .073, -.45 + i * .09], 'y', 12)))} />
    <M k={k + 'capb'} m="anod" shadow={false} make={() => S.flatMap(s => range(11).map(i => cy(.018, .004, [s * .635, .108, -.45 + i * .09], 'y', 10)))} />
  </group>
}
const FZ = range(24).map(i => -.4025 + i * .035)
const CH_PATHS: V3[][] = range(12).map(i => [[-.4, .258, ZB + FZ[i * 2] + .0175], [.4, .258, ZB + FZ[i * 2] + .0175]])
const HOSE_S: V3[] = [[-.9, .12, -1.34], [-.9, .56, -1.34], [-.9, .56, ZB - .22], [-.3, .56, ZB - .22], [-.3, .4, ZB - .22]]
const HOSE_R: V3[] = [[.3, .4, ZB - .22], [.3, .58, ZB - .22], [1.06, .58, ZB - .22], [1.06, .5, 1.24], [1.06, .13, 1.24]]
function ColdPlate() {
  const C = S.flatMap(x => S.map(q => [x * .59, q * .52] as [number, number]))
  return <>
    <group position={[0, 0, ZB]}>
      <M k="cp-base" m="copper" make={() => [bx([1.1, .04, .98], [0, .207, 0], .006), ...C.map(([x, z]) => bx([.13, .032, .12], [x * .96, .205, z * .96], .012))]} />
      <Cut at={[.04, .26, .03]} a={[1, 0, 0]} b={[0, 0, 1]} reach={.7}>
        <Frame a={[1.1, .072, .98]} th={.085} p={[0, .262, 0]} m="copper" />
        <M k="cp-fin" m="copper" make={() => FZ.map(z => bx([.84, .072, .013], [0, .262, z]))} />
        <Lift by={[0, .34, 0]}><M k="cp-lid" m="steel" make={() => [bx([1.1, .05, .98], [0, .323, 0], .012)]} />
          <M k="cp-lids" m="darksteel" make={() => range(7).flatMap(i => [cy(.012, .008, [-.48 + i * .16, .35, .44], 'y', 6), cy(.012, .008, [-.48 + i * .16, .35, -.44], 'y', 6)])} />
          <Plate lines={['COLD PLATE', 'MICROCHANNEL']} a={[.4, .2]} p={[-.26, .3495, .18]} r={[-Math.PI / 2, 0, 0]} bg="#3b4246" /></Lift>
      </Cut>
      <Lift by={[0, .34, 0]}>
        <M k="cp-fit" m="brass" make={() => [-.3, .3].flatMap(x => [cy(.078, .03, [x, .36, -.22], 'y', 6), cy(.056, .075, [x, .405, -.22]), cy(.068, .028, [x, .45, -.22], 'y', 6)])} />
        <M k="cp-col1" m="blue" make={() => [tor(.062, .012, [-.3, .385, -.22], 'y')]} />
        <M k="cp-col2" m="orange" make={() => [tor(.062, .012, [.3, .385, -.22], 'y')]} />
      </Lift>
      <Lift by={[0, .62, 0]}>
        <M k="cp-scr" m="chrome" make={() => C.flatMap(([x, z]) => [cy(.017, .2, [x, .27, z], 'y', 8), cy(.042, .012, [x, .326, z]), cy(.033, .035, [x, .348, z], 'y', 6)])} />
        <M k="cp-spr" m="darksteel" make={() => C.flatMap(([x, z]) => range(5).map(i => tor(.031, .0065, [x, .232 + i * .02, z], 'y', 16)))} />
      </Lift>
    </group>
    <Flow paths={CH_PATHS} r={.0095} gap={.16} speed={.22} />
    <M k="cp-hs" m="fluid" shadow={false} make={() => [tube(HOSE_S, .045, .14, 12)]} />
    <M k="cp-hr" m="amberglass" shadow={false} make={() => [tube(HOSE_R, .045, .14, 12)]} />
    <Flow paths={[HOSE_S]} m="cyan" r={.024} gap={.2} speed={.4} />
    <Flow paths={[HOSE_R]} m="amber" r={.024} gap={.2} speed={.4} />
    <M k="cp-clamp" m="chrome" make={() => [...[[-.9, .17, -1.34], [1.06, .18, 1.24], [-.3, .48, ZB - .22], [.3, .48, ZB - .22]].map(([x, y, z]) => tor(.052, .012, [x, y, z], 'y'))]} />
  </>
}

function Scene() {
  return <group>
    <group position={[RX, 0, 0]}>
      <Part id="rack-frame" label={[.86, 6.95, 1.75]} view={[.75, .22, 1]} dist={17}><RackBody /></Part>
      <Part id="compute-tray" explode={[0, 0, 1.7]} label={[-.55, CH[PULL] + .3, 2.3]} view={[.42, .55, 1]} dist={5.6}>
        <Faces k="hi" ys={CUP} /><OpenTray />
      </Part>
      <Follow of="compute-tray" explode={[0, 0, 1.7]}><Faces k="lo" ys={CL} /></Follow>
      <Part id="switch-tray" explode={[0, 0, .9]} label={[-.3, SW[4] + .08, 1.65]} view={[.3, .12, 1]} dist={4.6}><Switches /></Part>
      <Follow of="compute-tray" explode={[0, 0, 1.7]}><Fibers /></Follow>
      <Part id="power-shelf" explode={[0, .35, 2.5]} label={[.2, 6.12, 1.6]} view={[.3, .2, 1]} dist={3.6}><Shelves k="ph" ys={PH} /></Part>
      <Follow of="power-shelf" explode={[0, 0, 2.5]}><Shelves k="pl" ys={PL} /></Follow>
      <Part id="busbar" explode={[0, 0, -2.6]} label={[.05, 5.35, -1.1]} view={[.62, .2, -1]} dist={8}><BusBar /></Part>
      <Part id="cable-spine" explode={[0, 0, -1.2]} label={[.34, 3.75, -1.0]} view={[-.5, .16, -1]} dist={8}><Spine /></Part>
      <Part id="manifold" explode={[1.6, 0, -1.3]} label={[.72, 1.45, -1.25]} view={[.8, .22, -.8]} dist={10.5}><Manifold /></Part>
    </group>
    <Stand />
    <Bench>
      <Part id="accelerator" explode={[0, .42, 0]} label={[-.86, .2, ZA + .3]} view={[.62, .34, .9]} dist={4.2}>
        <Package z={ZA} k="ga" /><Package z={ZB} k="gb" />
        <Plate lines={['ACCELERATOR MODULE']} a={[.62, .085]} p={[-.68, .0425, -.02]} r={[-Math.PI / 2, 0, 0]} />
      </Part>
      <Part id="cold-plate" explode={[0, 1.35, -.25]} label={[-.2, .5, ZB - .1]} view={[.85, .8, .62]} dist={3.9}><ColdPlate /></Part>
    </Bench>
  </group>
}
const def: SceneDef = { Scene, pos: [7, 7.15, 14.6], target: [.2, 3.25, .2], aspect: 1.05, radius: 7, ground: 0 }
export default def
