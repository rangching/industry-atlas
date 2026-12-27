# 第 2 批：AI 伺服器、光通訊、重電電網（規格已定，2026-12-27）

代號先凍結，研究者、建模者共用；要改就三處一起改。格式與來源規則見 `SPEC.md`。
layers／segments 是「至少要有」，研究者可在每層補 segment（每層 2–6 個），層的 id 不可改。

## ai-server（主機＝液冷 AI 機櫃；園區＝資料中心；實驗＝機櫃功率→冷卻流量）
- layers：chip（AI 晶片與設計服務）、memory-storage（記憶體與儲存）、board（電路板、載板與連接）、power（電源與備援）、cooling（散熱與液冷）、system（伺服器組裝與機構）、cloud（雲端與資料中心營運）
- segments 至少：accelerator、asic-design、bmc｜hbm、ssd-controller｜pcb、ccl、connector｜psu、bbu｜cold-plate、cdu、fan｜odm、chassis、rail｜csp、colocation
- machine 零件：compute-tray 運算托盤、accelerator 加速器與 HBM、cold-plate 冷板、manifold 分歧管與快接頭、switch-tray 交換托盤、cable-spine 銅纜背板、power-shelf 電源櫃層、busbar 匯流排、rack-frame 機櫃與滑軌
- campus 零件：data-hall 機房、cdu-row 冷卻分配單元、cooling-plant 冰水主機與冷卻塔、ups-room 不斷電與電池、genset 發電機、switchyard 受電設施、network-room 網路機房、ops-center 監控中心
- 實驗：Q＝ṁ·cp·ΔT；輸入機櫃功率、液冷比例、進出水溫差；輸出流量（L/min）、氣冷剩餘熱所需風量、管內流速。

## optical（主機＝可插拔光模組與 CPO 對照；園區＝光模組廠；實驗＝鏈路損耗預算）
- layers：material（磊晶與基板）、chip（光晶片與電晶片）、component（光學元件與光纖）、module（光模組與封裝）、test（測試與設備）、system（交換器與系統）、demand（電信與雲端）
- segments 至少：epi、substrate｜laser、photodiode、silicon-photonics、driver-dsp｜lens-isolator、fiber-connector、fiber-cable｜transceiver、cpo｜optical-test、alignment｜switch、telecom-equipment｜operator、cloud
- machine 零件：housing 外殼與拉環、laser 雷射、modulator 調變器／矽光晶片、lens-coupling 透鏡與耦合、fiber-port 光纖接口、dsp 訊號處理晶片、photodetector 光偵測器與放大器、gold-finger 金手指與電路板、cpo-engine 共同封裝光引擎（旁邊的對照模型）
- campus 零件：epi-room 磊晶區、chip-fab 光晶片製程區、die-bond 貼晶區、wire-bond 打線區、alignment-line 主動對準耦合線、burn-in 老化測試區、optical-test 光電測試區、shipping 包裝出貨
- 實驗：發射功率 dBm − 光纖損耗×長度 − 接頭／熔接損耗 ＝ 接收功率；與接收靈敏度比較餘裕。波長 850／1310／1550 nm 的損耗係數要有來源。

## grid-power（主機＝電力變壓器剖面；園區＝變電所到資料中心；實驗＝電壓與線損）
- layers：material（矽鋼、銅與絕緣）、transformer（變壓器）、switchgear（開關與保護）、cable（電線電纜）、control（電力電子與監控）、generation（發電與儲能）、utility（電網營運與用戶）
- segments 至少：silicon-steel、copper-wire、insulation｜power-transformer、distribution-transformer｜gis、breaker、relay｜power-cable、cable-accessory｜inverter、scada-meter｜renewable、storage、turbine｜grid-operator、epc
- machine 零件：core 鐵心、windings 繞組、insulation 絕緣紙板與絕緣油、tank 油箱、bushings 套管、radiators 散熱片與風扇、conservator 儲油櫃與呼吸器、tap-changer 分接頭切換器、protection 保護與監測
- campus 零件：transmission-line 輸電鐵塔、gis-hall 氣體絕緣開關、main-transformer 主變壓器、breaker-yard 斷路器與隔離開關、control-room 控制室、battery-storage 儲能系統、distribution 配電線路、data-center 資料中心用戶端
- 實驗：三相 P＝√3·V·I·pf；R＝ρL/A；P_loss＝3I²R；輸入電壓等級、送電量、距離、導線截面。
- 發電與儲能只寫公開資訊；設施位置不標實際座標。

## 分工
1. 研究 Workflow（6 位研究者＋3 位查證者＝9 個代理，Sonnet／high）：每館「產業層與公司」與「零件原理與學習」並行，再由沒參與的查證者逐條打開來源、合併成 `src/data/pavilions/<slug>.json`。查證者只寫自己館的檔案，不碰 `companies.json`、`index.json`、registry。改寫自半導體的研究腳本，提示詞沿用。
2. 建 3D：每館一位（Sonnet／high），只寫 `src/three/pavilions/<slug>/`（Machine、Campus、Lab、公式檔與測試）；共用 kit 不改，要新元件先放自己資料夾，由主控決定是否移入 kit。
3. 主控：兩個 registry、`companies.json`／`index.json`（`build_index`）、看圖驗收、檢查、部署。Sonnet 做出的模型不到半導體館水準時，主控自己改到位。

## 3D 驗收標準（對照半導體館）
- 真實比例與真實材質；大片面有門縫、把手、散熱孔或銘牌；法蘭有螺栓；不懸空、不穿插。
- 剖面用 `Cut` 包封閉實體，附件一起包；開、合、拆解三種狀態都要看。
- 每個零件的 `view`／`dist` 逐一近看；`label` 不互相重疊；`SceneDef` 給 `ground`、`aspect`。
- 主機加細；園區維持半導體館 `Campus.tsx` 的程度。不使用公司商標與產品名當裝飾。
- 截圖用 `scripts/near.mjs`；深淺色、390 px 都要看；FPS ≥ 50。
