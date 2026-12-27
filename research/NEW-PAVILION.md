# 新館完成清單（第 6 批起適用，2026-12-27）

十館審查後多了教育功能與寫作標準，新館上線時要一次到位，不留給下一輪補。衝突時以本檔為準，其餘照 `BATCH-6.md`／`BATCH-7.md`。

## 開工前要讀
`SPEC.md`（資料格式）、`LEARN.md`（教學包）、`BATCH-2.md` 的「分工」與「3D 驗收標準」、`PARALLEL.md`、`HANDOFF.md` 的「教育功能怎麼運作」「品質基準」「已知事項」、`REVIEW-1.md` 的「主要問題」與「複查意見與處理」（前十館犯過的錯，不要再犯）。

## 已經備好的
- 5 館都已在 `src/data/pavilions/registry.ts` 預先登錄（`ready: false`，中英文名稱、問題句與檢視名稱都有），首頁園區也有縮小模型與位置。文字不貼切可以改自己那一行。
- 首頁館數、分享頁面與網站地圖由登錄表自動計算，不必手改。

## 每館要交的東西
1. 館資料 `src/data/pavilions/<slug>.json`，含 `glossary[].alias`、`facts[].like`（5–8 筆）與 10 題測驗；規則照 `LEARN.md`。
2. 教學包 `src/data/learn/<slug>.json`，欄位與數量照 `LEARN.md`；教師與學生兩種版本都要能看懂。
3. 3D：`src/three/pavilions/<slug>/` 的 `Machine.tsx`、`Campus.tsx`、`Lab.tsx`、公式檔與手算值測試。實驗參數用 `useLab(鍵, 預設值)`，會洩漏答案的讀數或圖加 `after`。零件說明要和模型看得到的東西一致。
4. `research/<slug>/`：`companies.json`、研究原稿與 `verify.md`（寫明仍存疑的項目）。
5. `node scripts/predict.mjs <slug> --write` 寫入預測題的實測讀數。
6. `node scripts/figures.mjs <slug>` 產生靜態圖；3D 或鏡位再改就重跑。
7. 登錄：資料 registry 補 `load`、`learn`，需要首屏提醒的補 `notice`，再把 `ready` 改成 `true`；3D registry 補一行。
8. 看圖驗收：主機每個零件近看、園區、實驗、學習單列印（A4 兩頁）、390 px、深色、英文。

## 兩批會同時改到的產生檔
`src/data/figures.json`、`companies.json`、`index.json`、`publishers.json`、`parts.json` 都是產生檔，衝突時先取 `origin/main` 的版本，再重跑 `build_index` 與自己館的 `figures.mjs`，不手動合併。注意 `figures.mjs` 預設連 5275 埠，要用 `--base=` 指到自己的 preview 埠。

## 首屏提醒（notice）
- `quake-building`：教學示意，不可作為設計或安全評估依據。
- `food-beverage`：教學用，不可當成食品加工或家庭保存的依據。

## 跨館
- 已在其他館出現的公司，英文名與市場別以 main 為準；role 寫本館的事，不重複同一句。
- `src/data/paths.json` 是兩批共用的檔。新館要排進跨館路徑時，等自己那批最後一館上線後再加，獨立成一個 commit，一批最多新增 1 條（8 站，寫法照現有 4 條）。

## 上線
做完一館就上線一館，不等整批。流程照 `PARALLEL.md`；檢查要包含本館與至少一個舊館。上線後對線上網址跑 `check_site`，並更新 `HANDOFF.md` 自己那批的段落。
