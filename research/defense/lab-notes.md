
# 軍工國防館實驗：雷達方程式（查證日 2026-12-27）

只用通用示範值，不對應任何型號。

## 公式

    R_max = [ Pt · G² · λ² · σ ／ ((4π)³ · Pmin) ]^(1/4)

- Pt：發射功率（W）。G：天線增益（線性倍數，非 dB；收發共用天線，Gt = Gr = G）。
- λ：波長（m），λ = c／f。σ：目標雷達截面積（m²）。Pmin：接收機可偵測的最小訊號功率（W）。
- 推導：接收功率 Pr = Pt·G²·λ²·σ ／ ((4π)³·R⁴)，令 Pr = Pmin 解出 R。
- 這是理想化版本，未含系統損耗、大氣衰減、雜訊統計與地形遮蔽。

## 四次方根的意義

電波去程依 1/R² 擴散，回程再依 1/R² 擴散，合計 1/R⁴。其他條件固定時，功率變 16 倍，距離只變 2 倍；功率加倍，距離只多約 19%（2^0.25 ≈ 1.19）。

## 常見頻段（IEEE 雷達頻段，波長由 λ = c／f 換算）

| 頻段 | 頻率 | 波長約 | 美國氣象用途頻率／代表波長（NSSL） |
|---|---|---|---|
| S | 2–4 GHz | 15–7.5 cm | 2.7–2.9 GHz／11 cm |
| C | 4–8 GHz | 7.5–3.75 cm | 5.6–5.65 GHz／5.45 cm |
| X | 8–12 GHz | 3.75–2.5 cm | 9.3–9.5 GHz／3.2 cm |

雨衰是選頻段的考量之一：NSSL 報告指出，美國氣象局採用 10 cm 波長的主因是短波長在雨中衰減大。

## 建議示範值（通用，自行選定，非來源數字）

Pt = 1 kW、G = 1000（30 dB）、λ = 3 cm、σ = 1 m²、Pmin = 1×10⁻¹³ W → R ≈ 8.2 km；Pt 改為 16 kW → R ≈ 16.4 km。

## 來源

- MIT Lincoln Laboratory，Introduction to Radar Systems, Lecture 2: Radar Equation（功率密度推導、含 G²λ²σ 與 (4π)³R⁴ 的式子）：https://www.ll.mit.edu/media/6946
- 同課程 Lecture 1（IEEE 雷達頻段表）：https://www.ll.mit.edu/media/6941
- University of Cincinnati EE 課程頁 Radar Range Equation（由接收功率解出 R_max；式子為圖片）：https://homepages.uc.edu/~ferendam/Courses/EE_611/Radar/Radar.html
- NOAA NSSL，D. Zrnic，S, C, and X Bands for Weather Surveillance：https://www.nssl.noaa.gov/publications/par_reports/S-C-X%20Bands%20for%20Weather%20SurveillFINAL.docx
- NOAA National Weather Service，How Does the Radar Work?（脈衝往返時間測距）：https://www.weather.gov/bmx/radar_aboutnwsradar_howdoesitwork
