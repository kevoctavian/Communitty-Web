// src/pages/PrayerWall.jsx — tampilan baru: ritme doa harian, kategori, dan kartu pokok doa berwarna.
// Logika data (prayer_requests, prayer_supports) tidak berubah; kolom `kategori` bersifat opsional.
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase'
import PeriodIcon from './faith/PeriodIcon'
import { CATEGORIES, catOf, PERIODS, currentPeriod, wibKey, parseTs, initial } from './faith/faith'
import './faith/faith.css'

const ritmeKey = uid => `komsel:ritme:${uid}:${wibKey()}`
const loadRitme = uid => { try { const v = JSON.parse(localStorage.getItem(ritmeKey(uid)) || '[]'); return Array.isArray(v) ? v.filter(x => PERIODS.some(p => p.id === x)) : [] } catch { return [] } }

function formatWaktu(timestamp) {
  const d = parseTs(timestamp)
  if (Number.isNaN(d.getTime())) return ''
  const w = new Date(d.getTime() + 7 * 3600e3)
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][w.getUTCMonth()]
  return `${w.getUTCDate()} ${bulan}, ${String(w.getUTCHours()).padStart(2, '0')}.${String(w.getUTCMinutes()).padStart(2, '0')}`
}

export default function PrayerWall({ session, namaUser, streak = 0, onNavigate }) {
  const uid = session.user.id
  const [doaList, setDoaList] = useState([])
  const [isiDoa, setIsiDoa] = useState('')
  const [kategori, setKategori] = useState('lainnya')
  const [filter, setFilter] = useState('semua')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sudahDoa, setSudahDoa] = useState({})
  const [ritme, setRitme] = useState(() => loadRitme(uid))
  const [error, setError] = useState('')
  const composeRef = useRef(null), listRef = useRef(null)

  const loadDoa = async () => {
    const { data } = await supabase.from('prayer_requests').select('*').eq('status', 'active').order('created_at', { ascending: false })
    if (data) {
      setDoaList(data)
      const { data: supports } = await supabase.from('prayer_supports').select('prayer_id').eq('user_id', uid)
      const map = {}; supports?.forEach(s => { map[s.prayer_id] = true }); setSudahDoa(map)
    }
  }
  useEffect(() => {
    let dead = false
    ;(async () => {
      const { data } = await supabase.from('prayer_requests').select('*').eq('status', 'active').order('created_at', { ascending: false })
      if (dead || !data) return
      setDoaList(data)
      const { data: supports } = await supabase.from('prayer_supports').select('prayer_id').eq('user_id', uid)
      if (dead) return
      const map = {}; supports?.forEach(s => { map[s.prayer_id] = true }); setSudahDoa(map)
    })()
    return () => { dead = true }
  }, [uid])

  const handlePostDoa = async () => {
    if (!isiDoa.trim()) return
    setLoading(true); setError('')
    const row = { user_id: uid, nama_user: isAnonymous ? 'Anonim' : namaUser, isi_doa: isiDoa, is_anonymous: isAnonymous }
    let { error: err } = await supabase.from('prayer_requests').insert({ ...row, kategori })
    if (err) ({ error: err } = await supabase.from('prayer_requests').insert(row))   // kolom kategori belum ada → simpan tanpa kategori
    setLoading(false)
    if (err) { setError('Pokok doa belum terkirim. Coba lagi ya.'); return }
    setIsiDoa(''); setKategori('lainnya'); loadDoa()
  }

  const handleDoakan = async (doaId, sudah) => {
    const cur = doaList.find(d => d.id === doaId); if (!cur) return
    if (sudah) {
      await supabase.from('prayer_supports').delete().eq('prayer_id', doaId).eq('user_id', uid)
      await supabase.from('prayer_requests').update({ pray_count: cur.pray_count - 1 }).eq('id', doaId)
    } else {
      await supabase.from('prayer_supports').insert({ prayer_id: doaId, user_id: uid })
      await supabase.from('prayer_requests').update({ pray_count: cur.pray_count + 1 }).eq('id', doaId)
    }
    loadDoa()
  }

  const toggleRitme = (id) => {
    const next = ritme.includes(id) ? ritme.filter(x => x !== id) : [...ritme, id]
    setRitme(next)
    try { localStorage.setItem(ritmeKey(uid), JSON.stringify(next)) } catch { /* abaikan */ }
  }

  const compose = (kat) => { if (kat) setKategori(kat); composeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => composeRef.current?.querySelector('textarea')?.focus(), 350) }
  const toList = () => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const now = currentPeriod()
  const done = ritme.length, total = PERIODS.length
  const circ = 2 * Math.PI * 30
  const shown = filter === 'semua' ? doaList : doaList.filter(d => (d.kategori || 'lainnya') === filter)
  const mine = doaList.filter(d => d.user_id === uid).length

  return (
    <div className="fp fp-prayer">
      <div className="fp-blobs" aria-hidden="true" />
      <div className="fp-wrap">
        <header className="fp-titlebar">
          <div>
            <h1 className="fp-h1">Doa</h1>
            <p className="fp-lead">Bawa semuanya kepada Tuhan. Komunitas menyertaimu.</p>
          </div>
          <div className="fp-chips">{streak > 0 && <span className="fp-chip fp-chip--hot">🔥 {streak} hari</span>}</div>
        </header>

        <div className="fp-grid">
          <main className="fp-main">
            <div className="fp-quick" role="group" aria-label="Aksi cepat">
              <button type="button" className="fp-qbtn" onClick={() => compose()}><span className="fp-qico" style={{ '--bg': '#FFE0EA' }} aria-hidden="true">🕯</span>Bagikan pokok doa</button>
              <button type="button" className="fp-qbtn" onClick={() => compose('syukur')}><span className="fp-qico" style={{ '--bg': '#FFF0BF' }} aria-hidden="true">🌻</span>Ucapkan syukur</button>
              <button type="button" className="fp-qbtn" onClick={toList}><span className="fp-qico" style={{ '--bg': '#DDF3FF' }} aria-hidden="true">🕊</span>Doakan sesama</button>
            </div>

            <section className="fp-card fp-compose" ref={composeRef} aria-labelledby="compose-h">
              <h2 id="compose-h" className="fp-h2">Pokok doa baru</h2>
              <textarea aria-label="Pokok doa" placeholder="Apa yang sedang ada di hatimu? Komunitas siap mendoakanmu… 🙏" value={isiDoa} onChange={e => setIsiDoa(e.target.value)} maxLength={1000} />
              <div className="fp-cats" role="group" aria-label="Kategori pokok doa">
                {CATEGORIES.map(c => (
                  <button key={c.value} type="button" className="fp-cat" style={{ '--bg': c.color }} aria-pressed={kategori === c.value} onClick={() => setKategori(c.value)}><span aria-hidden="true">{c.icon}</span>{c.label}</button>
                ))}
              </div>
              <p className="fp-count" style={{ textAlign: 'left', margin: 0 }}>Hanya bagikan hal yang nyaman kamu ceritakan kepada komunitas.</p>
              {error && <div role="alert" className="fp-card fp-card--tint" style={{ background: '#FFE1DC', color: '#8A1C10', padding: 12 }}>{error}</div>}
              <div className="fp-compose-foot">
                <label className="fp-check"><input type="checkbox" checked={isAnonymous} onChange={e => setIsAnonymous(e.target.checked)} />Kirim sebagai anonim</label>
                <button type="button" className="fp-btn fp-btn--dark" onClick={handlePostDoa} disabled={loading || !isiDoa.trim()} style={{ opacity: !isiDoa.trim() ? 0.5 : 1 }}>{loading ? 'Mengirim…' : 'Bagikan ✦'}</button>
              </div>
            </section>

            <section ref={listRef} aria-labelledby="list-h">
              <h2 id="list-h" className="fp-h2">Pokok doa komunitas</h2>
              <div className="fp-cats" style={{ marginBottom: 14 }} role="group" aria-label="Saring kategori">
                <button type="button" className="fp-cat" style={{ '--bg': '#fff' }} aria-pressed={filter === 'semua'} onClick={() => setFilter('semua')}>Semua</button>
                {CATEGORIES.map(c => <button key={c.value} type="button" className="fp-cat" style={{ '--bg': c.color }} aria-pressed={filter === c.value} onClick={() => setFilter(c.value)}><span aria-hidden="true">{c.icon}</span>{c.label}</button>)}
              </div>
              {shown.length === 0 ? (
                <div className="fp-card fp-empty"><div className="big" aria-hidden="true">🕯</div><b>{doaList.length === 0 ? 'Belum ada pokok doa' : 'Belum ada pokok doa di kategori ini'}</b><p>Jadilah yang pertama berbagi.</p></div>
              ) : (
                <div className="fp-doa-list">
                  {shown.map(doa => {
                    const c = catOf(doa.kategori), sudah = Boolean(sudahDoa[doa.id])
                    const nama = doa.is_anonymous ? 'Anonim' : (doa.nama_user || 'Anggota')
                    return (
                      <article key={doa.id} className="fp-doa" style={{ '--bg': c.color + '99' }}>
                        <div className="fp-doa-top">
                          <div className="fp-doa-av" aria-hidden="true">{doa.is_anonymous ? '?' : initial(nama)}</div>
                          <div><b>{nama}</b><small>{formatWaktu(doa.created_at)}</small></div>
                          <span className="fp-doa-cat"><span aria-hidden="true">{c.icon}</span> {c.label}</span>
                        </div>
                        <p>{doa.isi_doa}</p>
                        <button type="button" className="fp-amin" aria-pressed={sudah} onClick={() => handleDoakan(doa.id, sudah)}>
                          <span aria-hidden="true">🙏</span>{sudah ? 'Sudah mendoakan' : 'Doakan'}<span className="n">{doa.pray_count || 0}</span>
                        </button>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </main>

          <aside className="fp-side" aria-label="Ritme dan statistik">
            <section className="fp-card" aria-labelledby="ritme-h">
              <h2 id="ritme-h" className="fp-h2">Ritme doa hari ini</h2>
              <div className="fp-ringwrap">
                <svg className="fp-ring" viewBox="0 0 72 72" aria-hidden="true">
                  <circle cx="36" cy="36" r="30" fill="none" stroke="#F1E6DC" strokeWidth="8" />
                  <circle cx="36" cy="36" r="30" fill="none" stroke="#FF9A3D" strokeWidth="8" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - done / total)} style={{ transition: 'stroke-dashoffset .6s' }} />
                </svg>
                <div className="fp-ringtxt"><b>{done}/{total}</b>waktu doa hari ini</div>
              </div>
              <div className="fp-ritme">
                {PERIODS.map(p => {
                  const on = ritme.includes(p.id)
                  return (
                    <button key={p.id} type="button" className={`fp-rrow${p.id === now.id ? ' is-now' : ''}`} aria-pressed={on} onClick={() => toggleRitme(p.id)}>
                      <PeriodIcon id={p.id} />
                      <span><b>{p.label}{p.id === now.id && <span className="fp-rnow">Sekarang</span>}</b><small>{p.jam} · {p.hint}</small></span>
                      <span className="fp-tick" aria-hidden="true">✓</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="fp-stats3" aria-label="Statistik doa">
              <div className="fp-stat"><b>{doaList.length}</b><span>pokok doa aktif</span></div>
              <div className="fp-stat"><b>{Object.keys(sudahDoa).length}</b><span>kamu doakan</span></div>
              <div className="fp-stat"><b>{mine}</b><span>doamu</span></div>
            </section>

            <button type="button" className="fp-btn" onClick={() => onNavigate?.('dashboard')} style={{ justifyContent: 'space-between', minHeight: 56, borderRadius: 24 }}>
              <span>📖 Belum check-in? Dapatkan firman hari ini</span><span aria-hidden="true">›</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  )
}
