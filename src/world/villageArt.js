// src/world/villageArt.js
// Illustrated 2D Living Village — semua seni digambar prosedural (tanpa aset eksternal)
// dan di-cache. Bagian statis (tanah, jalan, kolam, semak, bunga) dirender SEKALI ke
// offscreen canvas; pohon dibuat sebagai sprite; bangunan digambar per frame supaya
// bisa beranimasi (jendela berpendar, hover).
//
// Semua fungsi menerima data lokasi (x, y, name, accent, style) dari WorldMap.jsx,
// jadi menambah lokasi baru tidak perlu mengubah file ini.

export const WORLD_W = 3200
export const WORLD_H = 2200

const FONT = 'DM Sans, sans-serif'

// ── Utilitas ──────────────────────────────────────────────────────

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)

// Catmull-Rom → polyline halus untuk jalan setapak yang melengkung
export function smoothPath(points, seg = 14) {
  const p = [points[0], ...points, points[points.length - 1]]
  const out = []
  for (let i = 1; i < p.length - 2; i++) {
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t
      const f = (a, b, c, d) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([
        f(p[i - 1][0], p[i][0], p[i + 1][0], p[i + 2][0]),
        f(p[i - 1][1], p[i][1], p[i + 1][1], p[i + 2][1]),
      ])
    }
  }
  out.push(points[points.length - 1])
  return out
}

function distToLines(x, y, lines) {
  let m = 1e9
  for (const l of lines) {
    for (let i = 0; i < l.length; i += 2) {
      const d = Math.hypot(x - l[i][0], y - l[i][1])
      if (d < m) m = d
    }
  }
  return m
}

const ell = (g, x, y, rx, ry, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill()
}
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
const rrect = (g, x, y, w, h, r) => {
  g.beginPath()
  if (g.roundRect) g.roundRect(x, y, w, h, r)
  else g.rect(x, y, w, h)
}
const poly = (g, pts) => {
  g.beginPath()
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
  g.closePath()
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

function tuft(g, x, y, R) {
  g.lineWidth = 1.8; g.lineCap = 'round'
  for (let i = -1; i <= 1; i++) {
    g.strokeStyle = R() < 0.5 ? '#3f8c3b' : '#74c05a'
    g.beginPath(); g.moveTo(x + i * 3, y); g.lineTo(x + i * 5 + (R() - 0.5) * 3, y - 9 - R() * 4); g.stroke()
  }
}

function bush(g, x, y, r, R, fruit) {
  const blobs = [[0, 0, r], [-r * 0.7, r * 0.2, r * 0.7], [r * 0.7, r * 0.2, r * 0.7], [0, -r * 0.5, r * 0.65]]
  g.fillStyle = 'rgba(20,45,30,0.28)'; ell(g, x + r * 0.3, y + r * 0.8, r * 1.5, r * 0.5)
  g.fillStyle = '#1f5a2e'; blobs.forEach(([dx, dy, rr]) => circ(g, x + dx, y + dy, rr + 2))
  blobs.forEach(([dx, dy, rr]) => {
    const gr = g.createRadialGradient(x + dx - rr * 0.3, y + dy - rr * 0.4, 1, x + dx, y + dy, rr)
    gr.addColorStop(0, '#7ad05e'); gr.addColorStop(1, '#2f8a3e')
    g.fillStyle = gr; circ(g, x + dx, y + dy, rr)
  })
  if (fruit) {
    g.fillStyle = fruit
    for (let i = 0; i < 5; i++) circ(g, x + (R() - 0.5) * r * 1.6, y + (R() - 0.5) * r * 1.2, 2.6)
  }
}

function flower(g, x, y, c, s = 1) {
  g.fillStyle = c
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    circ(g, x + Math.cos(a) * 3.2 * s, y + Math.sin(a) * 3.2 * s, 2.4 * s)
  }
  g.fillStyle = '#fff2b0'; circ(g, x, y, 1.9 * s)
}

const FLOWER_COLORS = ['#ff8fa8', '#ffd36e', '#ffffff', '#c9a6f0', '#ff9d6e', '#8fc7ff']

// ── Tanah statis (di-cache) ───────────────────────────────────────

export function buildGround({ roads, ponds, plaza, fountain, locations }) {
  const W = WORLD_W, H = WORLD_H
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  const R = rng(11)

  g.fillStyle = '#5aa846'; g.fillRect(0, 0, W, H)

  // Variasi warna rumput berlapis (blob lembut)
  const tones = [[130, 205, 96, 0.26], [70, 146, 60, 0.26], [160, 214, 104, 0.18], [48, 118, 58, 0.2]]
  for (let i = 0; i < 650; i++) {
    const [r, gg, b, a] = tones[i % tones.length]
    const x = R() * W, y = R() * H, rad = 90 + R() * 230
    const gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, `rgba(${r},${gg},${b},${a})`)
    gr.addColorStop(1, `rgba(${r},${gg},${b},0)`)
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }

  // Helai rumput
  g.lineCap = 'round'; g.lineWidth = 1.6
  for (let i = 0; i < 18000; i++) {
    const x = R() * W, y = R() * H
    g.strokeStyle = R() < 0.5 ? 'rgba(160,222,116,0.55)' : 'rgba(38,106,48,0.5)'
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 5, y - 4 - R() * 7); g.stroke()
  }

  // Jalan setapak: tepi lembut → pasir → tengah terang
  const stroke = (pts, w, style) => {
    g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke()
  }
  roads.forEach(p => {
    stroke(p, 96, 'rgba(36,90,44,0.26)')
    stroke(p, 76, '#b88f55')
    stroke(p, 66, '#e7cf98')
    stroke(p, 48, '#f1dfae')
  })

  // Plaza gereja
  const { x: px, y: py, rx, ry } = plaza
  g.fillStyle = 'rgba(36,90,44,0.26)'; ell(g, px, py + 6, rx + 34, ry + 30)
  g.fillStyle = '#b88f55'; ell(g, px, py, rx + 12, ry + 12)
  g.fillStyle = '#ead2a0'; ell(g, px, py, rx, ry)
  g.strokeStyle = 'rgba(176,138,84,0.5)'; g.lineWidth = 2.5
  ;[0.88, 0.7, 0.52].forEach(k => { g.beginPath(); g.ellipse(px, py, rx * k, ry * k, 0, 0, Math.PI * 2); g.stroke() })
  g.lineWidth = 2
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    g.beginPath()
    g.moveTo(px + Math.cos(a) * rx * 0.52, py + Math.sin(a) * ry * 0.52)
    g.lineTo(px + Math.cos(a) * rx * 0.88, py + Math.sin(a) * ry * 0.88)
    g.stroke()
  }

  // Kerikil / paving di jalan & plaza
  const cobble = (x, y) => {
    g.fillStyle = R() < 0.5 ? 'rgba(176,138,84,0.32)' : 'rgba(255,248,222,0.4)'
    ell(g, x, y, 6 + R() * 5, 4 + R() * 3, R() * 3)
  }
  roads.forEach(p => {
    let acc = 0
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i]
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1
      acc += len
      if (acc < 18) continue
      acc = 0
      const nx = -dy / len, ny = dx / len
      const off = (R() - 0.5) * 50
      cobble(b[0] + nx * off, b[1] + ny * off)
      if (R() < 0.4) {
        const side = R() < 0.5 ? 1 : -1, e = 44 + R() * 8
        tuft(g, b[0] + nx * e * side, b[1] + ny * e * side, R)
      }
    }
  })
  for (let i = 0; i < 420; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R())
    cobble(px + Math.cos(a) * rx * 0.95 * d, py + Math.sin(a) * ry * 0.95 * d)
  }

  // Kolam
  ponds.forEach(p => {
    g.fillStyle = 'rgba(36,90,44,0.3)'; ell(g, p.x, p.y + 6, p.rx + 40, p.ry + 32)
    g.fillStyle = '#d9c28b'; ell(g, p.x, p.y, p.rx + 24, p.ry + 18)
    g.fillStyle = '#bfa56c'; ell(g, p.x, p.y, p.rx + 10, p.ry + 8)
    const gr = g.createLinearGradient(0, p.y - p.ry, 0, p.y + p.ry)
    gr.addColorStop(0, '#76cfea'); gr.addColorStop(1, '#2d80b6')
    g.fillStyle = gr; ell(g, p.x, p.y, p.rx, p.ry)
    g.fillStyle = 'rgba(255,255,255,0.22)'; ell(g, p.x - p.rx * 0.25, p.y - p.ry * 0.35, p.rx * 0.5, p.ry * 0.22)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + R() * 0.2
      const sx = p.x + Math.cos(a) * (p.rx + 10), sy = p.y + Math.sin(a) * (p.ry + 8)
      g.fillStyle = 'rgba(20,45,30,0.3)'; ell(g, sx + 2, sy + 4, 11, 6)
      g.fillStyle = '#b6ac9a'; ell(g, sx, sy, 10 + R() * 3, 7 + R() * 2, R())
      g.fillStyle = '#d9d0bd'; ell(g, sx - 2, sy - 2, 5, 3)
    }
    for (let i = 0; i < 5; i++) {
      const lx = p.x + (R() - 0.5) * p.rx * 1.2, ly = p.y + (R() - 0.5) * p.ry * 1.1
      g.fillStyle = '#3f9a45'; circ(g, lx, ly, 11)
      g.fillStyle = '#76cfea'; poly(g, [[lx, ly], [lx + 12, ly - 4], [lx + 12, ly + 4]]); g.fill()
      if (i % 2 === 0) flower(g, lx - 2, ly - 2, '#ff8fa8', 1.1)
    }
  })

  // Air mancur
  {
    const f = fountain
    g.fillStyle = 'rgba(20,45,30,0.3)'; ell(g, f.x + 6, f.y + 10, 82, 34)
    g.fillStyle = '#a89d8a'; circ(g, f.x, f.y, 74)
    g.fillStyle = '#d6cbb7'; circ(g, f.x, f.y, 68)
    g.fillStyle = '#a89d8a'; circ(g, f.x, f.y, 56)
    const wg = g.createRadialGradient(f.x - 14, f.y - 14, 4, f.x, f.y, 54)
    wg.addColorStop(0, '#9be0f2'); wg.addColorStop(1, '#2f8fc4')
    g.fillStyle = wg; circ(g, f.x, f.y, 52)
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3
    for (let k = 0; k < 3; k++) {
      g.beginPath(); g.arc(f.x, f.y, 14 + k * 11, k, k + 3.6); g.stroke()
    }
    g.fillStyle = '#cfc3b0'; circ(g, f.x, f.y, 11)
    g.fillStyle = '#e9dfcd'; circ(g, f.x - 3, f.y - 3, 6)
  }

  // Semak-semak tersebar
  for (let i = 0, n = 0; i < 700 && n < 150; i++) {
    const x = 60 + R() * (W - 120), y = 60 + R() * (H - 120)
    if (distToLines(x, y, roads) < 80) continue
    if (Math.hypot((x - px) / (rx + 40), (y - py) / (ry + 40)) < 1) continue
    if (locations.some(l => Math.hypot(x - l.x, y - l.y) < l.radius + 20)) continue
    if (ponds.some(p => Math.hypot((x - p.x) / (p.rx + 50), (y - p.y) / (p.ry + 40)) < 1)) continue
    bush(g, x, y, 14 + R() * 12, R, R() < 0.25 ? (R() < 0.5 ? '#e0455a' : '#f2a23c') : null)
    n++
  }

  // Padang bunga
  for (let i = 0, n = 0; i < 2500 && n < 900; i++) {
    const x = R() * W, y = R() * H
    if (distToLines(x, y, roads) < 60) continue
    if (Math.hypot((x - px) / (rx + 20), (y - py) / (ry + 20)) < 1) continue
    if (ponds.some(p => Math.hypot((x - p.x) / (p.rx + 30), (y - p.y) / (p.ry + 24)) < 1)) continue
    const col = FLOWER_COLORS[Math.floor(R() * FLOWER_COLORS.length)]
    const k = 2 + Math.floor(R() * 4)
    for (let j = 0; j < k; j++) flower(g, x + (R() - 0.5) * 40, y + (R() - 0.5) * 30, col, 0.8 + R() * 0.5)
    n++
  }

  // Tepi dunia yang lebih gelap → hutan lebat
  const edge = 300
  ;[
    [0, 0, edge, 0, 0, 0, edge, H],
    [W, 0, W - edge, 0, W - edge, 0, edge, H],
    [0, 0, 0, edge, 0, 0, W, edge],
    [0, H, 0, H - edge, 0, H - edge, W, edge],
  ].forEach(([x0, y0, x1, y1, rx0, ry0, rw, rh]) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1)
    gr.addColorStop(0, 'rgba(22,58,38,0.85)'); gr.addColorStop(1, 'rgba(22,58,38,0)')
    g.fillStyle = gr; g.fillRect(rx0, ry0, rw, rh)
  })

  return c
}

// ── Pohon (sprite) ────────────────────────────────────────────────

const TREE_PALETTES = [
  { dark: '#1f5a2e', mid: '#3a9a46', light: '#74c75c', fruit: null },
  { dark: '#1d5230', mid: '#2f8a4e', light: '#63bd70', fruit: null },
  { dark: '#2a5a28', mid: '#4aa13c', light: '#8bd05a', fruit: null },
  { dark: '#1f5a2e', mid: '#3a9a46', light: '#74c75c', fruit: '#e0455a' },
  { dark: '#2a5a28', mid: '#4aa13c', light: '#8bd05a', fruit: '#f2a23c' },
  { dark: '#2d5a3a', mid: '#3f9b6a', light: '#7bd3a0', fruit: null },
]

export function makeTreeSprites() {
  return TREE_PALETTES.map((p, v) => {
    const c = document.createElement('canvas')
    c.width = 240; c.height = 260
    const g = c.getContext('2d')
    const R = rng(100 + v)
    g.fillStyle = 'rgba(20,35,25,0.32)'; ell(g, 144, 228, 64, 18)
    g.fillStyle = '#5a3a22'; poly(g, [[110, 150], [130, 150], [137, 228], [103, 228]]); g.fill()
    g.fillStyle = '#7d5532'; poly(g, [[110, 150], [118, 150], [120, 228], [103, 228]]); g.fill()
    const blobs = [[0, 0, 56], [-40, 25, 40], [40, 25, 40], [-22, -34, 40], [24, -30, 40], [0, 40, 38], [-54, -2, 30], [54, 0, 30]]
    const cx = 120, cy = 104
    g.fillStyle = p.dark
    blobs.forEach(([dx, dy, r]) => circ(g, cx + dx, cy + dy, r + 3))
    blobs.forEach(([dx, dy, r]) => {
      const gr = g.createRadialGradient(cx + dx - r * 0.35, cy + dy - r * 0.45, 2, cx + dx, cy + dy, r)
      gr.addColorStop(0, p.light); gr.addColorStop(0.65, p.mid); gr.addColorStop(1, p.dark)
      g.fillStyle = gr; circ(g, cx + dx, cy + dy, r)
    })
    for (let i = 0; i < 40; i++) {
      const a = R() * Math.PI * 2, d = R() * 70
      g.fillStyle = rgba([255, 255, 255], 0.03 + R() * 0.05)
      ell(g, cx + Math.cos(a) * d - 12, cy + Math.sin(a) * d - 14, 6 + R() * 6, 3 + R() * 3, R() * 3)
    }
    if (p.fruit) {
      for (let i = 0; i < 14; i++) {
        const a = R() * Math.PI * 2, d = R() * 62
        const fx = cx + Math.cos(a) * d, fy = cy + Math.sin(a) * d
        g.fillStyle = p.fruit; circ(g, fx, fy, 4.5)
        g.fillStyle = 'rgba(255,255,255,0.6)'; circ(g, fx - 1.4, fy - 1.4, 1.5)
      }
    }
    return c
  })
}

export function drawTree(ctx, sprites, v, x, y, s = 1) {
  const spr = sprites[v % sprites.length]
  const k = 0.6 * s
  ctx.drawImage(spr, x - 120 * k, y - 226 * k, 240 * k, 260 * k)
}

export function generateTrees({ locations, roads, ponds, plaza, extra = [] }) {
  const R = rng(42)
  const W = WORLD_W, H = WORLD_H
  const trees = []
  const ok = (x, y, road = 80) => {
    if (distToLines(x, y, roads) < road) return false
    if (locations.some(l => Math.hypot(x - l.x, y - l.y) < l.radius + 70)) return false
    // zona papan nama: di bawah tiap lokasi
    if (locations.some(l => Math.abs(x - l.x) < 150 && y > l.y + 60 && y < l.y + 340)) return false
    if (ponds.some(p => Math.hypot((x - p.x) / (p.rx + 60), (y - p.y) / (p.ry + 50)) < 1)) return false
    if (Math.hypot((x - plaza.x) / (plaza.rx + 50), (y - plaza.y) / (plaza.ry + 50)) < 1) return false
    return true
  }
  const add = (x, y, s) => { if (ok(x, y)) trees.push({ x, y, s, v: Math.floor(R() * 6) }) }

  // Hutan di tepi dunia
  for (let row = 0; row < 3; row++) {
    for (let x = -30; x < W + 40; x += 64 + R() * 44) {
      add(x, 60 + row * 70 + R() * 36, 1.0 + R() * 0.45)
      add(x, H - 10 - row * 70 + R() * 26, 1.0 + R() * 0.45)
    }
    for (let y = 120; y < H - 60; y += 70 + R() * 44) {
      add(30 + row * 66 + R() * 36, y, 1.0 + R() * 0.4)
      add(W - 30 - row * 66 - R() * 36, y, 1.0 + R() * 0.4)
    }
  }
  // Rumpun pohon di padang
  for (let i = 0; i < 40; i++) {
    const cx = 260 + R() * (W - 520), cy = 260 + R() * (H - 520)
    const n = 2 + Math.floor(R() * 4)
    for (let j = 0; j < n; j++) add(cx + (R() - 0.5) * 150, cy + (R() - 0.5) * 110, 0.85 + R() * 0.5)
  }
  extra.forEach(t => add(t.x, t.y, t.s))
  return trees
}

// ── Papan nama ────────────────────────────────────────────────────

export function drawSign(ctx, x, y, name, sub, accent, hovered, big = false) {
  const fs = big ? 30 : 22
  ctx.save()
  ctx.font = `700 ${fs}px ${FONT}`
  const w = ctx.measureText(name).width + (big ? 56 : 44)
  const h = big ? 64 : 40
  const lift = hovered ? -4 : 0
  ctx.translate(x, y + lift)
  ctx.fillStyle = 'rgba(20,30,25,0.3)'; ell(ctx, 4, h + 6, w / 2 + 6, 9)
  ctx.fillStyle = '#5b3a29'; ctx.fillRect(-w / 2 + 14, h - 4, 8, 16); ctx.fillRect(w / 2 - 22, h - 4, 8, 16)
  rrect(ctx, -w / 2, 0, w, h, 10)
  const gr = ctx.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#6b2a48'); gr.addColorStop(1, '#4a1a30')
  ctx.fillStyle = gr; ctx.fill()
  ctx.lineWidth = 3; ctx.strokeStyle = hovered ? '#F4EEF7' : '#d9b36a'; ctx.stroke()
  ctx.fillStyle = accent; circ(ctx, -w / 2 + 12, 12, 2.5); circ(ctx, w / 2 - 12, 12, 2.5)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#F4EEF7'; ctx.fillText(name, 0, sub && big ? h * 0.38 : h / 2)
  if (sub && big) {
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = '#C7A2D5'
    ctx.fillText(sub.toUpperCase(), 0, h * 0.76)
  }
  ctx.restore()
}

function hoverGlow(ctx, x, y, rx, ry, color, hovered, t) {
  if (!hovered) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const a = 0.28 + Math.sin(t * 1.6) * 0.05
  const gr = ctx.createRadialGradient(x, y, 10, x, y, rx)
  gr.addColorStop(0, color + 'aa'); gr.addColorStop(1, color + '00')
  ctx.globalAlpha = a * 2.2
  ctx.fillStyle = gr
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y)
  circ(ctx, x, y, rx)
  ctx.restore(); ctx.restore()
}

// ── Atap, jendela, dan detail rumah ───────────────────────────────

function tiles(g, pts, light, dark, rowGap = 9, vertical = false) {
  g.save()
  poly(g, pts); g.clip()
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const gr = vertical ? g.createLinearGradient(x0, 0, x1, 0) : g.createLinearGradient(0, y0, 0, y1)
  gr.addColorStop(0, light); gr.addColorStop(1, dark)
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0)
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1.4
  if (vertical) {
    for (let x = x0; x < x1; x += rowGap) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke() }
  } else {
    for (let y = y0, r = 0; y < y1; y += rowGap, r++) {
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke()
      g.strokeStyle = 'rgba(0,0,0,0.12)'
      for (let x = x0 + (r % 2) * 7; x < x1; x += 14) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rowGap); g.stroke() }
      g.strokeStyle = 'rgba(0,0,0,0.2)'
    }
  }
  g.restore()
  g.strokeStyle = 'rgba(25,15,30,0.55)'; g.lineWidth = 2.2; poly(g, pts); g.stroke()
}

function windowGlow(g, x, y, w, h, t, seed = 0) {
  const pulse = 0.9 + Math.sin(t * 0.9 + seed) * 0.06
  g.fillStyle = '#fff7e3'; rrect(g, x - 2, y - 2, w + 4, h + 4, 3); g.fill()
  const gr = g.createLinearGradient(0, y, 0, y + h)
  gr.addColorStop(0, `rgba(255,226,150,${pulse})`); gr.addColorStop(1, `rgba(255,170,110,${pulse})`)
  g.fillStyle = gr; g.fillRect(x, y, w, h)
  g.strokeStyle = '#fff7e3'; g.lineWidth = 2
  g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke()
}

function flowerBox(g, x, y, w, colors) {
  g.fillStyle = '#7a4a2c'; g.fillRect(x, y, w, 6)
  for (let i = 0; i < w / 6; i++) flower(g, x + 3 + i * 6, y - 2, colors[i % colors.length], 0.7)
}

function stepStones(g, x, y0, y1) {
  for (let y = y0, i = 0; y < y1; y += 13, i++) {
    g.fillStyle = '#d8ccb5'; ell(g, x + (i % 2 ? 5 : -5), y, 10, 5.5)
    g.fillStyle = '#efe6d3'; ell(g, x + (i % 2 ? 5 : -5) - 2, y - 1.5, 6, 2.5)
  }
}

function picketRow(g, x0, x1, y, gap0 = 1e9, gap1 = -1e9) {
  g.strokeStyle = '#f2ece0'; g.lineWidth = 2
  for (const yy of [y + 6, y + 14]) {
    g.beginPath(); g.moveTo(x0, yy); g.lineTo(gap0, yy); g.moveTo(gap1, yy); g.lineTo(x1, yy); g.stroke()
  }
  for (let x = x0; x <= x1; x += 9) {
    if (x > gap0 && x < gap1) continue
    g.fillStyle = '#f7f1e6'
    poly(g, [[x - 3, y + 20], [x - 3, y + 3], [x, y], [x + 3, y + 3], [x + 3, y + 20]]); g.fill()
    g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 0.8; g.stroke()
  }
}

// Palet rumah
const PALETTES = {
  blue: { wall: '#f1e3c4', wallDark: '#d9c7a0', roofL: '#5c86c8', roofD: '#2f4f8f', trim: '#fff7e3', door: '#7a4a2c', chimney: '#b5654a' },
  plum: { wall: '#f2cfd8', wallDark: '#d8aab8', roofL: '#8a6aa6', roofD: '#503a72', trim: '#fff7e3', door: '#6a3a50', chimney: '#a85a6a' },
  rust: { wall: '#ead9b8', wallDark: '#cdb88f', roofL: '#c2644a', roofD: '#7e3226', trim: '#fff7e3', door: '#5a3a24', chimney: '#8a5a44' },
  cafe: { wall: '#f6e6cf', wallDark: '#dcc6a4', roofL: '#7a5a8a', roofD: '#473260', trim: '#fff7e3', door: '#3f6a4a', chimney: '#a85a6a' },
}

function drawCottage(ctx, loc, hovered, t, pal, opts = {}) {
  const S = opts.S || 1.35
  const seed = loc.x * 0.013
  hoverGlow(ctx, loc.x, loc.y + 40 * S, 190, 110, loc.accent || '#C7A2D5', hovered, t)
  ctx.save()
  ctx.translate(loc.x, loc.y); ctx.scale(S, S)

  // halaman depan
  ctx.fillStyle = 'rgba(110,190,90,0.55)'; ell(ctx, 0, 62, 118, 54)
  ctx.fillStyle = 'rgba(20,35,25,0.28)'; ell(ctx, 22, 62, 100, 18)

  // dinding
  const wallTop = -4, wallBot = 58
  ctx.fillStyle = pal.wall; ctx.fillRect(-68, wallTop, 136, wallBot - wallTop)
  ctx.fillStyle = pal.wallDark; ctx.fillRect(-68, wallBot - 8, 136, 8)
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(40, wallTop, 28, wallBot - wallTop)
  ctx.strokeStyle = 'rgba(60,40,30,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(-68, wallTop, 136, wallBot - wallTop)

  // atap
  tiles(ctx, [[-92, 0], [-64, -74], [64, -74], [92, 0]], pal.roofL, pal.roofD, 9)
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-62, -76, 124, 4)
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-68, 0, 136, 6)

  // cerobong
  ctx.fillStyle = pal.chimney; ctx.fillRect(34, -92, 18, 40)
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(34, -92, 5, 40)
  ctx.fillStyle = '#5a4a44'; ctx.fillRect(31, -97, 24, 7)

  // dormer
  ctx.fillStyle = pal.wall; ctx.fillRect(-18, -62, 36, 30)
  tiles(ctx, [[-24, -62], [0, -84], [24, -62]], pal.roofL, pal.roofD, 7)
  windowGlow(ctx, -9, -56, 18, 20, t, seed)

  // jendela
  windowGlow(ctx, -54, 12, 26, 28, t, seed + 1)
  windowGlow(ctx, 28, 12, 26, 28, t, seed + 2)
  flowerBox(ctx, -56, 42, 30, ['#ff8fa8', '#ffd36e'])
  flowerBox(ctx, 26, 42, 30, ['#c9a6f0', '#ff8fa8'])

  // pintu
  ctx.fillStyle = pal.trim; rrect(ctx, -15, 12, 30, 48, 14); ctx.fill()
  ctx.fillStyle = pal.door; rrect(ctx, -12, 15, 24, 45, 12); ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, 60); ctx.stroke()
  ctx.fillStyle = '#e8c36a'; circ(ctx, 6, 40, 1.8)
  ctx.fillStyle = '#d8ccb5'; ctx.fillRect(-18, 58, 36, 5); ctx.fillStyle = '#efe6d3'; ctx.fillRect(-14, 63, 28, 4)

  if (opts.extra) opts.extra(ctx, t)

  // jalan setapak, pagar, bunga
  stepStones(ctx, 0, 76, 106)
  picketRow(ctx, -108, 108, 88, -22, 22)
  const BR = rng(Math.floor(loc.x * 7 + loc.y))
  bush(ctx, -96, 66, 11, BR, '#ff8fa8')
  bush(ctx, 98, 64, 11, BR, '#ffd36e')
  ctx.restore()

}

function drawPavilion(ctx, loc, hovered, t) {
  const S = 1.4
  hoverGlow(ctx, loc.x, loc.y + 40 * S, 190, 110, loc.accent || '#C7A2D5', hovered, t)
  ctx.save()
  ctx.translate(loc.x, loc.y); ctx.scale(S, S)
  ctx.fillStyle = 'rgba(20,35,25,0.28)'; ell(ctx, 18, 52, 112, 28)
  ctx.fillStyle = '#b6ac9a'; ell(ctx, 0, 40, 100, 44)
  ctx.fillStyle = '#d9d0bd'; ell(ctx, 0, 36, 94, 40)
  ctx.strokeStyle = 'rgba(120,105,85,0.4)'; ctx.lineWidth = 1.5
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 24, 0); ctx.lineTo(i * 24, 74); ctx.stroke() }

  // bangku di dalam
  ctx.fillStyle = '#7a4a2c'; ctx.fillRect(-52, 40, 34, 7); ctx.fillRect(18, 40, 34, 7)

  // tiang
  ;[-78, -42, 42, 78].forEach(x => {
    ctx.fillStyle = '#f2ece0'; ctx.fillRect(x - 4, -8, 8, 56)
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x + 1, -8, 3, 56)
  })
  // lampu tali
  ctx.strokeStyle = 'rgba(60,40,30,0.6)'; ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.moveTo(-78, 2); ctx.quadraticCurveTo(0, 26, 78, 2); ctx.stroke()
  for (let i = 0; i < 9; i++) {
    const u = i / 8, x = -78 + 156 * u, y = 2 + 24 * (1 - Math.pow(2 * u - 1, 2)) * 0.5 + 0
    ctx.fillStyle = `rgba(255,${205 + Math.sin(t * 1.2 + i) * 18},120,0.95)`; circ(ctx, x, y + 6, 2.6)
  }

  // atap kerucut
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ell(ctx, 0, -2, 108, 22)
  const segs = 8
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI + (i / segs) * Math.PI, a1 = Math.PI + ((i + 1) / segs) * Math.PI
    const x0 = Math.cos(a0) * 108, y0 = -4 - Math.sin(a0) * 26
    const x1 = Math.cos(a1) * 108, y1 = -4 - Math.sin(a1) * 26
    ctx.fillStyle = i % 2 ? '#7a5a98' : '#8d6bb0'
    poly(ctx, [[0, -92], [x0, y0], [x1, y1]]); ctx.fill()
    ctx.strokeStyle = 'rgba(30,15,45,0.5)'; ctx.lineWidth = 1.4; ctx.stroke()
  }
  ctx.fillStyle = '#7a5a98'
  ctx.beginPath(); ctx.ellipse(0, -4, 108, 26, 0, 0, Math.PI); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = 'rgba(30,15,45,0.5)'; ctx.lineWidth = 2; ctx.stroke()
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 15, -4 + 26 * Math.sqrt(1 - Math.pow(i * 15 / 108, 2))); ctx.lineTo(i * 4, -46); ctx.stroke()
  }
  ctx.fillStyle = '#e8c36a'; circ(ctx, 0, -95, 5); poly(ctx, [[-2, -92], [2, -92], [0, -110]]); ctx.fill()

  // bunga di sekeliling
  const R = ((n) => () => (n = (n * 9301 + 49297) % 233280) / 233280)(Math.floor(loc.x))
  for (let i = 0; i < 18; i++) {
    const a = R() * Math.PI * 2
    flower(ctx, Math.cos(a) * 118, 40 + Math.sin(a) * 52, FLOWER_COLORS[i % 6], 0.9)
  }
  bush(ctx, -104, 52, 12, R, '#ff8fa8'); bush(ctx, 106, 54, 12, R, '#ffd36e')
  ctx.restore()
}

function cafeExtra(ctx) {
  // kanopi bergaris
  const stripes = 8, x0 = -76, x1 = 76
  for (let i = 0; i < stripes; i++) {
    const a = x0 + ((x1 - x0) / stripes) * i, b = x0 + ((x1 - x0) / stripes) * (i + 1)
    ctx.fillStyle = i % 2 ? '#fff7e3' : '#3f9a5a'
    poly(ctx, [[a, 2], [b, 2], [b + 3, 18], [a - 3, 18]]); ctx.fill()
  }
  ctx.strokeStyle = 'rgba(20,50,30,0.5)'; ctx.lineWidth = 1.4; ctx.strokeRect(x0 - 3, 2, x1 - x0 + 6, 16)
  // papan kapur
  ctx.fillStyle = '#3a2a24'; rrect(ctx, 52, 44, 24, 28, 3); ctx.fill()
  ctx.fillStyle = '#2f3a36'; ctx.fillRect(55, 47, 18, 18)
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(58, 52); ctx.lineTo(70, 52); ctx.moveTo(58, 57); ctx.lineTo(66, 57); ctx.stroke()
  // meja & payung
  ;[[-92, 74], [96, 78]].forEach(([x, y], i) => {
    ctx.fillStyle = 'rgba(20,35,25,0.28)'; ell(ctx, x + 6, y + 14, 22, 7)
    ctx.fillStyle = '#7a4a2c'; ctx.fillRect(x - 2, y - 2, 4, 16)
    ctx.fillStyle = i ? '#e07a8c' : '#e8c36a'
    ctx.beginPath(); ctx.arc(x, y - 4, 20, Math.PI, 0); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2; ctx.stroke()
    ctx.fillStyle = '#efe6d3'; ell(ctx, x, y + 6, 12, 5)
  })
}

export const KOMSEL_DRAWERS = [
  (ctx, loc, hov, t) => drawCottage(ctx, loc, hov, t, PALETTES.blue),
  (ctx, loc, hov, t) => drawPavilion(ctx, loc, hov, t),
  (ctx, loc, hov, t) => drawCottage(ctx, loc, hov, t, PALETTES.plum, { S: 1.45 }),
  (ctx, loc, hov, t) => drawCottage(ctx, loc, hov, t, PALETTES.cafe, { extra: cafeExtra }),
  (ctx, loc, hov, t) => drawCottage(ctx, loc, hov, t, PALETTES.rust),
]

// ── Gereja pusat: AbbaYouth Palem ─────────────────────────────────

function roofHalves(g, x0, y0, x1, y1, orient, cLight, cDark) {
  if (orient === 'v') {
    const mx = (x0 + x1) / 2
    tiles(g, [[x0, y0], [mx, y0], [mx, y1], [x0, y1]], cLight, cDark, 9)
    tiles(g, [[mx, y0], [x1, y0], [x1, y1], [mx, y1]], cDark, '#2c2250', 9)
    g.fillStyle = '#C7A2D5'; g.fillRect(mx - 2, y0, 4, y1 - y0)
  } else {
    const my = (y0 + y1) / 2
    tiles(g, [[x0, y0], [x1, y0], [x1, my], [x0, my]], cLight, cDark, 9)
    tiles(g, [[x0, my], [x1, my], [x1, y1], [x0, y1]], cDark, '#2c2250', 9)
    g.fillStyle = '#C7A2D5'; g.fillRect(x0, my - 2, x1 - x0, 4)
  }
}

function archWindow(g, x, y, w, h, t, seed) {
  g.fillStyle = '#fff7e3'
  g.beginPath(); g.moveTo(x - 3, y + h); g.lineTo(x - 3, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 3, Math.PI, 0); g.lineTo(x + w + 3, y + h); g.closePath(); g.fill()
  const pulse = 0.88 + Math.sin(t * 0.8 + seed) * 0.06
  const gr = g.createLinearGradient(0, y, 0, y + h)
  gr.addColorStop(0, `rgba(232,160,200,${pulse})`); gr.addColorStop(0.6, `rgba(255,205,140,${pulse})`); gr.addColorStop(1, `rgba(255,170,110,${pulse})`)
  g.fillStyle = gr
  g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fill()
  g.strokeStyle = '#fff7e3'; g.lineWidth = 1.8
  g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.55); g.lineTo(x + w, y + h * 0.55); g.stroke()
}

function pinnacle(g, x, y, h = 22, w = 7) {
  g.fillStyle = '#d4c3a4'; g.fillRect(x - w / 2, y - h * 0.45, w, h * 0.45)
  g.fillStyle = '#6a5aa6'; poly(g, [[x - w / 2 - 1, y - h * 0.45], [x, y - h], [x + w / 2 + 1, y - h * 0.45]]); g.fill()
  g.strokeStyle = 'rgba(30,15,45,0.55)'; g.lineWidth = 1.2; g.stroke()
  g.fillStyle = '#f5d98a'; circ(g, x, y - h - 1.5, 2)
}

function wallLamp(g, x, y, t, seed) {
  const f = 0.85 + Math.sin(t * 1.4 + seed) * 0.1
  g.save(); g.globalCompositeOperation = 'lighter'
  const gr = g.createRadialGradient(x, y, 0, x, y, 34)
  gr.addColorStop(0, `rgba(255,200,120,${0.5 * f})`); gr.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = gr; circ(g, x, y, 34); g.restore()
  g.fillStyle = '#3a2a24'; g.fillRect(x - 1.5, y - 10, 3, 6)
  g.fillStyle = '#ffe9b0'; rrect(g, x - 4, y - 6, 8, 11, 2); g.fill()
  g.strokeStyle = '#3a2a24'; g.lineWidth = 1.2; g.stroke()
}

function ivy(g, x, y, n, R) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#2f7a3c' : '#4aa044'
    circ(g, x + (R() - 0.5) * 18, y + R() * 34, 3.5 + R() * 2.5)
  }
}

export function drawChurch(ctx, loc, hovered, t) {
  const S = 1.2
  hoverGlow(ctx, loc.x, loc.y + 120, 330, 200, loc.accent || '#C7A2D5', hovered, t)
  const g = ctx
  const R = ((n) => () => (n = (n * 9301 + 49297) % 233280) / 233280)(5)
  g.save()
  g.translate(loc.x, loc.y + 20); g.scale(S, S)

  // bayangan lembut
  g.fillStyle = 'rgba(20,30,25,0.2)'
  poly(g, [[-200, 160], [245, 160], [292, 198], [-165, 206]]); g.fill()

  // atap sayap serambi
  roofHalves(g, -150, -34, -92, 44, 'v', '#6a5aa6', '#4a3a7a')
  roofHalves(g, 92, -34, 150, 44, 'v', '#6a5aa6', '#4a3a7a')
  // atap nave
  roofHalves(g, -92, -205, 92, 44, 'v', '#6a5aa6', '#4a3a7a')
  // lukisan emas di tepi atap nave
  g.strokeStyle = '#d9b36a'; g.lineWidth = 3
  g.strokeRect(-92, -205, 184, 249)
  // dormer jendela di sisi nave
  ;[[-48, -168], [48, -168], [-48, -106], [48, -106]].forEach(([x, y], i) => {
    g.fillStyle = '#e9dcc3'; g.fillRect(x - 11, y - 6, 22, 18)
    g.strokeStyle = 'rgba(60,40,30,0.5)'; g.lineWidth = 1.5; g.strokeRect(x - 11, y - 6, 22, 18)
    tiles(g, [[x - 14, y - 6], [x, y - 22], [x + 14, y - 6]], '#7a6ab6', '#46386f', 6)
    archWindow(g, x - 5, y - 2, 10, 14, t, i + 9)
  })
  // atap transept
  roofHalves(g, -150, -122, 150, -62, 'h', '#7a6ab6', '#52428a')
  g.strokeStyle = '#d9b36a'; g.lineWidth = 3; g.strokeRect(-150, -122, 300, 60)
  ;[-1, 1].forEach(sd => {
    g.fillStyle = '#e9dcc3'; poly(g, [[sd * 150, -122], [sd * 164, -92], [sd * 150, -62]]); g.fill()
    g.strokeStyle = 'rgba(60,40,30,0.5)'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#fff7e3'; circ(g, sd * 155, -92, 5)
    g.fillStyle = 'rgba(232,160,200,0.95)'; circ(g, sd * 155, -92, 3.4)
  })
  // finial emas di ujung punggung atap
  g.fillStyle = '#f5d98a'; circ(g, 0, -207, 4); circ(g, -152, -92, 3); circ(g, 152, -92, 3)

  // fasad batu
  const fx0 = -150, fx1 = 150, fy0 = 44, fy1 = 166
  const wg = g.createLinearGradient(fx0, 0, fx1, 0)
  wg.addColorStop(0, '#e2d3b6'); wg.addColorStop(0.5, '#efe3cb'); wg.addColorStop(1, '#dccdae')
  g.fillStyle = wg; g.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0)
  g.save(); g.beginPath(); g.rect(fx0, fy0, fx1 - fx0, fy1 - fy0); g.clip()
  g.strokeStyle = 'rgba(120,100,80,0.16)'; g.lineWidth = 1.2
  for (let y = fy0; y < fy1; y += 14) { g.beginPath(); g.moveTo(fx0, y); g.lineTo(fx1, y); g.stroke() }
  for (let y = fy0, r = 0; y < fy1; y += 14, r++) for (let x = fx0 + (r % 2) * 14; x < fx1; x += 28) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke() }
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(fx0, fy0, fx1 - fx0, 9)
  g.fillStyle = '#c9b996'; g.fillRect(fx0, fy1 - 14, fx1 - fx0, 14)
  g.fillStyle = '#d9b36a'; g.fillRect(fx0, fy0 + 10, fx1 - fx0, 2.5)          // pita emas
  g.restore()
  g.strokeStyle = 'rgba(60,40,30,0.55)'; g.lineWidth = 2.4; g.strokeRect(fx0, fy0, fx1 - fx0, fy1 - fy0)

  // buttress + pinnacle
  ;[-150, -92, 92, 150].forEach(x => {
    g.fillStyle = '#d4c3a4'; g.fillRect(x - 6, fy0 - 4, 12, fy1 - fy0 + 4)
    g.strokeStyle = 'rgba(60,40,30,0.4)'; g.lineWidth = 1.5; g.strokeRect(x - 6, fy0 - 4, 12, fy1 - fy0 + 4)
    pinnacle(g, x, fy0 - 2, 24, 8)
  })

  // sulur di sudut fasad
  ivy(g, -142, 112, 9, R); ivy(g, 142, 112, 9, R)

  // menara lonceng
  const tw = g.createLinearGradient(-46, 0, 46, 0)
  tw.addColorStop(0, '#f2e7d0'); tw.addColorStop(1, '#dccdae')
  g.fillStyle = tw; g.fillRect(-46, -84, 92, 152)
  g.strokeStyle = 'rgba(60,40,30,0.55)'; g.lineWidth = 2.4; g.strokeRect(-46, -84, 92, 152)
  g.fillStyle = '#d9b36a'; g.fillRect(-46, -52, 92, 3); g.fillRect(-46, 30, 92, 3)   // pita emas menara
  // ruang lonceng (belfry)
  ;[-22, 22].forEach(x => {
    g.fillStyle = '#2b1f3a'
    g.beginPath(); g.moveTo(x - 11, -52); g.lineTo(x - 11, -72); g.arc(x, -72, 11, Math.PI, 0); g.lineTo(x + 11, -52); g.closePath(); g.fill()
    g.strokeStyle = '#fff7e3'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#e8c36a'                                                         // lonceng
    g.beginPath(); g.moveTo(x - 6, -56); g.quadraticCurveTo(x, -76, x + 6, -56); g.closePath(); g.fill()
    g.fillStyle = '#b8902f'; circ(g, x, -55, 2)
  })
  // atap piramida menara + tepi emas
  poly(g, [[-58, -82], [0, -178], [0, -82]]); g.fillStyle = '#7a6ab6'; g.fill()
  poly(g, [[0, -178], [58, -82], [0, -82]]); g.fillStyle = '#46386f'; g.fill()
  g.strokeStyle = '#d9b36a'; g.lineWidth = 2.6
  poly(g, [[-58, -82], [0, -178], [58, -82]]); g.stroke()
  g.strokeStyle = 'rgba(25,15,40,0.6)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, -178); g.lineTo(0, -82); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.2
  for (let k = 1; k < 7; k++) { const yy = -82 - k * 14, w = 58 * (1 - k / 6.9); g.beginPath(); g.moveTo(-w, yy); g.lineTo(w, yy); g.stroke() }
  pinnacle(g, -52, -82, 26, 8); pinnacle(g, 52, -82, 26, 8)

  // salib emas bercahaya (pelan)
  const glow = 0.5 + Math.sin(t * 0.9) * 0.1
  g.save(); g.globalCompositeOperation = 'lighter'
  const cg = g.createRadialGradient(0, -206, 2, 0, -206, 56)
  cg.addColorStop(0, `rgba(255,220,150,${glow})`); cg.addColorStop(1, 'rgba(255,220,150,0)')
  g.fillStyle = cg; circ(g, 0, -206, 56); g.restore()
  g.fillStyle = '#f5d98a'; g.fillRect(-3.5, -236, 7, 56); g.fillRect(-15, -222, 30, 7)
  g.strokeStyle = 'rgba(90,60,20,0.7)'; g.lineWidth = 1.2; g.strokeRect(-3.5, -236, 7, 56); g.strokeRect(-15, -222, 30, 7)

  // jendela mawar besar dengan tracery
  g.fillStyle = '#d9b36a'; circ(g, 0, -4, 30)
  g.fillStyle = '#fff7e3'; circ(g, 0, -4, 27)
  const rg = g.createRadialGradient(0, -4, 2, 0, -4, 25)
  const rp = 0.9 + Math.sin(t * 0.8) * 0.05
  rg.addColorStop(0, `rgba(255,226,160,${rp})`); rg.addColorStop(0.5, 'rgba(232,160,200,0.95)'); rg.addColorStop(1, 'rgba(110,70,170,0.95)')
  g.fillStyle = rg; circ(g, 0, -4, 25)
  g.strokeStyle = '#fff7e3'; g.lineWidth = 2
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(0, -4); g.lineTo(Math.cos(a) * 25, -4 + Math.sin(a) * 25); g.stroke() }
  g.beginPath(); g.arc(0, -4, 12, 0, Math.PI * 2); g.stroke()
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; g.beginPath(); g.arc(Math.cos(a) * 18, -4 + Math.sin(a) * 18, 4.5, 0, Math.PI * 2); g.stroke() }

  // portal utama: tiga lengkung bertingkat
  ;[[44, '#c7b690'], [38, '#d9cbaa'], [33, '#e9dcc3']].forEach(([r, c]) => {
    g.fillStyle = c
    g.beginPath(); g.moveTo(-r, fy1); g.lineTo(-r, 98); g.arc(0, 98, r, Math.PI, 0); g.lineTo(r, fy1); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(60,40,30,0.45)'; g.lineWidth = 1.6; g.stroke()
  })
  // tympanum kaca patri di atas pintu
  g.save(); g.beginPath(); g.moveTo(-27, 102); g.lineTo(-27, 98); g.arc(0, 98, 27, Math.PI, 0); g.lineTo(27, 102); g.closePath(); g.clip()
  const tg = g.createLinearGradient(0, 70, 0, 104)
  tg.addColorStop(0, `rgba(232,160,200,${0.9 + Math.sin(t * 0.8) * 0.05})`); tg.addColorStop(1, 'rgba(255,200,130,0.95)')
  g.fillStyle = tg; g.fillRect(-27, 70, 54, 34)
  g.strokeStyle = '#fff7e3'; g.lineWidth = 1.6
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 9, 71); g.lineTo(i * 9, 104); g.stroke() }
  g.beginPath(); g.moveTo(-27, 90); g.lineTo(27, 90); g.stroke()
  g.fillStyle = '#f5d98a'; g.fillRect(-1.5, 76, 3, 12); g.fillRect(-5, 80, 10, 3)
  g.restore()
  // pintu ganda
  const dg = g.createLinearGradient(-27, 0, 27, 0); dg.addColorStop(0, '#8a5a38'); dg.addColorStop(0.5, '#6a4228'); dg.addColorStop(1, '#8a5a38')
  g.fillStyle = dg; g.fillRect(-27, 104, 54, fy1 - 104)
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 104); g.lineTo(0, fy1); g.stroke()
  g.strokeStyle = '#2b2018'; g.lineWidth = 2.2
  ;[116, 142].forEach(y => { g.beginPath(); g.moveTo(-27, y); g.lineTo(-8, y); g.moveTo(27, y); g.lineTo(8, y); g.stroke() })
  g.fillStyle = '#e8c36a'; circ(g, -6, 136, 2.4); circ(g, 6, 136, 2.4)
  wallLamp(g, -52, 108, t, 1); wallLamp(g, 52, 108, t, 2)

  // tangga + pagar tangga + guci bunga
  ;[[-46, 46, 166, 176], [-54, 54, 176, 186], [-62, 62, 186, 196]].forEach(([a, b2, y0, y1], i) => {
    g.fillStyle = i % 2 ? '#d8ccb5' : '#e9dfcd'; g.fillRect(a, y0, b2 - a, y1 - y0)
    g.strokeStyle = 'rgba(100,80,60,0.4)'; g.lineWidth = 1.2; g.strokeRect(a, y0, b2 - a, y1 - y0)
  })
  ;[-70, 70].forEach(x => {
    g.fillStyle = '#c7b690'; g.fillRect(x - 5, 164, 10, 34)
    g.strokeStyle = 'rgba(60,40,30,0.45)'; g.lineWidth = 1.2; g.strokeRect(x - 5, 164, 10, 34)
    g.fillStyle = '#9a6a4a'; g.fillRect(x - 7, 154, 14, 10)
    flower(g, x - 4, 152, '#ff8fa8', 1.2); flower(g, x + 4, 150, '#fff7e3', 1.2); flower(g, x, 146, '#ffd36e', 1.2)
  })

  // jendela lancip samping (dua pasang)
  ;[-128, -104, 104, 128].forEach((x, i) => archWindow(g, x - 8, 70, 16, 56, t, i))

  // spanduk burgundy
  ;[-76, 76].forEach(x => {
    g.fillStyle = '#e8c36a'; g.fillRect(x - 11, 62, 22, 3)
    g.fillStyle = '#7a2848'; poly(g, [[x - 10, 65], [x + 10, 65], [x + 10, 110], [x, 102], [x - 10, 110]]); g.fill()
    g.fillStyle = '#f5d98a'; g.fillRect(x - 1.5, 72, 3, 16); g.fillRect(x - 6, 78, 12, 3)
  })

  // taman bunga & semak di kiri-kanan tangga
  ;[[-112, 184], [-136, 178], [112, 184], [136, 178]].forEach(([x, y], i) => {
    bush(g, x, y, 11, R, i % 2 ? '#ff8fa8' : '#ffd36e')
  })
  for (let i = 0; i < 14; i++) {
    flower(g, -150 + R() * 70, 188 + R() * 10, FLOWER_COLORS[i % 6], 0.9)
    flower(g, 80 + R() * 70, 188 + R() * 10, FLOWER_COLORS[(i + 3) % 6], 0.9)
  }

  g.restore()
}

// ── Lilin doa di Prayer Garden ───────────────────────────────────

// 40 tempat lilin dalam koordinat lokal taman: cincin dalam, tengah, dan luar
export const GARDEN_SLOTS = (() => {
  const s = []
  const ring = (r, n, off) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + off; s.push([Math.cos(a) * r, Math.sin(a) * r]) } }
  ring(34, 8, 0.4); ring(56, 14, 0.26); ring(76, 18, 0.1)
  return s
})()
export const CANDLE_MAX = GARDEN_SLOTS.length

// Penempatan stabil: tiap doa selalu menempati slot yang sama (dari id-nya),
// jadi lilin tidak berpindah-pindah saat ada doa baru.
export function layoutCandles(prayers) {
  const sorted = [...(prayers || [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
  const used = new Set(), out = []
  sorted.forEach(p => {
    if (out.length >= CANDLE_MAX) return
    const h = Math.abs(hash(String(p.id)))
    let s = h % CANDLE_MAX
    while (used.has(s)) s = (s + 1) % CANDLE_MAX
    used.add(s)
    out.push({
      id: p.id, slot: s, count: p.pray_count || 0,
      name: p.is_anonymous ? 'Anonim' : (p.nama_user || 'Anggota'),
      text: String(p.isi_doa || '').slice(0, 160),
      created: p.created_at, seed: (h % 628) / 100,
    })
  })
  return out
}

// Lilin di bawah kursor (koordinat dunia), untuk tooltip
export function candleAt(loc, candles, wx, wy) {
  if (!candles) return null
  let best = null, bd = 16
  candles.forEach(c => {
    const [lx, ly] = GARDEN_SLOTS[c.slot]
    const d = Math.hypot(wx - (loc.x + lx * 1.3), wy - (loc.y + (ly - 4) * 1.3))
    if (d < bd) { bd = d; best = c }
  })
  return best
}

// Makin sering didoakan, makin terang & besar nyalanya
function drawCandle(g, x, y, c, t, hover, dim) {
  const inten = Math.min(1, (c.count || 0) / 10)
  const fl = 0.84 + Math.sin(t * 3.2 + (c.seed || 0)) * 0.16
  const glowR = 14 + 22 * inten
  g.save(); g.globalCompositeOperation = 'lighter'
  const gr = g.createRadialGradient(x, y - 8, 0, x, y - 8, glowR)
  gr.addColorStop(0, `rgba(255,205,120,${(0.4 + 0.3 * inten) * fl * dim})`); gr.addColorStop(1, 'rgba(255,205,120,0)')
  g.fillStyle = gr; circ(g, x, y - 8, glowR); g.restore()

  g.fillStyle = 'rgba(20,35,25,0.3)'; ell(g, x + 1.5, y + 1.5, 4, 2)
  g.fillStyle = '#f4ead2'; g.fillRect(x - 2.2, y - 7, 4.4, 8)
  g.fillStyle = '#d8caa8'; g.fillRect(x + 0.6, y - 7, 1.6, 8)
  const fh = (5 + 4 * inten) * (0.92 + 0.08 * fl)
  g.fillStyle = `rgba(255,${185 + 45 * inten},80,${0.95 * dim + 0.05})`
  g.beginPath(); g.moveTo(x, y - 7 - fh); g.quadraticCurveTo(x + 3 + inten, y - 9, x, y - 6.5); g.quadraticCurveTo(x - 3 - inten, y - 9, x, y - 7 - fh); g.fill()
  g.fillStyle = 'rgba(255,248,210,0.95)'; ell(g, x, y - 8.6, 1, 2 + inten)
  if (hover) {
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.4
    g.beginPath(); g.arc(x, y - 6, 9, 0, Math.PI * 2); g.stroke()
  }
}

// ── Prayer Garden ─────────────────────────────────────────────────

export function drawGarden(ctx, loc, hovered, t, candles = null, hoverId = null) {
  const S = 1.3
  hoverGlow(ctx, loc.x, loc.y + 10, 200, 150, loc.accent || '#B6D8B1', hovered, t)
  const g = ctx
  g.save(); g.translate(loc.x, loc.y); g.scale(S, S)
  const R = ((n) => () => (n = (n * 9301 + 49297) % 233280) / 233280)(77)

  g.fillStyle = 'rgba(20,35,25,0.3)'; ell(g, 12, 18, 108, 98)
  g.fillStyle = '#d9c28b'; circ(g, 0, 0, 100)
  const lg = g.createRadialGradient(-20, -24, 6, 0, 0, 92)
  lg.addColorStop(0, '#8ad46a'); lg.addColorStop(1, '#4aa044')
  g.fillStyle = lg; circ(g, 0, 0, 90)

  // jalan setapak berbentuk salib & cincin
  g.strokeStyle = '#bfa56c'; g.lineWidth = 20; g.lineCap = 'butt'
  g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.stroke()
  g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); g.moveTo(0, -90); g.lineTo(0, 100); g.stroke()
  g.strokeStyle = '#ecd49c'; g.lineWidth = 14
  g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.stroke()
  g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); g.moveTo(0, -90); g.lineTo(0, 100); g.stroke()

  // petak bunga di empat sektor
  ;[[-38, -38], [38, -38], [-38, 38], [38, 38]].forEach(([cx, cy], q) => {
    for (let i = 0; i < 12; i++) flower(g, cx + (R() - 0.5) * 34, cy + (R() - 0.5) * 34, FLOWER_COLORS[(q + i) % 6], 0.9)
  })

  // lilin: satu per permintaan doa aktif (candles === null → belum dimuat, tampilkan lilin hias)
  if (candles === null) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26
      drawCandle(g, Math.cos(a) * 56, Math.sin(a) * 56, { count: 0, seed: i * 1.9 }, t, false, 0.55)
    }
  } else {
    candles.forEach(c => {
      const [cx, cy] = GARDEN_SLOTS[c.slot]
      drawCandle(g, cx, cy, c, t, c.id === hoverId, 1)
    })
  }

  // monumen salib
  g.fillStyle = 'rgba(20,35,25,0.3)'; ell(g, 6, 16, 26, 9)
  g.fillStyle = '#a89d8a'; circ(g, 0, 0, 22)
  g.fillStyle = '#d6cbb7'; circ(g, 0, 0, 18)
  const glow = 0.45 + Math.sin(t * 2.2) * 0.14
  g.save(); g.globalCompositeOperation = 'lighter'
  const gg = g.createRadialGradient(0, -6, 2, 0, -6, 46)
  gg.addColorStop(0, `rgba(210,240,200,${glow})`); gg.addColorStop(1, 'rgba(210,240,200,0)')
  g.fillStyle = gg; circ(g, 0, -6, 46); g.restore()
  g.fillStyle = '#fff7e3'; g.fillRect(-3.5, -40, 7, 44); g.fillRect(-13, -30, 26, 7)
  g.strokeStyle = 'rgba(80,70,50,0.6)'; g.lineWidth = 1.2; g.strokeRect(-3.5, -40, 7, 44); g.strokeRect(-13, -30, 26, 7)

  // pagar tanaman (hedge) melingkar
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2
    if (Math.abs(a - Math.PI / 2) < 0.22) continue
    bush(g, Math.cos(a) * 96, Math.sin(a) * 96, 10, R, i % 4 === 0 ? '#ff8fa8' : null)
  }
  // gerbang lengkung mawar
  g.fillStyle = '#f2ece0'; g.fillRect(-26, 86, 5, 30); g.fillRect(21, 86, 5, 30)
  g.strokeStyle = '#f2ece0'; g.lineWidth = 5; g.beginPath(); g.arc(0, 90, 24, Math.PI, 0); g.stroke()
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; flower(g, Math.cos(a) * 24, 90 + Math.sin(a) * 24, i % 2 ? '#ff8fa8' : '#fff7e3', 1.1) }
  stepStones(g, 0, 124, 150)
  g.restore()
}

// ── Papan nama: posisi per tipe lokasi (digambar terpisah, diurutkan kedalaman) ──

export function locationSign(loc) {
  const style = (loc.style || 0) % KOMSEL_DRAWERS.length
  let y, big = false, accent = loc.accent || '#C7A2D5'
  if (loc.type === 'church') { y = loc.y + 20 + 226 * 1.2; big = true; accent = '#C7A2D5' }
  else if (loc.type === 'garden') { y = loc.y + 150 * 1.3; accent = loc.accent || '#B6D8B1' }
  else if (style === 1) y = loc.y + 118 * 1.4
  else y = loc.y + 120 * (style === 2 ? 1.45 : 1.35)
  return { x: loc.x, y, big, accent, base: y + (big ? 64 : 40) }
}

export function drawLocationSign(ctx, loc, hovered) {
  const s = locationSign(loc)
  drawSign(ctx, s.x, s.y, loc.name, loc.subtitle, s.accent, hovered, s.big)
}

// ── Pagar kayu putih (picket) ─────────────────────────────────────

export function drawPicketSegments(ctx, segments) {
  segments.forEach(([x1, y1, x2, y2]) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    const n = Math.max(1, Math.floor(len / 14))
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len
    ctx.strokeStyle = '#efe7d6'; ctx.lineWidth = 3
    for (const off of [-4, -13]) {
      ctx.beginPath(); ctx.moveTo(x1, y1 + off); ctx.lineTo(x2, y2 + off); ctx.stroke()
    }
    for (let i = 0; i <= n; i++) {
      const x = x1 + ux * i * 14, y = y1 + uy * i * 14
      ctx.fillStyle = 'rgba(20,35,25,0.25)'; ctx.fillRect(x - 2, y - 2, 8, 4)
      ctx.fillStyle = '#f7f1e6'
      poly(ctx, [[x - 3, y], [x - 3, y - 17], [x, y - 21], [x + 3, y - 17], [x + 3, y]]); ctx.fill()
      ctx.strokeStyle = 'rgba(80,60,40,0.4)'; ctx.lineWidth = 0.9; ctx.stroke()
    }
  })
}

// ── Animasi tambahan di atas tanah ────────────────────────────────

export function drawWaterLife(ctx, ponds, fountain, t) {
  ctx.save()
  ponds.forEach((p, k) => {
    for (let i = 0; i < 7; i++) {
      const a = Math.max(0, Math.sin(t * 1.0 + i * 1.7 + k)) * 0.8
      if (a < 0.05) continue
      const x = p.x + Math.cos(i * 2.3 + k) * p.rx * 0.62
      const y = p.y + Math.sin(i * 1.9 + k) * p.ry * 0.5
      ctx.fillStyle = `rgba(255,255,255,${a})`
      ell(ctx, x, y, 7 * a + 1, 2.2)
    }
  })
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.3 + i / 3) % 1
    ctx.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.7})`; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.arc(fountain.x, fountain.y, 10 + u * 40, 0, Math.PI * 2); ctx.stroke()
  }
  ctx.restore()
}

// ── Pencahayaan senja ungu (diterapkan di atas dunia) ─────────────

export function drawDuskLight(ctx, lights, t) {
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = 'rgb(214,196,240)'
  ctx.fillRect(0, 0, WORLD_W, WORLD_H)
  ctx.globalCompositeOperation = 'lighter'
  lights.forEach((l, i) => {
    const f = 0.88 + Math.sin(t * 1.4 + i * 2.1) * 0.08
    const r = l.r || 130
    const gr = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r)
    gr.addColorStop(0, `rgba(255,190,100,${0.34 * f})`); gr.addColorStop(1, 'rgba(255,190,100,0)')
    ctx.fillStyle = gr; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2)
  })
  ctx.restore()
}

export function drawVignette(ctx, cW, cH) {
  const gr = ctx.createRadialGradient(cW / 2, cH / 2, Math.min(cW, cH) * 0.35, cW / 2, cH / 2, Math.max(cW, cH) * 0.78)
  gr.addColorStop(0, 'rgba(16,10,24,0)'); gr.addColorStop(1, 'rgba(16,10,24,0.55)')
  ctx.fillStyle = gr; ctx.fillRect(0, 0, cW, cH)
}