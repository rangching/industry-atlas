# 交接（2026-12-27）

狀態：階段 1 完成（共用引擎＋半導體館），已上線，★ 等使用者確認風格。確認前不要開始量產。
線上：https://rangching.github.io/industry-atlas/　repo：rangching/industry-atlas（commit 用 noreply 信箱）

## 接下來
- 階段 2：AI 伺服器／光通訊／重電 → 機器人／衛星／無人機 → 量子／軍工。每館流程：研究兩路 → 獨立查證 → 建 3D 與實驗。
- 階段 3：生技醫療（五個場景、新藥關卡圖、法規流程、產值並列來源年度，不做醫療建議）。
- 階段 4：獨立審查者挑錯、修正、複查。

## 品質基準
- 3D 以 `src/three/pavilions/semiconductor/` 為範本；零件 id 先定好再同時給研究者與建模者。
- 剖開的邊緣一律漆紅（`Shell` 的 `open`），這是全站視覺母題。
- 實驗公式放獨立檔並寫手算值測試（見 `optics.ts`、`optics.test.ts`）。
- 顏色：台股紅漲綠跌。不使用公司商標。
- 每館完成後跑 README 的檢查；開發截圖用 `scripts/shot.mjs`。

## 已知事項
- 台積電月營收、SEMI、WSTS、出口管制等觀察數字會過期，見 `research/semiconductor/verify.md`。
- 走勢圖從 2026-12-24 開始累積，滿 20 個交易日才顯示。
- 開發伺服器首次載入可能因 Vite 重新整理而短暫停在載入畫面，正式建置沒有這個情況。
