# 產業解剖館 Industry Atlas

拆開機器看懂產業鏈：可以旋轉、拆解、走進去的 3D 產業館，每家公司的定位都附來源。
線上版：https://rangching.github.io/industry-atlas/

個人製作的教育網站，與文中公司無關。3D 模型為概念示意，非原廠圖。內容不是投資建議。內容以 AI 協助整理並附來源。

## 開發

```bash
npm install
npm run dev          # http://localhost:5274/industry-atlas/
npm test             # 行情解析、實驗公式
npm run check:data   # 資料結構、斷鏈、台股代號；加 -- --links 檢查來源網址
npm run build && npx vite preview
npm run check:site   # 版面、互動、英文介面、FPS（需先開 preview）
npm run quotes       # 更新台股收盤
```

## 新增一館

1. 依 `research/SPEC.md` 寫 `src/data/pavilions/<slug>.json` 與 `research/<slug>/companies.json`。
2. 用 `src/three/kit` 的零件寫 `src/three/pavilions/<slug>/Machine.tsx`、`Campus.tsx`、`Lab.tsx`；`<Part id>` 必須等於資料檔 `parts[].id`。
3. 在 `src/three/pavilions/registry.ts` 與 `src/data/pavilions/registry.ts` 登錄，`ready` 改成 `true`。
4. `node scripts/build_index.mjs && npm run check:data`。

## 資料來源

- 行情：臺灣證券交易所 OpenAPI、證券櫃檯買賣中心 OpenAPI，由 GitHub Actions 每個交易日更新。
- 縣市界：內政部國土測繪中心，經 `taiwan-atlas`（MIT）。
- 產業與公司定位：各館「來源」段落逐條列出。

## 授權標示

`src/three/kit/studio.ts` 與 `solid.tsx` 的攝影棚環境光、加工紋理、剖面著色器與旋轉體作法，改寫自 machine skill 的 lab-kit（MIT License，Copyright (c) 2026 Air Supply Technologies Inc.）。完整條款見 `LICENSES/machine-lab-kit.txt`。
