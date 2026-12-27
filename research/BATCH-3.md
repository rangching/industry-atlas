# 第 3 批：人形機器人、低軌衛星、無人機（規格已定，2026-12-27）

格式見 `SPEC.md`，分工與 3D 驗收標準同 `BATCH-2.md`，並行規則見 `PARALLEL.md`。
層的 id 不可改；segments 是「至少要有」，每層 2–6 個。

## humanoid-robot（主機＝全身關節與減速機；園區＝組裝測試場；實驗＝減速比→扭力與轉速）
- layers：compute（運算與控制）、sensing（感測）、actuation（致動與傳動）、power-structure（電池、結構與材料）、integration（整機與系統整合）、automation（製造設備與自動化）、application（應用與場域）
- segments 至少：ai-computer、motor-driver｜vision、force-imu、encoder｜reducer、motor、screw-bearing｜battery、structure、cable-connector｜humanoid-oem、robot-arm、oem-assembly｜machine-tool、factory-automation｜manufacturing-use、logistics-use
- machine 零件：head-sensors 頭部感測、compute-core 運算核心、shoulder-joint 肩關節、strain-wave 諧波減速機（剖面）、linear-actuator 線性致動器與滾柱螺桿、dexterous-hand 靈巧手、battery-pack 電池組、hip-knee 髖膝關節、foot-sensor 足底力感測
- campus 零件：joint-line 關節模組線、motor-winding 馬達繞線區、gear-machining 齒輪加工區、final-assembly 總裝線、calibration 校正區、walk-test 步行測試場、endurance-rig 耐久測試台、teleop-room 動作示範與資料收集
- 實驗：τout＝τm·N·η、ωout＝ωm／N；輸入馬達扭力、轉速、減速比、效率、手臂長與負重；輸出關節扭力、關節轉速、負重所需扭力 m·g·L 與餘裕。

## leo-satellite（主機＝通訊衛星；園區＝衛星製造、發射、地面站；實驗＝軌道高度→延遲與覆蓋）
- layers：material-component（材料與元件）、payload（通訊酬載）、bus（衛星本體）、launch（發射）、ground（地面設備）、operator（營運與服務）
- segments 至少：rf-chip、pcb、solar-cell｜phased-array、laser-link、transponder｜power-system、attitude-propulsion、structure｜launch-vehicle、launch-service｜user-terminal、gateway、antenna-rf｜constellation、telecom-service
- machine 零件：solar-array 太陽能板、phased-array 相位陣列天線、gateway-antenna 饋線天線、laser-terminal 雷射鏈路、star-tracker 星象儀、reaction-wheel 反作用輪、propulsion 電力推進、avionics 電腦與電源、structure 本體與散熱
- campus 零件：clean-assembly 潔淨組裝廠、vibration-test 振動測試、thermal-vacuum 熱真空測試、antenna-range 天線測試、launch-pad 發射台、gateway-station 地面閘道站、control-center 控制中心、user-site 使用者端
- 實驗：開普勒週期 T＝2π√(a³/μ)、單向最短延遲 h／c、最低仰角下的覆蓋半徑與斜距；和 GEO 35,786 km 對照。

## drone（主機＝多旋翼偵察機；園區＝製造與試飛場；實驗＝重量與電池→滯空時間）
- layers：chip-control（晶片與飛控）、sensor-payload（感測與酬載）、propulsion（動力）、airframe（機體與材料）、communication（通訊與導航）、system（整機與系統整合）、application（應用與服務）
- segments 至少：flight-controller、soc｜camera-gimbal、thermal-lidar｜motor-esc、battery、propeller｜composite、precision-part｜datalink、gnss-antenna｜uav-oem、uav-integration｜agri-inspection、public-service
- machine 零件：airframe 機體與機臂、motor 無刷馬達（剖面）、propeller 螺旋槳、esc 電子變速器、battery 電池、flight-controller 飛控、gimbal 雲台相機、datalink 圖傳與天線、gnss 導航模組
- campus 零件：composite-shop 複材成型區、smt-line 電路板產線、motor-shop 馬達區、drone-assembly 組裝線、emc-chamber 電磁相容測試、wind-tunnel 抗風測試、flight-range 試飛場、ground-control 地面控制站
- 實驗：懸停誘導功率 P＝(mg)^1.5／√(2ρA)／FM；滯空時間＝可用電池能量／總功率；輸入總重、槳徑、槳數、電池容量。
- 只談民用、巡檢、救災與公開的一般偵察用途；不寫武器掛載、反制或規避偵測的做法。
