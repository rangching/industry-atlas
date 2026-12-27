import type { ComponentType } from 'react'
import type { SceneDef } from '../Stage'
/** 每館的 3D 模組。machine／campus 匯出 SceneDef，lab 匯出一般 React 元件（default） */
export type PavilionVisual = { machine: () => Promise<{ default: SceneDef }>; campus: () => Promise<{ default: SceneDef }>; lab: () => Promise<{ default: ComponentType }> }
export const VISUALS: Record<string, PavilionVisual> = {
  semiconductor: { machine: () => import('./semiconductor/Machine'), campus: () => import('./semiconductor/Campus'), lab: () => import('./semiconductor/Lab') },
}
