// 資料檢查：結構、斷鏈、雙語、來源、台股代號與簡稱。--links 另外檢查來源網址
import { readFileSync, readdirSync } from 'node:fs'
const R = new URL('..', import.meta.url), J = p => JSON.parse(readFileSync(new URL(p, R)))
const tw = J('research/tw_listed.json'), only = process.argv.slice(2).filter(a => !a.startsWith('-')), bad = [], note = [], urls = new Map()
const slugs = only.length ? only : readdirSync(new URL('src/data/pavilions', R)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
const CN = /(信息|軟件|硬件|芯片|數據庫|網絡|視頻|質量控制|默認|智能手機|服務器|激光|納米|硅|內存|攝像|打印|屏幕|激活|優化方案|集成電路|用戶|程序|程序員|運營|項目|信號|晶體管|半導體激光)/
const HYPE = /(目標價|買進|賣出|看好|看漲|受惠|強勢股|飆股|undervalued|buy rating|outperform)/i
for (const s of slugs) {
  const e = m => bad.push(`${s}：${m}`), d = J(`src/data/pavilions/${s}.json`), cs = new Map(J(`research/${s}/companies.json`).map(c => [c.id, c]))
  const used = new Set(), bi = (x, w) => { if (!x?.zh?.trim() || !x?.en?.trim()) e(`${w} 缺雙語`); else { if (CN.test(x.zh)) note.push(`${s}：${w} 用語 ${x.zh.match(CN)[0]}`); if (HYPE.test(x.zh + x.en)) e(`${w} 有投資判斷語氣：${(x.zh + x.en).match(HYPE)[0]}`); if (/[\u4e00-\u9fff][,;:?!][\u4e00-\u9fff]/.test(x.zh)) note.push(`${s}：${w} 半形標點`) } }
  const src = (a, w) => { if (!a?.length) e(`${w} 無來源`); a?.forEach(k => { used.add(k); if (!d.sources[k]) e(`${w} 來源 ${k} 不存在`) }) }
  for (const k of ['title', 'tagline', 'intro']) bi(d[k], k)
  const layers = new Set(d.layers.map(l => l.id)), segs = new Set(), placed = new Set()
  for (const l of d.layers) { bi(l.name, l.id); bi(l.summary, l.id); for (const g of l.segments) { if (segs.has(g.id)) e(`segment ${g.id} 重複`); segs.add(g.id); bi(g.name, g.id); bi(g.note, g.id); if (!g.companies.length) e(`${g.id} 沒有公司`); const ids = g.companies.map(c => c.id); if (new Set(ids).size !== ids.length) e(`${g.id} 公司重複`); for (const c of g.companies) { placed.add(c.id); if (!cs.has(c.id)) e(`公司 ${c.id} 不在清單`); bi(c.role, `${g.id}/${c.id}`); src(c.src, `${g.id}/${c.id}`) } } }
  for (const c of cs.values()) {
    bi(c.name, c.id); if (!/^https?:\/\//.test(c.url)) e(`${c.id} 無官網`); if (!placed.has(c.id)) note.push(`${s}：${c.id} 未使用`)
    if (['TWSE', 'TPEX', 'ESB'].includes(c.market)) { const r = tw[c.id]; if (!r) e(`台股 ${c.id} 不在官方清單`); else { if (r[0] !== c.market) e(`${c.id} 市場應為 ${r[0]}`); if (r[1].replace(/\*|-KY|臺/g, '') !== c.name.zh.replace(/\*|-KY|臺/g, '')) e(`${c.id} 簡稱應為 ${r[1]}（現為 ${c.name.zh}）`) } }
  }
  const pid = new Set(d.parts.map(p => p.id))
  for (const p of d.parts) { for (const k of ['name', 'what', 'why']) bi(p[k], p.id); if (!layers.has(p.layer)) e(`${p.id} 產業層 ${p.layer} 不存在`); if (!p.segments.length) e(`${p.id} 無 segment`); p.segments.forEach(x => segs.has(x) || e(`${p.id} segment ${x} 不存在`)); if (!p.facts.length) e(`${p.id} 無 fact`); p.facts.forEach(f => { bi(f.label, p.id); bi(f.value, p.id); src(f.src, p.id) }) }
  for (const t of d.tour) { if (!pid.has(t.part)) e(`導覽 ${t.part} 不存在`); bi(t.text, 'tour') }
  if (d.tour.length < 6 || d.tour.length > 10) e('導覽站數不符')
  if (d.quiz.length !== 10) e(`測驗 ${d.quiz.length} 題`); d.quiz.forEach((q, i) => { bi(q.q, 'q' + i); bi(q.why, 'q' + i); if (q.options.length !== 4 || !(q.answer in q.options)) e(`q${i} 選項`); q.options.forEach(o => bi(o, 'q' + i)) })
  const longest = d.quiz.filter(q => q.options.every((o, i) => i === q.answer || o.zh.length + 3 < q.options[q.answer].zh.length)).length; if (longest > 2) note.push(`${s}：${longest} 題正解明顯最長，容易猜`)
  d.glossary.forEach(g => { bi(g.term, 'gloss'); bi(g.def, 'gloss') }); d.observe.forEach(o => { bi(o.title, 'obs'); bi(o.text, 'obs'); src(o.src, 'obs') })
  for (const [k, v] of Object.entries(d.sources)) { if (!used.has(k)) e(`來源 ${k} 未使用`); if (!/^https:\/\/|^http:\/\//.test(v.url) || !v.title || !v.publisher || !v.checked) e(`來源 ${k} 欄位不全`); if (/learninvest\.co/.test(v.url)) e(`來源 ${k} 不可用參考站`); urls.set(v.url, s) }
  const vis = new URL(`src/three/pavilions/${s}/`, R)
  try { const code = ['Machine', 'Campus'].map(f => readFileSync(new URL(f + '.tsx', vis), 'utf8')); d.parts.forEach(p => { if (!new RegExp(`id="${p.id}"|id='${p.id}'`).test(code[p.view === 'machine' ? 0 : 1])) e(`3D 缺零件 ${p.id}（${p.view}）`) }); code.forEach(c => { for (const m of c.matchAll(/<Part id="([\w-]+)"/g)) if (!pid.has(m[1])) e(`3D 零件 ${m[1]} 沒有解說`) }) } catch { note.push(`${s}：3D 尚未完成`) }
  const tws = [...cs.values()].filter(c => ['TWSE', 'TPEX', 'ESB'].includes(c.market)).length
  console.log(`${s}：${d.layers.length} 層、${segs.size} 段、${placed.size} 家（台股 ${tws}）、${d.parts.length} 零件、${Object.keys(d.sources).length} 來源`)
}
if (process.argv.includes('--links')) {
  const list = [...urls.keys()], dead = []; let i = 0
  await Promise.all(Array.from({ length: 24 }, async () => { while (i < list.length) { const u = list[i++]; try { const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36', accept: 'text/html,*/*' } }); r.body?.cancel(); if ([404, 410].includes(r.status) || r.status >= 500) dead.push(`${r.status} ${u}`); else if (r.status >= 400) note.push(`連結拒絕自動檢查 ${r.status} ${u}`) } catch (x) { note.push(`連結無法自動確認 ${x.name} ${u}`) } } }))
  dead.forEach(x => bad.push('失效連結 ' + x)); console.log(`連結 ${list.length} 條，失效 ${dead.length}`)
}
note.forEach(n => console.log('注意', n)); bad.forEach(b => console.log('錯誤', b)); console.log(bad.length ? `未通過：${bad.length} 項` : '資料檢查通過'); process.exit(bad.length ? 1 : 0)
