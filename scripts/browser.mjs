import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
const FONT = 'https://fonts.googleapis.com/css2?family=Archivo:wght@400'
/** 用本機已安裝的 Playwright Chromium（版本不同也可用），並開啟 GPU。字型伺服器連不上（或設了 NOFONT=1）時改用系統字型，避免截圖一直等字型而逾時 */
export async function launch() {
  const root = homedir() + '/Library/Caches/ms-playwright/', dirs = existsSync(root) ? readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : []
  const exe = dirs.map(d => `${root}${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`).find(existsSync)
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] })
  const get = u => fetch(u, { signal: AbortSignal.timeout(4000), headers: { 'user-agent': 'Mozilla/5.0 Chrome/140' } }) // 樣式表與字型檔在不同主機，兩個都要通
  if (!process.env.NOFONT && await get(FONT).then(r => r.text()).then(t => get(t.match(/url\((https:[^)]+)\)/)[1])).then(r => r.ok, () => false)) return b
  console.log('字型伺服器連不上，這次用系統字型')
  const block = x => x.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })), page = b.newPage.bind(b), ctx = b.newContext.bind(b)
  b.newPage = async o => { const p = await page(o); await block(p); return p }
  b.newContext = async o => { const c = await ctx(o); await block(c); return c }
  return b
}
