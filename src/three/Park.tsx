import { useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Track } from './Overlay'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useEffect } from 'react'
import { Ball, Beam, Box, Cyl, Many, Mover, Ring, Spin, reduced, type V3 } from './kit'
import { PAVILIONS } from '../data/pavilions/registry'
import { go } from '../router'
import { usePrefs, useT } from '../store'

/* 首頁園區：十座縮小模型，一館一座台基 */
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
}
const POS = (i: number, narrow: boolean): V3 => narrow ? [((i % 2) - .5) * 4.4, 0, (Math.floor(i / 2) - 2) * 4.9] : [((i % 5) - 2) * 4.5, 0, i < 5 ? -2.9 : 2.7]
function Plot({ i, narrow }: { i: number; narrow: boolean }) {
  const e = PAVILIONS[i], [hot, setHot] = useState(false), g = useRef<THREE.Group>(null), p = POS(i, narrow)
  useFrame((_, dt) => { g.current!.position.y = reduced ? 0 : THREE.MathUtils.damp(g.current!.position.y, hot ? .35 : 0, 9, dt) })
  return <group position={p} onClick={x => { if (x.delta < 6 && e.ready) go('/industry/' + e.slug) }} onPointerOver={x => { x.stopPropagation(); setHot(true); if (e.ready) document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHot(false); document.body.style.cursor = '' }}>
    <Box a={[3.7, .3, 3.1]} p={[0, .15, 0]} m={e.ready ? 'cut' : 'slab'} bevel={.04} /><Box a={[3.7, .06, 3.1]} p={[0, .33, 0]} m="white" />
    <group ref={g}>{MINI[e.slug]}</group></group>
}
function World({ tags }: { tags: React.RefObject<HTMLDivElement | null> }) {
  const { gl, scene, camera, size } = useThree(), dark = usePrefs(s => s.theme) === 'dark', narrow = size.width / size.height < .95
  useEffect(() => { const pm = new THREE.PMREMGenerator(gl), rt = pm.fromScene(new RoomEnvironment(), .04); scene.environment = rt.texture; return () => { scene.environment = null; rt.dispose(); pm.dispose() } }, [gl, scene])
  useEffect(() => { scene.environmentIntensity = dark ? .4 : .65 }, [dark, scene])
  useFrame(({ pointer }) => {
    const a = size.width / size.height, d = narrow ? Math.max(38, 17 / a + 14) : Math.max(24, 48 / a), k = reduced ? 0 : 1
    const q = new THREE.Vector3(pointer.x * 1.6 * k, d * .74 - pointer.y * .8 * k, d * .78); camera.position.lerp(q, k ? .06 : 1); camera.lookAt(0, narrow ? 2.2 : 2.4, 0)
  })
  const road = useMemo<V3[]>(() => [[-11.6, .02, 0], [11.6, .02, 0]], [])
  return <><hemisphereLight args={['#fff', '#8fa0a2', dark ? .4 : .62]} /><directionalLight position={[9, 17, 11]} intensity={dark ? 1.6 : 1.95} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={.03} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
    <Box a={narrow ? [9.6, .2, 24.6] : [24, .2, 11]} p={[0, -.12, narrow ? 0 : .1]} m="concrete" bevel={.08} />{!narrow && <Many a={[.9, .01, .08]} at={Array.from({ length: 14 }, (_, i) => [-11 + i * 1.7, -.01, .1] as V3)} m="white" />}
    {!narrow && [0, .33, .66].map((o, i) => <Mover key={i} path={road} speed={1.5} offset={o}><Box a={[.42, .4, .9]} p={[0, .25, 0]} m={i === 1 ? 'cut' : 'white'} bevel={.06} /></Mover>)}
    <Track overlay={tags} where={(k, o) => { const q = POS(+k, narrow); o.set(q[0], .1, q[2] + 1.95); return true }} />
    {PAVILIONS.map((p, i) => <Plot key={p.slug} i={i} narrow={narrow} />)}</>
}
export default function Park() {
  const tags = useRef<HTMLDivElement>(null), { b, t } = useT()
  return <div className="canvas"><Canvas shadows dpr={[1, 1.75]} camera={{ fov: 30, position: [0, 13, 19] }}><World tags={tags} /></Canvas>
    <div className="pins" ref={tags} aria-hidden="true">{PAVILIONS.map((e, i) => <span key={e.slug} data-k={i} className="plot" data-ready={e.ready || undefined}>{b(e.name)}{!e.ready && <small>{t('製作中', 'Soon')}</small>}</span>)}</div></div>
}
