import { useSyncExternalStore, type ReactNode } from 'react'
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
if (typeof window !== 'undefined') window.addEventListener('popstate', emit)
export const pathNow = () => (location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname).replace(/\/+$/, '') || '/'
export const usePath = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, pathNow)
export const href = (p: string) => base + (p === '/' ? '/' : p + '/')
export function go(p: string) { history.pushState(null, '', href(p)); emit(); window.scrollTo(0, 0) }
export function Link({ to, children, className, current }: { to: string; children: ReactNode; className?: string; current?: boolean }) {
  return <a href={href(to)} className={className} aria-current={current ? 'page' : undefined}
    onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to) }}>{children}</a>
}
