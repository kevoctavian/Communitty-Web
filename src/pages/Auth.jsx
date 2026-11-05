import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import CommunityMascot from './CommunityMascot'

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

  const inputStyle = (field) => ({
    width: '100%',
    padding: '13px 16px 13px 42px',
    background: focusedField === field ? 'rgba(155,109,255,0.08)' : 'rgba(255,255,255,0.04)',
    border: `1px solid ${focusedField === field ? 'rgba(155,109,255,0.5)' : 'rgba(255,255,255,0.08)'}`,
    borderRadius: '12px',
    color: 'white',
    fontSize: '15px',
    boxSizing: 'border-box',
    outline: 'none',
    transition: 'all 0.3s ease',
    boxShadow: focusedField === field ? '0 0 20px rgba(155,109,255,0.12)' : 'none'
  })

  return (
    <>
      <style>{`
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes orb {
          0%,100% { transform: scale(1) translate(0,0); }
          50% { transform: scale(1.08) translate(10px,-10px); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .auth-input::placeholder { color: rgba(255,255,255,0.25); }
        .auth-input option { background: #1a0f2e; color: white; }
        .auth-btn { transition: all 0.25s ease; }
        .auth-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 30px rgba(139,0,50,0.35); }
        .auth-btn:active:not(:disabled) { transform: translateY(0); }
        .tab-btn { transition: all 0.3s ease; }
        .tab-btn:hover { opacity: 0.85; }
      `}</style>

      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0515 0%, #130828 45%, #1c0a1a 100%)',
        padding: '20px',
        fontFamily: "'Inter', 'DM Sans', sans-serif",
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Background orbs */}
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
          <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(120,80,200,0.12) 0%, transparent 65%)', animation: 'orb 9s ease-in-out infinite' }} />
          <div style={{ position: 'absolute', bottom: '-10%', right: '-5%', width: '420px', height: '420px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,0,50,0.1) 0%, transparent 65%)', animation: 'orb 11s ease-in-out infinite reverse' }} />
          <div style={{ position: 'absolute', top: '40%', right: '20%', width: '250px', height: '250px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(100,50,180,0.07) 0%, transparent 65%)', animation: 'orb 7s ease-in-out infinite 2s' }} />
          {/* Garis dekoratif */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.15 }}>
            <defs>
              <linearGradient id="lg1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9b6dff" stopOpacity="0" />
                <stop offset="50%" stopColor="#9b6dff" stopOpacity="1" />
                <stop offset="100%" stopColor="#8b0032" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M-50 200 Q300 50 700 300 Q1000 450 1300 200" stroke="url(#lg1)" strokeWidth="1" fill="none" />
            <path d="M-50 400 Q400 200 800 450 Q1100 600 1400 350" stroke="url(#lg1)" strokeWidth="0.5" fill="none" />
          </svg>
        </div>

        {/* Main layout */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '48px',
          width: '100%',
          maxWidth: '860px',
          position: 'relative',
          zIndex: 1,
          animation: 'fadeSlide 0.5s ease forwards'
        }}>
          {/* Karakter - sembunyikan di layar kecil */}
          <div style={{ flex: '0 0 240px', display: window.innerWidth < 700 ? 'none' : 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <CommunityMascot mode={focusedField === 'password' ? 'password' : 'welcome'} />
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: '26px', fontWeight: '800', marginBottom: '6px',
                background: 'linear-gradient(135deg, #c084fc, #ffffff 50%, #fb7185)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'
              }}>
                Komunitas Sel
              </div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.35)', lineHeight: 1.6 }}>
                Bertumbuh bersama<br />dalam kasih Tuhan
              </div>
            </div>
          </div>

          {/* Form card */}
          <div style={{
            flex: 1,
            minWidth: 0,
            background: 'rgba(255,255,255,0.035)',
            backdropFilter: 'blur(24px)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: '24px',
            padding: '36px',
            boxShadow: '0 30px 70px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)'
          }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '22px', fontWeight: '700', color: 'white', marginBottom: '4px' }}>
                {mode === 'login' ? 'Selamat Datang 👋' : 'Buat Akun Baru ✨'}
              </div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.35)' }}>
                {mode === 'login' ? 'Masuk ke komunitas kamu' : 'Bergabung bersama komunitas sel'}
              </div>
            </div>

            {/* Tab switch */}
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.25)', borderRadius: '14px', padding: '4px', marginBottom: '22px', gap: '4px' }}>
              {[
                { id: 'login', label: 'Masuk' },
                { id: 'register', label: 'Daftar' }
              ].map(t => (
                <button key={t.id} className="tab-btn" onClick={() => { setMode(t.id); setPesan('') }} style={{
                  flex: 1, padding: '10px', border: 'none', borderRadius: '11px', cursor: 'pointer', fontSize: '14px', fontWeight: '600',
                  background: mode === t.id ? 'linear-gradient(135deg, #7c3aed, #8b0032)' : 'transparent',
                  color: mode === t.id ? 'white' : 'rgba(255,255,255,0.35)',
                  boxShadow: mode === t.id ? '0 4px 14px rgba(124,58,237,0.3)' : 'none'
                }}>
                  {t.label}
                </button>
              ))}
            </div>

            {/* Input fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {mode === 'register' && (
                <>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', pointerEvents: 'none', opacity: 0.6 }}>👤</span>
                    <input
                      className="auth-input"
                      style={inputStyle('nama')}
                      placeholder="Nama lengkap"
                      value={nama}
                      onChange={e => setNama(e.target.value)}
                      onFocus={() => setFocusedField('nama')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </div>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', pointerEvents: 'none', opacity: 0.6 }}>🏠</span>
                    <select
                      className="auth-input"
                      style={{ ...inputStyle('komsel'), cursor: 'pointer' }}
                      value={komselId}
                      onChange={e => setKomselId(e.target.value)}
                      onFocus={() => setFocusedField('komsel')}
                      onBlur={() => setFocusedField(null)}
                    >
                      <option value="">— Pilih komsel kamu —</option>
                      {komselList.map(k => (
                        <option key={k.id} value={k.id}>{k.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '2px 0' }} />
                </>
              )}

              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', pointerEvents: 'none', opacity: 0.6 }}>✉️</span>
                <input
                  className="auth-input"
                  style={inputStyle('email')}
                  placeholder="Email kamu"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </div>

              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', pointerEvents: 'none', opacity: 0.6 }}>🔒</span>
                <input
                  className="auth-input"
                  style={{ ...inputStyle('password'), paddingRight: '44px' }}
                  placeholder="Password (min. 6 karakter)"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <button onClick={() => setShowPassword(!showPassword)} style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px',
                  color: 'rgba(255,255,255,0.35)', padding: '4px', lineHeight: 1
                }}>
                  {showPassword ? '👁️' : '🙈'}
                </button>
              </div>
            </div>

            {/* Pesan error/sukses */}
            {pesan && (
              <div style={{
                marginTop: '14px', padding: '11px 14px', borderRadius: '10px', fontSize: '13px', textAlign: 'center',
                background: pesan.includes('berhasil') ? 'rgba(72,187,120,0.1)' : 'rgba(139,0,50,0.18)',
                border: `1px solid ${pesan.includes('berhasil') ? 'rgba(72,187,120,0.3)' : 'rgba(200,50,80,0.3)'}`,
                color: pesan.includes('berhasil') ? '#68d391' : '#fc8181'
              }}>
                {pesan.includes('berhasil') ? '✅ ' : '⚠️ '}{pesan}
              </div>
            )}

            {/* Submit button */}
            <button
              className="auth-btn"
              onClick={mode === 'login' ? handleLogin : handleRegister}
              disabled={loading}
              style={{
                width: '100%', marginTop: '18px', padding: '14px',
                background: loading
                  ? 'rgba(124,58,237,0.3)'
                  : 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 45%, #8b0032 100%)',
                backgroundSize: '200% auto',
                border: 'none', borderRadius: '12px',
                color: 'white', fontSize: '15px', fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer',
                letterSpacing: '0.3px',
                animation: loading ? 'none' : 'shimmer 3s linear infinite'
              }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.25)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                  Loading...
                </span>
              ) : mode === 'login' ? 'Masuk →' : 'Daftar Sekarang →'}
            </button>

            {/* Footer */}
            <div style={{ marginTop: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
              <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.18)', letterSpacing: '0.5px' }}>ABBALOVE COMMUNITY</span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}