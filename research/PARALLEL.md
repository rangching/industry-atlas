# 多批同時進行的規則（2026-12-27）

| 批 | 館 | 位置 | dev／preview 埠 |
|---|---|---|---|
| 2 | ai-server、optical、grid-power | 主資料夾，main | 5274／5275 |
| 3 | humanoid-robot、leo-satellite、drone | 自己的 worktree 與分支 | 5284／5285 |
| 4 | quantum、defense | 自己的 worktree 與分支 | 5294／5295 |

- **埠**：不改 `vite.config.ts`，用參數：`npm run dev -- --port 5284`、`npm run preview -- --port 5285`；檢查腳本用 `--base=http://localhost:5285/industry-atlas`；`near.mjs`、`shot.mjs` 的最後一個參數是網址。只停自己啟動的伺服器。
- **只寫自己的檔案**：`src/data/pavilions/<slug>.json`、`research/<slug>/`、`src/three/pavilions/<slug>/`，以及兩個 registry 中自己館的那一行。
- **共用引擎**（`src/three/kit/`、`Stage.tsx`、`Post.tsx`、`style.css`、`features/`、`scripts/`、`SPEC.md`）預設不改。真的有錯要修時，獨立成一個小 commit 先推上 main，並在回報中寫明；新元件放自己館的資料夾。
- **產生檔**：`src/data/companies.json`、`src/data/index.json` 由 `scripts/build_index.mjs` 產生。衝突時不手動合併，rebase 後重跑。同一家公司的英文名以 main 上已有的為準。
- **上線**：本批檢查全過 → `git fetch` → rebase 到 `origin/main` → 重跑 `build_index` → 重跑全部檢查 → 推到 main。被拒絕就重來一次，**不可 force push**，也不可動別批的內容。`HANDOFF.md` 只改自己那批的段落。
- 部署設定為新推送會取消進行中的舊部署，因此看到自己的部署被取消時，改看最新那次；最後對線上版跑 `check_site`。
- FPS 要在沒有其他重度工作時單獨量；偏低時先確認是不是別批正在截圖或建置，再判斷。
