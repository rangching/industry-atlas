import type { Term } from '../schema'
const T = (zh: string, en: string, dz: string, de: string, alias?: string[]): Term => ({ term: { zh, en }, def: { zh: dz, en: de }, alias })
/** 跨館共用的基本詞，任何一館的內文都會就地解釋；該館術語表有同一個詞時以該館為準 */
export const COMMON: Term[] = [
  T('奈米', 'nanometer (nm)', '長度單位，一公尺的十億分之一。人的頭髮約有六萬到十萬奈米粗。', 'A billionth of a meter. A human hair is roughly 60,000 to 100,000 nanometers thick.', ['nm', 'nanometer', 'nanometers']),
  T('微米', 'micrometer (µm)', '長度單位，一公釐的千分之一。', 'A thousandth of a millimeter.', ['µm', 'μm', 'micrometer', 'micrometers', 'micron', 'microns']),
  T('千瓦', 'kilowatt (kW)', '每秒用掉或送出多少能量的單位，1 千瓦等於 1,000 瓦。一台電暖器大約 1 千瓦。', 'A rate of using or delivering energy: 1,000 watts. A space heater runs at about 1 kW.', ['kW', 'kilowatts']),
  T('百萬瓦', 'megawatt (MW)', '1 百萬瓦等於 1,000 千瓦，大約是一千台電暖器同時開。', '1,000 kilowatts, about a thousand space heaters running at once.', ['MW', 'megawatts']),
  T('千伏', 'kilovolt (kV)', '電壓單位，1 千伏等於 1,000 伏特。台灣家用插座是 110 伏特。', '1,000 volts. A household outlet in Taiwan is 110 volts.', ['kV', 'kilovolts']),
  T('GHz', 'gigahertz (GHz)', '頻率單位，每秒振動十億次。家裡的 Wi-Fi 用的是 2.4 與 5 GHz 等頻段。', 'A billion cycles per second. Home Wi-Fi uses bands such as 2.4 and 5 GHz.'),
  T('分貝', 'decibel (dB)', '用倍數比較強弱的單位。少 3 分貝大約剩一半，少 10 分貝剩十分之一。', 'A unit for comparing strength as a ratio. Losing 3 dB leaves about half; losing 10 dB leaves a tenth.', ['dB', 'decibels']),
  T('電漿', 'plasma', '氣體熱到或被電到電子脫離原子後的狀態，會發光。閃電和霓虹燈裡都有。', 'A gas whose electrons have been knocked loose by heat or electricity. It glows, as in lightning and neon signs.'),
  T('半導體', 'semiconductor', '導電能力介於金屬與絕緣體之間、又能用電控制的材料，例如矽。晶片就是用它做的。', 'A material, such as silicon, whose ability to conduct can be controlled electrically. Chips are made from it.', ['semiconductors']),
  T('晶圓', 'wafer', '切成薄片的圓形矽或其他半導體，晶片一批一批做在上面，做完再切開。', 'A thin round slice of silicon or another semiconductor. Many chips are built on it at once, then cut apart.', ['wafers']),
  T('資料中心', 'data center', '放滿伺服器與網路設備的建築，雲端服務和 AI 都在這裡運算。', 'A building full of servers and network gear where cloud services and AI run.', ['data centers']),
  T('伺服器', 'server', '替很多人同時服務的電腦，通常裝在機櫃裡，全天開機。', 'A computer that serves many users at once, usually mounted in a rack and always on.', ['servers']),
  T('GPU', 'graphics processing unit (GPU)', '能同時做大量簡單計算的晶片，原本用來畫遊戲畫面，現在是訓練 AI 的主力。', 'A chip that does many simple calculations at once. Built for game graphics, it now does most AI training.', ['GPUs']),
  T('CPU', 'central processing unit (CPU)', '電腦的主要處理器，擅長一件接一件處理複雜指令。', 'A computer’s main processor, good at working through complex instructions one after another.', ['CPUs']),
  T('DRAM', 'dynamic random-access memory (DRAM)', '電腦的短期記憶。讀寫很快，但一斷電內容就消失。', 'A computer’s short-term memory. It is fast, but its contents vanish without power.'),
  T('感測器', 'sensor', '把光、溫度、力或位置變成電訊號的元件，讓機器「感覺」得到周圍。', 'A part that turns light, temperature, force or position into an electrical signal so a machine can sense its surroundings.', ['sensors']),
]
/** 行情表與比較表的欄位說明 */
export const TABLE: Term[] = [
  T('本益比', 'P/E (price-to-earnings ratio)', '股價除以每股一年賺的錢。只適合拿同類公司相比，賺錢變少時數字也會變大。', 'Share price divided by a year of earnings per share. Compare it only among similar companies; it also rises when earnings fall.'),
  T('股價淨值比', 'P/B (price-to-book ratio)', '股價除以每股淨值，淨值是公司資產減掉負債。', 'Share price divided by book value per share, which is assets minus debts.'),
  T('殖利率', 'Dividend yield', '每股股利除以股價。股利每年由公司決定，不保證發放。', 'Dividend per share divided by share price. Companies set dividends each year and may cut them.'),
  T('月營收年增', 'Revenue vs. last year', '最近公布的單月營收，和去年同一個月相比多或少幾個百分比。營收是收入，不是獲利。', 'Latest monthly revenue compared with the same month a year earlier. Revenue is sales, not profit.'),
]
