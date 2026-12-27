# 第 6 批：石化塑膠、鋼鐵、耐震建築（規格，2026-12-27）

使用者 2026-12-27 從 10 個候選中選定，評比見 `NEXT-PAVILIONS.md`。格式見 `SPEC.md`，分工與 3D 驗收標準同 `BATCH-2.md`，並行與三機分工見 `PARALLEL.md`。
層的 id 不可改；segments 是「至少要有」，每層 2–6 個。零件代號先凍結，要改就規格、資料、3D 三處一起改。
起始公司名單與來源在 `research/<slug>/seed.json`：`check` 不是 `confirmed` 的都要重查，B 級要補官網或年報，補不到就寫得保守或不收。

建議埠 5304／5305，獨立 worktree 與分支。三館順序：石化塑膠 → 鋼鐵 → 耐震建築；研究可同時做，3D 依序驗收。

## petrochemical 石化塑膠（主機＝射出成型機；園區＝石化園區到成型工廠；實驗＝鎖模力與冷卻時間）
主線是「一顆塑膠粒的旅程」：原油 → 分餾 → 裂解 → 聚合 → 造粒 → 射出。導覽先走園區、再進主機，用同一顆粒子把兩邊接起來，這是本館成敗關鍵。
- layers：refining（煉油、裂解與中間原料）、resin（塑膠與纖維原料）、rubber（合成橡膠與橡膠製品）、specialty（特用化學與接著劑）、converting（塑膠加工與包裝）、equipment（成型機械與石化工程）
- segments 至少：refinery-cracker、intermediate｜polyolefin、pvc、styrenic｜synthetic-rubber、rubber-product｜adhesive-resin、plasticizer-pigment｜film-leather、bottle-packaging｜molding-machine、process-equipment、epc
- machine 零件：hopper-dryer 料斗與乾燥機、screw 往復式螺桿與止逆環、barrel 料管與加熱圈、nozzle 噴嘴與熱澆道、mold 定模與動模、cooling-channel 模具冷卻水路、toggle-clamp 曲肘鎖模、tie-bar 拉桿與模板、ejector 頂出機構、drive-unit 射出與螺桿驅動
- campus 零件：oil-terminal 原油碼頭與儲槽、distillation 分餾塔（可剖，看塔板與氣液流動）、cracker 裂解爐、polymer-reactor 聚合反應器、pelletizing 造粒與粒料倉、sphere-piperack 球形槽與管廊、flare-cooling 燃燒塔與冷卻水塔、molding-shop 成型工廠
- 動態：合模 → 射出 → 保壓與計量 → 冷卻 → 開模 → 頂出，一個循環連續播放；`reduced` 時停在剖開的保壓狀態。
- 實驗：鎖模力 F＝p·A·n；冷卻時間 t＝h²／(π²α)·ln[(4／π)·(Tm−Tw)／(Te−Tw)]；每小時產量＝3600／(t＋t0)·n。輸入投影面積、穴數、壁厚、熔膠溫度、模溫；重點是「壁厚變 2 倍，冷卻時間變 4 倍」。手算值：A 150 cm²、n 2、p 35 MPa → 1,050 kN；h 2 mm、Tm 230、Tw 40、Te 100 °C、α 0.09 mm²/s → 6.3 秒。Tw ≥ Te 或 Tm ≤ Te 時公式失效，滑桿範圍要避開。
- 先補：冷卻時間完整式的教科書來源（MIT 2.810 講義只有推導）；富強鑫（6603）的年報（官網擋自動讀取，工商時報 2025-01-17 稱其為塑膠射出成型機廠）。
- 已在其他館：台塑（量子）、勝一（半導體）、中鼎（重電）。和益（1709）的 seed 角色抄錯，官網產品是烷基苯、壬酚等。
- 界線：製程只到教科書原理，不寫反應條件、催化劑配方或危險物質操作；公安、污染、停產只引官方或公司公告，中性陳述。中石化小港廠己內醯胺產線 2026-11 公告停產，產能類數字都要標年度。

## steel 鋼鐵（主機＝電弧爐；園區＝煉鋼廠；實驗＝熔化一爐廢鋼要多少電）
- layers：raw-material（原料、爐用耗材與副產資源）、steelmaking（煉鋼與條鋼）、flat（板材軋延與鍍面）、stainless-special（不鏽鋼與特殊鋼）、processing（裁剪加工與鋼管）、wire-fastener（線材與扣件）、structure（鋼結構與應用）
- segments 至少：ore-coal、electrode-refractory、byproduct｜integrated-mill、eaf-bar｜rolling、coated-sheet｜stainless、alloy-steel｜service-center、pipe｜wire-rod、fastener｜steel-structure、mill-equipment
- machine 零件：shell 爐殼與耐火內襯、water-panel 水冷爐壁、roof 可旋開爐蓋、electrodes 石墨電極、mast 電極臂與升降柱、furnace-transformer 爐用變壓器與二次導體、oxygen-lance 氧槍與碳粉噴槍、taphole 偏心底出鋼口、tilt-platform 傾動搖架與油壓缸、fume-elbow 集塵彎管
- campus 零件：scrap-yard 廢鋼場與料籃、blast-furnace 高爐與轉爐對照、eaf-bay 電弧爐廠房、ladle-furnace 盛鋼桶精煉、continuous-caster 連續鑄造機、hot-rolling 熱軋線、cold-coating 冷軋與鍍面、finishing-dock 裁剪與成品碼頭
- 動態：爐蓋旋開、料籃投料、電極下降、熔池上升、爐體傾出鋼。熔鋼、電弧、火花先單獨做小樣給主控看，質感過關才做整台；這是本館最大的製作風險。
- 實驗：Q＝m·[cs·(Tm−T0)＋Lf＋cl·(T−Tm)]；E＝Q／(3600·η)；通電時間＝E／P。輸入每爐噸數、廢鋼預熱溫度、出鋼溫度、能量效率、供電功率。手算值：100 t、25 °C → 1,620 °C、η 0.65、70 MW、cs 0.70、cl 0.82 kJ/(kg·K)、Lf 247 kJ/kg、Tm 1,530 °C → 理論 382 kWh/t、實際 587 kWh/t、50 分鐘。
- 先補：鐵的比熱、潛熱、熔點來源（NIST 或教科書）；畫面要寫明「沒有算吹氧等化學熱，所以比實際電爐高」。電力排碳用經濟部公告值並標年度。
- 已在其他館：中鋼、世紀鋼（重電）、華新（光通訊、重電）、榮剛（軍工）。雄順（2073）是冷打線材加工，要放 wire-fastener。
- 界線：公司卡容易雷同，role 要寫出差別（爐種、產品形狀、用途），寫不出差別的不收。

## quake-building 耐震建築（主機＝耐震高樓結構剖面；園區＝耐震工地與實驗園區；實驗＝共振與隔震）
- layers：cement（水泥、混凝土與預鑄）、rebar-steel（耐震鋼材與高強度扣件）、steel-frame（鋼構製造）、seismic-device（隔震與制震元件）、construction（營造與基礎工程）、facade-mep（帷幕、電梯與機電）、monitoring（監測、研究與規範）
- segments 至少：cement-concrete、precast｜rebar、bolt｜steel-fabrication、deck-beam｜isolator、damper、brace｜contractor、foundation｜facade、elevator、building-power｜sensor-monitoring、research-regulation
- machine 零件：tmd 調諧質量阻尼器、tmd-support 懸吊鋼索與緩衝裝置、viscous-damper 黏滯阻尼器、brb 挫屈束制斜撐、moment-joint 梁柱接頭、deck-slab 鋼承板樓版、isolator 鉛心橡膠隔震墊、foundation 基樁與筏式基礎、diaphragm-wall 連續壁、curtain-wall 帷幕牆
- campus 零件：shake-table 地震模擬振動台、crane-erection 塔式起重機與鋼構吊裝、excavation 連續壁開挖與基樁、isolation-install 隔震層安裝、precast-plant 預鑄工廠、concrete-pour 預拌混凝土澆置、facade-mep-site 帷幕與機電安裝、monitoring-center 地震監測中心
- 動態：地面左右搖，隔震、阻尼、阻尼球可分別開關，直接比較樓層位移；位移要放大並標出倍率。`reduced` 時改成靜態的位移對照。
- 實驗：T＝2π√(m／k)；r＝T／Tg；加速度放大＝√(1＋(2ζr)²)／√((1−r²)²＋(2ζr)²)；相對位移倍率＝r²／√((1−r²)²＋(2ζr)²)；加隔震時 1／k總＝1／k＋1／k隔震，隔震層分到的位移比例＝k／(k＋k隔震)。手算值：5,000 t、2×10⁸ N/m、ζ 0.05、Tg 1.0 s → T 0.99 s、放大 10.03；加 k隔震 8×10⁶、ζ 0.15 → T 5.07 s、放大 0.074、相對位移 1.04（隔震層約 1.00）。重點是「晃動變小，代價是隔震層要能大幅移動」。
- **元件供應（評比後補查，2026-12-27）**：國震中心 2021 年簡報列出挫屈束制斜撐技轉夥伴，含中鋼構（2013）、長榮鋼（2211）、春源（2010）；未上市的劦承精密官網列有鉛心橡膠支承、調諧質量阻尼器、黏滯阻尼器。來源在 `seed.json` 的 `added`。隔震墊與阻尼器仍沒找到台股製造商，seismic-device 以未上市與海外公司為主，據實寫，不湊數。
- 先補：同福橡膠、台灣皮拉等未上市廠的官網；技轉名單是 2021 年資料，要確認現在是否仍在生產。
- 已在其他館：台泥（無人機）、世紀鋼與士電（重電）、東元（重電、人形機器人、無人機）。
- 界線：頁面與實驗旁都要寫「教學示意，不可作為設計或安全評估依據」；不評個別建案安全、不列建設公司、不談房市；921 等傷亡數字只用官方統計，語氣平實。阻尼球為通用外形，不仿特定大樓。

## 鋼鐵與耐震建築的共用公司
10 家同時出現在兩館，同一位研究者負責分角色，兩館寫不同的事：

| 公司 | 鋼鐵館寫 | 耐震建築館寫 |
|---|---|---|
| 東和鋼鐵 2006、豐興 2015、海光 2038、威致 2028 | 電爐煉鋼、鋼筋與型鋼 | 耐震鋼筋與鋼材的規格與用途 |
| 春雨 2012 | 線材與扣件製造 | 高強度螺栓 |
| 春源 2010 | 鋼板裁剪中心 | 鋼構與制震斜撐 |
| 新光鋼 2031 | 裁剪加工 | 鋼板與構件供應 |
| 中鋼構 2013、長榮鋼 2211、世紀鋼 9958 | 鋼結構用鋼的下游（各一句） | 主場：鋼構製造、梁柱、制震斜撐 |

## 分工
研究 Workflow：每館 1 位研究「產業層與公司」、1 位研究「零件原理與學習」（6 位）→ 3 位沒參與的查證者（每館 1 位），共 9 個代理。3D 每館 1 位。模型照當時的全域規則（到 2027-01-02 12:59 為 Sonnet／high）。
