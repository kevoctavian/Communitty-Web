// src/world3d/seasons.js
// Lima musim di World: Semi, Panas, Gugur, Dingin, dan Natal.
// Murni data + perhitungan tanggal (tanpa three.js) agar mudah diuji.
//
// Aturan tanggal (zona waktu WIB, UTC+7), belahan bumi utara — sumber: NOAA/NCEI, National Geographic,
// US Naval Observatory (via weather.gov), NASA:
//   Mode 'meteorological' (bawaan): Semi 1 Mar–31 Mei · Panas 1 Jun–31 Agu · Gugur 1 Sep–30 Nov · Dingin sisanya.
//   Mode 'astronomical': berganti pada ekuinoks/solstis (hitungan Meeus, dicocokkan dengan angka USNO 2026–2027).
//   NATAL menimpa keduanya: 1 Desember – 6 Januari (hari Epifani), tampil sebagai musim dingin yang meriah.

export const SEASON_MODE = 'meteorological'   // atau 'astronomical'
export const NATAL_START = { m: 12, d: 1 }
export const NATAL_END = { m: 1, d: 6 }        // inklusif

export const SEASONS = {
  spring: { id: 'spring', nama: 'Musim Semi', icon: '🌸' },
  summer: { id: 'summer', nama: 'Musim Panas', icon: '☀️' },
  autumn: { id: 'autumn', nama: 'Musim Gugur', icon: '🍂' },
  winter: { id: 'winter', nama: 'Musim Dingin', icon: '❄️' },
  natal:  { id: 'natal',  nama: 'Natal', icon: '🎄' },
}

// ── Ekuinoks & solstis (Jean Meeus, Astronomical Algorithms, bab 27) ──
const TERMS = [[485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226], [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848], [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074]]
const JDE0 = [
  (Y) => 2451623.80984 + 365242.37404 * Y + 0.05169 * Y ** 2 - 0.00411 * Y ** 3 - 0.00057 * Y ** 4,   // Maret
  (Y) => 2451716.56767 + 365241.62603 * Y + 0.00325 * Y ** 2 + 0.00888 * Y ** 3 - 0.00030 * Y ** 4,   // Juni
  (Y) => 2451810.21715 + 365242.01767 * Y - 0.11575 * Y ** 2 + 0.00337 * Y ** 3 + 0.00078 * Y ** 4,   // September
  (Y) => 2451900.05952 + 365242.74049 * Y - 0.06223 * Y ** 2 - 0.00823 * Y ** 3 + 0.00032 * Y ** 4,   // Desember
]
const rad = d => d * Math.PI / 180
const cache = new Map()

// Empat saat (Date, UTC): ekuinoks Maret, solstis Juni, ekuinoks September, solstis Desember
export function astroEvents(year) {
  if (cache.has(year)) return cache.get(year)
  const Y = (year - 2000) / 1000
  const out = JDE0.map(f => {
    const j0 = f(Y), T = (j0 - 2451545.0) / 36525
    const W = 35999.373 * T - 2.47
    const dl = 1 + 0.0334 * Math.cos(rad(W)) + 0.0007 * Math.cos(rad(2 * W))
    const S = TERMS.reduce((s, [A, B, C]) => s + A * Math.cos(rad(B + C * T)), 0)
    const jde = j0 + 0.00001 * S / dl
    const deltaT = 69                                    // detik (TT − UT), perkiraan sekitar 2026
    return new Date((jde - 2440587.5) * 86400000 - deltaT * 1000)
  })
  cache.set(year, out)
  return out
}

// ── Pembantu tanggal WIB ──
export const wib = (date) => { const d = new Date(date.getTime() + 7 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() } }

export function seasonFor(date = new Date(), mode = SEASON_MODE) {
  const { y, m, d } = wib(date)
  if ((m === NATAL_START.m && d >= NATAL_START.d) || (m === NATAL_END.m && d <= NATAL_END.d)) return SEASONS.natal
  if (mode === 'astronomical') {
    const t = date.getTime()
    const marY = astroEvents(y)
    if (t >= marY[0].getTime() && t < marY[1].getTime()) return SEASONS.spring
    if (t >= marY[1].getTime() && t < marY[2].getTime()) return SEASONS.summer
    if (t >= marY[2].getTime() && t < marY[3].getTime()) return SEASONS.autumn
    return SEASONS.winter
  }
  if (m >= 3 && m <= 5) return SEASONS.spring
  if (m >= 6 && m <= 8) return SEASONS.summer
  if (m >= 9 && m <= 11) return SEASONS.autumn
  return SEASONS.winter
}

// Kapan musim berikutnya mulai (pencarian per jam, maksimum 1 tahun ke depan)
export function nextChange(date = new Date(), mode = SEASON_MODE) {
  const cur = seasonFor(date, mode)
  for (let h = 1; h <= 24 * 400; h++) {
    const t = new Date(date.getTime() + h * 3600e3), s = seasonFor(t, mode)
    if (s.id !== cur.id) return { from: cur, to: s, at: t, wib: wib(t) }
  }
  return null
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const fmtTanggal = ({ d, m, y }) => `${d} ${BULAN[m - 1]} ${y}`

// Pratinjau lewat URL: ?season=spring|summer|autumn|winter|natal
export function seasonOverride() {
  try {
    const q = new URLSearchParams(window.location.search).get('season')
    return q && SEASONS[q] ? SEASONS[q] : null
  } catch { return null }
}

// ── Palet tiap musim (dipakai models.js & engine.js) ──
const SNOWY_PINE = ['#2f7a3a', '#358540', '#3d9047']
export const PALETTES = {
  spring: {
    ground: ['#86c43e', '#b9e266'], snow: 0, pine: ['#2f7d32', '#348534', '#3b9138'], snowCap: false,
    leafy: [['#f7bcd2', '#ffd3e2', '#ec9fbd', '#ffe6ee'], ['#8fd04a', '#9ede55', '#7fc23e', '#aee666']], leafyScale: 1,
    bush: ['#62a838', '#72b844'], flowers: true, flowerCols: null, rock: '#b9a4a6',
    bg: '#c4ecff', fog: '#d6f0e0', fogRange: [42, 100], hemi: ['#f0f8ff', '#9ec65a', 1.3], sun: ['#fff4dc', 2.3],
    water: ['#3fb0ea', '#1b6aa5', 0.3], ice: false,
    particles: { count: 170, size: 0.13, fall: 0.55, drift: 0.9, colors: ['#ffb7d0', '#ffd3e2', '#ff9fc0'] },
  },
  summer: {
    ground: ['#6aa82c', '#9ccc46'], snow: 0, pine: ['#2a7a2e', '#318532', '#389036'], snowCap: false,
    leafy: [['#5ea832', '#6fb83a', '#4f9a2c', '#7cc443'], ['#4f9a2c', '#5fae35', '#418a26', '#6dbb3b']], leafyScale: 1.06,
    bush: ['#4f9a2e', '#60ac38'], flowers: true, flowerCols: ['#ffe14a', '#ff7a5a', '#fff3e0', '#ff8fb0'], rock: '#b9a4a6',
    bg: '#a9ddff', fog: '#cfeed2', fogRange: [46, 105], hemi: ['#eef8ff', '#8ab84a', 1.25], sun: ['#fff0c8', 2.6],
    water: ['#2f9ee6', '#1a6cae', 0.3], ice: false,
    particles: { count: 110, size: 0.07, fall: -0.06, drift: 0.35, colors: ['#fff6b8', '#ffffff'] },
  },
  autumn: {
    ground: ['#a8a23c', '#cdb44c'], snow: 0, pine: ['#2e6e30', '#357a35', '#3b8539'], snowCap: false,
    leafy: [['#e8872a', '#f19a3a', '#d9731f', '#f5ad4a'], ['#c8402a', '#d9552f', '#b53422', '#e06a3a'], ['#e8c33a', '#f0d24f', '#d9b02a', '#f5dc66']], leafyScale: 1,
    bush: ['#9a6a2a', '#b07c32'], flowers: true, flowerCols: ['#ff9a3a', '#d9531f'], rock: '#a89a98',
    bg: '#ffe2b8', fog: '#f1dfb8', fogRange: [38, 95], hemi: ['#fff1dc', '#b58a42', 1.2], sun: ['#ffd9a0', 2.4],
    water: ['#3a98d0', '#1f6288', 0.25], ice: false,
    particles: { count: 210, size: 0.16, fall: 0.9, drift: 1.3, colors: ['#e8872a', '#c8402a', '#e8c33a', '#b5651d'] },
  },
  winter: {
    ground: ['#dde9ef', '#fbfdfe'], snow: 1, pine: SNOWY_PINE, snowCap: true,
    leafy: [['#e2ebf0', '#f3f8fa', '#d0dde5', '#fafdfe']], leafyScale: 0.8,
    bush: ['#dfe9ee', '#f2f7f9'], flowers: false, flowerCols: null, rock: '#aaa0a4',
    bg: '#dfeaf5', fog: '#e8f0f7', fogRange: [34, 88], hemi: ['#eaf2ff', '#b9c8d8', 1.45], sun: ['#eef4ff', 2.1],
    water: ['#cfe9f5', '#9ccbe0', 0.18], ice: true,
    particles: { count: 520, size: 0.11, fall: 0.85, drift: 0.5, colors: ['#ffffff'] },
  },
}
PALETTES.natal = { ...PALETTES.winter, hemi: ['#f0f4ff', '#c4b8c8', 1.4], sun: ['#fff0dc', 1.9], particles: { count: 620, size: 0.12, fall: 0.8, drift: 0.55, colors: ['#ffffff', '#ffffff', '#fff1c8'] } }
