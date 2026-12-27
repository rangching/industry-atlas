# 下一批產業館評比：10 選 5（2026-12-27）

狀態：**使用者 2026-12-27 選定推薦的 5 個**：石化塑膠、鋼鐵、耐震建築、食品飲料、電動車。規格見 `research/BATCH-6.md`（前三館）與 `research/BATCH-7.md`（後兩館），還沒開工。評比時 10 館中有 6 館仍在製作，現在 10 館都已上線。

## 結論

| 編號 | 館名（slug） | 總分 | 推薦與順序 | 一句理由 | 難度 |
|---:|---|---:|---|---|---|
| 1 | **石化塑膠**（`petrochemical`） | 81.2 | ★ 第 1 個做 | 在所有測試中都第一；台股 45 家，射出機的動作清楚 | 中 |
| 2 | **耐震建築**（`quake-building`） | 78.2 | ★ 第 3 個做 | 大眾興趣最高（9.2），共振公式直觀，建模相對容易 | 中 |
| 3 | **食品飲料**（`food-beverage`） | 76.2 | ★ 第 4 個做 | 和既有 10 館零重複，「不加防腐劑的茶為何放得住」很親切 | 中 |
| 4 | **鋼鐵**（`steel`） | 75.9 | ★ 第 2 個做 | 官方資料扎實，園區場景豐富，能和耐震建築互連 | 中 |
| 5 | 自行車與運動器材（`sports-gear`） | 73.7 | 候補 | 騎車經驗人人有，但主題容易散成四塊 | 中 |
| 6 | **電動車**（`electric-vehicle`） | 73.2 | ★ 第 5 個做 | 大眾興趣與實驗都是前段；車用零件也算時會升到第 2 名 | 高 |
| 7 | 工具機（`machine-tool`） | 71.9 |  | 主機看頭全場最佳之一，但最難做、大眾較陌生 | 高 |
| 8 | 顯示面板（`display`） | 69.0 |  | 公司最多，但主機拆開像一疊紙，看頭最弱 | 中 |
| 9 | 機能紡織（`functional-textile`） | 67.8 |  | 題材全新、零重複，但實驗公式最弱 | 中 |
| 10 | 貨櫃航運（`container-shipping`） | 67.2 |  | 港區場景漂亮，但台股只有 15–21 家，達不到規格 | 中 |

**推薦 5 個，分兩批做：**
- 第 6 批：石化塑膠 → 鋼鐵 → 耐震建築。三館都是材料與工程，公司研究可共用；鋼鐵和耐震建築有 10 家重複，相鄰製作才能分清角色，且耐震建築需要先花時間找阻尼器廠的資料。
- 第 7 批：食品飲料 → 電動車。電動車要連到半導體、重電、人形機器人三館，等那些館都上線再做最順；它也是推薦名單中最難的。

**第 5 個名額是取捨，不是分數決定的。** 依嚴格算法，自行車與運動器材（73.7）比電動車（73.2）高 0.5 分，屬於平手。選電動車的理由：
1. 查證者對電動車特別嚴，「非電動車專屬」的車用電子、車燈都剔除。其他館只要角色符合產業層就算。用同一把尺，電動車有 43–45 家，總分變成 77–79，排第 2。
2. 自行車與運動器材只有約 16 家和主機相關，三位評審都擔心主題太散。
想要和既有館重複少一點，或偏好親切的題目，可以把電動車換成自行車與運動器材。

## 一、評分標準（研究開始前先定，commit `eb7fce7`）

評的是**教育與製作價值，不是投資價值**。每項 0–10 分，乘上權重後合計，滿分 100。

| 代號 | 項目 | 權重 | 為什麼是這個比重 |
|---|---|---:|---|
| S | 台灣供應鏈完整度 | 20 | 每館要 45–70 家公司、台股至少一半，湊不齊就無法達到現有館的規格，所以最重 |
| M | 主機的 3D 拆解看頭 | 18 | 訪客第一眼看到的就是主機；決定「拆開看懂」這個核心賣點成不成立 |
| E | 教學價值與大眾興趣 | 15 | 網站是教育用途；一般人認不認得、學完能不能解釋生活中的事 |
| C | 園區場景豐富度 | 10 | 走進去的內容，但各館的園區細緻度固定，差異比主機小 |
| L | 互動實驗的公式 | 10 | 要有教科書公式、2–5 個可調輸入、看得懂的結果 |
| P | 公開資料充足度 | 10 | 每筆定位都要有官方來源；決定研究會不會卡住 |
| D | 區隔與跨館連結 | 10 | 不重複既有 10 館，又能互相連到 |
| B | 製作可行性（越好做分數越高） | 7 | 都做得出來，只影響工時，所以最輕 |

給分基準：
- **S 用算的**：找得到官方來源的台股家數 ≥45＝10、40–44＝9、35–39＝8、30–34＝7、25–29＝6、20–24＝5、15–19＝4、10–14＝3、<10＝1；任何一層台股不到 2 家，扣 1 分（最多扣 2 分）。現有四館台股為 35–49 家。
- **其他各項**：9–10＝和半導體館的 EUV 微影機同級或更好；7–8＝清楚勝任，沒有明顯弱點；5–6＝做得出來但有一個明顯弱點；3–4＝有兩個以上弱點，或要靠取巧；0–2＝不適合。
- 分數相差 2 分以內視為「接近」，不當成有意義的差別。

## 二、做法

1. 兩位代理分別從「台灣供應鏈」和「一般觀眾與課堂」提案，各 18 個，合併後 20 個不同題目；主控再補「個人電腦」與「運動器材（併入自行車）」。
2. 依粗估分數篩選。第 10 名附近分數很接近，所以先查 12 個，依查證後的分數留下 10 個。
3. 四位研究者逐一查資料；兩位沒參與的查證者重開來源、重算公式；最後連同一位只看資料的評審，共三份獨立評分取平均。總共用了 9 個代理。
4. 查證結果：抽查公司 240 筆，221 筆相符、7 筆寫錯、11 筆來源不足、1 筆連不上；事實 90 條，87 條相符、3 條已更正。下文都已套用更正。
5. 所有代號與簡稱都用程式和 `research/tw_listed.json` 比對過，沒有不符。

**證據等級**：A＝打開過公司官網或年報，內容支持角色；B＝櫃買中心[產業價值鏈資訊平台](https://ic.tpex.org.tw/)的官方分段（2026-12-27 下載）。B 級只能證明公司屬於那一段，正式建館時要逐家補官網或年報。家數是「目前找得到官方來源」的估計，不是上限。

## 三、分數

| 編號 | 館名 | 總分 | S 供應鏈 | M 主機 | E 教學興趣 | C 園區 | L 實驗 | P 資料 | D 區隔 | B 可行性 | 台股家數（A 級） | 與 10 館重複 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 石化塑膠 | 81.2 | 10 | 7.7 | 6.8 | 8.7 | 7.7 | 7.8 | 8.3 | 6.7 | 45（22） | 3 |
| 2 | 耐震建築 | 78.2 | 8 | 7.5 | 9.2 | 7.5 | 8.8 | 5.7 | 7.3 | 8.0 | 36（18） | 4 |
| 3 | 食品飲料 | 76.2 | 9 | 6.8 | 8.3 | 6.3 | 7.3 | 6.8 | 8.7 | 6.0 | 42（18） | 0 |
| 4 | 鋼鐵 | 75.9 | 9 | 7.2 | 6.5 | 8.5 | 7.2 | 7.3 | 7.0 | 7.5 | 43（17） | 4 |
| 5 | 自行車與運動器材 | 73.7 | 7 | 7.8 | 8.0 | 6.0 | 8.8 | 7.2 | 7.7 | 5.7 | 32（27） | 5 |
| 6 | 電動車 | 73.2 | 7 | 8.2 | 8.8 | 7.7 | 9.0 | 6.0 | 5.0 | 5.2 | 35（23） | 13 |
| 7 | 工具機 | 71.9 | 9 | 8.7 | 5.7 | 5.7 | 7.0 | 7.8 | 6.2 | 4.5 | 40（20） | 15 |
| 8 | 顯示面板 | 69.0 | 10 | 4.5 | 7.0 | 5.0 | 7.3 | 7.0 | 5.5 | 8.0 | 50（20） | 6 |
| 9 | 機能紡織 | 67.8 | 7 | 7.5 | 6.8 | 6.7 | 5.0 | 5.8 | 8.7 | 5.5 | 32（16） | 0 |
| 10 | 貨櫃航運 | 67.2 | 4 | 6.3 | 7.2 | 8.7 | 8.0 | 6.3 | 8.5 | 8.0 | 15（10） | 2 |
| 落選 | 個人電腦 | 65.4 | 10 | 6.2 | 7.3 | 4.5 | 5.5 | 6.5 | 2.5 | 6.2 | 48（16） | 28 |
| 落選 | 離岸風電 | 63.7 | 2 | 8.7 | 8.2 | 8.7 | 8.5 | 5.5 | 4.5 | 6.7 | 11（11） | 9 |

S 由程式依家數計算，其餘七項是三份獨立評分的平均。重複家數用 10 館目前的資料檔比對，評比當時其中 6 館還在製作；上線後重算，選定的 5 館是石化塑膠 3、鋼鐵 4、耐震建築 4、食品飲料 0、電動車 13。評審打 D 分時只比對了已上線的 4 館，製作中的 6 館憑主題判斷。

## 四、權重變動測試

把 8 個權重各自隨機放大或縮小（0.5–1.5 倍），重算 20,000 次：

| 館名 | 基準名次 | 90% 情況的名次 | 進前五的比例 | 改用寬鬆家數時進前五 |
|---|---:|---|---:|---:|
| 石化塑膠 | 1 | 1–1 | 100% | 100% |
| 耐震建築 | 2 | 2–3 | 100% | 100% |
| 食品飲料 | 3 | 3–5 | 99% | 98% |
| 鋼鐵 | 4 | 2–6 | 95% | 90% |
| 自行車與運動器材 | 5 | 4–7 | 57% | 12% |
| 電動車 | 6 | 4–8 | 34% | 100% |
| 工具機 | 7 | 5–8 | 13% | 0% |
| 顯示面板 | 8 | 6–11 | 2% | 0% |
| 機能紡織 | 9 | 8–11 | 0% | 0% |
| 貨櫃航運 | 10 | 7–11 | 0% | 0% |

- **很穩**：石化塑膠在每一種測試都是第 1；耐震建築在 90% 的情況都是第 2 或第 3。前四名（石化塑膠、耐震建築、食品飲料、鋼鐵）在 8 項權重各自減半或加半、8 項等權時都不變。
- **很接近**：食品飲料與鋼鐵差 0.3；自行車與運動器材、電動車、工具機在 1.8 分內；顯示面板、機能紡織、貨櫃航運也在 1.8 分內。這些名次不要當真。
- **受評審影響**：拿掉任一位評審，前五名的名單不變，只有順序會動。
- **受算法影響**：電動車。車用電子與車燈算不算，會讓它在第 2 名和第 6 名之間變動。

## 五、10 個選項

### 1. 石化塑膠（`petrochemical`）★ 推薦　81.2 分

跟著一顆塑膠粒走，從原油高塔看到射出機吐出手機殼。

- **主機**：往復螺桿式塑膠射出成型機（剖料管與模具）。零件：料斗與乾燥機、往復式螺桿、料管與加熱圈、噴嘴與止逆環、定模與動模、模具冷卻水路、鎖模曲肘機構、拉桿與模板、頂出機構、射出與螺桿驅動單元。
- **園區**：石化園區與成型工廠。原油碼頭與儲槽、分餾塔、輕油裂解爐、聚合反應器、造粒與粒料倉、球形儲槽與管廊、燃燒塔與冷卻水塔、射出與吹瓶工廠。
- **實驗**：做一個塑膠盒，鎖模力要多大、要冷卻多久、一小時做幾個？
  - 公式：鎖模力 F = p·A·n；冷卻時間 t = h²/(π²α)·ln[(4/π)·(Tm−Tw)/(Te−Tw)]；每小時產量 = 3600/(t+t0)·n（[來源](https://web.mit.edu/course/2/2.810/www/files/lectures/lec8-injection-molding-2019.pdf)）
  - 輸入：單穴投影面積 A、穴數 n、壁厚 h、熔膠溫度 Tm、模具溫度 Tw；輸出：所需鎖模力（公噸力）、冷卻時間、週期時間、每小時產量。
  - 注意：冷卻時間完整式要再補一個教科書來源，MIT 講義只有推導。
- **台股可用家數（估計）**：45，其中 A 級 22 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 煉油、裂解與中間原料：[台塑化 6505](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)（A）、[台化 1326](https://www.fcfc.com.tw/)（A）、[中石化 1314](https://www.cpdc.com.tw/)（A）、[東聯 1710](https://www.oucc.com.tw/)（A）
  - 塑膠、樹脂與纖維原料：[台塑 1301](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)（A）、[台聚 1304](https://www.usife.com.tw/)（A）、[亞聚 1308](https://www.apc.com.tw/)（A）、[華夏 1305](https://www.cgpc.com.tw/)（A）
  - 合成橡膠與橡膠製品：[台橡 2103](https://www.tsrc.com.tw/)（A）、[南帝 2108](https://www.nantex.com.tw/)（A）、[申豐 6582](https://ic.tpex.org.tw/introduce.php?ic=N000)（B）、[國際中橡 2104](https://ic.tpex.org.tw/introduce.php?ic=N000)（B）
  - 特用化學、接著劑與塗料：[長興 1717](https://www.eternal-group.com/Home)（A）、[南寶 4766](https://www.nanpao.com/)（A）、[聯成 1313](https://www.upc.com.tw/en/home/Index)（A）、[三福化 4755](https://www.sfchem.com.tw/zh-hant/)（A）
  - 塑膠加工製品與包裝：[南亞 1303](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)（A）、[宏全 9939](https://www.honchuan.com/tw)（A）、[大洋 1321](https://www.opc.com.tw/)（A）、[三芳 1307](https://ic.tpex.org.tw/introduce.php?ic=N000)（B）
  - 成型機械與石化工程設備：[銓寶 4575](https://www.chumpower.com/en/index.html)（A）、[上品 4770](https://www.alliedsupreme.com/tw/)（A）、[中鼎 9933](https://www.ctci.com/e-newsletter/CH/465/discover-reliable/)（A）、[富強鑫 6603](https://www.ctee.com.tw/news/20250117700246-439901)（B）
- **區隔與連結**：講分離、聚合、成型，和生技館的細胞培養反應器不同；與既有館只重複 3 家。
- **最大風險**：主機是成型廠的射出機，園區是煉化廠，尺度差很大，要靠「一顆塑膠粒的旅程」串起來。做射出機的台股只有富強鑫，官網擋自動讀取，目前以工商時報佐證，建置前要補年報。部分產線正在關停，內容會過期。
- **沒查清**：台灣乙烯總產能與近年實際產量；PVC 產能的台灣與海外比例。
- **數字與來源**（查證日 2026-12-27）：
  - 台塑石化麥寮煉油廠的煉油能力：每日 54 萬桶（約每年 2,500 萬噸原油；2025 年版企業簡介）（[台塑企業](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)）
  - 麥寮三座輕油裂解廠的乙烯年產能：293.5 萬噸（2025 年版企業簡介）（[台塑企業](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)）
  - 台灣中油的乙烯年產能：107 萬噸，另丙烯 119.4 萬噸（2025 年版業務簡介）（[台灣中油](https://ws.cpc.com.tw/cpcannual/2025/files/basic-html/page19.html)）
  - 台塑企業的 PVC 粉年產能：323 萬噸（2025 年版簡介稱為世界最大生產廠商之一，未拆分台灣與海外廠）（[台塑企業](https://www.fpg.com.tw/uploads/images/media-center/ebook-top/2025/2025%20intro_CH_0714.pdf)）
  - 中石化停止台灣的己內醯胺產線：2026-11-12 董事會通過小港廠停止 CPL 產線並除役（[中石化](https://www.cpdc.com.tw/)）
  - 聯成的苯酐與塑化劑地位（公司說法）：公司自稱全球最大苯酐與塑化劑製造及經銷商（網站未註明年度）（[聯成化科](https://www.upc.com.tw/en/home/Index)）〔估計或公司說法〕
  - 台灣廠商的 PET 吹瓶機出貨（公司說法）：銓寶稱 1981 年起累計售出逾 3,000 台至 103 國（網站未註明年度）（[銓寶工業](https://www.chumpower.com/en/index.html)）〔估計或公司說法〕
  - 射出成型週期由冷卻時間主導；鎖模力為壓力乘投影面積：F = P × A（講義示例得 420 噸）（[MIT 2.810](https://web.mit.edu/course/2/2.810/www/files/lectures/lec8-injection-molding-2019.pdf)）

### 2. 耐震建築（`quake-building`）★ 推薦　78.2 分

大樓怎麼在地震裡搖而不倒？剖開高樓看阻尼球與隔震墊。

- **主機**：耐震高樓結構剖面模型（隔震層、制震斜撐、調諧質量阻尼器可分別開關）。零件：調諧質量阻尼球、懸吊鋼索與支承架、樓層黏滯阻尼器、挫屈束制斜撐、鋼柱與梁柱接頭、鋼承板樓版、鉛心橡膠隔震墊、基樁與筏式基礎、連續壁、帷幕牆。
- **園區**：耐震工地與實驗園區。地震模擬振動台實驗室、塔式起重機與鋼構吊裝、連續壁開挖與基樁、隔震層安裝、預鑄構件工廠、預拌混凝土澆置、帷幕牆與機電安裝、地震監測中心。
- **實驗**：同一場地震，加隔震墊能讓樓板的晃動小多少？
  - 公式：T = 2π·√(m/k)；r = T/Tg；絕對加速度放大 Tr = √(1+(2ζr)²) ÷ √((1−r²)²+(2ζr)²)；加隔震時 1/k_total = 1/k + 1/k_iso（[來源](https://people.duke.edu/~hpgavin/StructuralDynamics/SimpleOscillators.pdf)）
  - 輸入：建築質量 m、結構側向勁度 k、阻尼比 ζ、地震主週期 Tg、隔震層勁度 k_iso；輸出：自然週期 T、週期比 r、加速度放大倍率、相對位移倍率、放大曲線上的目前位置。
  - 注意：例題的 1.04 倍是屋頂相對地面的總位移，隔震層本身約 1.00 倍；單質點簡化，不可當設計依據。
- **台股可用家數（估計）**：36，其中 A 級 18 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 水泥、混凝土與砂漿：[亞泥 1102](https://www.acc.com.tw/)（A）、[台泥 1101](https://ic.tpex.org.tw/introduce.php?ic=1000)（B）、[國產 2504](https://ic.tpex.org.tw/introduce.php?ic=1000)（B）、[環泥 1104](https://ic.tpex.org.tw/introduce.php?ic=1000)（B）
  - 耐震鋼材與高強度扣件：[東和鋼鐵 2006](https://www.tunghosteel.com/)（A）、[海光 2038](https://www.haikwang.com.tw/h/about?key=986075855303&cont=196190)（A）、[春雨 2012](https://www.chunyu.com.tw/)（A）、[豐興 2015](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 鋼構製造與結構元件：[中鋼構 2013](https://www.cssc.com.tw/company/index.htm)（A）、[世紀鋼 9958](https://www.century.com.tw/)（A）、[春源 2010](https://www.cysco.com.tw/businessdepartmentintroduction-07)（A）、[長榮鋼 2211](https://www.evergreennet.com/)（A）
  - 營造與基礎工程：[潤弘 2597](https://www.rtc.com.tw/)（A）、[根基 2546](https://www.kedge.com.tw/)（A）、[達欣工 2535](https://www.dacin.com.tw/)（A）、[中工 2515](https://www.bes.com.tw/)（A）
  - 帷幕玻璃與磁磚：[冠軍 1806](https://www.champion.com.tw/)（A）、[台玻 1802](https://ic.tpex.org.tw/introduce.php?ic=S000)（B）
  - 電梯、機電與地震監測：[三聯 5493](https://www.sanlien.com/)（A）、[崇友 4506](https://www.gfc.com.tw/)（A）、[士電 1503](https://www.seec.com.tw/)（A）、[東元 1504](https://ic.tpex.org.tw/introduce.php?ic=S000)（B）
- **區隔與連結**：結構動力學是全新主題；電梯與配電只點到為止。與鋼鐵館共用 10 家公司，兩館相鄰製作、分講「煉鋼」與「耐震構件」。
- **最大風險**：最有看頭的阻尼器、隔震墊、制震斜撐，沒有找到台股製造商；只能用海外與未上市公司補，圖譜其餘多是水泥、鋼材與營造。帷幕層台股只有 2 家。建設公司與房市內容一律排除。
- **選定後補查（2026-12-27）**：[國震中心 2021 年簡報](https://www.ncree.org/download/BraceOnDemand/data/Documents/2021BRBConference/20210408_BRB_meeting%20for%20acknowledgement.pdf)列出制震斜撐的技轉夥伴，含中鋼構 2013、長榮鋼 2211、春源 2010；未上市的[劦承精密](http://www.welllink.com.tw/)官網列有隔震支承與阻尼器。隔震墊與阻尼器仍沒找到台股製造商。
- **沒查清**：台灣隔震、制震建築累計棟數；上市櫃是否真的沒有阻尼器或隔震墊製造商（只搜尋過，不能證明沒有）。
- **數字與來源**（查證日 2026-12-27）：
  - 1999 年 921 集集地震的房屋與人命損失：死亡 2,415 人，房屋全倒 51,711 戶、半倒 53,768 戶（1999 年）（[內政部消防署](https://www.nfa.gov.tw/pro/index.php?code=list&flag=detail&ids=113&article_id=4993)）
  - 台灣建築耐震設計規範的最近修正：《建築物耐震設計規範及解說》最近一次部分修正為 2024-03-01（[內政部](https://glrs.moi.gov.tw/LawContentSource.aspx?id=GL000180)）
  - 台北 101 的調諧質量阻尼器：擺錘重 660 公噸，位於 87 至 92 樓之間（2004 年完工）（[Guinness World Records](https://www.guinnessworldrecords.com/world-records/774616-largest-tuned-mass-damper)）
  - 國震中心台南實驗室長衝程振動台的尺寸與載重：檯面 8 m×8 m、最大試體 250 公噸、六自由度（現行網頁）（[國家地震工程研究中心](https://www.ncree.niar.org.tw/about/laboratory/page/102)）
  - 同一振動台可重現近斷層地震的行程：水平衝程 ±1,000 mm、速度 ±2.0 m/s（現行網頁）（[國家地震工程研究中心](https://www.ncree.niar.org.tw/about/laboratory/page/102)）
  - 台灣首座混凝土預鑄工廠（公司說法）：潤弘稱 1995 年於桃園楊梅建成台灣首座混凝土預鑄廠（[潤弘精密工程](https://www.rtc.com.tw/)）〔估計或公司說法〕
  - 春源營建事業部的鋼構年產量（公司說法）：龍潭、高雄兩廠合計可達 12 萬噸（現行網頁）（[春源鋼鐵](https://www.cysco.com.tw/businessdepartmentintroduction-07)）〔估計或公司說法〕

### 3. 食品飲料（`food-beverage`）★ 推薦　76.2 分

一瓶不加防腐劑的茶為什麼放得住？走進無菌充填線找答案。

- **主機**：寶特瓶無菌充填線（吹瓶、殺菌、超高溫瞬時殺菌、充填旋蓋）。零件：瓶胚供料器、紅外線加熱爐、拉伸桿與吹瓶模具、瓶身過氧化氫殺菌站、無菌水沖洗輪、超高溫瞬時殺菌熱交換器、保溫管與冷卻段、旋轉充填閥轉盤、瓶蓋殺菌與旋蓋機、無菌艙與高效濾網。
- **園區**：飲料廠園區。原料倉與茶葉庫、萃取與調配間、超高溫殺菌區、瓶胚與吹瓶區、無菌充填室、貼標、裝箱與棧板線、品管微生物實驗室、倉儲與超商配送碼頭。
- **實驗**：殺菌溫度調高幾度，時間可以縮短多少？風味受的熱又差多少？
  - 公式：D(T)＝D121×10^((121.1−T)÷z)；殘菌 log₁₀N＝log₁₀N0−t÷D(T)；F0＝t×10^((T−121.1)÷10)；風味受熱指標 C＝t×10^((T−121.1)÷33)（[來源](https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/inspection-guides/sterilizing-symbols-d-z-f)）
  - 輸入：殺菌溫度 T、保溫時間 t、初始菌數 N0、目標菌 D121 值、z 值；輸出：D(T)、對數減菌值、每瓶期望殘菌數、F0、風味受熱指標。
  - 注意：F0 固定用 z＝10°C，和可調的 z 值要分開標示；風味指標（z＝33°C）還缺來源。
- **台股可用家數（估計）**：42，其中 A 級 18 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 農畜原料與油脂：[大成 1210](https://www.dachan.com/)（A）、[卜蜂 1215](https://www.cptwn.com.tw/)（A）、[大統益 1232](https://www.ttet.com.tw/)（A）、[富味鄉 1260](https://www.flavor.com.tw/)（A）
  - 食品配料與半成品：[德麥 1264](https://www.tehmag.com.tw/)（A）、[鮮活果汁-KY 1256](https://www.sunjuice.com/)（A）、[南僑 1702](https://www.namchow.com.tw/)（A）、[臺鹽 1737](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）
  - 食品加工製造：[佳格 1227](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）、[裕國 8905](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）、[聯華食 1231](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）、[中華食 4205](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）
  - 飲料製造與充填：[黑松 1234](https://www.heysong.com.tw/)（A）、[愛之味 1217](https://www.agv.com.tw/%e7%84%a1%e8%8f%8c%e5%86%b7%e5%85%85%e5%a1%ab/)（A）、[泰山 1218](https://www.taisun.com.tw/)（A）、[味全 1201](https://ic.tpex.org.tw/introduce.php?ic=M000)（B）
  - 包裝容器與代工充填：[宏全 9939](https://www.honchuan.com/en/beverage-oem/capability)（A）、[統一實 9907](https://www.tonyi.com.tw/)（A）、[遠東新 1402](https://ic.tpex.org.tw/introduce.php?ic=N000)（B）、[福貞-KY 8411](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 吹瓶、充填與加工機械：[銓寶 4575](https://www.chumpower.com/en/index.html)（A）、[新麥 1580](https://www.sinmag.com.tw/)（A）
  - 冷鏈與零售通路：[統一超 2912](https://www.7-11.com.tw/company/esg/images/report/2025_CH3_CH.pdf)（A）、[全家 5903](https://www.family.com.tw/Marketing/zh)（A）
- **區隔與連結**：生技館講細胞培養與無菌操作，本館講熱殺菌與高速充填；公司與既有 10 館零重複。
- **最大風險**：充填設備以海外廠為主，台股機械層真正做飲料線的只有銓寶。研究者查到 2026 年大豆油食安事件涉及部分名單公司（這一點沒有另行查證），頁面要寫明不評食安、不為任何品牌背書。
- **沒查清**：食品製造業整體最新產值；宏全台中新廠是否已投產。
- **數字與來源**（查證日 2026-12-27）：
  - 經濟部統計處：113 年（2024）台灣非酒精飲料業產值達 610 億元，首次突破 600 億元：610 億元（2024），年增 3.9%（[經濟部統計處](https://www.moea.gov.tw/Mns/dos/bulletin/Bulletin.aspx?kind=9&html=1&menu_id=18808&bull_id=16643)）
  - 茶類飲料是台灣非酒精飲料的主力，113 年（2024）產值 216 億元、占 35.5%：216 億元、35.5%（2024）（[經濟部統計處](https://www.moea.gov.tw/Mns/dos/bulletin/Bulletin.aspx?kind=9&html=1&menu_id=18808&bull_id=16643)）
  - 宏全在台灣的無菌充填線（公司說法）：官網稱有 4 條以上，多為每分鐘 600 瓶（500 ml）；同頁設備表另列 5 線、800 瓶，自相矛盾，引用時只寫範圍（[宏全國際](https://www.honchuan.com/en/beverage-oem/capability)）
  - 宏全印尼廠的無菌充填系統採霧化過氧化氫殺菌，可連續生產最長 120 小時：連續 120 小時（查閱年度 2026）（[宏全國際](https://www.honchuan.com/en/beverage-oem/capability)）
  - D 值是在指定溫度下讓微生物減少 90% 所需的時間，z 值是讓 D 值改變一個對數週期所需的溫差；罐頭殺菌的 F 值慣例以 250°F、z＝18°F 為基準（[美國 FDA](https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/inspection-guides/sterilizing-symbols-d-z-f)）
  - 宏全投資興建台中自貿港區無菌飲料廠，2025 年 6 月上樑時預計 2026 年第 2 季商業運轉：19.2 億元（2025 公告）（[宏全國際](https://www.honchuan.com/tw/news/media-report/mm-20250619)）
  - 統一超商 2025 年永續報告書記載共有 7,248 家門市：7,248 家（2025）（[統一超商](https://www.7-11.com.tw/company/esg/images/report/2025_CH3_CH.pdf)）

### 4. 鋼鐵（`steel`）★ 推薦　75.9 分

走進電爐煉鋼廠，看三支石墨電極怎麼把廢鐵熔成一爐新鋼。

- **主機**：電弧爐（偏心底出鋼式，可剖開爐體）。零件：爐殼與耐火內襯、水冷爐壁、可旋開水冷爐蓋、三支石墨電極、電極臂與升降柱、爐用變壓器與二次導體、氧槍與碳粉噴槍、偏心底出鋼口、傾動搖架與油壓缸、集塵彎管。
- **園區**：煉鋼廠。廢鋼場與料籃、高爐與轉爐對照區、電弧爐廠房、盛鋼桶精煉站、連續鑄造機、熱軋線、冷軋與鍍鋅烤漆線、裁剪中心與成品碼頭。
- **實驗**：把一爐冷廢鋼熔化並升到出鋼溫度，要多少電、通電多久？
  - 公式：Q = m·[cs·(Tm − T0) + Lf + cl·(T − Tm)]；E = Q ÷ (3600·η)；t = m·(E/m) ÷ P × 60（Q 單位 kJ、E 單位 kWh、P 單位 kW）（[來源](https://openstax.org/books/college-physics-2e/pages/14-3-phase-change-and-latent-heat)）
  - 輸入：每爐噸數 m、廢鋼預熱溫度 T0、出鋼溫度 T、能量效率 η、有效供電功率 P；輸出：每噸理論熱量、每噸實際用電、每爐通電時間、每噸用電排碳（0.467 kg/kWh）。
  - 注意：鐵的比熱、潛熱、熔點還要補來源；沒算化學熱，所以用電量高於實際電爐，畫面要註明。
- **台股可用家數（估計）**：43，其中 A 級 17 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 原料、爐用耗材與副產資源：[中聯資源 9930](https://www.chc.com.tw/)（A）、[鋼聯 6581](https://www.tsutw.com.tw/)（A）、[中碳 1723](https://www.cscc.com.tw/)（A）
  - 煉鋼與條鋼：[海光 2038](https://www.haikwang.com.tw/h/about?key=986075855303&cont=196190)（A）、[中鋼 2002](https://www.csc.com.tw/csc/pd/prs03.htm)（A）、[東和鋼鐵 2006](https://www.tunghosteel.com/)（A）、[豐興 2015](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 板材軋延與鍍面：[中鴻 2014](https://www.chsteel.com.tw/)（A）、[燁輝 2023](https://www.yiehphui.com.tw/)（A）、[盛餘 2029](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）、[統一實 9907](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 不鏽鋼與特殊鋼：[燁聯 9957](https://www.yusco.com.tw/yu_web_m/GoToYU.aspx?Page=AboutUs)（A）、[華新 1605](https://www.walsin.com/)（A）、[榮剛 5009](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）、[唐榮公司 2035](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 裁剪加工與鋼管：[新光鋼 2031](https://www.hkssteel.com.tw/)（A）、[美亞 2020](https://www.mayer.com.tw/)（A）、[春源 2010](https://www.cysco.com.tw/businessdepartmentintroduction-01)（A）、[彰源 2030](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 線材製品與扣件：[春雨 2012](https://www.chunyu.com.tw/)（A）、[三星 5007](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）、[世豐 2065](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）、[恒耀國際 8349](https://ic.tpex.org.tw/introduce.php?ic=Q000)（B）
  - 鋼結構與應用：[世紀鋼 9958](https://www.century.com.tw/)（A）、[長榮鋼 2211](https://www.evergreennet.com/)（A）、[中鋼構 2013](https://www.cssc.com.tw/company/index.htm)（A）
- **區隔與連結**：重電館的矽鋼片只連結不重講；軍工館的船板與特殊鋼可互連。與耐震建築共用 10 家公司。
- **最大風險**：公司集中在條鋼、不鏽鋼、扣件，公司卡容易雷同；鐵礦、煉焦煤、石墨電極、耐火材沒有台股。熔融金屬的質感要另外下工夫，做不好會像塑膠。
- **沒查清**：台灣電弧爐與高爐的現役座數沒有官方統計；豐興、燁興官網連不上。
- **數字與來源**（查證日 2026-12-27）：
  - 台灣 2025 年粗鋼產量：1,720 萬噸（2025 年）（[World Steel Association](https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2026.pdf)）
  - 台灣粗鋼的製程比例：2025 年轉爐 60.3%、電爐 39.7%；全球電爐占比 30.3%（[World Steel Association](https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2026.pdf)）
  - 中鋼集團在全球鋼廠的產量排名：2025 年粗鋼 1,157 萬噸，排第 34（[World Steel Association](https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2026.pdf)）
  - 電爐煉鋼的理論最低能量與實際用量：1600°C 出鋼的理論最低約 1.3 GJ/噸，實際約 2.1–2.4 GJ/噸（2000 年研究）（[U.S. Department of Energy](https://www.energy.gov/sites/prod/files/2013/11/f4/theoretical_minimum_energies.pdf)）〔估計或公司說法〕
  - 電爐與高爐路線的能耗、碳排比較（公司說法）：東和鋼鐵稱電爐煉鋼能耗約為高爐的 1/4、碳排強度約 1/5（網站未註明年度）（[東和鋼鐵](https://www.tunghosteel.com/)）〔估計或公司說法〕
  - 台灣的不鏽鋼一貫作業廠：燁聯自述為國內唯一具煉鋼、熱軋、冷軋完整製程者，年煉鋼逾百萬噸（未註明年度）（[燁聯鋼鐵](https://www.yusco.com.tw/yu_web_m/GoToYU.aspx?Page=AboutUs)）〔估計或公司說法〕
  - 台灣電力排碳係數：2025 年度公用售電業 0.467 公斤 CO2e/度（[經濟部](https://www.moea.gov.tw/MNS/populace/news/News.aspx?kind=1&menu_id=40&news_id=122891)）
  - 高爐煉鐵的投料與產物：爐頂加入鐵礦石、焦炭與助熔劑，爐下鼓入高溫熱風，產出鐵水與爐渣（現行網頁）（[中鋼公司](https://www.csc.com.tw/csc/pd/prs03.htm)）

### 5. 自行車與運動器材（`sports-gear`）　73.7 分

拆開一台電輔車，看懂齒比、空氣阻力和碳纖維怎麼讓人騎得更遠。

- **主機**：電動輔助公路車（整車爆炸、剖開中置馬達與後花鼓）。零件：碳纖維車架、前叉與把手、大齒盤與曲柄、鏈條、飛輪與後變速器、碟煞卡鉗與碟盤、輪圈、輻條與花鼓棘輪、外胎與內胎、中置馬達與扭力感測器、鋰電池包。
- **園區**：自行車與運動器材製造園區。碳纖預浸布裁切與疊層室、熱壓成型區、鋁管焊接與熱處理、塗裝與貼標、輪組編圈校正、整車組裝線、疲勞與衝擊測試室、試車坡道。
- **實驗**：爬坡時要出多少力？電輔幫一半能騎多遠？
  - 公式：P = (m·g·sinθ + Crr·m·g·cosθ + ½·ρ·CdA·v²)·v ÷ (1−λ)；踏頻 = v ÷ (齒比×輪周長)×60；續航 = 電池 Wh × 馬達效率 ÷ 電輔功率 × v（[來源](https://arxiv.org/pdf/2005.04229)）
  - 輸入：人車總重 m、坡度、車速 v、齒盤與飛輪齒數、電輔分擔比例；輸出：踩踏總功率與人力需出的瓦數、踏頻、重力、滾阻、風阻占比、電輔可爬的距離。
  - 注意：續航只算馬達效率 0.75，屬示意。
- **台股可用家數（估計）**：32，其中 A 級 27 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 運動材料：[南寶 4766](https://www.nanpao.com/)（A）、[三芳 1307](https://www.sanfang.com/zh/)（A）、[東隆興 4401](https://ic.tpex.org.tw/introduce.php?ic=5800)（B）
  - 車架與整車：[巨大 9921](https://www.giantgroup-cycling.com/)（A）、[美利達 9914](https://www.merida-bikes.com/zh-tw/)（A）、[愛地雅 8933](https://www.idealbike.com.tw/index_tw.php)（A）、[拓凱 4536](http://www.topkey.com.tw/www/)（A）
  - 傳動、煞車、輪胎與零件：[桂盟 5306](http://www.kmc-international.com/)（A）、[利奇 1517](https://www.leechi.com.tw/)（A）、[正新 2105](https://www.cst.com.tw/)（A）、[建大 2106](https://www.kendatire.com/en-us/)（A）
  - 電輔動力與電控：[富田-創 4590](https://www.fukuta-motor.com.tw/en/index.html)（A）、[順達 3211](https://www.dynapack.com.tw/h/Index?key=iczce)（A）、[台達電 2308](https://ic.tpex.org.tw/introduce.php?ic=B000)（B）、[貿聯-KY 3665](https://ic.tpex.org.tw/introduce.php?ic=B000)（B）
  - 高爾夫球具與球拍：[復盛應用 6670](https://www.fusheng-precision.com/)（A）、[大田 8924](https://www.o-ta.com.tw/)（A）、[鉅明 8928](https://www.dynamic.com.tw/)（A）、[明安 8938](https://www.adgroup.com.tw/)（A）
  - 運動鞋製造：[寶成 9904](https://www.pouchen.com/index.php/tw/)（A）、[豐泰 9910](https://www.fengtay.com/)（A）、[鈺齊-KY 9802](https://www.fulgentsun.com/)（A）、[中傑-KY 6965](https://www.chungjye.com/)（A）
  - 健身器材：[喬山 1736](https://www.johnsonhealthtech.com/tw/zht)（A）、[岱宇 1598](https://dyaco.com/en)（A）、[力山 1515](https://www.rexon.net/)（A）、[祺驊 1593](https://chihua.com.tw/)（A）
- **區隔與連結**：電池與馬達和電動車有 5 家共用；人形機器人館的扭力感測可互連。
- **最大風險**：32 家裡只有約 16 家和自行車直接相關，球具、球鞋、健身器材和主機沒有零件連結，館容易散成四塊。代表性自行車零件廠多未上市。
- **沒查清**：自行車公會全年出口台數；來億、志強、百和官網擋自動讀取，未列入。
- **數字與來源**（查證日 2026-12-27）：
  - 台灣整車自行車出口值：2025 年約 7.43 億美元，年減約 27.77%（[經濟部](https://www.moea.gov.tw/Mns/populace/news/NewsActive.aspx?kind=4&menu_id=43&news_id=122112)）〔估計或公司說法〕
  - 台灣電動輔助自行車出口值：2025 年約 6.68 億美元，年減約 0.6%（[經濟部](https://www.moea.gov.tw/Mns/populace/news/NewsActive.aspx?kind=4&menu_id=43&news_id=122112)）〔估計或公司說法〕
  - 電動輔助自行車的法定定義：人力為主、電力為輔，最大行駛速率 25 km/h 以下、車重 40 kg 以下（道路交通管理處罰條例第 69 條）（[全國法規資料庫](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=K0040012&flno=69)）
  - 高爾夫桿頭體積上限：木桿桿頭不得超過 460 cm³，另有 10 cm³ 容差（現行器材規則）（[The R&A](https://www.randa.org/en/roe/the-rules-of-equipment/part-2-conformance-of-clubs)）
  - 騎行功率模型：踩踏功率用於克服重力、滾動阻力、空氣阻力與傳動系統損耗（動能變化另計）（[arXiv（Danek 等人，預印本）](https://arxiv.org/pdf/2005.04229)）
  - 台灣廠商在運動鞋代工的規模：豐泰官網稱員工總數約 14 萬人，為 Nike 最資深的製鞋夥伴（2026 年官網）（[豐泰企業](https://www.fengtay.com/)）〔估計或公司說法〕
  - 台灣廠商在高爾夫球具的地位：復盛應用自述為全球最大高爾夫球具製造商（2026 年官網）（[復盛應用科技](https://www.fusheng-precision.com/)）〔估計或公司說法〕

### 6. 電動車（`electric-vehicle`）★ 推薦　73.2 分

掀開車身和底盤，看電池裡的直流電怎麼一步步變成輪子上的推力。

- **主機**：可掀車身的滑板底盤＋剖開的三合一電驅總成。零件：鋰電池包與電池管理板、扁線繞組定子、永磁轉子與旋轉角感測器、單速減速齒輪組、差速器與傳動半軸、碳化矽逆變器與直流鏈電容、車載充電器與直流轉換器、熱管理迴路（冷板、水泵、熱泵）、懸吊與副車架、煞車與輪圈輪胎。
- **園區**：電動車整車工廠。沖壓車間、車身焊裝線、塗裝與烘烤、電池模組與電池包組裝、電驅總成無塵組裝、車身與底盤合車線、下線檢測（滾筒台與淋雨）、充電場與試車道。
- **實驗**：車速、車重和風阻怎麼影響每百公里耗電與續航？
  - 公式：F = Crr·m·g + ½·ρ·Cd·A·v²；電池功率 P = F·v/η + P附屬；每百公里耗電 = P/v×100；續航 = 電池可用容量 ÷ 每公里耗電（[來源](https://www.ocw.mit.edu/courses/2-61-internal-combustion-engines-spring-2017/cf3aaf55ae71710c9bfd3056515b9b67_MIT2_61S17_lec2.pdf)）
  - 輸入：車速 v、車重 m、風阻係數 Cd、電池可用容量 kWh、附屬耗電（空調）kW；輸出：滾動阻力與空氣阻力占比、電池輸出功率 kW、每百公里耗電 kWh、估計續航 km。
  - 注意：滾阻、風阻係數是可調的假設值。
- **台股可用家數（估計）**：35（剔除 10 家非電動車專屬的車用電子、車燈等）／43–45（一起算），其中 A 級 23 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 電池材料與電池包：[立凱-KY 5227](https://www.aleees.com/zh/)（A）、[中碳 1723](https://www.cscc.com.tw/)（A）、[康普 4739](https://www.coremaxcorp.com/zh-tw/)（A）、[美琪瑪 4721](https://www.mechema.com/)（A）
  - 功率半導體：[漢磊 3707](https://www.episil.com/zh-tw)（A）、[朋程 8255](https://www.actron.com.tw/)（A）、[強茂 2481](https://www.panjit.com.tw/en)（A）、[台半 5425](https://www.taiwansemi.com/en/automotive/)（A）
  - 馬達與傳動：[富田-創 4590](https://www.fukuta-motor.com.tw/en/index.html)（A）、[東元 1504](https://www.teco.com.tw/zh-tw/solution/ev/)（A）、[和大 1536](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）、[宇隆 2233](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
  - 電控、充電電源與高壓連接：[康舒 6282](https://www.acbel.com/)（A）、[胡連 6279](https://www.hulane.com.tw/)（A）、[台達電 2308](https://www.deltaww.com/en-US/company/our-businesses/mobility)（A）、[貿聯-KY 3665](https://www.bizlinktech.com/)（A）
  - 車用電子與感測：[車王電 1533](https://www.mobiletron.com/)（A）
  - 車身、底盤與熱管理零件：[艾姆勒 2241](https://www.amulaire.com/)（A）、[東陽 1319](https://www.tyg.com.tw/)（A）、[巧新 1563](https://www.superalloy.tw/)（A）、[耿鼎 1524](https://ic.tpex.org.tw/introduce.php?ic=3000)（B）
  - 整車、代工與充電服務：[中華 2204](https://www.china-motor.com.tw/)（A）、[華城 1519](https://www.fortune.com.tw/)（A）、[鴻華先進-創 2258](https://www.foxtronev.com/)（A）、[鴻海 2317](https://www.honhai.com/zh-tw/about/group-profile)（A）
- **區隔與連結**：晶片製程讓給半導體館、減速機原理讓給人形機器人館、電網讓給重電館，本館只講整車能量流與道路阻力。
- **最大風險**：許多車用零件商官網只寫「汽車零件」，不能寫成電動車業務；供貨關係常是傳聞，只能收官方有寫的。車身曲面、繞組、差速器都費工。和既有 10 館重複 13 家，是推薦名單中最多的。
- **沒查清**：新普、順達是否供應四輪車用電池；和大、同致官網連不上。
- **數字與來源**（查證日 2026-12-27）：
  - 全球電動車新車占比：2025 年全球每四輛新車約有一輛是電動車（含插電混合）（[Our World in Data](https://ourworldindata.org/electric-car-sales)）
  - 台灣公共充電樁與電動小客車數：2025 年（114 年）7 月底公共充電樁 12,334 槍，電動小客車登記 110,768 輛，車樁比 9.0:1（[交通部](https://www.motc.gov.tw/ch/app/data/view?module=news&id=14&serno=3df3fb48-8179-4028-944c-6f4f7e99e2e9)）
  - 電動車的能量利用效率：電動車約把電池與動能回收能量的 87–91% 用於推動車輛（[US EPA](https://www.epa.gov/greenvehicles/electric-vehicle-myths)）〔估計或公司說法〕
  - 行駛阻力的典型係數：滾動阻力係數約 0.015、風阻係數約 0.3（教材示例值，2017 年課程）（[MIT OpenCourseWare](https://www.ocw.mit.edu/courses/2-61-internal-combustion-engines-spring-2017/cf3aaf55ae71710c9bfd3056515b9b67_MIT2_61S17_lec2.pdf)）〔估計或公司說法〕
  - 車載充電器功率與效率：台達車載充電模組輸出 3.3–22 kW、效率高於 93%（2026 年官網）（[Delta Electronics](https://www.deltaww.com/en-GB/products/ev-power-electronics)）
  - 台灣廠商的車用碳化矽模組規格：朋程官網列有 SiC MOSFET 1200 V／400 A 驅動功率模組（2026 年）（[朋程科技](https://www.actron.com.tw/)）
  - 台灣的磷酸鋰鐵正極產能紀錄：立凱自述 LFP 正極材料累計量產銷售近 3 萬噸（2026 年官網）（[立凱電能](https://www.aleees.com/zh/)）〔估計或公司說法〕

### 7. 工具機（`machine-tool`）　71.9 分

走進做出所有機器的機器，看五軸加工機怎麼把一塊金屬切成葉輪。

- **主機**：五軸加工中心（剖開電主軸、進給軸與搖籃轉台）。零件：鑄鐵床身與立柱、線性滑軌與滑鞍、滾珠螺桿與伺服馬達、內藏式電主軸、搖籃式雙軸迴轉工作台、刀庫與自動換刀臂、刀把與銑刀、數值控制器與光學尺、切削液與排屑機、防護鈑金與觀察窗。
- **園區**：精密工具機廠。鑄件時效與素材倉、龍門五面加工區、導軌磨床區、滑軌刮研組裝、主軸無塵組裝室、整機裝配線、雷射校正與熱機量測室、試切與出貨區。
- **實驗**：刀具轉多快、切多深，主軸要出多少力？
  - 公式：Vc = π·D·n/1000；vf = fz·z·n；Q = ap·ae·vf/1000；Pc = ae·ap·vf·kc/(60×10⁶)；扭矩 T = Pc×30×10³/(π·n)（[來源](https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-milling-metric-enu.pdf)）
  - 輸入：刀具直徑 D、轉速 n、每刃進給 fz、切深 ap 與切寬 ae、工件材料（比切削力 kc）；輸出：切削速度 Vc、進給速度 vf、金屬移除率 Q、切削功率與扭矩、加工時間與是否超過主軸能力。
  - 注意：比切削力與效率是假設值。
- **台股可用家數（估計）**：40，其中 A 級 20 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 鑄件與基礎材料：[大詠城 4538](https://www.wsmc.com.tw/)（A）、[勤美 1532](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）、[嘉鋼 2067](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）、[振躍精密 6705](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
  - 傳動、定位與油氣壓元件：[上銀 2049](https://www.hiwin.tw/)（A）、[全球傳動 4540](https://www.tbimotion.com.tw/)（A）、[直得 1597](https://chieftek.com/)（A）、[台灣精銳 4583](https://www.apexdyna.com/)（A）
  - 主軸、刀具與磨料：[健椿 4561](https://www.kenturn.com.tw/)（A）、[中砂 1560](https://www.kinik.com.tw/zh-tw/)（A）
  - 數控、伺服與量測：[新代 7750](https://www.syntecclub.com/)（A）、[寶元數控 4587](https://www.lnc.com.tw/)（A）、[大銀微系統 4576](https://www.hiwinmikro.tw/)（A）、[東元 1504](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
  - 切削工具機整機：[程泰 1583](https://www.goodwaycnc.com/zh-tw/)（A）、[東台 4526](https://www.tongtaimachinetool.com/)（A）、[高鋒 4510](https://www.kafo.com.tw/tw)（A）、[百德 4563](https://www.quaser.com/)（A）
  - 磨削、成形與專用加工機：[建德工業 6606](https://www.kentind.com/)（A）、[大量 3167](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）、[協易機 4533](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）、[穎漢 4562](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
  - 自動化與系統整合：[羅昇 8374](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
- **區隔與連結**：傳動件與人形機器人館重複 12 家，本館主軸要放在切削力、剛性與熱變形。
- **最大風險**：一般人少見，要用手機外框、葉輪等成品當入口；五軸同步與切削成形最難做，做不像就失去賣點。主軸刀具層、自動化層台股各只有 2 家，40 家裡有 15 家和既有 10 館重複。
- **沒查清**：台灣在全球出口的最新排名；協易機官網擋自動讀取。
- **數字與來源**（查證日 2026-12-27）：
  - 台灣工具機出口值：2025 年 20.04 億美元，較 2024 年減少 9.6%（[台灣工具機暨零組件工業同業公會](https://www.tmts.tw/storage/tmba/2026%E5%B9%B41%E6%9C%88/TMBA%E9%80%9F%E5%A0%B1_12%E6%9C%88.pdf)）
  - 出口以金屬切削機為主：2025 年金屬切削工具機出口 16.51 億美元、金屬成型工具機 3.53 億美元（[台灣工具機暨零組件工業同業公會](https://www.tmts.tw/storage/tmba/2026%E5%B9%B41%E6%9C%88/TMBA%E9%80%9F%E5%A0%B1_12%E6%9C%88.pdf)）
  - 關鍵零組件出口：2025 年工具機關鍵零組件出口 15.06 億美元（[台灣工具機暨零組件工業同業公會](https://www.tmts.tw/storage/tmba/2026%E5%B9%B41%E6%9C%88/TMBA%E9%80%9F%E5%A0%B1_12%E6%9C%88.pdf)）
  - 尺寸量測的參考溫度：國際度量衡委員會於 1931 年採 20 °C 為工業尺寸量測的標準參考溫度（[NIST](https://nvlpubs.nist.gov/nistpubs/jres/112/1/V112.N01.A01.pdf)）
  - 銑削功率公式：淨功率 Pc = ae×ap×vf×kc / (60×10⁶) kW（[Sandvik Coromant](https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-milling-metric-enu.pdf)）
  - 台灣工具機檢測研發設施：精密機械研究發展中心於民國 82 年由政府與工具機業界集資成立，位於台中工業區（[財團法人精密機械研究發展中心](https://www.pmc.org.tw/)）
  - 台灣廠商的磨床地位：建德工業自述平面磨床年出貨量全球第一（2026 年官網）（[建德工業](https://www.kentind.com/)）〔估計或公司說法〕

### 8. 顯示面板（`display`）　69.0 分

把螢幕一層層掀開，看背光、偏光片和液晶怎麼合力點亮一個像素。

- **主機**：液晶顯示模組（分層爆炸與像素放大剖面）。零件：蓋板玻璃與觸控感測層、上偏光片、彩色濾光片基板、液晶層與間隔物、薄膜電晶體陣列基板、下偏光片、增亮膜與擴散片、導光板與反射片、LED 背光燈條、驅動晶片與時序控制電路板。
- **園區**：面板廠園區。玻璃基板投入與自動搬運系統、陣列黃光曝光區、薄膜沉積與蝕刻區、彩色濾光片產線、液晶滴下與真空貼合、切割與偏光片貼附、背光模組與整機組裝、點燈檢測與雷射修補室。
- **實驗**：液晶轉多少角度，像素會多亮？這個畫面在你坐的距離看得出格子嗎？
  - 公式：L＝L背光×T偏光×開口率×T濾光×sin²φ（兩偏光片垂直，由馬呂斯定律得出）；PPI＝√(W²＋H²)÷對角線吋數；像素張角 θ＝(25.4÷PPI)÷D，與瑞利準則 θmin＝1.22λ÷d瞳孔 比較（[來源](https://openstax.org/books/university-physics-volume-3/pages/1-7-polarization)）
  - 輸入：液晶扭轉角 φ、背光亮度、解析度、對角線尺寸、觀看距離 D；輸出：像素出光亮度、PPI、像素張角、是否超過眼睛繞射極限。
  - 注意：解析度部分要再補繞射章節的來源；穿透率為示意值。
- **台股可用家數（估計）**：50，其中 A 級 20 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 玻璃與化學材料：[達興材料 5234](https://www.daxinmat.com/)（A）、[悅城 6405](https://ic.tpex.org.tw/introduce.php?ic=H000)（B）、[永光 1711](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）、[長興 1717](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）
  - 偏光片、光學膜與背光模組：[明基材 8215](https://www.benqmaterials.com/)（A）、[中光電投控 3718](https://www.coretronic.com/)（A）、[瑞儀 6176](https://www.radiant.com.tw/solutions/products)（A）、[誠美材 4960](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）
  - 發光元件與次世代顯示光源：[富采 3714](https://www.ennostar.com/)（A）、[錼創科技-KY創 6854](https://www.playnitride.com/)（A）、[億光 2393](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）、[宏齊 6168](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）
  - 面板與電子紙製造：[友達 2409](https://www.auo.com/zh-TW)（A）、[元太 8069](https://tw.eink.com/)（A）、[錸寶 8104](https://www.ritdisplay.com/)（A）、[群創 3481](https://www.innolux.com/tw/)（A）
  - 驅動晶片、時序控制與封測：[天鈺 4961](https://www.fitipower.com/)（A）、[聯詠 3034](https://www.novatek.com.tw/)（A）、[瑞鼎 3592](https://www.rad-ic.com/zh-TW)（A）、[矽創 8016](https://www.sitronix.com.tw/en/index/)（A）
  - 觸控與蓋板玻璃：[TPK-KY 3673](https://www.tpk.com/tw/index)（A）、[正達 3149](https://www.gtoc.com.tw/)（A）、[洋華 3622](https://ic.tpex.org.tw/introduce.php?ic=H000)（B）、[熒茂 4729](https://ic.tpex.org.tw/introduce.php?ic=H000)（B）
  - 製程與檢測設備：[由田 3455](https://www.utechzone.com.tw/)（A）、[晶彩科 3535](https://www.favite.com/)（A）、[東捷 8064](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）、[志聖 2467](https://ic.tpex.org.tw/introduce.php?ic=G000)（B）
- **區隔與連結**：黃光只用一個場景帶過，主軸放在光的路徑：背光、偏光、液晶、濾光。
- **最大風險**：主機是薄片堆疊，拆開像一疊紙，三位評審的主機分數都只有 4.5。面板廠賣廠轉型快，內容容易過期；黃光製程和半導體館相近。
- **沒查清**：面板全年產值與全球市占的官方數字；誠美材、力特、東捷官網無法讀取。
- **數字與來源**（查證日 2026-12-27）：
  - 台灣面板及其組件業 114 年（2025）第 3 季產值 1,235 億元，較上年同季減少 11.42%，統計處指主因是大尺寸 TFT-LCD 面板需求走弱（[經濟部](https://www.moea.gov.tw/Mns/populace/news/News.aspx?kind=1&menu_id=40&news_id=121111)）
  - 液晶可旋轉光的偏振方向，加電壓可改變旋轉效果，配合偏光片控制每個像素的明暗：典型示意為旋轉 90°（[OpenStax（Rice University）](https://openstax.org/books/university-physics-volume-3/pages/1-7-polarization)）
  - 液晶本身不發光，背光模組由導光板、反射片、擴散片、增亮膜與 LED 光源等組件構成：背光模組組成（[瑞儀光電](https://www.radiant.com.tw/solutions/products)）
  - Corning 於 2018 年啟用 Gen 10.5 液晶玻璃基板廠時指出，當時最大的商用 LCD 玻璃基板為 2,940×3,370 mm，適合切 65 與 75 吋電視（[Corning](https://www.corning.com/worldwide/en/about-us/news-events/news-releases/2018/05/corning-opens-worlds-largest-lcd-glass-substrate-facility-in-china.html)）
  - 群創 2024 年 8 月公告把南科四廠（5.5 代 LCD 面板廠）的廠房及附屬設施賣給台積電：交易總金額 171.4 億元（2024）（[自由時報](https://ec.ltn.com.tw/article/paper/1662007)）
  - 友達 2026 年 7 月公告把高雄路竹 C5E 廠房及附屬設施賣給日月光半導體：63 億元（2026）（[科技新報](https://finance.technews.tw/2026/07/30/auo-accelerates-asset-revitalization/)）
  - 元太在官網自述為全球最大的電子紙顯示器供應商，產品採電泳技術、低耗電：公司自述全球第一（查閱年度 2026）（[E Ink 元太科技](https://www.eink.com/tech?lang=zh-tw)）
  - 南茂在官網自述液晶顯示器驅動晶片封裝測試產能排名全球第二：公司自述全球第二（查閱年度 2026）（[南茂科技](https://www.chipmos.com/)）

### 9. 機能紡織（`functional-textile`）　67.8 分

寶特瓶變球衣：看兩千多根織針輪流起落，織出會排汗的布。

- **主機**：單面大圓編針織機（30 吋、28 針距）。零件：紗架與紗筒、積極式給紗器、導紗嘴、針筒、舌針、沉降片、三角座（凸輪軌道）、傳動馬達與大齒盤、捲布機構、斷紗自停感測器。
- **園區**：紡織聚落。寶特瓶回收分選與酯粒廠、熔融紡絲塔、假撚加工與紗倉、圓編織造車間、梭織區、染整定型與廢水回收、機能薄膜貼合與塗佈、成衣裁縫與檢驗實驗室。
- **實驗**：一件排汗衫的布有多重？一台圓編機一小時能織多少？
  - 公式：布重 GSM＝縱行密度(個/cm)×橫列密度(列/cm)×線圈長(mm)×紗支(tex)÷100；產量(kg/h)＝針數×路數×線圈長(mm)×轉速(rpm)×60×紗支(tex)×效率÷10^9（[來源](https://archive.nptel.ac.in/content/storage2/courses/116102008/relation%20between%20geometry%20and%20proiperties%20of%20a%20loop/some%20useful%20relations.html)）
  - 輸入：紗支（tex，可換算丹尼）、線圈長（mm）、橫列密度（列/cm）、機台轉速（rpm）、給紗路數；輸出：布重（g/m²）、每小時產布重量（kg/h）、每小時布面積（m²）、一件衣服用紗量（g）與每小時可供件數。
  - 注意：縱行密度固定、線圈長可調，物理上不完全一致。
- **台股可用家數（估計）**：32，其中 A 級 16 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 纖維原料（石化單體）：[台化 1326](https://www.fcfc.com.tw/)（A）、[東聯 1710](https://www.oucc.com.tw/)（A）、[南亞 1303](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）
  - 化纖紡絲：[新纖 1409](https://www.shinkong.com.tw/product/showIndustry/3)（A）、[聚隆 1466](https://www.acelon-yarn.com/en)（A）、[遠東新 1402](https://esg.fenc.com/special-2020-Cultivate-Circular-Economy?lang=zh)（A）、[力鵬 1447](https://www.lealeagroup.com.tw/libolon/LIPENG/)（A）
  - 加工絲與紡紗：[力麗 1444](https://www.lealeagroup.com.tw/libolon/LIBOLON/)（A）、[宜進 1457](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）、[宏益 1452](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）
  - 織布（針織與梭織）：[福懋 1434](https://www.ftc.com.tw/newftc/en/index.php)（A）、[利勤 4426](https://www.li-cheng.com.tw/tw/about/1)（A）、[得力 1464](https://www.delicacy.com.tw/en)（A）、[弘裕 1474](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）
  - 染整、染料與機能材料：[興采 4433](https://www.singtex.com/)（A）、[永光 1711](https://www.ecic.com/about/)（A）、[鼎基 6585](https://www.dingzing.com/tw/industries)（A）、[強盛新 1463](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）
  - 成衣與鞋材：[聚陽 1477](https://www.makalot.com.tw/)（A）、[儒鴻 1476](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）、[廣越 4438](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）、[振大環球 4441](https://ic.tpex.org.tw/introduce.php?ic=O000)（B）
  - 紡織與縫製機械：[伸興 1558](https://www.zenghsing.com.tw/)（A）、[高林股 1531](https://ic.tpex.org.tw/introduce.php?ic=P000)（B）
- **區隔與連結**：與既有 10 館零重複；若做石化塑膠館，纖維原料有 6 家共用。
- **最大風險**：布重與產量公式是幾何換算，三位評審的實驗分數都只有 5。多家老牌公司只有平台分類佐證，建置前要逐家查年報。織針太小，整機尺度看不到。
- **沒查清**：儒鴻、宏遠、廣越官網連不上；多家公司紡織本業占比。
- **數字與來源**（查證日 2026-12-27）：
  - 台灣紡織產業的年產值與出口值：114（2025）年產值 3,125 億元、出口約 62 億美元（[經濟部產業發展署（中央社訊息平台）](https://www.cna.com.tw/postwrite/chi/446218)）
  - 台灣機能性紡織品在全球市場的占比（官員致詞說法，未附統計方法）：約七成（2026 年發言）（[經濟部產業發展署（中央社訊息平台）](https://www.cna.com.tw/postwrite/chi/446218)）〔估計或公司說法〕
  - 全球纖維產量與聚酯占比：2024 年約 1.32 億公噸，聚酯占約 59%（[Textile Exchange](https://textileexchange.org/app/uploads/2025/09/Materials-Market-Report-2025.pdf)）〔估計或公司說法〕
  - 回收聚酯占聚酯纖維的比例，原料主要仍是寶特瓶：2024 年約 12%；回收聚酯約 98% 來自寶特瓶（[Textile Exchange](https://textileexchange.org/app/uploads/2025/09/Materials-Market-Report-2025.pdf)）〔估計或公司說法〕
  - 針織布單位面積重量由線圈密度、線圈長與紗的線密度決定：GSM 正比於 線圈密度×線圈長×紗線單位長度重量（[NPTEL／IIT Delhi](https://archive.nptel.ac.in/content/storage2/courses/116102008/relation%20between%20geometry%20and%20proiperties%20of%20a%20loop/some%20useful%20relations.html)）
  - 圓編機產量取決於直徑、針距、轉速、給紗路數、線圈長、紗支與效率：P(kg/h)＝0.6πEdgnrlt×10^-9（[NPTEL／IIT Delhi](https://archive.nptel.ac.in/content/storage2/courses/116102008/guidelines%20on%20control%20of%20weft%20knitting%20process/productivity%20of%20knitting%20machine.html)）
  - 台灣有自有品牌的圓編針織機製造商佰龍：1977 年成立（[佰龍機械](https://www.pailung.com.tw/company_profile.aspx)）
  - 遠東新在台灣設立第一座聚酯寶特瓶回收再生工廠：1988 年（[遠東新世紀](https://esg.fenc.com/special-2020-Cultivate-Circular-Economy?lang=zh)）

### 10. 貨櫃航運（`container-shipping`）　67.2 分

看高大的橋式機吊起貨櫃，再算船開慢一點能省多少油。

- **主機**：岸邊橋式貨櫃起重機（旁置剖開的貨櫃船段）。零件：門型框架與門腳、大車行走輪組、前伸大樑與俯仰鉸點、拉桿與後大樑、小車與軌道、伸縮吊具與扭鎖、起升鋼索與滑輪組、捲揚機房（馬達、捲筒、煞車）、駕駛室與遠端控制設備、電纜捲盤與防風錨定。
- **園區**：貨櫃碼頭。船席繫纜與拖船靠泊、橋式起重機裝卸、剖開的貨櫃船（貨艙導槽與綁紮）、自動化堆場與門式起重機、冷凍貨櫃插電區、拖車智慧閘口、貨櫃集散站拆併櫃、遠端操控與調度中心。
- **實驗**：船開慢一點，一個航次能省多少油、少排多少二氧化碳？
  - 公式：海軍係數法 P(kW)＝Δ^(2/3)×V³÷C（Δ 噸、V 節）；燃油(噸)＝P×比油耗×航行時數÷10^6；CO₂＝燃油×3.114（重燃油）（[來源](https://www.wartsila.com/encyclopedia/term/admiralty-coefficient-admiralty-constant)）
  - 輸入：排水量 Δ（噸）、航速 V（節）、航程（浬）、海軍係數 C、主機比油耗（g/kWh）；輸出：推進軸功率（kW）、航行天數、每航次燃油（噸）、每航次 CO₂（噸）。
  - 注意：係數取 600 是常見範圍 400–600 的上緣。
- **台股可用家數（估計）**：15（只算貨櫃）／21（含散裝），其中 A 級 10 家。
- **產業層與代表公司**（連結是佐證來源）：
  - 造船、鋼板與船舶塗料：[台船 2208](https://www.csbcnet.com.tw/)（A）、[中鋼 2002](https://www.csc.com.tw/csc/pd/doc/spec_2025.pdf)（A）、[永記 1726](https://www.rainbowpaint.com.tw/products/marine-paints/anti-fouling/00508cd8-8a61-4192-89c8-1f45bd751d7e)（A）
  - 貨櫃航運：[長榮 2603](https://www.evergreen-marine.com/)（A）、[陽明 2609](https://www.yangming.com/en/about_us/company_profile)（A）、[萬海 2615](https://ic.tpex.org.tw/introduce.php?ic=T000)（B）
  - 散裝與特種航運（對照組）：[裕民 2606](https://www.uming.com.tw/)（A）、[台航 2617](https://www.taiwanline.com.tw/)（A）、[新興 2605](https://www.snc.com.tw/)（A）、[四維航 5608](https://www.swnav.com.tw/)（A）
  - 港口櫃場與貨櫃集散：[台聯櫃 5601](http://www.tactc.com.tw/)（A）、[中櫃 2613](https://ic.tpex.org.tw/introduce.php?ic=T000)（B）、[榮運 2607](https://ic.tpex.org.tw/introduce.php?ic=T000)（B）、[陸海 5603](https://ic.tpex.org.tw/introduce.php?ic=T000)（B）
  - 貨運承攬、通關與資訊：[台驊控股 2636](https://www.t3ex-group.com/)（A）、[中菲行 5609](https://www.dimerco.com/)（A）、[關貿 6183](https://www.trade-van.com/)（A）
- **區隔與連結**：造船只留商船鋼板與塗料，艦艇讓給軍工國防館。
- **最大風險**：台股太少，而且偏運輸服務；橋式起重機沒有台股製造商。去掉散裝後只剩 4 個產業層，低於規格的 5 層。文字不能談運價與行情。
- **沒查清**：萬海、慧洋、榮運、中櫃官網連不上；UNCTAD 擋自動讀取。
- **數字與來源**（查證日 2026-12-27）：
  - 海運占國際貿易運輸量：約 86.6%，按延噸公里計（NYK 2025 年文章引用 ITF），不是按重量（[日本郵船（NYK）](https://www.nyk.com/english/stories/01/04/20251112.html)）〔估計或公司說法〕
  - 臺灣港群全年貨櫃裝卸量：114（2025）年約 1,351 萬 TEU（[工商時報（臺灣港務公司發布）](https://www.ctee.com.tw/news/20260113701161-431401)）
  - 高雄港第七貨櫃中心的碼頭條件：5 座水深 18 公尺碼頭，可同時靠 4 艘 2.4 萬 TEU 船（2023 年啟用典禮資料）（[中央社](https://www.cna.com.tw/news/ait/202308140147.aspx)）
  - 第七貨櫃中心的橋式機規模：25 排遠端遙控橋式機 16 座（2023 年公布的配置）（[中央社](https://www.cna.com.tw/news/ait/202308140147.aspx)）
  - 海軍係數用於初估船舶推進功率：C＝D^(2/3)V³/P，常見值 400–600（[Wärtsilä](https://www.wartsila.com/encyclopedia/term/admiralty-coefficient-admiralty-constant)）〔估計或公司說法〕
  - 重燃油燃燒的二氧化碳換算係數：每噸燃油 3.114 噸 CO₂（IMO 2022 年指引）（[國際海事組織（IMO）](https://wwwcdn.imo.org/localresources/en/OurWork/Environment/Documents/annex/RESOLUTION%20MEPC.364%2879%29.pdf)）
  - 國產高強度船板用於超大型貨櫃船：中鋼 EH47 船板用於陽明 14,000 TEU 貨櫃船（2025 年版手冊）（[中鋼](https://www.csc.com.tw/csc/pd/doc/spec_2025.pdf)）
  - 台灣有港口裝卸重機的製造廠：中鋼機械的連續式卸船機曾自高雄港出口（2022 年，第 11 台出口海外電廠）（[中鋼機械](https://www.csmc.com.tw/tw)）

## 六、沒進前 10 的題目

- **個人電腦**（65.4）：台股 48 家很足，但有 28 家和既有 10 館重複，光 AI 伺服器館就 17 家，看起來會像同一批公司換場景。
- **離岸風電**（63.7）：主機看頭最好之一，但查證後台股只剩 11 家，其中 9 家和既有館重複。葉片廠天力離岸已在 2025 年停產。適合併進重電電網館當延伸場景。
- 第一輪就篩掉的（分數是提案者粗估，沒有查證）：資源循環 79.6、鋰電池（併入電動車） 78.0、冷氣熱泵 77.7、手機鏡頭 77.4、水處理 74.2、太陽光電 73.1、被動元件 72.3、聲音科技 63.4、螺絲扣件 61.6。資源循環和入選門檻（工具機、離岸風電約 80）只差不到 1 分，想做環保題目時可以優先重查。

## 七、選定後要先做的事

1. 規格已寫好：`research/BATCH-6.md`、`research/BATCH-7.md`，產業層與零件代號已凍結。
2. 石化塑膠：補富強鑫年報與冷卻時間公式的教科書來源。
3. 耐震建築：制震斜撐已找到台股來源（見上），隔震墊與阻尼器以未上市與海外廠為主。
4. 鋼鐵與耐震建築：先分好 10 家共用公司的角色（東和鋼鐵、豐興、海光、威致、春雨、春源、新光鋼、中鋼構、長榮鋼、世紀鋼）。
5. 電動車：B 級公司逐家用官網確認電動車角色，查不到就只寫「車用零件」。
6. 公司現況會變（停產、賣廠、轉型），開工前重查一次。

選定 5 館的公司清單、來源與查證結果在 `research/<slug>/seed.json`（草稿，B 級公司還沒逐家查官網）。其他候選的資料在這組工作階段的共用筆記資料夾 `next-pavilions/`。
