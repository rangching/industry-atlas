# 第 4 批：量子計算、軍工國防（規格已定，2026-12-27）

格式見 `SPEC.md`，分工與 3D 驗收標準同 `BATCH-2.md`，並行規則見 `PARALLEL.md`。
層的 id 不可改；segments 是「至少要有」，每層 2–6 個。

## quantum（主機＝稀釋冷凍機分層；園區＝量子運算中心；實驗＝相干時間與閘錯誤率）
- layers：material-chip（材料與量子晶片）、cryogenics（低溫與真空）、control（控制與讀取）、hardware（量子電腦整機）、software（軟體與雲端）、security（量子通訊與後量子密碼）、ecosystem（研究與應用）
- segments 至少：superconducting-chip、photonic-ion、foundry-support｜dilution-fridge、cryo-component｜control-electronics、microwave-cable、laser-optics｜gate-based、annealing｜quantum-software、quantum-cloud｜qkd、pqc｜research-institute、industry-user
- machine 零件：vacuum-can 真空外罩與隔熱屏、pulse-tube 脈衝管冷凍機、stage-50k-4k 50 K 與 4 K 冷盤、still-plate 蒸餾室、heat-exchanger 熱交換器與冷盤、mixing-chamber 混合室、wiring 同軸線與衰減器、amplifier 低溫放大器與循環器、qpu 量子晶片封裝與磁屏蔽
- campus 零件：fridge-hall 冷凍機房、control-racks 控制電子機櫃、gas-handling 氦氣處理系統、chip-lab 量子晶片製作室、ion-lab 離子阱與光學室、hpc-room 古典超級電腦、software-lab 演算法與軟體室、qkd-link 量子通訊實驗室
- 實驗：單閘退相干錯誤近似與閘時間／相干時間的關係、深度 d 的電路成功率近似 (1−p)^(n·d)；輸入 T1、T2、閘時間、閘錯誤率、量子位元數與深度。寫清楚是近似，並附公式來源。
- 台股直接做量子的公司少：找得到官方來源的才收，不足「台股至少一半、45 家」時據實減少，並在 `verify.md` 寫明，不湊數、不把一般業務說成量子業務。

## defense（主機＝教練機與渦扇引擎示意；園區＝航太製造、造船、維修廠；實驗＝雷達方程式）
- layers：material-part（材料與零組件）、engine（航空引擎）、aerostructure（機體結構與航太製造）、electronics（航電、通訊與雷達）、vehicle-ship（船艦與車輛）、mro（維修與後勤）、prime（系統整合與政府機構）
- segments 至少：special-alloy、fastener、precision-machining｜engine-part、engine-maker｜airframe-part、aircraft-maker｜avionics、radar-comm、optical-system｜shipbuilding、ground-vehicle｜aircraft-mro、logistics-support｜system-integrator、government-program
- machine 零件：cockpit 座艙與航電、radome 機鼻雷達示意、wing 機翼與控制面、fuselage 機身結構、intake 進氣道、fan-compressor 風扇與壓縮機、combustor-turbine 燃燒室與渦輪、nozzle 噴嘴、landing-gear 起落架
- campus 零件：machining-hall 精密加工廠、composite-shop 複材廠、final-assembly 飛機總裝、engine-test 引擎測試間、shipyard 船塢、mro-hangar 維修棚廠、radar-site 雷達測試場、training-center 模擬訓練中心
- 實驗：雷達方程式的教科書版本 R＝[Pt·G²·λ²·σ／((4π)³·Pmin)]^(1/4)；重點是「功率變 16 倍，距離只變 2 倍」。輸入為通用示範值，不對應任何現役型號。
- 安全界線：只用公開資料與概念外觀；不畫武器與彈藥，不寫可用於製造、操作、改裝武器或規避偵測的細節，不寫未公開性能，不標實際軍事設施座標。飛機為通用外形，不仿特定機型細節。
