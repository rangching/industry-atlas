# 第 7 批：食品飲料、電動車（規格，2026-12-27）

使用者 2026-12-27 從 10 個候選中選定，評比見 `NEXT-PAVILIONS.md`。格式見 `SPEC.md`，分工與 3D 驗收標準同 `BATCH-2.md`，並行與三機分工見 `PARALLEL.md`。
層的 id 不可改；segments 是「至少要有」，每層 2–6 個。零件代號先凍結，要改就規格、資料、3D 三處一起改。
起始公司名單與來源在 `research/<slug>/seed.json`：`check` 不是 `confirmed` 的都要重查，B 級要補官網或年報，補不到就寫得保守或不收。

建議埠 5314／5315，獨立 worktree 與分支。順序：食品飲料 → 電動車（電動車最費工，放最後）。

## food-beverage 食品飲料（主機＝無菌飲料充填線；園區＝飲料廠；實驗＝殺菌溫度與時間）
主線是「一瓶不加防腐劑的茶為什麼放得住」。主機把一條線縮成一座可環繞的展示台：瓶子由左到右走完吹瓶、殺菌、充填、旋蓋。
- layers：agri-oil（農畜原料與油脂）、ingredient（配料與半成品）、food-maker（食品加工）、beverage（飲料製造）、packaging（包裝容器與代工充填）、machinery（吹瓶、充填與食品機械）、cold-chain-retail（冷鏈與零售通路）
- segments 至少：feed-meat、oil-flour｜sweetener-additive、baking-concentrate｜staple-sauce、snack-frozen｜tea-drink、dairy-juice｜bottle-cap、can-carton、contract-filling｜blow-fill、food-machine｜cold-storage、convenience-retail
- machine 零件：preform-feed 瓶胚供料、heating-oven 紅外線加熱爐、blow-mold 拉伸桿與吹瓶模、bottle-sterilizer 過氧化氫殺菌站、sterile-rinser 無菌水沖洗輪、uht-exchanger 超高溫瞬時殺菌熱交換器、holding-tube 保溫管與冷卻段、filling-carousel 充填閥轉盤、capper 瓶蓋殺菌與旋蓋、aseptic-isolator 無菌艙與高效濾網
- campus 零件：raw-warehouse 原料倉與茶葉庫、extraction-room 萃取與調配、uht-room 殺菌區、blowing-room 瓶胚與吹瓶、aseptic-fill 無菌充填室、packing-line 貼標裝箱棧板、qc-lab 品管微生物實驗室、distribution-dock 倉儲與配送碼頭
- 動態：星輪、瓶子、充填轉盤要同一個相位，瓶子不可跳格或穿模；茶液溫度用顏色表示。重複的瓶子用 instanced。
- 實驗：D(T)＝D121×10^((121.1−T)／z)；對數減菌＝t／D(T)；殘菌 log10N＝log10N0−t／D(T)；F0＝t×10^((T−121.1)／10)。輸入殺菌溫度、保溫時間、初始菌數、D121、z。手算值：D121 0.2 分、z 10 °C、N0 1,000、135 °C、4 秒 → 減 8.18 個對數、殘菌 6.6×10⁻⁶、F0 1.64 分；130 °C 只減 2.59 個對數。畫面註明 F0 固定用 z＝10 °C，和可調的 z 分開標示。
- 先補：風味受熱指標（z＝33 °C）的來源，找不到就不做這個輸出；統一（1216）的飲料業務要換產品或年報來源；宏全的產線數官網前後不一，只寫範圍。
- 已在其他館：無。與生技館的區隔：生技講細胞培養與無菌操作，本館講熱殺菌與高速充填。旭源（8421）是標籤膜，要放 packaging。
- 界線：不寫保健功效、不推薦品牌、不評食安。實驗只講加熱殺菌的教科書原理，旁邊寫「教學用，不可當成食品加工或家庭保存的依據」。不用任何品牌的瓶身或標籤外觀。若涉及 2026 年大豆油事件的公司，只寫實際業務，不提事件。

## electric-vehicle 電動車（主機＝滑板底盤與電驅總成；園區＝整車工廠；實驗＝車速與續航）
主線是能量流：電池 → 逆變器 → 馬達 → 減速差速器 → 輪胎，煞車時反向回收。
- layers：battery（電池材料與電池包）、power-semi（功率半導體）、motor-drive（馬達與傳動）、charging-connect（電控、充電與高壓連接）、auto-electronics（車用電子與感測）、body-chassis（車身、底盤與熱管理）、vehicle-service（整車、代工與充電服務）
- segments 至少：cathode-anode、cell-pack｜sic-device、power-module｜traction-motor、gear-driveline｜onboard-charger、charger、connector-harness｜adas-sensor、lighting-control｜body-part、wheel-tire、thermal｜vehicle-oem、contract-maker、charging-network
- machine 零件：battery-pack 電池包與電池管理、stator 扁線定子、rotor 永磁轉子與角度感測、reduction-gear 單速減速齒輪、differential 差速器與半軸、inverter 碳化矽逆變器、obc-dcdc 車載充電器與直流轉換、thermal-loop 熱管理迴路（冷板、水泵、熱泵）、suspension 懸吊與副車架、brake-wheel 煞車與輪胎
- campus 零件：stamping 沖壓、body-welding 車身焊裝、paint-shop 塗裝、pack-assembly 電池包組裝、edrive-assembly 電驅組裝、marriage-line 底盤合車、end-of-line 下線檢測、charging-track 充電場與試車道
- 動態：轉子、齒輪、差速器、車輪依真實減速比連動；能量粒子沿匯流排流動，回收時反向。車身只做通用外殼且可掀起；曲面做不好會像玩具，寧可簡潔，把細節放在底盤與電驅。
- 實驗：F＝Crr·m·g＋½·ρ·Cd·A·v²；電池功率 P＝F·v／η＋P附屬；每百公里耗電＝P／v×100；續航＝可用電量／每公里耗電。輸入車速、車重、風阻係數、可用電量、空調耗電。手算值：1,800 kg、Crr 0.010、Cd 0.25、A 2.3 m²、ρ 1.2、100 km/h、η 0.85、附屬 1 kW、70 kWh → 滾阻 176.6 N、風阻 266.2 N、每百公里 15.5 kWh、續航 452 km。註明是等速平路的簡化，不含加減速、溫度與坡度。
- **收錄標準（評比時的爭議，已定）**：一般車用零件廠可以收，但 role 只能寫官網寫的產品，不可寫成電動車業務；官網明寫電動車用途的才寫電動車。seed 中 `checkNote` 標「非電動車專屬」的 10 家照此處理，預估台股 43–45 家。客戶與供貨關係只收官方有寫的，不用媒體傳聞。
- 先補：新普（6121）車用電池的官網來源；順達（3211）只寫輕型電動車；和大（1536）、同致（3552）官網評比時連不上，要重試。
- 已在其他館（13 家，role 不可重複同一句）：鴻海、台達電、貿聯-KY、東元、康舒、順達、新普、信邦、富田-創、和大、宇隆、漢磊、華城。
- 區隔：晶片製程連到半導體館、減速機原理連到人形機器人館、充電樁以後的電網連到重電館，本館都不重講。
- 界線：不比較車廠好壞、不寫銷量預測；電池起火只寫官方安全資訊，不寫拆解或改裝高壓電池的做法。車款為通用外形，不用品牌特徵。

## 分工
研究 Workflow：每館 1 位研究「產業層與公司」、1 位研究「零件原理與學習」（4 位），電動車再加 1 位專查 B 級公司的官網 → 2 位沒參與的查證者（每館 1 位），共 7 個代理。3D 每館 1 位。模型照當時的全域規則（到 2027-01-02 12:59 為 Sonnet／high）。
