import type { ComponentType } from 'react'
import type { Bi, Pavilion } from '../schema'

export type PavilionEntry = {
  slug: string; ready: boolean; name: Bi; machine: Bi; campus: Bi; lab: Bi
  load?: () => Promise<{ default: Pavilion }>
  /** 首屏提醒（選填） */
  notice?: Bi
  /** 延伸內容：接在產業鏈之後的一段，延遲載入（選填） */
  extra?: { title: Bi; nav: Bi; load: () => Promise<{ default: ComponentType }> }
}
const b = (zh: string, en: string): Bi => ({ zh, en })

/** 館別登錄表：新增一館＝補 <slug>.json、3D 模組（src/three/pavilions/registry.ts），再把 ready 改成 true */
export const PAVILIONS: PavilionEntry[] = [
  { slug: 'semiconductor', ready: true, name: b('半導體', 'Semiconductors'), machine: b('EUV 微影機', 'EUV scanner'), campus: b('晶圓廠', 'Wafer fab'), lab: b('解析度實驗', 'Resolution lab'), load: () => import('./semiconductor.json') as never },
  { slug: 'ai-server', ready: true, name: b('AI 伺服器', 'AI servers'), machine: b('液冷機櫃', 'Liquid-cooled rack'), campus: b('資料中心', 'Data center'), lab: b('冷卻流量', 'Cooling flow'), load: () => import('./ai-server.json') as never },
  { slug: 'optical', ready: true, name: b('光通訊', 'Optical links'), machine: b('光模組', 'Optical module'), campus: b('光模組廠', 'Module factory'), lab: b('鏈路預算', 'Link budget'), load: () => import('./optical.json') as never },
  { slug: 'grid-power', ready: true, name: b('重電電網', 'Grid power'), machine: b('電力變壓器', 'Power transformer'), campus: b('變電所', 'Substation'), lab: b('線路損耗', 'Line loss'), load: () => import('./grid-power.json') as never },
  { slug: 'humanoid-robot', ready: true, name: b('人形機器人', 'Humanoid robots'), machine: b('全身關節', 'Joints and actuators'), campus: b('組裝測試場', 'Assembly hall'), lab: b('減速比', 'Gear ratio'), load: () => import('./humanoid-robot.json') as never },
  { slug: 'leo-satellite', ready: true, name: b('低軌衛星', 'LEO satellites'), machine: b('通訊衛星', 'Comms satellite'), campus: b('發射與地面站', 'Launch and ground'), lab: b('軌道延遲', 'Orbit latency'), load: () => import('./leo-satellite.json') as never },
  { slug: 'drone', ready: true, name: b('無人機', 'Drones'), machine: b('多旋翼機', 'Multirotor'), campus: b('製造試飛場', 'Build and flight range'), lab: b('滯空時間', 'Endurance'), load: () => import('./drone.json') as never },
  { slug: 'quantum', ready: true, name: b('量子計算', 'Quantum computing'), machine: b('稀釋冷凍機', 'Dilution refrigerator'), campus: b('量子運算中心', 'Quantum center'), lab: b('閘錯誤率', 'Gate errors'), load: () => import('./quantum.json') as never },
  { slug: 'defense', ready: true, name: b('軍工國防', 'Defense'), machine: b('教練機與引擎', 'Trainer jet and engine'), campus: b('航太與造船', 'Aerospace and shipyard'), lab: b('雷達距離', 'Radar range'), load: () => import('./defense.json') as never },
  { slug: 'biomedical', ready: true, name: b('生技醫療', 'Biomedical'), machine: b('生物反應器', 'Bioreactor'), campus: b('生技園區', 'Biotech park'), lab: b('血中濃度', 'Drug concentration'), load: () => import('./biomedical.json') as never, notice: b('教學用，不是醫療建議。', 'For teaching only. Not medical advice.'), extra: { title: b('新藥怎麼上市、法規怎麼走、產值怎麼算', 'How drugs reach the market, how the rules work, how output is counted'), nav: b('上市與法規', 'Approval and rules'), load: () => import('../../features/biomedical/Extra') } },
]
export const entryOf = (slug: string) => PAVILIONS.find(p => p.slug === slug)
