// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import PrayerWall from './PrayerWall'
import Riwayat from './Riwayat'
import Profil from './Profil'
import Streak from './Streak'
import Komsel from './Komsel'
import '../design-system.css'
import CheckIn from './CheckIn'
import '../motion.css'
import Toast from '../components/Toast'
import PageWrapper from '../components/PageWrapper'
import CustomCursor from '../components/CustomCursor'
import AtmosphericBg from '../components/AtmosphericBg'
import WorldPage from './WorldPage'
import abbYouthLogo from '../assets/abbayouth-logo.png'
import './AppShell.css'

const MOODS = [
  { emoji: '😊', label: 'Bersyukur', value: 'bersyukur' },
  { emoji: '🔥', label: 'Semangat', value: 'semangat' },
  { emoji: '😔', label: 'Sedih', value: 'sedih' },
  { emoji: '😟', label: 'Cemas', value: 'cemas' },
  { emoji: '😩', label: 'Lelah', value: 'lelah' },
  { emoji: '🙏', label: 'Butuh Doa', value: 'butuh_doa' },
]

export default function Dashboard({ session }) {
  const [step, setStep] = useState('checkin') // 'checkin' | 'loading' | 'result'
  const [selectedMood, setSelectedMood] = useState(null)
  const [catatan, setCatatan] = useState('')
  const [result, setResult] = useState(null)
  const [sudahCheckin, setSudahCheckin] = useState(false)
  const [namaUser, setNamaUser] = useState('')
  const [streak, setStreak] = useState(0)
  const [halaman, setHalaman] = useState('world')
  const [moreOpen, setMoreOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const showToast = (message, type = 'info') => {
    setToast({ message, type, id: Date.now() })
  }
  const [mascotMode, setMascotMode] = useState('welcome')
  const navigate = (page) => {
    setHalaman(page)
    setMoreOpen(false)
  }

  useEffect(() => {
    loadUserData()
  }, [])

const loadUserData = async () => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle()

  if (profile) {
    setNamaUser(profile.nama || session.user.email)
    setStreak(profile.streak_count || 0)
  } else {
    setNamaUser(session.user.email)
  }

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
  const todayStart = new Date(today + 'T00:00:00+07:00').toISOString()
  const todayEnd = new Date(today + 'T23:59:59+07:00').toISOString()

  const { data: checkinHariIni } = await supabase
    .from('checkins')
    .select('*')
    .eq('user_id', session.user.id)
    .gte('created_at', todayStart)
    .lte('created_at', todayEnd)
    .maybeSingle()

  if (checkinHariIni) {
    setSudahCheckin(true)
    setResult(checkinHariIni)
    setStep('result')
  }
}

const handleCheckin = async () => {

  if (!selectedMood) return
  setStep('loading')

  try {
    // Panggil Edge Function (kunci Gemini aman di server, tidak ada di browser)
    const { data: parsed, error: fnError } = await supabase.functions.invoke('gemini-checkin', {
      body: { mood: selectedMood, catatan },
    })
    if (fnError || !parsed?.ayat) {
      let pesan = fnError?.message || 'Renungan gagal dibuat'
      try { const j = await fnError?.context?.json?.(); if (j?.error) pesan = j.error } catch { /* abaikan */ }
      throw new Error(pesan)
    }

    // Simpan ke Supabase
    const today = new Date().toISOString().split('T')[0]
    await supabase.from('checkins').insert({
      user_id: session.user.id,
      mood: selectedMood,
      catatan,
      ayat: parsed.ayat,
      renungan: parsed.renungan,
      pertanyaan: parsed.pertanyaan,
    })

    // Update streak dengan grace period
    const { data: profile } = await supabase
      .from('profiles')
      .select('last_checkin, streak_count, grace_used, longest_streak')
      .eq('id', session.user.id)
      .maybeSingle()

    const kemarin = new Date()
    kemarin.setDate(kemarin.getDate() - 1)
    const kemarinStr = kemarin.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })

    const duaHariLalu = new Date()
    duaHariLalu.setDate(duaHariLalu.getDate() - 2)
    const duaHariLaluStr = duaHariLalu.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })

    let streakBaru = 1
    let graceUsed = false

    if (profile?.last_checkin === kemarinStr) {
      // Checkin kemarin → lanjut streak normal
      streakBaru = (profile.streak_count || 0) + 1
      graceUsed = false
    } else if (profile?.last_checkin === duaHariLaluStr && !profile?.grace_used) {
      // Skip 1 hari tapi grace belum dipakai → grace period aktif
      streakBaru = (profile.streak_count || 0) + 1
      graceUsed = true
    } else {
      // Reset streak
      streakBaru = 1
      graceUsed = false
    }

    const longestStreak = Math.max(streakBaru, profile?.longest_streak || 0)

    await supabase.from('profiles').update({
      last_checkin: today,
      streak_count: streakBaru,
      grace_used: graceUsed,
      longest_streak: longestStreak
    }).eq('id', session.user.id)

    setStreak(streakBaru)

  } catch (err) {
    console.error('Error detail:', err)
    setStep('checkin')
    alert('Terjadi kesalahan: ' + err.message)
  }
}

  const s = {
    page: { minHeight:'100vh', background:'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)', fontFamily:'sans-serif', color:'white', padding:'20px' },
    header: { display:'flex', justifyContent:'space-between', alignItems:'center', maxWidth:'600px', margin:'0 auto 30px' },
    nama: { fontSize:'18px', fontWeight:'bold' },
    streak: { background:'rgba(255,165,0,0.2)', border:'1px solid orange', borderRadius:'20px', padding:'4px 14px', fontSize:'14px' },
    card: { background:'rgba(255,255,255,0.08)', backdropFilter:'blur(10px)', borderRadius:'20px', padding:'30px', maxWidth:'600px', margin:'0 auto' },
    title: { fontSize:'22px', fontWeight:'bold', textAlign:'center', marginBottom:'8px' },
    subtitle: { textAlign:'center', color:'rgba(255,255,255,0.6)', marginBottom:'28px', fontSize:'14px' },
    moodGrid: { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px', marginBottom:'20px' },
    moodBtn: (selected) => ({ background: selected ? 'rgba(102,126,234,0.5)' : 'rgba(255,255,255,0.05)', border: selected ? '2px solid #667eea' : '2px solid rgba(255,255,255,0.1)', borderRadius:'12px', padding:'16px 8px', cursor:'pointer', color:'white', textAlign:'center', transition:'all 0.2s' }),
    moodEmoji: { fontSize:'28px', display:'block', marginBottom:'6px' },
    moodLabel: { fontSize:'12px' },
    textarea: { width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.2)', borderRadius:'12px', padding:'14px', color:'white', fontSize:'14px', resize:'vertical', minHeight:'80px', boxSizing:'border-box', marginBottom:'20px' },
    btn: { width:'100%', padding:'14px', background:'linear-gradient(135deg, #667eea, #764ba2)', border:'none', borderRadius:'12px', color:'white', fontSize:'16px', fontWeight:'bold', cursor:'pointer' },
    loading: { textAlign:'center', padding:'40px' },
    ayatBox: { background:'rgba(102,126,234,0.15)', border:'1px solid rgba(102,126,234,0.4)', borderRadius:'12px', padding:'20px', marginBottom:'16px' },
    ayatText: { fontSize:'16px', fontStyle:'italic', lineHeight:'1.6', marginBottom:'8px' },
    referensi: { fontSize:'13px', color:'#a0aec0', textAlign:'right' },
    section: { marginBottom:'16px' },
    sectionTitle: { fontSize:'13px', color:'rgba(255,255,255,0.5)', textTransform:'uppercase', letterSpacing:'1px', marginBottom:'8px' },
    sectionText: { fontSize:'15px', lineHeight:'1.6', color:'rgba(255,255,255,0.9)' },
    doaBox: { background:'rgba(118,75,162,0.2)', border:'1px solid rgba(118,75,162,0.4)', borderRadius:'12px', padding:'16px', marginTop:'16px' },
    logoutBtn: { background:'transparent', border:'1px solid rgba(255,255,255,0.2)', borderRadius:'8px', color:'rgba(255,255,255,0.5)', padding:'6px 14px', cursor:'pointer', fontSize:'13px' }
  }

return (
  <div className="ks-page">
    {/* Ambient background */}
    <div className="ks-ambient" aria-hidden="true" />

    {/* Orbital lines */}
    <svg className="ks-orbital" aria-hidden="true">
      <circle cx="20%" cy="30%" r="200" fill="none" stroke="rgba(220,195,235,1)" strokeWidth="1" />
      <circle cx="80%" cy="70%" r="150" fill="none" stroke="rgba(87,32,57,1)" strokeWidth="1" />
      <circle cx="60%" cy="20%" r="80"  fill="none" stroke="rgba(101,80,128,1)" strokeWidth="0.5" />
    </svg>

    <CustomCursor />
    <AtmosphericBg mood={mascotMode} />

    {/* Top bar */}
    <header className="ks-topbar">
      <div className="ks-topbar-inner">
        {/* Logo */}
        <div className="ks-logo">
          <img className="ks-logo-mark ks-logo-image" src={abbYouthLogo} width="900" height="900" alt="Logo resmi AbbaYouth Barat" />
          <div className="ks-logo-text">
            <span className="ks-logo-name">Komunitas Sel</span>
            <span className="ks-logo-sub">Abbalove Youth</span>
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="ks-nav" aria-label="Navigasi utama">
          {[
            { id: 'world', label: 'World', icon: '◉' },
            { id: 'dashboard', label: 'Check-in', icon: '✦' },
            { id: 'prayer',   label: 'Doa',      icon: '🕊' },
            { id: 'riwayat',  label: 'Riwayat',  icon: '◎' },
            { id: 'streak',   label: 'Streak',   icon: '⚡' },
            { id: 'komsel',   label: 'Komsel',   icon: '◈' },
            { id: 'profil',   label: 'Profil',   icon: '◉' },
          ].map(nav => (
            <button
              key={nav.id}
              className={`ks-nav-btn ${halaman === nav.id ? 'active' : ''}`}
              onClick={() => navigate(nav.id)}
              aria-current={halaman === nav.id ? 'page' : undefined}
            >
              <span className="ks-nav-icon">{nav.icon}</span>
              {nav.label}
            </button>
          ))}
        </nav>

        {/* Actions */}
        <div className="ks-topbar-actions">
          {streak > 0 && (
            <div className="ks-streak" aria-label={`Streak ${streak} hari`}>
              🔥 <span>{streak}</span>
            </div>
          )}
          <button className="ks-btn-ghost" onClick={() => supabase.auth.signOut()}>
            Keluar
          </button>
        </div>
      </div>
    </header>

    {/* The World stays mounted beneath every authenticated feature page. */}
    <div className="ks-world-shell" aria-hidden={halaman !== 'world'} inert={halaman !== 'world'}>
      <WorldPage session={session} embedded active={halaman === 'world'} onNavigate={navigate} />
    </div>

    {/* Main content */}
    <main className={`ks-content${halaman === 'world' ? '' : ' ks-content--feature'}`} id="main-content">
      {halaman !== 'world' && <div className="ks-feature-shell">
        <div className="ks-feature-back-row">
          <button className="ks-feature-back" type="button" onClick={() => navigate('world')}>
            <span aria-hidden="true">←</span> Kembali ke World
          </button>
        </div>
      {halaman === 'dashboard' && (
        <CheckIn
          session={session}
          namaUser={namaUser}
          streak={streak}
          onStreakUpdate={(s) => { setStreak(s); showToast(`🔥 Streak ${s} hari!`, 'streak') }}
          onMoodChange={setMascotMode}
        />
      )}
      {halaman === 'prayer' && (
        <PageWrapper pageKey="prayer">
          <div style={{maxWidth:680,margin:'0 auto',padding:'32px 20px'}}>
            <PrayerWall session={session} namaUser={namaUser} />
          </div>
        </PageWrapper>
      )}
      {halaman === 'riwayat' && (
        <PageWrapper pageKey="riwayat">
          <div style={{maxWidth:680,margin:'0 auto',padding:'32px 20px'}}>
            <Riwayat session={session} />
          </div>
        </PageWrapper>
      )}
      {halaman === 'streak' && (
        <PageWrapper pageKey="streak">
          <div style={{maxWidth:680,margin:'0 auto',padding:'32px 20px'}}>
            <Streak session={session} />
          </div>
        </PageWrapper>
      )}
      {halaman === 'komsel' && (
        <PageWrapper pageKey="komsel">
          <div style={{maxWidth:680,margin:'0 auto',padding:'32px 20px'}}>
            <Komsel session={session} />
          </div>
        </PageWrapper>
      )}
      {halaman === 'profil' && (
        <PageWrapper pageKey="profil">
          <div style={{maxWidth:680,margin:'0 auto',padding:'32px 20px'}}>
            <Profil session={session} namaUser={namaUser} setNamaUser={setNamaUser} />
          </div>
        </PageWrapper>
      )}
        </div>}
    </main>

    {/* Mobile bottom nav */}
    <nav className="ks-bottom-nav" aria-label="Navigasi mobile">
      {[
        { id: 'world', label: 'World', icon: '⌂' },
        { id: 'dashboard', label: 'Check-in', icon: '✦' },
        { id: 'prayer', label: 'Doa', icon: '♡' },
        { id: 'komsel', label: 'Komsel', icon: '◈' },
      ].map(nav => (
        <button
          key={nav.id}
          type="button"
          className={`ks-bottom-nav-btn ${halaman === nav.id ? 'active' : ''}`}
          onClick={() => navigate(nav.id)}
          aria-current={halaman === nav.id ? 'page' : undefined}
        >
          <span className="ks-bottom-nav-icon" aria-hidden="true">{nav.icon}</span>
          <span>{nav.label}</span>
        </button>
      ))}
      <div className="ks-more-wrap" onKeyDown={e => {
        if (e.key === 'Escape') {
          setMoreOpen(false)
          e.currentTarget.querySelector('[aria-controls="ks-more-menu"]')?.focus()
        }
      }}>
        <button
          className={`ks-bottom-nav-btn${moreOpen || ['riwayat', 'streak', 'profil'].includes(halaman) ? ' active' : ''}`}
          type="button"
          aria-expanded={moreOpen}
          aria-controls="ks-more-menu"
          onClick={() => setMoreOpen(open => !open)}
        >
          <span className="ks-bottom-nav-icon" aria-hidden="true">•••</span>
          <span>Lainnya</span>
        </button>
        <div className="ks-more-menu" id="ks-more-menu" role="group" aria-label="Halaman lainnya" hidden={!moreOpen}>
          {[
            { id: 'riwayat', label: 'History' },
            { id: 'streak', label: 'Streak' },
            { id: 'profil', label: 'Profil' },
          ].map(nav => (
            <button key={nav.id} type="button" onClick={() => navigate(nav.id)} aria-current={halaman === nav.id ? 'page' : undefined}>
              {nav.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
    
    {toast && (
      <Toast
        key={toast.id}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(null)}
      />
    )}
  </div>
)

}
