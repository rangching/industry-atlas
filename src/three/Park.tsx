import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Track } from './Overlay'
import { Studio } from './Stage'
import { Post } from './Post'
import { Ball, Beam, Box, Cyl, Many, Mover, Ring, Spin, reduced, setStill, type V3 } from './kit'
import { PAVILIONS } from '../data/pavilions/registry'
import { go } from '../router'
import { usePrefs, useT } from '../store'

/* 首頁園區：每館一座縮小模型，一館一座台基 */
const MINI: Record<string, ReactNode> = {
  semiconductor: <><Cyl a={[1.05, 1.05, .1]} p={[0, .5, 0]} m="chrome" seg={56} /><Many a={[.17, .04, .17]} at={Array.from({ length: 69 }, (_, i) => [((i % 9) - 4) * .21, .57, (Math.floor(i / 9) - 3.5) * .21] as V3).filter(q => q[0] ** 2 + q[2] ** 2 < .9)} m="teal" /><Box a={[.5, 1.1, .5]} p={[-.9, .75, -.9]} m="white" bevel={.05} /></>,
  'ai-server': <>{[-.7, 0, .7].map(x => <group key={x} position={[x, 1.05, 0]}><Box a={[.58, 1.9, .9]} m="graphite" bevel={.03} /><Many a={[.46, .05, .02]} at={Array.from({ length: 10 }, (_, i) => [0, -.75 + i * .165, .46] as V3)} m="cyan" /></group>)}</>,
  optical: <><Box a={[1.9, .34, .8]} p={[-.1, .55, 0]} m="alu" bevel={.05} /><Box a={[.5, .2, .7]} p={[1.05, .55, 0]} m="gold" /><Beam from={[-1.05, .6, -.15]} to={[-1.4, 1.7, -.15]} d={.05} m="laser" /><Beam from={[-1.05, .6, .15]} to={[-1.4, 1.7, .15]} d={.05} m="cyan" /></>,
  'grid-power': <><Box a={[1.5, 1, .9]} p={[0, .85, 0]} m="teal" bevel={.05} />{[-.45, 0, .45].map(x => <group key={x}><Cyl a={[.06, .12, .75]} p={[x, 1.7, 0]} m="orange" /><Ball a={.09} p={[x, 2.1, 0]} m="chrome" /></group>)}<Many a={[.05, .8, .28]} at={Array.from({ length: 9 }, (_, i) => [-.6 + i * .15, .85, .6] as V3)} m="grey" /></>,
  'humanoid-robot': <><Box a={[.62, .7, .36]} p={[0, 1.55, 0]} m="white" bevel={.12} /><Ball a={.2} p={[0, 2.12, 0]} m="graphite" />{[-1, 1].map(k => <group key={k}><Cyl a={[.08, .07, .7]} p={[k * .44, 1.4, .08]} r={[-.3, 0, k * .15]} m="grey" /><Ball a={.11} p={[k * .4, 1.78, 0]} m="cut" /><Cyl a={[.11, .08, .85]} p={[k * .17, .78, 0]} m="white" /><Ball a={.11} p={[k * .17, .85, .03]} m="cut" /></group>)}</>,
  'leo-satellite': <Spin speed={.25} p={[0, 1.5, 0]}><Box a={[.5, .55, .5]} m="gold" bevel={.03} />{[-1, 1].map(k => <Box key={k} a={[1, .03, .5]} p={[k * .85, 0, 0]} m="blue" />)}<Cyl a={[.32, .06, .16]} p={[0, -.38, 0]} m="white" /></Spin>,
  drone: <group position={[0, 1.35, 0]}><Box a={[.6, .2, .6]} m="graphite" bevel={.08} />{[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => <group key={`${x}${z}`}><Beam from={[0, 0, 0]} to={[x * .72, .05, z * .72]} d={.045} m="darksteel" /><Spin speed={14} p={[x * .72, .15, z * .72]}><Box a={[.8, .015, .07]} m="cut" /></Spin></group>)}<Ball a={.13} p={[0, -.18, .2]} m="ink" /></group>,
  quantum: <>{[[.8, 2.2], [.68, 1.85], [.55, 1.5], [.42, 1.15], [.3, .82]].map(([r, y], i) => <group key={i}><Cyl a={[r, r, .06]} p={[0, y, 0]} m="gold" />{i < 4 && <Many shape="cyl" a={[.02, .02, .34]} at={[0, 1.57, 3.14, 4.71].map(k => [Math.cos(k) * r * .7, y - .18, Math.sin(k) * r * .7] as V3)} m="brass" />}</group>)}<Box a={[.26, .16, .26]} p={[0, .68, 0]} m="copper" /></>,
  defense: <group position={[0, 1.2, 0]} rotation={[.12, .5, 0]}><Cyl a={[.05, .2, .5]} axis="z" p={[0, 0, 1.05]} m="grey" /><Cyl a={[.2, .22, 1.6]} axis="z" m="grey" /><Box a={[1.8, .04, .5]} p={[0, 0, -.1]} m="darksteel" /><Box a={[.8, .04, .28]} p={[0, .03, -.75]} m="darksteel" /><Box a={[.04, .45, .34]} p={[0, .3, -.7]} m="darksteel" /><Ball a={.17} s={[.8, .8, 1.7]} p={[0, .17, .45]} m="glass" /></group>,
  biomedical: <><Cyl a={[.55, .55, 1.2]} p={[0, 1.25, 0]} m="glass" /><Cyl a={[.52, .52, .75]} p={[0, 1.04, 0]} m="fluid" /><Cyl a={[.6, .6, .1]} p={[0, 1.88, 0]} m="steel" /><Cyl a={[.03, .03, 1.3]} p={[0, 1.4, 0]} m="chrome" /><Spin speed={2} p={[0, .85, 0]}><Box a={[.6, .14, .04]} m="chrome" /></Spin><Ring a={[.56, .03]} r={[Math.PI / 2, 0, 0]} p={[0, .66, 0]} m="steel" /></>,
  petrochemical: <>{[[-.75, 1.9, .26], [-.1, 1.45, .2]].map(([x, h, r]) => <group key={x}><Cyl a={[r, r, h]} p={[x, .36 + h / 2, -.3]} m="white" /><Many shape="cyl" a={[r * 1.35, r * 1.35, .05]} at={[.3, .55, .8].map(k => [x, .36 + h * k, -.3] as V3)} m="steel" /><Ball a={r} p={[x, .36 + h, -.3]} m="white" /></group>)}<Ball a={.46} p={[.85, .98, .1]} m="teal" /><Many shape="cyl" a={[.035, .035, .5]} at={[0, 1.57, 3.14, 4.71].map(k => [.85 + Math.cos(k) * .34, .6, .1 + Math.sin(k) * .34] as V3)} m="darksteel" /><Beam from={[-.75, .62, .55]} to={[.85, .62, .75]} d={.08} m="orange" /></>,
  steel: <><Cyl a={[.85, .7, .8]} p={[0, .85, 0]} m="darksteel" /><Cyl a={[.72, .88, .14]} p={[0, 1.32, 0]} m="graphite" /><Many shape="cyl" a={[.09, .09, 1.1]} at={[0, 2.09, 4.19].map(k => [Math.cos(k) * .3, 1.85, Math.sin(k) * .3] as V3)} m="graphite" /><Beam from={[1.2, .4, -.3]} to={[1.2, 2.35, -.3]} d={.16} m="steel" /><Beam from={[1.2, 2.3, -.3]} to={[.1, 2.3, 0]} d={.1} m="steel" /><Box a={[.5, .1, .3]} p={[-.95, .75, .2]} m="orange" bevel={.03} /></>,
  'quake-building': <><Many a={[1.3, .07, 1]} at={Array.from({ length: 7 }, (_, i) => [0, .62 + i * .32, 0] as V3)} m="white" /><Many a={[.09, 2, .09]} at={[[-.55, 1.6, -.4], [.55, 1.6, -.4], [-.55, 1.6, .4], [.55, 1.6, .4]] as V3[]} m="steel" /><Beam from={[-.55, .65, .42]} to={[.55, 1.58, .42]} d={.06} m="orange" /><Beam from={[.55, 1.58, .42]} to={[-.55, 2.5, .42]} d={.06} m="orange" /><Many shape="cyl" a={[.14, .14, .16]} at={[[-.5, .46, -.35], [.5, .46, -.35], [-.5, .46, .35], [.5, .46, .35]] as V3[]} m="graphite" /><Ball a={.24} p={[0, 2.28, 0]} m="gold" /></>,
  'food-beverage': <><Box a={[2.7, .2, .7]} p={[0, .52, 0]} m="alu" bevel={.03} /><Many shape="cyl" a={[.13, .13, .55]} at={[-1.1, -.66, -.22, .22, .66, 1.1].map(x => [x, .9, .12] as V3)} m="fluid" /><Many shape="cyl" a={[.05, .05, .16]} at={[-1.1, -.66, -.22, .22, .66, 1.1].map(x => [x, 1.24, .12] as V3)} m="orange" /><Cyl a={[.42, .42, .6]} p={[0, 1.85, -.35]} m="steel" /><Beam from={[0, .5, -.35]} to={[0, 1.6, -.35]} d={.12} m="darksteel" /></>,
  'electric-vehicle': <><Box a={[2.1, .16, .95]} p={[0, .66, 0]} m="graphite" bevel={.05} /><Many a={[.26, .1, .8]} at={[-.6, -.3, 0, .3, .6].map(x => [x, .79, 0] as V3)} m="teal" />{[-1.05, 1.05].map(x => <group key={x}><Beam from={[x, .62, -.6]} to={[x, .62, .6]} d={.08} m="steel" />{[-.62, .62].map(z => <Cyl key={z} a={[.3, .3, .2]} axis="z" p={[x, .66, z]} m="darksteel" />)}</group>)}<Cyl a={[.2, .2, .5]} axis="z" p={[-1.05, .78, 0]} m="orange" /></>,
}
/* 排列：寬螢幕一列 5 館、窄螢幕一列 3 館；館數增加只會多一列 */
const GAP = 7.3, N = PAVILIONS.length, COLS = (narrow: boolean) => narrow ? 3 : 5, ROWS = (narrow: boolean) => Math.ceil(N / COLS(narrow))
const POS = (i: number, narrow: boolean): V3 => { const c = COLS(narrow); return [((i % c) - (c - 1) / 2) * (narrow ? 4.2 : 4.5), 0, (Math.floor(i / c) - (ROWS(narrow) - 1) / 2) * (narrow ? 6.9 : GAP)] }
function Plot({ i, narrow }: { i: number; narrow: boolean }) {
  const e = PAVILIONS[i], [hot, setHot] = useState(false), g = useRef<THREE.Group>(null), p = POS(i, narrow)
  useFrame((_, dt) => { g.current!.position.y = reduced ? 0 : THREE.MathUtils.damp(g.current!.position.y, hot ? .35 : 0, 9, dt) })
  return <group position={p} onClick={x => { if (x.delta < 6 && e.ready) go('/industry/' + e.slug) }} onPointerOver={x => { x.stopPropagation(); setHot(true); if (e.ready) document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHot(false); document.body.style.cursor = '' }}>
    <Box a={[3.7, .3, 3.1]} p={[0, .15, 0]} m={e.ready ? 'cut' : 'slab'} bevel={.04} /><Box a={[3.7, .06, 3.1]} p={[0, .33, 0]} m="white" />
    <group ref={g}>{MINI[e.slug]}</group></group>
}
function World({ tags }: { tags: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree(), narrow = size.width / size.height < .95
  useFrame(({ pointer }) => {
    const a = size.width / size.height, d = narrow ? Math.max(59, 24 / a + 14) : Math.max(37, 56 / a), k = reduced ? 0 : 1
    const q = new THREE.Vector3(pointer.x * 1.6 * k, d * .74 - pointer.y * .8 * k, d * .78); camera.position.lerp(q, k ? .06 : 1); camera.lookAt(0, narrow ? 2.2 : 2.4, 0)
  })
  const road = useMemo<V3[][]>(() => Array.from({ length: ROWS(false) - 1 }, (_, i) => { const z = (i + 1 - (ROWS(false) - 1) / 2) * GAP - GAP / 2 + .15; return [[-11.6, .02, z], [11.6, .02, z]] }), [])
  return <><Studio radius={18} ground={-.24} /><Post radius={18} />
    <Box a={narrow ? [13.4, .2, ROWS(true) * 6.9 - .4] : [24, .2, ROWS(false) * GAP - .8]} p={[0, -.12, .4]} m="concrete" bevel={.08} />{!narrow && <Many a={[.9, .01, .08]} at={road.flatMap(r => Array.from({ length: 14 }, (_, i) => [-11 + i * 1.7, -.01, r[0][2]] as V3))} m="white" />}
    {!narrow && road.flatMap((path, k) => [0, .33, .66].map((o, i) => <Mover key={`${k}${i}`} path={path} speed={1.5} offset={o}><Box a={[.42, .4, .9]} p={[0, .25, 0]} m={i === 1 ? 'cut' : 'white'} bevel={.06} /></Mover>))}
    <Track overlay={tags} where={(k, o) => { const q = POS(+k, narrow); o.set(q[0], -.1, q[2] + (narrow ? 2.3 : 2.2)); return true }} />
    {PAVILIONS.map((p, i) => <Plot key={p.slug} i={i} narrow={narrow} />)}</>
}
export default function Park() {
  const still = usePrefs(x => x.still); useEffect(() => setStill(still), [still])
  const tags = useRef<HTMLDivElement>(null), { b, t } = useT()
  return <div className="canvas"><Canvas shadows dpr={[1, 1.75]} camera={{ fov: 30, near: 4, far: 160, position: [0, 13, 19] }} onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping }}><World tags={tags} /></Canvas>
    <div className="pins" ref={tags} aria-hidden="true">{PAVILIONS.map((e, i) => <span key={e.slug} data-k={i} className="plot" data-ready={e.ready || undefined}>{b(e.name)}{!e.ready && <small>{t('製作中', 'Soon')}</small>}</span>)}</div></div>
}
