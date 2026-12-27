# 交接（2026-12-27）

狀態：階段 1 完成（共用引擎＋半導體館），已上線，風格第 2 版已上線（2026-12-27，明亮博物館教具），使用者已同意開始第 2 批（2026-12-27）。
線上：https://rangching.github.io/industry-atlas/　repo：rangching/industry-atlas（commit 用 noreply 信箱）

## 接下來
- **現在做：第 2 批三館，規格見 `research/BATCH-2.md`**（代號已凍結、尚未開始研究）。上線後停下來回報。
- **第 3 批**（人形機器人、低軌衛星、無人機）：規格 `research/BATCH-3.md`，獨立工作階段與分支。
- **第 4 批**（量子、軍工）：規格 `research/BATCH-4.md`，獨立工作階段與分支。
- 四批同時進行（使用者 2026-12-27 指定），上線順序不限，規則見 `research/PARALLEL.md`；截圖與檢查用 `scripts/remote.sh` 分到 M5、M4。
- **第 5 批**（生技醫療加深版，原階段 3）：規格 `research/BATCH-5.md`，獨立工作階段與分支（使用者 2026-12-27 指定同時開工）。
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
- 台積電月營收、SEMI、WSTS、出口管制等觀察數字會過期，見 `research/semiconductor/verify.md`。
- 走勢圖從 2026-12-24 開始累積，滿 20 個交易日才顯示。
- 開發伺服器首次載入可能因 Vite 重新整理而短暫停在載入畫面，正式建置沒有這個情況。
- `all_status.py gate` 算的是影片集數與渲染主機，網站工作不佔主機，不受它限制；週額度關卡照舊。
- 研究 Workflow 範本：`~/.claude/projects/-Users-wuruiqingm6-Documents------74-----3D-/a7cef2e0-08f2-41fd-8f08-cfca230012ea/workflows/scripts/research-semiconductor-wf_28a09e6b-636.js`
