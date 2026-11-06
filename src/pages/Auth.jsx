import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import CommunityMascot from './CommunityMascot'
import abbYouthLogo from '../assets/abbayouth-logo.png'
import { Button, Card, Feedback, Field, IconButton, Input, SegmentedControl, Select } from '../components/ui'
import './Auth.css'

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
  const [focusedField, setFocusedField] = useState(null)

  useEffect(() => {
    supabase.from('komsel').select('id, nama').then(({ data }) => {
      if (data) setKomselList(data)
    })
  }, [])

  const handleRegister = async () => {
    if (!nama) { setPesan('Nama harus diisi'); return }
    if (!komselId) { setPesan('Pilih komsel kamu dulu'); return }
    setLoading(true)
    // Nama & komsel dititipkan di data akun; profil dibuat oleh trigger database
    // (supabase-profile-trigger.sql) atau, sebagai cadangan, oleh aplikasi saat login pertama.
    // Insert langsung ke `profiles` di sini tidak bisa: pengguna belum punya sesi (RLS menolak).
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { nama: nama.trim(), komsel_id: komselId } },
    })
    if (error) { setPesan(error.message); setLoading(false); return }
    setPesan('Registrasi berhasil! Cek email untuk verifikasi.')
    setLoading(false)
  }

  const handleLogin = async () => {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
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
  }

  return (
    <main className="auth-page">
      <div className="auth-atmosphere" aria-hidden="true">
        <span className="auth-glow auth-glow--violet" />
        <span className="auth-glow auth-glow--coral" />
        <span className="auth-orbit" />
      </div>

      <div className="auth-layout">
        <section className="auth-welcome" aria-label="AbbaYouth">
          <img className="auth-brand-logo" src={abbYouthLogo} width="900" height="900" alt="Logo resmi AbbaYouth Barat" />
          <div className="auth-mascot-wrap">
            <CommunityMascot mode={focusedField === 'password' ? 'password' : 'welcome'} />
          </div>
          <div className="auth-brand-copy">
            <p className="auth-eyebrow">ABBAYOUTH COMMUNITY</p>
            <h1>Komunitas Sel</h1>
            <p className="auth-tagline">Bertumbuh bersama<br />dalam kasih Tuhan.</p>
          </div>
          <p className="auth-welcome-note">Sebuah rumah untuk berjalan bersama dalam iman.</p>
        </section>

        <Card as="section" className="auth-card" aria-labelledby="auth-title">
          <header className="auth-card-header">
            <p className="auth-card-kicker">RUANG KEBERSAMAANMU</p>
            <h2 id="auth-title">{mode === 'login' ? 'Selamat datang kembali' : 'Mari bergabung'}</h2>
            <p className="auth-card-description">
              {mode === 'login' ? 'Masuk dan lanjutkan perjalananmu bersama komunitas.' : 'Buat akun untuk bertumbuh bersama komunitas Sel.'}
            </p>
          </header>

          <SegmentedControl className="auth-mode-switch" label="Pilih masuk atau daftar" value={mode} onChange={selectMode} items={[{ value: 'login', label: 'Masuk' }, { value: 'register', label: 'Daftar' }]} />

          <form className="auth-form" noValidate onSubmit={submit}>
            {mode === 'register' && (
              <>
                <Field className="auth-field" label="Nama lengkap" id="auth-name">
                  <Input name="nama" className="auth-input" autoComplete="name" placeholder="Nama yang ingin kami panggil" value={nama} onChange={e => setNama(e.target.value)} onFocus={() => setFocusedField('nama')} onBlur={() => setFocusedField(null)} />
                </Field>
                <Field className="auth-field" label="Komsel" id="auth-komsel">
                  <Select name="komsel" className="auth-input" value={komselId} onChange={e => setKomselId(e.target.value)} onFocus={() => setFocusedField('komsel')} onBlur={() => setFocusedField(null)}>
                    <option value="">Pilih komsel kamu</option>
                    {komselList.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
                  </Select>
                </Field>
              </>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email">Email</label>
              <Input id="auth-email" name="email" className="auth-input" type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={e => setEmail(e.target.value)} onFocus={() => setFocusedField('email')} onBlur={() => setFocusedField(null)} />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password-wrap">
                <Input id="auth-password" name="password" className="auth-input auth-input--password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Masukkan password" value={password} onChange={e => setPassword(e.target.value)} onFocus={() => setFocusedField('password')} onBlur={() => setFocusedField(null)} />
                <IconButton type="button" className="auth-password-toggle" label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A10.8 10.8 0 0112 5c5.3 0 9 5 9 7a9 9 0 01-2.2 3.1M6.2 6.3C3.9 7.6 2 10.1 2 12c0 2 3.7 7 10 7 1.1 0 2.1-.2 3-.5" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>}
                </IconButton>
              </div>
              {mode === 'register' && <p className="auth-field-hint">Gunakan minimal 6 karakter.</p>}
            </div>

            {pesan && <Feedback className="auth-feedback" variant={pesan.includes('berhasil') ? 'success' : 'error'}>{pesan}</Feedback>}

            <Button className="auth-submit" type="submit" disabled={loading} aria-busy={loading}>
              {loading ? <><span className="auth-spinner" aria-hidden="true" />Memproses…</> : mode === 'login' ? <>Masuk ke komunitas <span aria-hidden="true">→</span></> : <>Buat akun <span aria-hidden="true">→</span></>}
            </Button>
          </form>

          <footer className="auth-card-footer"><span />DIPERTEMUKAN UNTUK BERTUMBUH<span /></footer>
        </Card>
      </div>
    </main>
  )
}
