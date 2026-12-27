import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
/** 用本機已安裝的 Playwright Chromium（版本不同也可用），並開啟 GPU */
export async function launch() {
  const root = homedir() + '/Library/Caches/ms-playwright/', dirs = existsSync(root) ? readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : []
  const exe = dirs.map(d => `${root}${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`).find(existsSync)
  return chromium.launch({ executablePath: exe, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] })
}
