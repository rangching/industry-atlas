/* 人形機器人主機：中央是剖開的整機，兩側展示台放大諧波減速機、滾柱螺桿致動器與靈巧手（概念示意，不仿任何產品） */
import type { SceneDef } from '../../Stage'
import { DexterousHand, LinearActuator, StrainWave } from './Models'
import Robot from './Robot'
import { Lean } from './bits'

const Scene = () => <Lean min={.1}><Robot /><StrainWave /><LinearActuator /><DexterousHand /></Lean>
const def: SceneDef = { Scene, pos: [1.6, 5.8, 15.6], target: [.25, 3.15, 0], radius: 8, ground: 0, aspect: 1.6 }
export default def
