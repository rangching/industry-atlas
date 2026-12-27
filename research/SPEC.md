# 館別資料格式（研究、查證、建置共用）

每館兩個 JSON：
- `src/data/pavilions/<slug>.json`：館別內容
- `research/<slug>/companies.json`：本館用到的公司（主控之後合併到 `src/data/companies.json`）

雙語欄位一律 `{"zh":"臺灣繁體中文","en":"English"}`。中文用臺灣用語與全形標點，不用中國大陸用語。
文字全部自己寫，不抄來源原句。不寫投資建議、目標價、買賣訊號、「受惠」「看好」這類判斷。

## companies.json
```json
[{"id":"2330","name":{"zh":"台積電","en":"TSMC"},"market":"TWSE","ticker":"2330","country":"TW","url":"https://www.tsmc.com"}]
```
- `id`：台股用股票代號；海外用 `交易所代碼:代號` 之外的純代號（例 `ASML`、`8035.T`、`005930.KS`、`IFX.DE`）；未上市用英文 slug（例 `zeiss-smt`）。
- `market`：`TWSE`｜`TPEX`｜`ESB`（興櫃）｜`US`｜`JP`｜`KR`｜`EU`｜`CN`｜`HK`｜`OTHER`｜`PRIVATE`
- 台股代號與簡稱必須與 `research/tw_listed.json`（證交所／櫃買清單，格式 {代號:[市場,簡稱]}）一致。

## <slug>.json
```json
{
 "slug":"semiconductor",
 "title":{}, "tagline":{}, "intro":{},
 "layers":[{"id":"equipment","name":{},"summary":{},
   "segments":[{"id":"litho","name":{},"note":{},
     "companies":[{"id":"ASML","role":{},"src":["s1"]}]}]}],
 "parts":[{"id":"collector","view":"machine","name":{},"what":{},"why":{},
   "layer":"equipment","segments":["litho"],"facts":[{"label":{},"value":{},"src":["s2"]}]}],
 "tour":[{"part":"collector","text":{}}],
 "quiz":[{"q":{},"options":[{},{},{},{}],"answer":0,"why":{}}],
 "glossary":[{"term":{},"def":{}}],
 "observe":[{"title":{},"text":{},"src":["s3"]}],
 "sources":{"s1":{"title":"","publisher":"","url":"https://","checked":"2026-12-27"}}
}
```
數量：5–7 層；每層 2–6 個 segment；全館 45–70 家公司（台股至少一半）；tour 6–10 站；quiz 10 題（答案位置平均分散、選項長度相近）；glossary 15–25 條；observe 4–6 條。
`role` 一句話（中文 12–30 字）說明公司在這個 segment 實際做什麼。`what`、`why` 各 40–90 字。

## 來源規則
- 每筆公司定位、每個 fact、每個 observe 都要有 `src`，指向實際打開過、且內容確實支持該說法的網頁。
- 優先順序：公司官網／年報 → 政府與交易所 → 產業協會與學術 → 主流媒體。不用論壇、個人部落格、內容農場，也不用 learninvest.co。
- 找不到來源就不收錄那筆，不要編網址。
