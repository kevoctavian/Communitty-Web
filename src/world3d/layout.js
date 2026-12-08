// src/world3d/layout.js
// Penataan dunia 3D — murni data (tanpa three.js) supaya mudah diuji.
// Koordinat dunia tetap piksel lama (3200 × 2200); 1 unit 3D = 100 piksel (S = 0.01).
// Posisi bangunan, jalan, dan tabrakan memakai data yang sama dengan versi 2D.

import { rng, smoothPath, WORLD_W, WORLD_H } from '../world/villageArt'

export const S = 0.01
export const W = WORLD_W
export const H = WORLD_H
export const PLAZA = { x: 1600, y: 1320, rx: 420, ry: 300 }
export const FOUNTAIN = { x: 1600, y: 1530 }
export const RIVER_W = 140
export const RIVER = smoothPath([[-400, 2125], [600, 2150], [1200, 2112], [1800, 2160], [2500, 2122], [3600, 2160]], 12)

export const LAMPS = [
  { x: 1050, y: 870 }, { x: 2150, y: 920 }, { x: 1050, y: 1200 }, { x: 2150, y: 1250 },
  { x: 750, y: 1100 }, { x: 1350, y: 1700 }, { x: 900, y: 650 }, { x: 2350, y: 1100 },
]
export const BENCHES = [{ x: 1330, y: 1340 }, { x: 1870, y: 1340 }, { x: 1400, y: 1570 }, { x: 1800, y: 1570 }]

export function distToPoly(x, y, pts) {
  let best = Infinity
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    let t = l2 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t))
    if (d < best) best = d
  }
  return best
}

// Beberapa "gumpalan" halus supaya hutan punya padang & rumpun, bukan grid seragam
const grove = (x, y) => 0.5 + 0.25 * Math.sin(x / 410 + 1.3) * Math.cos(y / 530) + 0.25 * Math.sin((x + y) / 330 + 0.7)

export function generateLayout(locations, roadsRaw) {
  const R = rng(1207)
  const roads = roadsRaw.map(p => smoothPath(p, 8))
  const furniture = [...LAMPS, ...BENCHES]

  const free = (x, y, pad = 0) => {
    for (const r of roads) if (distToPoly(x, y, r) < 62 + pad) return false
    for (const l of locations) {
      if (Math.hypot(x - l.x, y - l.y) < l.radius + 55 + pad) return false
      // lorong di depan pintu (titik interaksi) tetap lapang
      const front = l.type === 'church' ? 430 : 300
      if (Math.abs(x - l.x) < 120 + pad && y > l.y - 40 && y < l.y + front) return false
    }
    if (Math.hypot((x - PLAZA.x) / (PLAZA.rx + 40 + pad), (y - PLAZA.y) / (PLAZA.ry + 40 + pad)) < 1) return false
    if (Math.hypot(x - FOUNTAIN.x, y - FOUNTAIN.y) < 130 + pad) return false
    if (furniture.some(f => Math.hypot(x - f.x, y - f.y) < 70 + pad)) return false
    if (distToPoly(x, y, RIVER) < RIVER_W / 2 + 40 + pad && y < H + 200) return false
    return true
  }

  const EDGE = 380
  const edgeness = (x, y) => {
    const d = Math.min(x, W - x, y, H - y)       // negatif bila di luar dunia
    return d < 0 ? 1.4 : d < EDGE ? 1 - d / EDGE + 0.45 : 0
  }

  // Pohon: grid ber-jitter, kerapatan mengikuti tepi dunia + gumpalan
  const trees = []
  for (let gx = -700; gx < W + 700; gx += 92) {
    for (let gy = -700; gy < H + 700; gy += 92) {
      const x = gx + (R() - 0.5) * 70, y = gy + (R() - 0.5) * 70
      const p = Math.min(1, 0.26 + 0.7 * grove(x, y) * 0.8 + edgeness(x, y))
      if (R() > p || !free(x, y)) continue
      const outside = edgeness(x, y) > 1
      trees.push({
        x, y, s: (outside ? 1.15 : 0.82) + R() * 0.6, rot: R() * Math.PI * 2,
        kind: R() < 0.62 ? 'pine' : 'leafy', h: (R() - 0.5) * 0.06, l: (R() - 0.5) * 0.12,
      })
    }
  }

  const bushes = [], flowers = [], rocks = []
  const FL = ['#ff8fb0', '#ffd27a', '#fff3e0', '#c9a6ff', '#ff9a7a']
  for (let i = 0; i < 1400 && bushes.length < 230; i++) {
    const x = 120 + R() * (W - 240), y = 120 + R() * (H - 240)
    if (!free(x, y, 25)) continue
    bushes.push({ x, y, s: 0.7 + R() * 0.7, rot: R() * 6.28, fc: FL[Math.floor(R() * FL.length)], flower: R() < 0.55, l: (R() - 0.5) * 0.1 })
  }
  for (let i = 0; i < 700 && flowers.length < 160; i++) {
    const cx = 100 + R() * (W - 200), cy = 100 + R() * (H - 200)
    if (!free(cx, cy, 10)) continue
    const c = FL[Math.floor(R() * FL.length)]
    for (let k = 0; k < 3; k++) flowers.push({ x: cx + (R() - 0.5) * 60, y: cy + (R() - 0.5) * 60, s: 0.7 + R() * 0.6, c })
  }
  for (let i = 0; i < 600 && rocks.length < 46; i++) {
    const x = 100 + R() * (W - 200), y = 100 + R() * (H - 200)
    if (!free(x, y, 15)) continue
    rocks.push({ x, y, s: 0.6 + R() * 1.1, rot: R() * 6.28 })
  }

  // Batu jalan setapak
  const stones = []
  roads.forEach(pts => {
    let acc = 0
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
      const len = Math.hypot(bx - ax, by - ay)
      acc += len
      if (acc < 24 || len === 0) continue
      acc = 0
      const nx = -(by - ay) / len, ny = (bx - ax) / len
      for (const k of [-1, 0, 1]) {
        stones.push({ x: bx + nx * k * 17 + (R() - 0.5) * 12, y: by + ny * k * 17 + (R() - 0.5) * 12, s: 0.7 + R() * 0.6, rot: R() * 6.28, l: (R() - 0.5) * 0.1 })
      }
    }
  })

  return { trees, bushes, flowers, rocks, stones, roads, river: RIVER }
}
