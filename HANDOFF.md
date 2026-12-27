# 交接（2026-12-27）

狀態：階段 1（共用引擎＋半導體館）與第 2 批（AI 伺服器、光通訊、重電電網）已上線，風格第 2 版（明亮博物館教具，2026-12-27）。
線上：https://rangching.github.io/industry-atlas/　repo：rangching/industry-atlas（commit 用 noreply 信箱）

## 接下來
- **第 2 批**（AI 伺服器、光通訊、重電電網）：2026-12-27 完成並上線，紀錄見 `research/<slug>/verify.md`。
- **第 3 批**（人形機器人、低軌衛星、無人機）：完成並上線（2026-12-27）。查證紀錄在各館 `research/<slug>/verify.md`；內容以 `src/data/pavilions/<slug>.json` 為準，`layers.json`、`learn.json` 是研究原稿，不可重新合併。待追蹤：美國超視距飛行規則（Part 108）刊登後要改無人機館 observe；和大簡報（a25）網站憑證鏈不完整，自動檢查會報連不上；新復興（4909）登記官網 www.nee.com.tw 目前 DNS 查無，下次更新再查。
- **第 4 批**（量子、軍工）：2026-12-27 完成並上線，紀錄見 `research/quantum/verify.md`、`research/defense/verify.md`。待留意：華通、昇達科的量子金鑰定位只有政府網站研析佐證；龍德造船官網回 404，暫用鉅亨公司頁；精剛（1584）官方地址被截斷，沒有縣市；116 年度國防預算是送審數字，三讀後要更新。
- 四批同時進行（使用者 2026-12-27 指定），上線順序不限，規則見 `research/PARALLEL.md`；截圖與檢查用 `scripts/remote.sh` 分到 M5、M4。
- **第 5 批**（生技醫療加深版，原階段 3）：2026-12-27 完成並上線，紀錄見 `research/biomedical/verify-companies.md`、`verify-regulation.md`。
  - 結構：主機、五場景園區、血中濃度實驗在 `src/three/pavilions/biomedical/`；加深內容（開發路徑、法規路線、產值口徑）在 `src/features/biomedical/`，資料在 `src/data/biomedical/extra.json`（不可搬到 `src/data/pavilions/`，會被當成一個館）。`research/biomedical/a.json`、`b.json`、`c.json` 是定稿分檔，改完跑 `python3 research/biomedical/merge.py && node scripts/build_index.mjs`；`extra.json` 直接改。
  - 共用改動：`src/data/pavilions/registry.ts` 與 `PavilionPage.tsx` 多了選填的 `notice`（首屏提醒）和 `extra`（產業鏈之後的延伸段落），沒填的館不受影響。
  - `npm run check:data -- --links` 不含 `extra.json` 的 41 個來源，更新時要另外檢查。
  - 待留意：再生醫療法施行細則找不到公告，標「未查證」；藥事法第 27-2、27-3、96-1 條待行政院定施行日；製藥 1,223 億、醫材 1,568 億、醫材 1,256 家是公會網站轉引《2026 生技產業白皮書》，找到原書後要換來源；向榮、長聖、仲恩、台寶、宣捷等研發中產品寫有資料日期，會過期；台康官網對反應器座數說法不一，不要引用「12 座」。
- 階段 4：獨立審查者挑錯、修正、複查。

## 品質基準
- 3D 以 `src/three/pavilions/semiconductor/` 為範本；零件 id 先定好再同時給研究者與建模者。
- 剖開的邊緣一律漆紅，這是全站視覺母題。主機用 `kit/solid.tsx` 的 `Cut`（真實剖面，包住的必須是封閉實體，螺栓等附件也要一起包進去，否則會懸空）；園區沿用 `Shell`。
- 使用者指定（2026-12-27）：明亮博物館教具風格、主機加細、園區維持現在的程度、使用 machine 技能的做法（真實材質、實體剖面、逐件近看）。
- 主機配色：白烤漆＋淺綠機械漆（`enamel`）＋真實金屬，紅色只給切面與主要按鈕。零件用 `Turn`、`Flange`、`Bolts`、`Vessel`、`Cabinet`、`Turbo`、`Plate` 組成，不留大片空白面，合上外殼時也要有門縫與把手。
- 每個 `SceneDef` 要給 `ground`（地板高度）與 `aspect`（預設鏡位剛好放得下的長寬比）。
- 解說欄順序：一段說明 → 數據 → 「為什麼重要」收合 → 供應公司先列 4 家。
- 實驗公式放獨立檔並寫手算值測試（見 `optics.ts`、`optics.test.ts`）。
- 顏色：台股紅漲綠跌。不使用公司商標。
- 每館完成後跑 README 的檢查；開發截圖用 `scripts/near.mjs`（零件近看）與 `scripts/shot.mjs`（整頁）。

## 已知事項
- **待確認（12/28 週一 18:30 後）**：行情排程第一次自動執行。手動觸發成功，但當時行情沒有變動，所以「自動提交＋重新部署」這段還沒實際跑過。查 `gh run list -w quotes.yml` 與 github-actions[bot] 的 commit。
- **待重查連結**：2026-12-27 對外網路不穩，全站 395 條來源沒有 404／410，但有 32 條多次逾時、episil.com 回 500。網路正常後重跑 `npm run check:data -- --links`。
- 第 2 批：`research/<slug>/layers.json`、`learn.json` 是查證前的草稿，不可再拿來合併；定稿只有 `src/data/pavilions/<slug>.json`。光通訊實驗常數的來源在 `research/optical/learn.json` 的 `lab`。
- 第 2 批會過期的內容：GB200 NVL72 規格、OCP／JEDEC 標準版本、西門子能源改名 Omterra（進行中）、Marvell 併購 Lumentum（未完成）。伊頓、嘉吉、邁威爾官網擋自動讀取，只由搜尋摘要確認，下次更新時人工開一次。
- 3D 作法補充：機櫃用 `Corner`（右後角剖開）加薄板盒 `hb`，外殼才會是細紅邊；新館公司要先跑 `build_index`，否則頁面讀不到公司會整頁出錯。
- 台積電月營收、SEMI、WSTS、出口管制等觀察數字會過期，見 `research/semiconductor/verify.md`。
- 走勢圖從 2026-12-24 開始累積，滿 20 個交易日才顯示。
- 開發伺服器首次載入可能因 Vite 重新整理而短暫停在載入畫面，正式建置沒有這個情況。
- `all_status.py gate` 算的是影片集數與渲染主機，網站工作不佔主機，不受它限制；週額度關卡照舊。
- 研究 Workflow 範本：`~/.claude/projects/-Users-wuruiqingm6-Documents------74-----3D-/a7cef2e0-08f2-41fd-8f08-cfca230012ea/workflows/scripts/research-semiconductor-wf_28a09e6b-636.js`
