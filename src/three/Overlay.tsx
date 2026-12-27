import { useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
/** 把 DOM 標籤釘在 3D 座標上。overlay 內每個帶 data-k 的元素，位置由 where(k, out) 提供 */
export function Track({ overlay, where }: { overlay: RefObject<HTMLDivElement | null>; where: (k: string, out: THREE.Vector3) => boolean }) {
  const v = useRef(new THREE.Vector3()), size = useThree(s => s.size)
  useEffect(() => () => { overlay.current?.querySelectorAll<HTMLElement>('[data-k]').forEach(e => (e.style.visibility = 'hidden')) }, [])
  useFrame(({ camera }) => {
    const box = overlay.current; if (!box) return
    for (const e of box.children as unknown as HTMLElement[]) {
      const ok = where(e.dataset.k!, v.current) && v.current.project(camera).z < 1
      e.style.visibility = ok ? 'visible' : 'hidden'
      if (!ok) continue
      let x = (v.current.x + 1) / 2 * size.width
      if ('on' in e.dataset && Math.min(x, size.width - x) < 190) { const w = e.offsetWidth / 2 + 6; if (w * 2 < size.width) x = Math.min(Math.max(x, w), size.width - w) } // 選取中的名稱靠邊時往內推，不被裁掉
      e.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${((1 - v.current.y) / 2 * size.height).toFixed(1)}px)`
    }
  })
  return null
}
