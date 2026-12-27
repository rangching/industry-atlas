/** 這台裝置能不能顯示 3D */
export const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
