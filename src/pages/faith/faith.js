// src/pages/faith/faith.js
// Data & pembantu bersama untuk halaman Check-in dan Doa (gaya baru, bernuansa iman Kristen).

// Urutan = urutan di roda perasaan (kiri → kanan)
export const MOODS = [
  { value: 'sedih',     label: 'Sedih',     desc: 'Hati terasa berat',   main: '#5B7CFA', light: '#8FA6FF', soft: '#DCE4FF', level: 38 },
  { value: 'cemas',     label: 'Cemas',     desc: 'Banyak pikiran',      main: '#9B7BFF', light: '#BBA3FF', soft: '#E7DEFF', level: 52 },
  { value: 'lelah',     label: 'Lelah',     desc: 'Butuh istirahat',     main: '#3CC7C0', light: '#7EE0DA', soft: '#D2F5F2', level: 46 },
  { value: 'butuh_doa', label: 'Butuh Doa', desc: 'Mencari Tuhan',       main: '#FF7FA8', light: '#FFA9C6', soft: '#FFDCE8', level: 62 },
  { value: 'bersyukur', label: 'Bersyukur', desc: 'Penuh syukur',        main: '#FFC83D', light: '#FFE08A', soft: '#FFF0BF', level: 80 },
  { value: 'semangat',  label: 'Semangat',  desc: 'Siap bergerak',       main: '#FF7A2F', light: '#FFA470', soft: '#FFDCC7', level: 92 },
]
export const MOOD_BY = Object.fromEntries(MOODS.map(m => [m.value, m]))
export const MOOD_MODE = { bersyukur: 'joy', semangat: 'joy', sedih: 'comfort', cemas: 'comfort', lelah: 'comfort', butuh_doa: 'comfort' }

// Langkah kecil setelah check-in. Hanya rujukan ayat (bukan kutipan) agar dibaca dari Alkitab sendiri.
export const REKOMENDASI = {
  sedih: [
    { icon: '🕊', title: 'Curahkan hati dalam doa', desc: 'Ceritakan semuanya kepada Tuhan, tanpa perlu kata-kata indah.', ref: 'Mazmur 34:18', go: 'prayer' },
    { icon: '💌', title: 'Hubungi satu teman komsel', desc: 'Kamu tidak harus kuat sendirian. Kirim satu pesan hari ini.' },
    { icon: '🌿', title: 'Jalan santai 10 menit', desc: 'Udara segar sering membantu hati bernapas lagi.' },
  ],
  cemas: [
    { icon: '🙏', title: 'Serahkan kekuatiranmu', desc: 'Sebutkan satu per satu kepada Tuhan dalam doa singkat.', ref: 'Filipi 4:6–7', go: 'prayer' },
    { icon: '🌬', title: 'Tarik napas 4 – 4 – 6', desc: 'Hirup 4 hitungan, tahan 4, hembuskan 6 sambil berdoa pendek.' },
    { icon: '📝', title: 'Tulis 3 hal yang bisa kamu kendalikan', desc: 'Sisanya, biarkan Tuhan yang memegang.' },
  ],
  lelah: [
    { icon: '🛋', title: 'Istirahat tanpa rasa bersalah', desc: 'Tuhan tidak menuntutmu terus berlari.', ref: 'Matius 11:28' },
    { icon: '💧', title: 'Minum air, regangkan badan', desc: 'Hal kecil yang sering terlupa saat sibuk.' },
    { icon: '🌙', title: 'Tidur lebih awal malam ini', desc: 'Serahkan sisa pekerjaan kepada Tuhan.', ref: 'Mazmur 127:2' },
  ],
  butuh_doa: [
    { icon: '🕯', title: 'Bagikan pokok doamu', desc: 'Komunitas siap berdoa bersamamu.', go: 'prayer' },
    { icon: '🤝', title: 'Minta didoakan satu orang', desc: 'Menyebut kebutuhan itu bukan kelemahan.' },
    { icon: '🤫', title: 'Hening 3 menit', desc: 'Diam dan hadir di hadapan-Nya.', ref: 'Mazmur 46:11' },
  ],
  bersyukur: [
    { icon: '🌻', title: 'Bagikan syukurmu', desc: 'Syukurmu bisa menguatkan orang lain.', go: 'prayer' },
    { icon: '📣', title: 'Kabari satu orang tentang kebaikan Tuhan', desc: 'Satu cerita singkat sudah cukup.' },
    { icon: '📓', title: 'Catat 3 hal yang kamu syukuri', desc: 'Biar mudah diingat saat hari terasa berat.', ref: '1 Tesalonika 5:18' },
  ],
  semangat: [
    { icon: '⚡', title: 'Salurkan semangatmu', desc: 'Kirim satu pesan penyemangat ke teman komsel.' },
    { icon: '🕊', title: 'Doakan satu orang', desc: 'Mulai dari yang terlintas di pikiranmu sekarang.', go: 'prayer' },
    { icon: '🎯', title: 'Tentukan satu langkah kecil hari ini', desc: 'Lakukan dengan segenap hati.', ref: 'Kolose 3:23' },
  ],
}

export const SAAT_TEDUH = [
  { id: 'napas', title: 'Napas & Doa', sub: 'Tenang dalam 2 menit', color: '#BFEFE9', steps: ['Duduk tenang, kendurkan bahu.', 'Tarik napas 4 hitungan sambil berpikir: “Tuhan, Engkau dekat.”', 'Hembuskan 6 hitungan sambil melepas satu beban.', 'Ulangi 5 kali.'] },
  { id: 'syukur', title: 'Syukur 3 Hal', sub: 'Hati yang berterima kasih', color: '#FFE08A', steps: ['Sebutkan satu hal kecil yang membuatmu tersenyum hari ini.', 'Sebutkan satu orang yang kamu syukuri.', 'Sebutkan satu hal yang Tuhan jaga kemarin.', 'Ucapkan terima kasih kepada-Nya.'] },
  { id: 'hening', title: 'Hening di Hadapan Tuhan', sub: 'Tanpa meminta apa-apa', color: '#D9CCFF', steps: ['Matikan notifikasi ponselmu.', 'Satu menit hadir tanpa meminta apa pun.', 'Saat pikiran melayang, kembalilah ke satu kata: “Yesus”.', 'Akhiri dengan “Amin”.'] },
  { id: 'tidur', title: 'Tidur dalam Damai', sub: 'Menutup hari dengan tenang', color: '#FFC9DA', steps: ['Letakkan ponsel 30 menit sebelum tidur.', 'Serahkan satu kekuatiran besok kepada Tuhan.', 'Baca satu ayat yang menenangkan.', 'Tutup dengan doa malam singkat.'] },
]

// Kategori pokok doa (kolom prayer_requests.kategori; baris lama tanpa kategori = 'lainnya')
export const CATEGORIES = [
  { value: 'syukur',      label: 'Syukur',            icon: '🌻', color: '#FFE08A' },
  { value: 'keluarga',    label: 'Keluarga',          icon: '🏠', color: '#FFD3BC' },
  { value: 'pergumulan',  label: 'Pergumulan',        icon: '🌧', color: '#D3DBFF' },
  { value: 'kesembuhan',  label: 'Kesembuhan',        icon: '🌿', color: '#CDEFD9' },
  { value: 'studi_kerja', label: 'Studi & Kerja',     icon: '📚', color: '#CFEAFB' },
  { value: 'komunitas',   label: 'Gereja & Komunitas', icon: '⛪', color: '#FFD0E0' },
  { value: 'bangsa',      label: 'Bangsa',            icon: '🌏', color: '#C8F0EA' },
  { value: 'lainnya',     label: 'Lainnya',           icon: '✦',  color: '#E6DEF0' },
]
export const CAT_BY = Object.fromEntries(CATEGORIES.map(c => [c.value, c]))
export const catOf = v => CAT_BY[v] || CAT_BY.lainnya

// Ritme doa harian (jendela waktu WIB). Pengganti "waktu shalat" pada referensi, disesuaikan untuk iman Kristen.
export const PERIODS = [
  { id: 'pagi',   label: 'Doa Pagi',   jam: '04.00 – 10.59', from: 4,  to: 11, hint: 'Serahkan harimu kepada Tuhan' },
  { id: 'siang',  label: 'Doa Siang',  jam: '11.00 – 14.59', from: 11, to: 15, hint: 'Berhenti sejenak dan bersyukur' },
  { id: 'petang', label: 'Doa Petang', jam: '15.00 – 18.59', from: 15, to: 19, hint: 'Doakan orang-orang di sekitarmu' },
  { id: 'malam',  label: 'Doa Malam',  jam: '19.00 – 03.59', from: 19, to: 28, hint: 'Refleksi dan ucapan syukur' },
]
export const wibHour = (ms = Date.now()) => new Date(ms + 7 * 3600e3).getUTCHours()
export function currentPeriod(ms = Date.now()) {
  const h = wibHour(ms), hh = h < 4 ? h + 24 : h
  return PERIODS.find(p => hh >= p.from && hh < p.to) || PERIODS[3]
}

// ── tanggal WIB ──
export const wibKey = (d = new Date()) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
export const parseTs = ts => (!ts ? new Date(NaN) : new Date(/Z$|[+-]\d\d:?\d\d$/.test(ts) ? ts : ts + 'Z'))
const addDays = (key, n) => new Date(Date.parse(key + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)
export const DAY_ABBR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

// 7 hari (Senin–Minggu) pekan berjalan & pekan lalu; checkins = [{ mood, created_at }]
export function weekStats(checkins, todayKey = wibKey()) {
  const dow = new Date(todayKey + 'T12:00:00Z').getUTCDay()           // 0 = Minggu
  const monday = addDays(todayKey, -((dow + 6) % 7))
  const byDay = new Map()
  ;(checkins || []).forEach(c => { const k = wibKey(parseTs(c.created_at)); if (k !== 'Invalid Date') byDay.set(k, c.mood) })
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(monday, i)
    return { key, abbr: DAY_ABBR[new Date(key + 'T12:00:00Z').getUTCDay()], mood: byDay.get(key) || null, isToday: key === todayKey, future: key > todayKey }
  })
  const prevCount = Array.from({ length: 7 }, (_, i) => addDays(monday, i - 7)).filter(k => byDay.has(k)).length
  return { days, count: days.filter(d => d.mood).length, prevCount }
}

export const initial = n => (n || '?').trim().charAt(0).toUpperCase()
