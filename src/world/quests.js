// src/world/quests.js
// Quest harian: ringan (≤ 2 menit), semuanya rohani, ganti setiap hari pukul 00.00 WIB.
// Semua jemaat mendapat set quest yang sama pada hari yang sama (dipilih dari tanggal),
// jadi bisa dibahas bersama di komsel. Kemajuan disimpan di perangkat ini (localStorage).
//
// kind:
//   'checkin' → selesai otomatis saat check-in harian benar-benar dikirim
//   'visit'   → selesai otomatis saat membuka halaman tujuan (target)
//   'manual'  → selesai saat pengguna menekan "Sudah" setelah melakukannya

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../supabase'

const TZ = 'Asia/Jakarta'
const DAY = 864e5

export const todayKey = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: TZ })
const prevDay = k => new Date(Date.parse(k + 'T00:00:00Z') - DAY).toISOString().slice(0, 10)

// WIB = UTC+7 tanpa DST
export function msUntilReset(now = new Date()) {
  const wib = new Date(now.getTime() + 7 * 3600e3)
  const next = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + 1)
  return next - wib.getTime()
}

// ── Bahan quest ───────────────────────────────────────────────────
// Hanya referensi ayat (bukan kutipan teks) supaya pengguna membaca dari Alkitabnya sendiri.
const DEVOSI = [
  ['Mazmur 23:1–3', 'Tuhan gembala yang memelihara'],
  ['Mazmur 121:1–2', 'Pertolongan datang dari Tuhan'],
  ['Mazmur 118:24', 'Hari ini adalah hari yang Tuhan buat'],
  ['Amsal 3:5–6', 'Percaya penuh kepada Tuhan'],
  ['Yesaya 41:10', 'Jangan takut, Tuhan menyertai'],
  ['Filipi 4:6–7', 'Serahkan kekuatiran dalam doa'],
  ['Yosua 1:9', 'Kuatkan dan teguhkan hatimu'],
  ['Matius 11:28–30', 'Datang kepada-Nya, ada perhentian'],
  ['Roma 12:12', 'Bersukacita, sabar, tekun berdoa'],
  ['1 Tesalonika 5:16–18', 'Bersukacita dan bersyukur'],
  ['Kolose 3:15–17', 'Damai sejahtera Kristus'],
  ['Mazmur 100', 'Masuk dengan ucapan syukur'],
  ['Yohanes 14:27', 'Damai sejahtera dari Yesus'],
  ['2 Korintus 12:9', 'Kasih karunia-Nya cukup'],
  ['Mazmur 139:13–14', 'Dijadikan dengan ajaib'],
  ['1 Yohanes 4:19', 'Kita mengasihi karena Ia lebih dahulu'],
  ['Galatia 6:2', 'Saling menolong menanggung beban'],
  ['Efesus 4:32', 'Ramah dan saling mengampuni'],
  ['Mazmur 46:2', 'Tuhan tempat perlindungan'],
  ['Yeremia 29:11', 'Rancangan damai sejahtera'],
]

const LAINNYA = [
  { id: 'syukur3',  kind: 'manual', icon: '🙏', title: 'Syukur 3 hal', desc: 'Sebutkan 3 hal yang kamu syukuri hari ini dalam doa singkat.', menit: 1 },
  { id: 'doa-teman', kind: 'manual', icon: '🕊', title: 'Doakan seorang teman', desc: 'Pilih satu nama dan doakan dia sekarang.', menit: 1 },
  { id: 'doa-leader', kind: 'manual', icon: '🕯', title: 'Doakan pemimpin komselmu', desc: 'Doakan hikmat dan kekuatan untuk pemimpin komselmu.', menit: 1 },
  { id: 'doa-keluarga', kind: 'manual', icon: '🏠', title: 'Doakan keluargamu', desc: 'Sebut anggota keluargamu satu per satu dalam doa.', menit: 2 },
  { id: 'hening', kind: 'manual', icon: '🌿', title: 'Hening 1 menit', desc: 'Matikan notifikasi, diam sejenak, dan dengarkan Tuhan.', menit: 1 },
  { id: 'semangat', kind: 'manual', icon: '💌', title: 'Kirim pesan semangat', desc: 'Kirim satu pesan penyemangat ke teman komselmu.', menit: 1 },
  { id: 'terima-kasih', kind: 'manual', icon: '🤝', title: 'Ucapkan terima kasih', desc: 'Berterima kasih kepada seseorang hari ini.', menit: 1 },
  { id: 'lagu', kind: 'manual', icon: '🎵', title: 'Satu lagu rohani', desc: 'Dengarkan atau nyanyikan satu lagu rohani.', menit: 4 },
  { id: 'kebaikan', kind: 'manual', icon: '✨', title: 'Satu kebaikan kecil', desc: 'Lakukan satu kebaikan kecil tanpa diminta.', menit: 2 },
  { id: 'baca-doa', kind: 'visit', target: 'prayer', icon: '🕯', title: 'Doakan satu permintaan doa', desc: 'Buka Dinding Doa, baca satu permintaan, lalu doakan.', menit: 2 },
  { id: 'sapa-komsel', kind: 'visit', target: 'komsel', icon: '👥', title: 'Sapa komselmu', desc: 'Buka halaman Komsel dan lihat kabar anggotamu.', menit: 1 },
]

const CHECKIN = { id: 'checkin', kind: 'checkin', target: 'dashboard', icon: '✦', title: 'Check-in hari ini', desc: 'Ceritakan perasaanmu dan terima ayat serta renungan singkat.', menit: 2 }

// Pemetaan tujuan halaman → bangunan di World
export const TARGET_HUB = { dashboard: 'abbayouth-palem', prayer: 'abbayouth-palem', riwayat: 'abbayouth-palem', streak: 'abbayouth-palem', komsel: 'balai-komunitas', profil: 'balai-komunitas' }

function seeded(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

// Set quest untuk satu tanggal: check-in + 1 renungan ayat + 1 aksi rohani
export function questsFor(dateKey) {
  const r = seeded('komsel-quest-' + dateKey)
  const [ref, tema] = DEVOSI[Math.floor(r() * DEVOSI.length)]
  const devosi = { id: 'ayat', kind: 'manual', icon: '📖', title: `Baca ${ref}`, desc: `Tema: ${tema}. Baca pelan-pelan, lalu ingat satu kata yang menyentuhmu.`, menit: 2 }
  const lain = LAINNYA[Math.floor(r() * LAINNYA.length)]
  return [CHECKIN, devosi, lain]
}

// ── Penyimpanan ───────────────────────────────────────────────────
const storeKey = uid => `komsel:quest:${uid || 'anon'}`

function load(uid) {
  const today = todayKey()
  let s = null
  try { s = JSON.parse(localStorage.getItem(storeKey(uid)) || 'null') } catch { /* abaikan */ }
  const history = Array.isArray(s?.history) ? s.history.filter(x => typeof x === 'string').slice(-60) : []
  if (s && s.date === today && Array.isArray(s.done)) return { date: today, done: s.done, history }
  return { date: today, done: [], history }   // hari baru → reset
}
function save(uid, s) { try { localStorage.setItem(storeKey(uid), JSON.stringify(s)) } catch { /* abaikan */ } }

function streakOf(history, today) {
  const set = new Set(history)
  let k = set.has(today) ? today : prevDay(today), n = 0
  while (set.has(k)) { n++; k = prevDay(k) }
  return n
}

// ── Sinkron ke Supabase (tabel quest_progress) ───────────────────
// Prinsip: gabungkan (union), jangan menimpa. Quest yang sudah selesai di perangkat mana pun tidak hilang.
// Gagal jaringan/tabel belum ada → tetap jalan dengan penyimpanan lokal.

// rows: [{ date, done, completed_all }] dari server. Mengembalikan state gabungan + apakah server perlu diperbarui.
export function mergeRemote(local, rows) {
  const valid = new Set(questsFor(local.date).map(q => q.id))
  const history = new Set(local.history)
  let remoteToday = null
  for (const r of rows || []) {
    if (r?.completed_all && typeof r.date === 'string') history.add(r.date)
    if (r?.date === local.date) remoteToday = r
  }
  const remoteDone = Array.isArray(remoteToday?.done) ? remoteToday.done.filter(id => valid.has(id)) : []
  const done = [...new Set([...local.done.filter(id => valid.has(id)), ...remoteDone])]
  if (done.length >= valid.size) history.add(local.date)
  const hist = [...history].sort().slice(-60)
  const needsPush = done.length > remoteDone.length || (done.length >= valid.size && !remoteToday?.completed_all)
  return { state: { ...local, done, history: hist }, needsPush }
}

async function pushDay(uid, s) {
  if (!uid || !s.done.length) return
  try {
    const all = s.done.length >= questsFor(s.date).length
    const { error } = await supabase.from('quest_progress').upsert(
      { user_id: uid, date: s.date, done: s.done, completed_all: all, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,date' })
    if (error) console.debug('quest sync (push):', error.message)
  } catch (e) { console.debug('quest sync (push):', e?.message) }
}

async function pullAndMerge(uid, getLocal, apply) {
  try {
    const since = new Date(Date.now() - 60 * DAY).toLocaleDateString('en-CA', { timeZone: TZ })
    const { data, error } = await supabase.from('quest_progress')
      .select('date, done, completed_all').eq('user_id', uid).gte('date', since)
    if (error) { console.debug('quest sync (pull):', error.message); return }
    const { state, needsPush } = mergeRemote(getLocal(), data)   // getLocal() = state terbaru, bukan salinan lama
    apply(state)
    if (needsPush) pushDay(uid, state)
  } catch (e) { console.debug('quest sync (pull):', e?.message) }
}

// ── Hook ──────────────────────────────────────────────────────────
export function useDailyQuests(uid, { onComplete } = {}) {
  const [state, setState] = useState(() => load(uid))
  const [now, setNow] = useState(() => Date.now())
  const ref = useRef(state)
  const cb = useRef(onComplete)
  useEffect(() => { cb.current = onComplete })
  useEffect(() => { ref.current = state }, [state])

  // Tarik dari server saat dibuka & saat tab kembali aktif (mis. pindah dari HP ke laptop)
  useEffect(() => {
    if (!uid) return
    const sync = () => pullAndMerge(uid, () => ref.current, s => { ref.current = s; setState(s); save(uid, s) })
    sync()
    const onVis = () => { if (!document.hidden) sync() }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [uid])

  // (Dashboard dibuat per sesi login, jadi uid tidak berganti selama komponen ini hidup.)

  // jam berjalan + reset otomatis saat lewat tengah malam WIB
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now())
      if (ref.current.date !== todayKey()) { const s = load(uid); ref.current = s; setState(s) }
    }, 30000)
    return () => clearInterval(t)
  }, [uid])

  const quests = useMemo(() => questsFor(state.date), [state.date])

  const complete = useCallback((id) => {
    const cur = ref.current
    const list = questsFor(cur.date)
    const q = list.find(x => x.id === id)
    if (!q || cur.done.includes(id)) return false
    const done = [...cur.done, id]
    const all = done.length >= list.length
    const history = all && !cur.history.includes(cur.date) ? [...cur.history, cur.date].slice(-60) : cur.history
    const next = { ...cur, done, history }
    ref.current = next; setState(next); save(uid, next)
    pushDay(uid, next)
    cb.current?.(q, all)
    return true
  }, [uid])

  // dipanggil saat pengguna membuka halaman: menyelesaikan quest 'visit' yang menuju halaman itu
  const visit = useCallback((page) => {
    questsFor(ref.current.date).forEach(q => { if (q.kind === 'visit' && q.target === page) complete(q.id) })
  }, [complete])

  const done = useMemo(() => new Set(state.done), [state.done])
  const week = useMemo(() => {
    const out = []; let k = state.date
    for (let i = 0; i < 7; i++) { out.unshift({ key: k, full: state.history.includes(k) }); k = prevDay(k) }
    return out
  }, [state.date, state.history])

  return {
    quests, done, complete, visit,
    count: quests.filter(q => done.has(q.id)).length, total: quests.length,
    allDone: quests.every(q => done.has(q.id)),
    resetMs: msUntilReset(new Date(now)),
    streak: streakOf(state.history, state.date), week,
  }
}
