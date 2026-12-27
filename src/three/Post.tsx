import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
/* 接觸陰影（AO）：由深度圖推算，半解析度取樣後再依深度模糊。
   畫面太慢時自動關閉，改用一般算圖。 */
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const VIEW = `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uPx;
vec3 vp(vec2 uv){ uv = (floor(uv / uPx) + 0.5) * uPx; vec4 p = uInv * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`
const AO = `varying vec2 vUv; ${VIEW} uniform float uR; uniform float uProj;
void main(){ vec2 c = vUv + uPx * 0.25; float d = texture2D(tDepth, c).r; if (d > 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = vp(c), l = p - vp(c - vec2(uPx.x, 0.)), r = vp(c + vec2(uPx.x, 0.)) - p, b = p - vp(c - vec2(0., uPx.y)), t = vp(c + vec2(0., uPx.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
  float a0 = 6.2832 * fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))), rs = min(uR * uProj / -p.z, 0.16), o = 0.0; float asp = uPx.x / uPx.y;
  for (int i = 0; i < 14; i++) { float k = (float(i) + 0.5) / 14.0, a = a0 + k * 6.2832 * 3.0; vec3 v = vp(c + vec2(cos(a) * asp, sin(a)) * rs * k) - p; float q = dot(v, v);
    o += max(0.0, dot(v, n) - 0.0015 * -p.z) / (q + 0.02 * uR * uR) * uR * max(0.0, 1.0 - q / (uR * uR)); }
  gl_FragColor = vec4(vec3(clamp(1.0 - o * 0.16, 0.0, 1.0)), 1.0); }`
const OUT = `varying vec2 vUv; ${VIEW} uniform sampler2D tColor; uniform sampler2D tAO; uniform float uK;
void main(){ vec4 c = texture2D(tColor, vUv); float z = vp(vUv).z, s = 0.0, w = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 u = vUv + (vec2(float(x), float(y)) + 0.5) * uPx * 2.0; float g = max(0.02, 1.0 - abs(vp(u).z - z) * 6.0 / (1.0 + abs(z) * 0.05)); s += texture2D(tAO, u).r * g; w += g; }
  float ao = mix(1.0, s / w, uK); c.rgb *= mix(vec3(ao), vec3(1.0), 0.12 * (1.0 - ao)); gl_FragColor = vec4(c.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export function Post({ radius }: { radius: number }) {
  const { gl, size, viewport } = useThree(), slow = useRef({ n: 0, t: 0, off: false })
  const k = useMemo(() => {
    const u = { tDepth: { value: null as THREE.Texture | null }, tColor: { value: null as THREE.Texture | null }, tAO: { value: null as THREE.Texture | null }, uInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uR: { value: 1 }, uProj: { value: 1 }, uK: { value: .9 } }
    const mk = (f: string, tm: boolean) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: tm }))
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })
    u.tDepth.value = rt.depthTexture; u.tColor.value = rt.texture; u.tAO.value = ao.texture
    return { u, rt, ao, a: mk(AO, false), o: mk(OUT, true) }
  }, [])
  useEffect(() => { const w = Math.round(size.width * viewport.dpr), h = Math.round(size.height * viewport.dpr); k.rt.setSize(w, h); k.ao.setSize(w >> 1, h >> 1); k.u.uPx.value.set(1 / w, 1 / h) }, [size, viewport.dpr, k])
  useEffect(() => { k.u.uR.value = radius * .045 }, [radius, k])
  useEffect(() => () => { k.rt.depthTexture?.dispose(); k.rt.dispose(); k.ao.dispose(); for (const q of [k.a, k.o]) { (q.material as THREE.Material).dispose(); q.dispose() } }, [k])
  useFrame(({ scene, camera }, dt) => {
    const s = slow.current
    if (!s.off && dt < .2 && document.hasFocus()) { s.n++; s.t += dt; if (s.n === 90) { if (s.t / s.n > .03) s.off = true; s.n = s.t = 0 } }
    if (s.off) { gl.setRenderTarget(null); gl.render(scene, camera); return }
    gl.setRenderTarget(k.rt); gl.render(scene, camera)
    k.u.uInv.value.copy(camera.projectionMatrixInverse); k.u.uProj.value = camera.projectionMatrix.elements[5] / 2
    gl.setRenderTarget(k.ao); k.a.render(gl); gl.setRenderTarget(null); k.o.render(gl)
  }, 1)
  return null
}
