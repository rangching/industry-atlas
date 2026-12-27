
# 量子館實驗：公式來源與寫法（查核日 2026-12-27，不寫進 parts）

## 1. 單一量子位元閒置時間 t 的平均閘錯誤（平均閘不忠實度）

公式：`ε = (3 − 2e^(−t/T2) − e^(−t/T1)) / 6 = 1/2 − e^(−t/T2)/3 − e^(−t/T1)/6`

- 來源：Wei, Pritchett, Zajac, McKay, Merkel（IBM Quantum），Characterizing non-Markovian Off-Resonant Errors in Quantum Gates，Phys. Rev. Applied 21, 024018 (2024)，附錄 A 式 (A2)
  https://arxiv.org/pdf/2302.10881
- 關鍵敘述：只考慮振幅阻尼（T1）與去相位（T2）時，單量子位元閘的「相干極限」錯誤為上式，t 為閘長度。原文並指出這是零階估計，通常低估實際錯誤。

小 t 近似：`ε ≈ t/(3·T2) + t/(6·T1)`（上式一階展開，本站自行推導）。
等價寫法：`ε ≈ t·(Γ1 + Γφ)/3`，其中 Γ1 = 1/T1、Γφ = 1/Tφ、1/T2 = 1/(2·T1) + 1/Tφ。

- 來源：Abad, Fernández-Pendás, Kockum, Johansson，Universal fidelity reduction of quantum operations from weak dissipation，Phys. Rev. Lett. 129, 150504，式 (12)
  https://arxiv.org/pdf/2110.15883
- 關鍵敘述：N 量子位元時 F̄ = 1 − d/(2(d+1))·τ·Σ(Γ1k + Γφk)，d = 2^N；一階近似下與所做的閘無關。N = 1 時係數為 1/3。

頁面建議寫法：「只計退相干的近似下限（IBM 研究團隊論文，Phys. Rev. Applied 2024）；實際閘錯誤還包含控制誤差、洩漏與串擾。」

## 2. T2 ≤ 2·T1

- 來源：Krantz 等，A Quantum Engineer's Guide to Superconducting Qubits，Applied Physics Reviews 6, 021318 (2019)
  https://arxiv.org/pdf/1904.06560
- 關鍵敘述：Γ2 = 1/T2 = Γ1/2 + Γφ；橫向弛豫含有能量弛豫的成分，所以 T2 不會超過 2·T1，沒有純去相位時才等於 2·T1。
- 實驗輸入應擋下 T2 > 2·T1。

## 3. 電路成功率 (1−p)^(n·d)

- 來源：Arute 等（Google），Quantum supremacy using a programmable superconducting processor 的補充資料，digital error model，式 (77)
  https://arxiv.org/pdf/1910.11333
- 關鍵敘述：假設各閘錯誤在時間與空間上不相關，整體保真度近似為 F = Π(1−e_g)（單量子閘）× Π(1−e_g)（雙量子閘）× Π(1−e_q)（態製備與量測），e_g 為 Pauli 錯誤率。
- `(1−p)^(n·d)` 是本站的簡化版：假設每層每個量子位元各算一次、錯誤率相同，不含量測錯誤。論文沒有直接寫這個式子，頁面要註明「由獨立錯誤模型簡化」。

## 4. 寫實驗時要注意

- 第 1 節的 ε 是「平均錯誤」，Arute 式 (77) 用「Pauli 錯誤」。同一份補充資料的表格給出 0.1% Pauli 錯誤對應單量子位元約 0.067% 平均錯誤，即 e_Pauli = 1.5 × ε（雙量子位元為 1.25 倍）。直接把平均錯誤當 p 代入，會略為高估成功率。頁面二擇一：換算，或註明「簡化示意，未區分兩種錯誤率」。
- 可作自我檢查：T2 = 2·T1 時 ε ≈ t/(3·T1)，與 Arute 補充資料的 e_a = t_g/(3T1)、e_P = t_g/(2T1) 一致。
- 參考量級（單一晶片規格，不代表整個領域）：Google Willow Chip 1，T1 平均 68 µs、單閘平均錯誤 0.035%、雙閘 0.33%（2024-12 規格表）
  https://quantumai.google/static/site-assets/downloads/willow-spec-sheet.pdf
