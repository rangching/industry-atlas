import { useSyncExternalStore, type ReactNode } from 'react'
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
if (typeof window !== 'undefined') window.addEventListener('popstate', emit)
export const pathNow = () => (location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname).replace(/\/+$/, '') || '/'
export const usePath = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, pathNow)
export const href = (p: string) => base + (p === '/' ? '/' : p + '/')
export const useQuery = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => location.search)
/** 捲動方式：系統要求減少動態時直接跳到位 */
export const glide = (): ScrollBehavior => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
/** 內容換到別處後，把鍵盤焦點移過去；目標還在載入時最多等 3 秒 */
export function focusAt(sel: string) {
  let n = 0; const id = setInterval(() => { const e = document.querySelector<HTMLElement>(sel); if (e) { if (e.tabIndex < 0 && !e.hasAttribute('tabindex')) e.tabIndex = -1; e.focus({ preventScroll: true }) } if (e || ++n > 60) clearInterval(id) }, 50)
}
/** 分頁與單選列：方向鍵移動並選取 */
export const arrows = (e: React.KeyboardEvent<HTMLElement>) => {
  const k = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key]; if (!k) return
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=tab],[role=radio]')], i = all.indexOf(document.activeElement as HTMLElement); if (i < 0) return
  e.preventDefault(); const n = all[(i + k + all.length) % all.length]; n.focus(); n.click()
}
/** q：網址參數，例如 ?path=ai-chip&stop=2 */
export function go(p: string, q = '') { history.pushState(null, '', href(p) + q); emit(); window.scrollTo(0, 0) }
export function Link({ to, q = '', children, className, current }: { to: string; q?: string; children: ReactNode; className?: string; current?: boolean }) {
  return <a href={href(to) + q} className={className} aria-current={current ? 'page' : undefined}
    onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to, q) }}>{children}</a>
}
