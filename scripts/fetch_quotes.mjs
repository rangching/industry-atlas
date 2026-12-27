// 抓證交所、櫃買中心公開資料，只保留站內公司。任一來源失敗時保留前次資料，不填 0。
import { readFile, writeFile } from 'node:fs/promises'
import { rocDate, rocMonth, num, pct, posOrNull, mergeHistory } from './quotes_lib.mjs'
const root = new URL('..', import.meta.url)
const read = async (p, d) => { try { return JSON.parse(await readFile(new URL(p, root), 'utf8')) } catch { return d } }
const TW = 'https://openapi.twse.com.tw/v1/', OTC = 'https://www.tpex.org.tw/openapi/v1/'
async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45000), headers: { accept: 'application/json' } })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const d = JSON.parse(await r.text())
      if (!Array.isArray(d) || !d.length) throw new Error('空資料')
      return d
    } catch (e) { console.error(`${url} 第 ${i + 1} 次失敗：${e.message}`); if (i < 2) await new Promise(r => setTimeout(r, 4000)) }
  }
  return null
}
const companies = await read('src/data/companies.json', [])
const want = new Map(companies.filter(c => ['TWSE', 'TPEX', 'ESB'].includes(c.market)).map(c => [c.id, c.market]))
const [tDay, tPe, tRev, oDay, oPe, oRev, esb] = await Promise.all([
  TW + 'exchangeReport/STOCK_DAY_ALL', TW + 'exchangeReport/BWIBBU_ALL', TW + 'opendata/t187ap05_L',
  OTC + 'tpex_mainboard_quotes', OTC + 'tpex_mainboard_peratio_analysis', OTC + 'mopsfin_t187ap05_O', OTC + 'tpex_esb_latest_statistics',
].map(get))
const old = await read('public/data/quotes.json', { quotes: {} })
const hist = await read('public/data/history.json', { series: {} })
const quotes = {}
for (const id of want.keys()) quotes[id] = { date: null, close: null, change: null, pct: null, pe: null, yield: null, pb: null, revYoY: null, revMonth: null, ...old.quotes[id] }
const price = (rows, code, f) => rows?.forEach(r => { const id = r[code]; if (!want.has(id)) return; const v = f(r); if (v.close != null && v.date) Object.assign(quotes[id], v, { pct: pct(v.close, v.change) }) })
price(tDay, 'Code', r => ({ date: rocDate(r.Date), close: num(r.ClosingPrice), change: num(r.Change) }))
price(oDay, 'SecuritiesCompanyCode', r => ({ date: rocDate(r.Date), close: num(r.Close), change: num(r.Change) }))
price(esb?.filter(r => want.get(r.SecuritiesCompanyCode) === 'ESB'), 'SecuritiesCompanyCode', r => {
  const close = posOrNull(num(r.LatestPrice)), prev = posOrNull(num(r.PreviousAveragePrice))
  return { date: rocDate(r.Date), close, change: close != null && prev != null ? Math.round((close - prev) * 100) / 100 : null }
})
tPe?.forEach(r => { if (want.has(r.Code)) Object.assign(quotes[r.Code], { pe: posOrNull(num(r.PEratio)), yield: num(r.DividendYield), pb: posOrNull(num(r.PBratio)) }) })
oPe?.forEach(r => { const id = r.SecuritiesCompanyCode; if (want.has(id)) Object.assign(quotes[id], { pe: posOrNull(num(r.PriceEarningRatio)), yield: num(r.YieldRatio), pb: posOrNull(num(r.PriceBookRatio)) }) })
for (const rows of [tRev, oRev]) rows?.forEach(r => { const id = r['公司代號']; if (want.has(id)) { const y = num(r['營業收入-去年同月增減(%)']); Object.assign(quotes[id], { revYoY: y == null ? null : Math.round(y * 100) / 100, revMonth: rocMonth(r['資料年月']) }) } })
for (const [id, q] of Object.entries(quotes)) hist.series[id] = mergeHistory(hist.series[id], q.date, q.close)
if (!tDay && !oDay) { console.error('證交所與櫃買中心都讀不到，保留舊資料'); process.exit(1) }
if (JSON.stringify(old.quotes) === JSON.stringify(quotes)) { console.log('行情沒有變動，不重寫檔案'); process.exit(0) }
const missing = Object.entries(quotes).filter(([, q]) => q.close == null).map(([id]) => id)
await writeFile(new URL('public/data/quotes.json', root), JSON.stringify({ updated: new Date().toISOString(), quotes }))
await writeFile(new URL('public/data/history.json', root), JSON.stringify(hist))
console.log(`完成 ${Object.keys(quotes).length} 檔；缺價：${missing.join(', ') || '無'}`)
