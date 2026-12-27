// 合併各館公司清單 → companies.json；產生「公司 → 出現位置」索引 index.json
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
const R = new URL('..', import.meta.url), J = p => JSON.parse(readFileSync(new URL(p, R)))
const tw = J('research/tw_listed.json'), all = new Map(), warn = []
const EN = { Taipei: '台北市', 'New Taipei': '新北市', Taoyuan: '桃園市', Hsinchu: '新竹市', Miaoli: '苗栗縣', Taichung: '台中市', Changhua: '彰化縣', Nantou: '南投縣', Yunlin: '雲林縣', Chiayi: '嘉義市', Tainan: '台南市', Kaohsiung: '高雄市', Pingtung: '屏東縣', Yilan: '宜蘭縣', Hualien: '花蓮縣', Taitung: '台東縣', Keelung: '基隆市', Penghu: '澎湖縣' }
function county(id) {
  const a = (tw[id]?.[2] ?? '').replace(/臺/g, '台').replace(/巿/g, '市').replace(/^北市/, '台北市'); if (!a) return null
  const zh = a.match(/(台北市|新北市|桃園市|新竹市|新竹縣|苗栗縣|台中市|彰化縣|南投縣|雲林縣|嘉義市|嘉義縣|台南市|高雄市|屏東縣|宜蘭縣|花蓮縣|台東縣|基隆市|澎湖縣|金門縣|連江縣)/); if (zh) return zh[1]
  if (/^(新竹科學|新竹科學工業)?園區|新竹科學/.test(a)) return /竹南|苗栗/.test(a) ? '苗栗縣' : '新竹市'
  if (/Hsin-?Chu/i.test(a) && /Science/i.test(a)) return "新竹市"
  if (/Hsinchu County|Zhubei|Jhubei|Hukou|Baoshan|Zhudong|Xinpu|Qionglin/i.test(a)) return '新竹縣'
  if (/Chiayi County/i.test(a)) return '嘉義縣'
  if (/Tao ?Yuan/i.test(a)) return '桃園市'
  for (const k of ['New Taipei', ...Object.keys(EN)]) if (new RegExp(k, 'i').test(a)) return EN[k]
  return null
}
const slugs = readdirSync(new URL('src/data/pavilions', R)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
const index = {}
for (const s of slugs) {
  for (const c of J(`research/${s}/companies.json`)) { const o = all.get(c.id); if (o && o.name.en !== c.name.en) warn.push(`${c.id} 英文名不一致：${o.name.en}／${c.name.en}`); if (!o) all.set(c.id, c) }
  const d = J(`src/data/pavilions/${s}.json`)
  for (const l of d.layers) for (const g of l.segments) for (const c of g.companies) (index[c.id] ??= []).push({ slug: s, layer: l.id, segment: g.id, layerName: l.name, segmentName: g.name, role: c.role, src: c.src.map(k => d.sources[k]).filter(Boolean).map(({ title, publisher, url, checked }) => ({ title, publisher, url, checked })) })
}
const out = [...all.values()].filter(c => index[c.id]).map(c => { const o = { ...c, ticker: c.ticker ?? '', county: ['TWSE', 'TPEX'].includes(c.market) ? county(c.id) : null }; if (o.county === null && ['TWSE', 'TPEX'].includes(c.market)) warn.push(`${c.id} ${c.name.zh} 無縣市：${tw[c.id]?.[2]}`); return o })
writeFileSync(new URL('src/data/companies.json', R), JSON.stringify(out)); writeFileSync(new URL('src/data/index.json', R), JSON.stringify(index))
console.log(`${slugs.length} 館、${out.length} 家公司`); warn.forEach(w => console.log('注意', w))
