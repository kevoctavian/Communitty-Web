// src/world/player.js
// Karakter pemain: gerak (WASD / panah), tabrakan dengan bangunan, pohon, kolam,
// air mancur & taman, titik interaksi (tombol E), dan gambar karakternya.
//
// Semua tabrakan dihitung dari data LOCATIONS, jadi komsel baru otomatis punya
// tabrakan & titik interaksi tanpa mengubah file ini.

import { WORLD_W, WORLD_H } from './villageArt'

export const PLAYER_SPEED = 230        // piksel dunia per detik
export const INTERACT_RANGE = 170      // jarak maksimum ke titik interaksi
const FEET = 10                        // radius "kaki" untuk tabrakan

// Titik tempat pemain berdiri untuk berinteraksi (di depan pintu / papan nama)
export function interactPoint(loc) {
  const dy = loc.type === 'church' ? 270 : loc.type === 'garden' ? 135 : 120
  return { x: loc.x, y: loc.y + dy }
}

export function nearestLocation(p, locations) {
  let best = null, bd = INTERACT_RANGE
  locations.forEach(loc => {
    const ip = interactPoint(loc)
    const d = Math.hypot(p.x - ip.x, p.y - ip.y)
    if (d < bd) { bd = d; best = loc }
  })
  return best
}

// Skala gambar tiap tipe bangunan (harus sama dengan villageArt.js)
function komselScale(loc) {
  const style = (loc.style || 0) % 5
  return style === 1 ? 1.4 : style === 2 ? 1.45 : 1.35
}

function locationBlockers(loc) {
  const rects = [], circles = []
  if (loc.type === 'church') {
    rects.push([loc.x - 185, loc.y - 270, loc.x + 185, loc.y + 215])      // badan gereja
  } else if (loc.type === 'garden') {
    circles.push([loc.x, loc.y, 36])                                      // monumen salib
  } else {
    const S = komselScale(loc)
    const pav = (loc.style || 0) % 5 === 1
    if (pav) rects.push([loc.x - 150, loc.y - 130, loc.x + 150, loc.y + 63])
    else rects.push([loc.x - 95 * S, loc.y - 100 * S, loc.x + 95 * S, loc.y + 62 * S])
  }
  return { rects, circles }
}

export function createCollision({ locations, trees, ponds, fountain }) {
  const rects = [], circles = [], gardens = []
  locations.forEach(loc => {
    const b = locationBlockers(loc)
    rects.push(...b.rects); circles.push(...b.circles)
    if (loc.type === 'garden') gardens.push(loc)
  })
  trees.forEach(tr => circles.push([tr.x, tr.y - 4, 14 * tr.s]))

  return function blocked(x, y) {
    if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return true
    for (const r of rects) {
      if (x > r[0] - FEET && x < r[2] + FEET && y > r[1] - FEET && y < r[3] + FEET) return true
    }
    for (const c of circles) {
      const dx = x - c[0]
      if (dx > 120 || dx < -120) continue
      if (Math.hypot(dx, y - c[1]) < c[2] + FEET) return true
    }
    for (const p of ponds) {
      const ex = (x - p.x) / (p.rx + 18), ey = (y - p.y) / (p.ry + 14)
      if (ex * ex + ey * ey < 1) return true
    }
    if (Math.hypot(x - fountain.x, y - fountain.y) < 86) return true
    // pagar tanaman taman: cincin dengan gerbang di sisi selatan
    for (const g of gardens) {
      const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy)
      if (d > 108 && d < 146 && !(dy > 0 && Math.abs(dx) < 42)) return true
    }
    return false
  }
}

export function createPlayer(x, y) {
  return { x, y, dir: 'down', walk: 0, moving: false }
}

export function updatePlayer(p, keys, dt, blocked) {
  let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  let iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0)
  p.moving = false
  if (!ix && !iy) { p.walk *= 0.8; return }
  const len = Math.hypot(ix, iy)
  ix /= len; iy /= len
  p.dir = Math.abs(ix) > Math.abs(iy) ? (ix > 0 ? 'right' : 'left') : (iy > 0 ? 'down' : 'up')
  const step = PLAYER_SPEED * dt
  const free = blocked(p.x, p.y)      // jika terjebak, boleh keluar ke arah mana pun
  let moved = false
  const nx = p.x + ix * step
  if (free || !blocked(nx, p.y)) { p.x = nx; moved = true }
  const ny = p.y + iy * step
  if (free || !blocked(p.x, ny)) { p.y = ny; moved = true }
  if (moved) { p.moving = true; p.walk += step * 0.06 }
}

// ── Gambar karakter (kaki di titik x,y) ───────────────────────────

// p.look (warna tunik/rambut) dan p.name hanya ada pada anggota lain; pemain lokal memakai tampilan bawaan.
export function drawPlayer(ctx, p, t) {
  const S = 1.15
  const look = p.look
  const ph = p.walk
  const swing = p.moving ? Math.sin(ph) : 0
  const bob = p.moving ? Math.abs(Math.sin(ph)) * 2.2 : Math.sin(t * 2.2) * 0.6
  const side = p.dir === 'left' || p.dir === 'right'
  const fl = p.dir === 'left' ? -1 : 1

  ctx.save()
  ctx.translate(p.x, p.y); ctx.scale(S, S)

  // bayangan
  ctx.fillStyle = 'rgba(20,35,25,0.38)'
  ctx.beginPath(); ctx.ellipse(1, 1, 14, 5, 0, 0, Math.PI * 2); ctx.fill()

  // kaki
  ctx.fillStyle = '#3a2a4a'
  if (side) {
    ctx.save(); ctx.scale(fl, 1)
    ctx.fillRect(-3 + swing * 6, -14, 6, 14)
    ctx.fillRect(-3 - swing * 6, -14, 6, 14)
    ctx.fillStyle = '#251a30'
    ctx.fillRect(-3 + swing * 6, -3, 8, 3); ctx.fillRect(-3 - swing * 6, -3, 8, 3)
    ctx.restore()
  } else {
    const a = swing * 4
    ctx.fillRect(-8, -14 + a, 6, 14 - a)
    ctx.fillRect(2, -14 - a, 6, 14 + a)
    ctx.fillStyle = '#251a30'
    ctx.fillRect(-8, -3 + a, 6, 3); ctx.fillRect(2, -3 - a, 6, 3)
  }

  ctx.translate(0, -bob)

  // lengan (di belakang badan)
  ctx.fillStyle = look?.c2 ?? '#6a2040'
  if (side) {
    ctx.save(); ctx.scale(fl, 1)
    ctx.fillRect(-3 - swing * 5, -34, 6, 16)
    ctx.fillStyle = '#f1c9a5'; ctx.fillRect(-3 - swing * 5, -19, 6, 4)
    ctx.restore()
  } else {
    ctx.fillRect(-16, -34 + swing * 3, 6, 16)
    ctx.fillRect(10, -34 - swing * 3, 6, 16)
    ctx.fillStyle = '#f1c9a5'
    ctx.fillRect(-16, -19 + swing * 3, 6, 4); ctx.fillRect(10, -19 - swing * 3, 6, 4)
  }

  // badan (tunik burgundy, kerah lavender)
  const bw = side ? 14 : 20
  const bg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0)
  bg.addColorStop(0, look?.c1 ?? '#8a2a50'); bg.addColorStop(1, look?.c2 ?? '#5e1a3a')
  ctx.fillStyle = bg
  ctx.beginPath(); ctx.roundRect(-bw / 2, -36, bw, 24, 5); ctx.fill()
  ctx.strokeStyle = 'rgba(20,8,24,0.55)'; ctx.lineWidth = 1.4; ctx.stroke()
  ctx.fillStyle = look?.trim ?? '#C7A2D5'
  if (p.dir === 'down') { ctx.fillRect(-5, -36, 10, 4); ctx.fillRect(-1, -32, 2, 14) }
  else if (p.dir === 'up') ctx.fillRect(-6, -36, 12, 3)
  ctx.fillStyle = '#e8c36a'; ctx.fillRect(-bw / 2, -19, bw, 3)   // sabuk

  // kepala
  const hy = -46
  ctx.fillStyle = '#f1c9a5'
  ctx.beginPath(); ctx.arc(0, hy, 11, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = 'rgba(60,30,30,0.5)'; ctx.lineWidth = 1.2; ctx.stroke()

  // rambut
  ctx.fillStyle = look?.hair ?? '#3a2230'
  if (p.dir === 'up') {
    ctx.beginPath(); ctx.arc(0, hy, 11.5, 0, Math.PI * 2); ctx.fill()
  } else if (side) {
    ctx.beginPath(); ctx.arc(0, hy, 11.5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill()
    ctx.beginPath(); ctx.arc(-fl * 4, hy + 1, 8, 0, Math.PI * 2); ctx.fill()
  } else {
    ctx.beginPath(); ctx.arc(0, hy, 11.5, Math.PI, 0); ctx.fill()
    ctx.fillRect(-11.5, hy - 1, 5, 6); ctx.fillRect(6.5, hy - 1, 5, 6)
  }

  // wajah
  ctx.fillStyle = '#2a1a24'
  if (p.dir === 'down') {
    ctx.beginPath(); ctx.arc(-4, hy + 1, 1.7, 0, Math.PI * 2); ctx.arc(4, hy + 1, 1.7, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,130,150,0.45)'
    ctx.beginPath(); ctx.arc(-7, hy + 4, 2, 0, Math.PI * 2); ctx.arc(7, hy + 4, 2, 0, Math.PI * 2); ctx.fill()
  } else if (side) {
    ctx.beginPath(); ctx.arc(fl * 5, hy + 1, 1.7, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,130,150,0.45)'
    ctx.beginPath(); ctx.arc(fl * 7, hy + 4, 2, 0, Math.PI * 2); ctx.fill()
  }

  ctx.restore()
}

// Kartu nama di atas karakter: nama + nama komsel. Digambar terpisah & paling atas
// supaya tidak tertutup papan/pohon.
export function drawNameTag(ctx, p) {
  if (!p.name) return
  const sub = p.komsel || ''
  ctx.save()
  ctx.font = '700 15px DM Sans, sans-serif'
  const w1 = ctx.measureText(p.name).width
  ctx.font = '600 12px DM Sans, sans-serif'
  const w2 = sub ? ctx.measureText(sub).width : 0
  const w = Math.max(w1, w2) + 22
  const h = sub ? 38 : 22
  const x = p.x, top = p.y - 76 - h
  ctx.fillStyle = 'rgba(16,10,24,0.82)'
  ctx.beginPath(); ctx.roundRect(x - w / 2, top, w, h, 11); ctx.fill()
  ctx.strokeStyle = p.look?.c1 ?? '#C7A2D5'; ctx.lineWidth = 1.6; ctx.stroke()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '700 15px DM Sans, sans-serif'
  ctx.fillStyle = '#F4EEF7'
  ctx.fillText(p.name, x, top + (sub ? 12 : h / 2 + 1))
  if (sub) {
    ctx.font = '600 12px DM Sans, sans-serif'
    ctx.fillStyle = '#C7A2D5'
    ctx.fillText(sub, x, top + 27)
  }
  ctx.restore()
}