# 第 5 批：生技醫療（加深版，規格已定，2026-12-27）

格式見 `SPEC.md`，3D 驗收標準同 `BATCH-2.md`，並行與三機分工見 `PARALLEL.md`。這館比其他館深，是全站的壓軸。
層的 id 不可改；segments 是「至少要有」，每層 2–6 個。

## biomedical（主機＝一次性生物反應器；園區＝五場景生技園區；實驗＝藥物血中濃度曲線）
- layers：discovery（新藥研發）、clinical（臨床試驗與法規服務）、cdmo（委託開發與生產）、device（醫療器材與影像）、regenerative（再生醫療與細胞治療）、diagnostics-digital（檢測與智慧醫療）、channel（製劑、通路與醫療服務）
- segments 至少：small-molecule、biologics｜cro、regulatory-service｜biologics-cdmo、small-molecule-cdmo、fill-finish｜imaging、implant、consumable-device｜cell-therapy、cell-bank｜ivd、genomics、digital-health｜generic-otc、distribution
- machine 零件：support-vessel 不鏽鋼支撐桶與夾套、single-use-bag 一次性袋體、impeller 攪拌槳、drive 馬達與磁力耦合、sparger 氣體分布器、sensors 溶氧與酸鹼感測、gas-control 氣體混合與流量控制、feed-harvest 補料與收穫管路、exhaust-filter 排氣濾器與冷凝器、control-tower 控制台
- campus 五個可進入的場景（每個場景 2–3 個零件，點選後鏡頭進入該場景）：
  1. 新藥研發與臨床：screening-lab 篩選實驗室、clinical-ward 臨床試驗中心
  2. CDMO 生產與充填：bioreactor-hall 生物反應器廳、chromatography 層析純化、fill-line 無菌充填線
  3. 醫療器材與影像：mri-room 磁振造影室、implant-machining 植入物加工
  4. 再生醫療細胞製備：cell-cleanroom 細胞製備潔淨室、cryo-storage 液態氮儲存
  5. 智慧醫療：or-room 手術室、data-center 醫療資訊中心
- 實驗：一室口服模型 C(t)＝F·D·ka／[V·(ka−ke)]·(e^(−ke·t)−e^(−ka·t))，ke＝CL／V，半衰期＝ln2／ke；多次給藥用疊加；ka≈ke 時改用極限式。輸入劑量、給藥間隔、吸收速率、清除率、分布體積；輸出最高濃度、達峰時間、穩態累積，並畫出示範用的有效與過高範圍。參數為虛構的示範藥，不對應任何真實藥品。

## 加深內容（其他館沒有）
資料放 `src/data/pavilions/biomedical-extra.json`，畫面放 `src/features/biomedical/`，延遲載入，只在本館出現；每個數字與法規敘述都要有來源與查證日期，中英雙語。
1. **新藥從實驗室到上市**：探索 → 臨床前 → 臨床試驗申請 → 第一、二、三期 → 新藥查驗登記 → 上市後監測。每關寫目的、常見規模、時間與成功率；不同研究的數字並列並標來源年度，不取平均、不混用。
2. **台灣法規流程**：藥品、醫療器材、再生醫療三條路線，只用衛福部、食藥署、全國法規資料庫的公開資料。寫明法規名稱與查證當天的狀態（已施行、部分施行或尚未施行）；不確定就標「未查證」。
3. **產值與公司家數**：各來源口徑不同，並列來源、年度與定義，不加總、不畫成同一條趨勢線。
- 注意 `build_index.mjs`、`check_data.mjs` 會讀取 `src/data/pavilions/` 的每一個 `.json`；若因此誤讀，把 extra 檔改放 `src/data/biomedical/`，不要改腳本的行為。
- 需要在 `PavilionPage.tsx` 掛入口時，只加一個通用的「延伸內容」插槽，獨立小 commit，不影響其他館。

## 公司
台灣生技公司多在上櫃與興櫃，市場別依 `tw_listed.json`；清單中查不到的興櫃公司，先確認清單是否涵蓋興櫃，再決定是否由官方 API 補清單，不手填。
`role` 只寫公司實際做的產品或服務；研發中的產品要寫明階段與資料日期，不寫成已上市，也不寫解盲、授權金等股價題材。

## 界線
- 不提供醫療建議、診斷、用藥劑量或療效保證；頁面與實驗旁都要有「教學用，不是醫療建議」。
- 不寫可用於製造病原體、毒素或管制藥品的操作細節；製程只到教科書原理。
- 不使用真實病人影像；人體以簡化外形表示，不血腥。

## 分工
研究 Workflow：3 位研究者（製藥與 CDMO／醫材與智慧醫療／法規、再生醫療與加深內容）→ 2 位沒參與的查證者（公司與零件／法規與統計數字）；3D 與加深內容畫面的建置可同時進行。每個 Workflow 少於 10 個代理。

## 網路不穩時的來源規則（2026-12-27，研究者與查證者都適用）
- 對外連線目前間歇逾時。逾時或連線失敗時隔一段時間再試，至少 3 次；只有 404／410，或內容確實不支持說法，才算來源失效。
- 重試後仍打不開：列為「待重查」（寫進 `verify-*.md` 與回報，附來源 id 與網址），不要刪除，也不要寫成已查證；上線前主控會再查一次。法規狀態與統計數字尤其如此。
- 同時抓取的網頁少一點，一次 1–2 個。
