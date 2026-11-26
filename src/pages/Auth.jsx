import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { motion } from 'motion/react'
import { supabase } from '../supabase'
import abbYouthLogo from '../assets/abbayouth-logo.png'
import { Feedback } from '../components/ui'
import './Auth.css'

/* ── Panel kiri: empat ubin yang saling bergeser ───────────────────────────
   Setiap kali pengguna pindah ke kolom isian lain (atau berganti Masuk/Daftar,
   atau mengetuk panel), ubin berpindah ke posisi baru dengan animasi pegas.
   Slot dihitung per baris: slot = (baris - 1) * 2 + (kolom - 1). */

const TILES = [
  { id: 'palem', tone: 'pale', plus: true, text: 'Abbayouth Palem', editorial: true },
  { id: 'jesus', tone: 'violet', pattern: true, text: 'MORE LIKE JESUS' },
  { id: 'logo', tone: 'white', logo: true },
  { id: 'great', tone: 'burgundy', plus: true, text: 'MAKE ABBAYOUTH GREAT AGAIN!!', compactText: true },
]

// Desktop: 2 kolom x 3 baris (6 slot, 4 ubin → 2 slot kosong)
const LAYOUTS_WIDE = [
  { jesus: 0, palem: 2, logo: 3, great: 5 },
  { logo: 1, jesus: 2, great: 3, palem: 4 },
  { logo: 0, great: 1, jesus: 4, palem: 5 },
  { palem: 0, logo: 2, great: 3, jesus: 5 },
  { great: 0, jesus: 1, palem: 3, logo: 4 },
  { palem: 1, jesus: 2, great: 4, logo: 5 },
]

// Layar kecil: 2 x 2 (4 slot, semua terisi, ubin saling bertukar)
const LAYOUTS_COMPACT = [
  { palem: 0, jesus: 1, logo: 2, great: 3 },
  { jesus: 0, logo: 1, great: 2, palem: 3 },
  { great: 0, palem: 1, jesus: 2, logo: 3 },
  { logo: 0, great: 1, palem: 2, jesus: 3 },
]

// Sel latar bergambar elips (deterministik, tanpa Math.random saat render)
const BG_CELLS = Array.from({ length: 20 }, (_, i) => ({
  rot: ((i * 53) % 90) - 45,
  tone: i % 3,
  x: 18 + ((i * 37) % 36),
  y: 10 + ((i * 29) % 34),
}))

const slotStyle = (slot) => ({ gridColumn: (slot % 2) + 1, gridRow: Math.floor(slot / 2) + 1 })

function useMediaQuery(query) {
  const subscribe = useCallback((notify) => {
    const media = window.matchMedia(query)
    media.addEventListener('change', notify)
    return () => media.removeEventListener('change', notify)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

function TileStage({ step, compact, onShuffle }) {
  const layouts = compact ? LAYOUTS_COMPACT : LAYOUTS_WIDE
  const layout = layouts[step % layouts.length]
  const slotCount = compact ? 4 : 6

  return (
    <div className="auth-panel" aria-hidden="true" onClick={onShuffle}>
      <div className="auth-bggrid">
        {BG_CELLS.slice(0, compact ? 16 : 20).map((cell, i) => (
          <span key={i} className={`auth-bgcell auth-bgcell--${cell.tone}`}
            style={{ '--r': `${cell.rot}deg`, '--x': `${cell.x}%`, '--y': `${cell.y}%` }} />
        ))}
      </div>
      <div className="auth-vignette" />

      <div className="auth-stage">
        {Array.from({ length: slotCount }, (_, i) => <span key={i} className="auth-slot" style={slotStyle(i)} />)}
        {TILES.map((tile, index) => (
          <motion.div
            key={tile.id}
            layout
            className={`auth-tile auth-tile--${tile.tone}${tile.compactText ? ' auth-tile--long' : ''}`}
            style={slotStyle(layout[tile.id])}
            initial={{ opacity: 0, y: 56, rotateX: -38, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1, transition: { delay: 0.12 + index * 0.09, duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
            transition={{ layout: { type: 'spring', stiffness: 230, damping: 26, mass: 0.9 } }}
          >
            {tile.plus && <i className="auth-plus" />}
            {tile.logo
              ? <img className="auth-tile-logo" src={abbYouthLogo} alt="" width="500" height="500" />
              : <p className={`auth-tile-text${tile.editorial ? ' is-editorial' : ''}`}>{tile.text}</p>}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ── Halaman masuk / daftar ───────────────────────────────────────────── */

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [nama, setNama] = useState('')
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState('')
  const [komselList, setKomselList] = useState([])
  const [komselId, setKomselId] = useState('')
  const [step, setStep] = useState(0)
  const lastField = useRef(null)
  const compact = useMediaQuery('(max-width: 899px)')

  useEffect(() => {
    supabase.from('komsel').select('id, nama').then(({ data }) => {
      if (data) setKomselList(data)
    })
  }, [])

  const shuffle = () => setStep(s => s + 1)
  const focusField = (name) => {
    if (lastField.current !== name) { lastField.current = name; shuffle() }
  }

  const handleRegister = async () => {
    if (!nama.trim()) { setPesan('Nama harus diisi'); return }
    if (!komselId) { setPesan('Pilih komsel kamu dulu'); return }
    setLoading(true)
    // Nama & komsel dititipkan di data akun; profil dibuat oleh trigger database
    // (supabase-profile-trigger.sql) atau, sebagai cadangan, oleh aplikasi saat login pertama.
    // Insert langsung ke `profiles` di sini tidak bisa: pengguna belum punya sesi (RLS menolak).
    const { error } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: { data: { nama: nama.trim(), komsel_id: komselId } },
    })
    if (error) { setPesan(error.message); setLoading(false); return }
    setPesan('Registrasi berhasil! Cek email untuk verifikasi.')
    setLoading(false)
  }

  const handleLogin = async () => {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) { setPesan(error.message); setLoading(false); return }
    setLoading(false)
  }

  const submit = (event) => {
    event.preventDefault()
    if (mode === 'login') handleLogin()
    else handleRegister()
  }

  const selectMode = (nextMode) => {
    setMode(nextMode)
    setPesan('')
    lastField.current = null
    shuffle()
  }

  const isLogin = mode === 'login'

  return (
    <main className="auth-page">
      <TileStage step={step} compact={compact} onShuffle={shuffle} />

      <section className="auth-formside" aria-labelledby="auth-title">
        <div className="auth-formwrap">
          <p className="auth-kicker auth-rise" style={{ '--i': 0 }}>ABBAYOUTH PALEM · KOMUNITAS SEL</p>
          <h1 id="auth-title" className="auth-title auth-rise" style={{ '--i': 1 }}>{isLogin ? 'Masuk' : 'Daftar'}</h1>
          <p className="auth-lead auth-rise" style={{ '--i': 2 }}>
            {isLogin
              ? 'Selamat datang kembali. Lanjutkan perjalanan imanmu bersama komunitas.'
              : 'Pilih komsel-mu dan mulai bertumbuh bersama keluarga Abbayouth Palem.'}
          </p>

          <form className="auth-form auth-rise" style={{ '--i': 3 }} noValidate onSubmit={submit}>
            {!isLogin && (
              <>
                <div className="auth-notch auth-field-in">
                  <label htmlFor="auth-name">Nama lengkap</label>
                  <input id="auth-name" name="nama" className="auth-control" autoComplete="name" placeholder="Nama yang ingin kami panggil"
                    value={nama} onChange={e => setNama(e.target.value)} onFocus={() => focusField('nama')} />
                </div>
                <div className="auth-notch auth-field-in">
                  <label htmlFor="auth-komsel">Komsel</label>
                  <select id="auth-komsel" name="komsel" className="auth-control auth-control--select" value={komselId}
                    onChange={e => setKomselId(e.target.value)} onFocus={() => focusField('komsel')}>
                    <option value="">Pilih komsel kamu</option>
                    {komselList.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
                  </select>
                </div>
              </>
            )}

            <div className="auth-notch">
              <label htmlFor="auth-email">Email</label>
              <input id="auth-email" name="email" className="auth-control" type="email" autoComplete="email" placeholder="nama@email.com"
                value={email} onChange={e => setEmail(e.target.value)} onFocus={() => focusField('email')} />
            </div>

            <div className="auth-notch">
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" name="password" className="auth-control auth-control--password"
                type={showPassword ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder={isLogin ? 'Masukkan password' : 'Minimal 6 karakter'}
                value={password} onChange={e => setPassword(e.target.value)} onFocus={() => focusField('password')} />
              <button type="button" className="auth-eye" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>
                {showPassword
                  ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A10.8 10.8 0 0112 5c5.3 0 9 5 9 7a9 9 0 01-2.2 3.1M6.2 6.3C3.9 7.6 2 10.1 2 12c0 2 3.7 7 10 7 1.1 0 2.1-.2 3-.5" /></svg>
                  : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>}
              </button>
            </div>

            {pesan && <Feedback className="auth-feedback" variant={pesan.includes('berhasil') ? 'success' : 'error'}>{pesan}</Feedback>}

            <button className="auth-primary" type="submit" disabled={loading} aria-busy={loading}>
              {loading
                ? <><span className="auth-spinner" aria-hidden="true" />Memproses…</>
                : isLogin ? 'Masuk ke komunitas' : 'Buat akun'}
            </button>
          </form>

          <div className="auth-or auth-rise" style={{ '--i': 4 }} aria-hidden="true"><span />Atau<span /></div>

          <button type="button" className="auth-secondary auth-rise" style={{ '--i': 5 }} onClick={() => selectMode(isLogin ? 'register' : 'login')}>
            <span>{isLogin ? 'Belum punya akun?' : 'Sudah punya akun?'}</span>
            <strong>{isLogin ? 'Daftar' : 'Masuk'}</strong>
          </button>
        </div>
      </section>
    </main>
  )
}