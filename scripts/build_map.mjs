// 內政部縣市界（taiwan-atlas，MIT）→ SVG 路徑。離島以同比例獨立小圖呈現。
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoMercator, geoPath } from 'd3-geo'
const topo = JSON.parse(readFileSync(new URL('../node_modules/taiwan-atlas/counties-10t.json', import.meta.url)))
const fc = feature(topo, topo.objects.counties)
const far = { 金門縣: [118.32, 24.44, 60, 90], 連江縣: [120.1, 26.18, 60, 210] }
const clip = f => { // 主圖只留 119.2–122.2E、21.7–25.5N 的多邊形（東沙、釣魚臺等遠離本島者不在小比例圖上顯示）
  if (f.geometry.type !== 'MultiPolygon') return f
  const c = f.geometry.coordinates.filter(p => { const [x, y] = p[0][0]; return x > 119.2 && x < 122.2 && y > 21.7 && y < 25.5 })
  return { ...f, geometry: { type: 'MultiPolygon', coordinates: c } }
}
const main = { type: 'FeatureCollection', features: fc.features.filter(f => !far[f.properties.COUNTYNAME]).map(clip) }
const W = 420, H = 560, proj = geoMercator().fitExtent([[70, 10], [W - 8, H - 10]], main)
const round = s => s.replace(/\d+\.\d+/g, m => (+m).toFixed(1))
const out = fc.features.map(f => {
  const n = f.properties.COUNTYNAME, i = far[n]
  const p = i ? geoMercator().scale(proj.scale()).center([i[0], i[1]]).translate([i[2], i[3]]) : proj
  const g = i ? f : clip(f), path = geoPath(p)
  const big = g.geometry.type === 'MultiPolygon' ? { type: 'Polygon', coordinates: [...g.geometry.coordinates].sort((a, b) => path.area({ type: 'Polygon', coordinates: b }) - path.area({ type: 'Polygon', coordinates: a }))[0] } : g.geometry
  return { name: n, en: f.properties.COUNTYENG, d: round(path(g)), c: path.centroid(big).map(v => +v.toFixed(1)), inset: !!i }
})
writeFileSync(new URL('../src/data/tw_counties.json', import.meta.url), JSON.stringify({ w: W, h: H, counties: out }))
console.log(out.length, out.map(o => o.name + o.d.length).join(' '))
