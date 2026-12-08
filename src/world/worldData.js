// src/world/worldData.js
// Sumber data lokasi dunia. Komsel dibaca dari tabel `komsel` di Supabase,
// jadi menambah komsel baru cukup menambah baris di database — tanpa ubah kode.
//
// Alur:
//   1. fetchKomselRows(supabase)  → baris tabel komsel
//   2. resolveLocations(rows)     → daftar lokasi lengkap (gereja + taman + komsel)
//   3. buildRoads(locations)      → jalan setapak dari gereja ke tiap lokasi
//
// Kolom opsional di tabel `komsel` (lihat supabase-world-locations.sql):
//   world_x, world_y        posisi di peta (0–3200, 0–2200). Kosong → ditempatkan otomatis.
//   world_style             bentuk bangunan 0–4 (0 rumah biru, 1 paviliun, 2 rumah plum, 3 kafe, 4 rumah bata)
//   world_accent            warna aksen, contoh '#9bd4c4'
//   world_description       teks pendek di tooltip

// ── Lokasi tetap: gereja & taman doa ──────────────────────────────

export const BASE_LOCATIONS = [
  {
    id: 'abbayouth-palem', type: 'church',
    name: 'AbbaYouth Palem', subtitle: 'Pusat Komunitas',
    x: 1600, y: 1100, w: 320, h: 280,
    radius: 180, color: '#3d1f5c', accent: '#C7A2D5',
    description: 'Selamat datang di AbbaYouth Palem — rumah bagi generasi muda yang bertumbuh dalam kasih Tuhan.',
  },
  {
    id: 'prayer-garden', type: 'garden',
    name: 'Prayer Garden', subtitle: 'Taman Doa',
    x: 700, y: 600, w: 200, h: 180,
    radius: 110, color: '#1f3d2c', accent: '#B6D8B1',
    description: 'Tempat yang tenang untuk berdoa, merenung, dan mendengar suara Tuhan.',
  },
  {
    // Hub kedua pengganti navbar: Komsel & Profil. Digambar dengan paviliun (style 1).
    id: 'balai-komunitas', type: 'hub', style: 1,
    name: 'Balai Komunitas', subtitle: 'Komsel & Profil',
    x: 1600, y: 540, w: 300, h: 200,
    radius: 170, color: '#2a1545', accent: '#e0a8b8',
    description: 'Rumah bagi komsel dan profilmu di komunitas.',
  },
]

// ── Preset komsel yang sudah ada (posisi, bentuk, dan jalan yang sudah dirancang) ──
// `key` dicocokkan dengan kolom `nama` di database (tidak peka huruf besar/kecil).

export const KOMSEL_PRESETS = [
  { key: 'nachum',  style: 0, x: 550,  y: 1400, accent: '#9b8fd4', description: 'Komunitas sel yang hangat dan penuh kasih.',
    road: [[1480,1150],[1200,1300],[900,1350],[550,1400]] },
  { key: 'alpha',   style: 1, x: 2400, y: 700,  accent: '#c49bd4', description: 'Bertumbuh bersama dalam iman.',
    road: [[1720,1000],[2000,850],[2200,760],[2400,720]] },
  { key: 'beta',    style: 2, x: 2500, y: 1600, accent: '#d49b9b', description: 'Menjadi terang bagi generasi muda.',
    road: [[1720,1150],[2000,1300],[2300,1450],[2500,1580]] },
  { key: 'gamma',   style: 3, x: 900,  y: 1800, accent: '#9bd4c4', description: 'Berdoa, belajar, bermisi bersama.',
    road: [[1550,1250],[1400,1500],[1200,1700],[900,1800]] },
  { key: 'serenus', style: 0, x: 2200, y: 1900, accent: '#d4c49b', description: 'Damai dalam Tuhan.',
    road: [[1700,1250],[1900,1500],[2100,1700],[2200,1880]] },
  { key: 'karys',   style: 1, x: 400,  y: 1000, accent: '#9bb4d4', description: 'Dipenuhi kasih karunia.',
    road: [[1480,1100],[1100,1050],[750,1020],[400,1000]] },
]

const GARDEN_ROAD = [[1480,1050],[1200,900],[950,750],[700,680]]
// Dari plaza gereja, melingkar di sisi barat gereja, naik ke Balai Komunitas
const HUB_ROAD = [[1440,1010],[1380,880],[1420,740],[1530,660],[1600,660]]

// Jalan penghubung antar-lokasi (hanya digambar jika kedua lokasi masih di posisi preset)
const LINK_ROADS = [
  { a: 'garden', b: 'karys',  path: [[660,680],[500,850],[420,1000]] },
  { a: 'nachum', b: 'gamma',  path: [[620,1500],[700,1700],[900,1800]] },
]

// Tempat kosong untuk komsel baru, dipakai berurutan
const SLOTS = [[1550,1900],[2850,1100],[2850,1800],[2800,330],[1500,480],[300,1650],[1750,300]]
const ACCENTS = ['#9b8fd4', '#c49bd4', '#d49b9b', '#9bd4c4', '#d4c49b', '#9bb4d4']

const norm = s => String(s || '').toLowerCase()
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)

// Cari titik kosong bila SLOTS habis: pindai peta, jaga jarak dari lokasi lain
function findFreeSpot(taken) {
  for (let y = 350; y <= 1850; y += 150) {
    for (let x = 350; x <= 2850; x += 150) {
      if (Math.hypot((x - 1600) / 520, (y - 1320) / 380) < 1) continue        // plaza gereja
      if (taken.every(t => Math.hypot(t.x - x, t.y - y) > 420)) return [x, y]
    }
  }
  return [1600 + (taken.length % 7) * 40, 400]
}

// ── Gabungkan baris database → daftar lokasi ──────────────────────

export function resolveLocations(rows) {
  const base = BASE_LOCATIONS.map(l => ({ ...l }))
  const list = (rows || []).filter(r => r && r.nama)

  // Belum ada data dari database (offline / tabel kosong): tampilkan preset bawaan
  if (list.length === 0) {
    return [...base, ...KOMSEL_PRESETS.map(p => presetLocation(p))]
  }

  const placed = [...base]
  const usedPresets = new Set()
  const out = []
  const pending = []

  list.forEach((row, idx) => {
    const preset = KOMSEL_PRESETS.find(p => !usedPresets.has(p.key) && norm(row.nama).includes(p.key))
    if (preset) usedPresets.add(preset.key)
    const hasXY = Number.isFinite(row.world_x) && Number.isFinite(row.world_y)
    const loc = {
      id: `komsel-${row.id}`, komselId: row.id, presetKey: preset?.key,
      type: 'komsel', name: row.nama, subtitle: 'Komsel',
      w: 180, h: 160, radius: 100, color: '#2a1545',
      style: Number.isInteger(row.world_style) ? row.world_style : (preset?.style ?? idx % 5),
      accent: row.world_accent || preset?.accent || ACCENTS[idx % ACCENTS.length],
      description: row.world_description || preset?.description
        || (row.visi ? String(row.visi).slice(0, 140) : 'Komunitas sel AbbaYouth.'),
    }
    if (hasXY) { loc.x = row.world_x; loc.y = row.world_y }
    else if (preset) { loc.x = preset.x; loc.y = preset.y }
    else { pending.push(loc); return }
    placed.push(loc); out.push(loc)
  })

  // Komsel baru tanpa koordinat → ambil slot kosong
  let slot = 0
  pending.forEach(loc => {
    let spot = null
    while (slot < SLOTS.length && !spot) {
      const s = SLOTS[slot++]
      if (placed.every(t => Math.hypot(t.x - s[0], t.y - s[1]) > 380)) spot = s
    }
    if (!spot) spot = findFreeSpot(placed)
    loc.x = spot[0]; loc.y = spot[1]
    placed.push(loc); out.push(loc)
  })

  return [...base, ...out]
}

function presetLocation(p) {
  return {
    id: `komsel-${p.key}`, presetKey: p.key, type: 'komsel', style: p.style,
    name: `Komsel ${p.key[0].toUpperCase()}${p.key.slice(1)}`, subtitle: 'Komsel',
    x: p.x, y: p.y, w: 180, h: 160, radius: 100, color: '#2a1545',
    accent: p.accent, description: p.description,
  }
}

// ── Jalan setapak ─────────────────────────────────────────────────

function generatedRoad(loc) {
  const cx = 1600, cy = 1180
  const dx = loc.x - cx, dy = loc.y - cy
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len, uy = dy / len
  const nx = -uy, ny = ux
  const side = (hash(loc.id) % 2 ? 1 : -1) * 70
  return [
    [cx + ux * 300, cy + uy * 200],
    [cx + dx * 0.45 + nx * side, cy + dy * 0.45 + ny * side],
    [cx + dx * 0.78 - nx * side * 0.6, cy + dy * 0.78 - ny * side * 0.6],
    [loc.x, loc.y + 30],
  ]
}

// Mengembalikan daftar waypoint jalan (belum dihaluskan)
export function buildRoads(locations) {
  const roads = [GARDEN_ROAD, HUB_ROAD]
  const unmoved = new Set(['garden'])
  locations.forEach(loc => {
    if (loc.type !== 'komsel') return
    const p = KOMSEL_PRESETS.find(k => k.key === loc.presetKey)
    if (p && loc.x === p.x && loc.y === p.y) { roads.push(p.road); unmoved.add(p.key) }
    else roads.push(generatedRoad(loc))
  })
  LINK_ROADS.forEach(l => { if (unmoved.has(l.a) && unmoved.has(l.b)) roads.push(l.path) })
  return roads
}

// ── Supabase ──────────────────────────────────────────────────────

// Kolom world_* bersifat opsional: bila belum dibuat di database, kueri
// kedua tetap bekerja sehingga peta tidak rusak.
export async function fetchKomselRows(client) {
  let res = await client.from('komsel')
    .select('id, nama, visi, world_x, world_y, world_style, world_accent, world_description')
    .order('nama')
  if (res.error) {
    res = await client.from('komsel').select('id, nama, visi').order('nama')
  }
  if (res.error) throw res.error
  return res.data || []
}