import { lazy, Suspense, useState, useEffect } from 'react'
import { supabase } from './supabase'
import Auth from './pages/Auth'
import CompleteProfile from './pages/CompleteProfile'
import { ensureProfile } from './lib/ensureProfile'
import Dashboard from './pages/Dashboard'
import './index.css'

const DesignShowcase = lazy(() => import('./pages/DesignShowcase'))

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileState, setProfileState] = useState({ uid: null, status: 'checking' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Pastikan akun yang login punya profil (nama & komsel) sebelum halaman utama dibuka.
  // Hanya dijalankan ulang bila pengguna berganti (bukan setiap token disegarkan).
  const uid = session?.user?.id
  useEffect(() => {
    if (!uid) return
    let dead = false
    ensureProfile(supabase, session.user).then(r => {
      if (r.status === 'error') console.warn('Profil tidak bisa diperiksa:', r.message)
      // 'error' tidak boleh mengunci aplikasi: lanjutkan seperti biasa
      if (!dead) setProfileState({ uid, status: r.status === 'error' ? 'ok' : r.status, nama: r.nama })
    })
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  const ps = profileState.uid === uid ? profileState.status : 'checking'

  if (import.meta.env.DEV && window.location.pathname === '/design') {
    return <Suspense fallback={<Splash />}><DesignShowcase /></Suspense>
  }

  if (loading) return <Splash />
  if (!session) return <Auth />
  if (ps === 'checking') return <Splash />
  if (ps === 'needs-info') {
    return <CompleteProfile session={session} defaultNama={profileState.nama}
      onDone={() => setProfileState({ uid, status: 'ok' })} />
  }
  return <Dashboard session={session} />
}

function Splash() {
  return (
    <div style={{ display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', height:'100vh', background:'#0f0f1a', gap:'16px' }}>
      <div style={{ width:'48px', height:'48px', border:'3px solid rgba(102,126,234,0.3)', borderTopColor:'#667eea', borderRadius:'50%' }} className="spin" />
      <div style={{ color:'rgba(255,255,255,0.5)', fontSize:'14px' }}>Memuat...</div>
    </div>
  )
}

export default App
