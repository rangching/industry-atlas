import { Fragment, useId, useMemo, useRef } from 'react'
import type { Bi, Term } from '../data/schema'
import type { Lang } from '../store'
import { useT } from '../store'
import { usePack } from './pack'
import { COMMON } from '../data/learn/common'

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), LATIN = /^[\x20-\x7e\u00c0-\u024f\u2010-\u2019]+$/
const memo = new Map<string, { re: RegExp; of: Map<string, Term> }>()
/** 把術語表變成比對式：長詞優先；拉丁字母要整個字相符，中文直接比對 */
export function matcher(slug: string, terms: Term[], lang: Lang) {
  const k = slug + lang, hit = memo.get(k); if (hit) return hit
  const of = new Map<string, Term>()
  for (const g of [...terms, ...COMMON]) for (const w of [g.term[lang], g.term.en, ...(g.alias ?? [])].flatMap(x => [x, x.replace(/[（(].*?[)）]/g, '').trim()])) if (w.length > 1 && (lang === 'zh' || LATIN.test(w)) && !of.has(w.toLowerCase())) of.set(w.toLowerCase(), g)
  const ws = [...of.keys()].sort((a, b) => b.length - a.length).map(w => LATIN.test(w) ? `(?<![A-Za-z0-9])${esc(w)}(?:s|es)?(?![A-Za-z0-9])` : esc(w))
  const v = { re: new RegExp(ws.join('|') || '(?!)', 'gi'), of }; memo.set(k, v); return v
}
export function split(text: string, m: ReturnType<typeof matcher>, max = 3) { // 每段最多標 3 個、同一詞只標第一次
  const out: (string | { w: string; g: Term })[] = [], seen = new Set<Term>(); let at = 0
  for (const x of text.matchAll(m.re)) { const w = x[0].toLowerCase(), g = m.of.get(w) ?? m.of.get(w.replace(/es$/, '')) ?? m.of.get(w.replace(/s$/, '')); if (!g || seen.has(g) || seen.size >= max) continue; seen.add(g); out.push(text.slice(at, x.index), { w: x[0], g }); at = x.index + x[0].length }
  out.push(text.slice(at)); return out
}
/** 內文：術語加虛底線，點一下就地看解釋 */
export function Rich({ x }: { x: Bi }) {
  const { b, lang } = useT(), c = usePack(), text = b(x)
  const bits = useMemo(() => c ? split(text, matcher(c.d.slug, c.d.glossary, lang)) : [text], [text, c, lang])
  return <>{bits.map((y, i) => typeof y === 'string' ? <Fragment key={i}>{y}</Fragment> : <Tip key={i} w={y.w} g={y.g} />)}</>
}
function Tip({ w, g }: { w: string; g: Term }) {
  const { b, lang } = useT(), id = useId(), at = useRef<HTMLButtonElement>(null), box = useRef<HTMLSpanElement>(null)
  const place = () => { // 放在詞的下方，靠右或靠下時往內收
    const e = box.current, a = at.current?.getBoundingClientRect(); if (!e || !a) return
    const w = e.offsetWidth, h = e.offsetHeight; e.style.left = Math.max(12, Math.min(a.left, innerWidth - w - 12)) + 'px'; e.style.top = (a.bottom + h + 16 > innerHeight && a.top > h + 16 ? a.top - h - 8 : a.bottom + 8) + 'px'
  }
  const toggle = (e: React.ToggleEvent) => { if (e.newState === 'open') { place(); addEventListener('scroll', () => box.current?.hidePopover?.(), { capture: true, once: true }) } }
  return <><button ref={at} type="button" className="term" popoverTarget={id} onBlur={() => box.current?.hidePopover?.()}>{w}</button><span ref={box} id={id} popover="auto" className="tip" onToggle={toggle}><b>{b(g.term)}</b>{lang === 'zh' && g.term.en !== g.term.zh && <i lang="en">{g.term.en}</i>}<span>{b(g.def)}</span></span></>
}
