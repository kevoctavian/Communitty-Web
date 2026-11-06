// src/pages/CheckIn.jsx
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase'
import AnimeCharacter from '../components/AnimeCharacter'
import { Button, Field, Textarea } from '../components/ui'

const MOODS = [
  { value: 'bersyukur', label: 'Bersyukur', icon: '☀', color: '#d4c88a', bg: 'rgba(212,200,138,0.1)', desc: 'Penuh syukur' },
  { value: 'semangat',  label: 'Semangat',  icon: '🔥', color: '#d4a070', bg: 'rgba(212,160,112,0.1)', desc: 'Siap bergerak' },
  { value: 'sedih',     label: 'Sedih',     icon: '☁',  color: '#90a8c8', bg: 'rgba(144,168,200,0.1)', desc: 'Hati berat' },
  { value: 'cemas',     label: 'Cemas',     icon: '◎',  color: '#c4a0d4', bg: 'rgba(196,160,212,0.1)', desc: 'Banyak pikiran' },
  { value: 'lelah',     label: 'Lelah',     icon: '🌙', color: '#a090c0', bg: 'rgba(160,144,192,0.1)', desc: 'Butuh istirahat' },
  { value: 'butuh_doa', label: 'Butuh Doa', icon: '🙏', color: '#b6d8b1', bg: 'rgba(182,216,177,0.1)', desc: 'Mencari Tuhan' },
]

const MOOD_MODE = {
  bersyukur: 'joy', semangat: 'joy',
  sedih: 'comfort', cemas: 'comfort', lelah: 'comfort', butuh_doa: 'comfort'
}

export default function CheckIn({ session, namaUser, streak, onStreakUpdate, onMoodChange }) {
  const [step, setStep]               = useState('checkin')
  const [selectedMood, setSelectedMood] = useState(null)
  const [catatan, setCatatan]         = useState('')
  const [result, setResult]           = useState(null)
  const [loading, setLoading]         = useState(false)
  const [sudahCheckin, setSudahCheckin] = useState(false)
  const [mascotMode, setMascotMode]   = useState('welcome')
  const [mousePos, setMousePos]       = useState({ x: 0, y: 0 })
  const [charCount, setCharCount]     = useState(0)
  const [visible, setVisible]         = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 80)
    checkTodayCheckin()
    const onMouseMove = (e) => setMousePos({ x: e.clientX, y: e.clientY })
    window.addEventListener('mousemove', onMouseMove)
    return () => { clearTimeout(t); window.removeEventListener('mousemove', onMouseMove) }
  }, [])

  const checkTodayCheckin = async () => {
    const today      = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
    const todayStart = new Date(today + 'T00:00:00+07:00').toISOString()
    const todayEnd   = new Date(today + 'T23:59:59+07:00').toISOString()
    const { data }   = await supabase.from('checkins').select('*')
      .eq('user_id', session.user.id)
      .gte('created_at', todayStart).lte('created_at', todayEnd)
      .maybeSingle()
    if (data) { setSudahCheckin(true); setResult(data); setStep('result'); setMascotMode(MOOD_MODE[data.mood] || 'welcome') }
  }

  const handleSelectMood = (value) => {
    setSelectedMood(value)
    const mode = MOOD_MODE[value] || 'welcome'
    setMascotMode(mode)
    onMoodChange?.(mode)
  }

  const handleCheckin = async () => {
    if (!selectedMood) return
    setStep('loading'); setMascotMode('thinking')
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
      const today   = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
      await supabase.from('checkins').insert({ user_id:session.user.id, mood:selectedMood, catatan, ayat:parsed.ayat, renungan:parsed.renungan, pertanyaan:parsed.pertanyaan })
      const { data: profile } = await supabase.from('profiles').select('last_checkin,streak_count,grace_used,longest_streak').eq('id',session.user.id).maybeSingle()
      const kemarin    = new Date(); kemarin.setDate(kemarin.getDate()-1)
      const kemarinStr = kemarin.toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})
      const dua        = new Date(); dua.setDate(dua.getDate()-2)
      const duaStr     = dua.toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})
      let streakBaru   = 1, graceUsed = false
      if (profile?.last_checkin === kemarinStr) { streakBaru = (profile.streak_count||0)+1 }
      else if (profile?.last_checkin === duaStr && !profile?.grace_used) { streakBaru=(profile.streak_count||0)+1; graceUsed=true }
      const longest = Math.max(streakBaru, profile?.longest_streak||0)
      await supabase.from('profiles').update({ last_checkin:today, streak_count:streakBaru, grace_used:graceUsed, longest_streak:longest }).eq('id',session.user.id)
      onStreakUpdate?.(streakBaru)
      setResult({ ...parsed, mood:selectedMood })
      setMascotMode(MOOD_MODE[selectedMood] || 'welcome')
      setStep('result')
    } catch(err) {
      console.error(err); setStep('checkin'); setMascotMode('welcome')
      alert('Terjadi kesalahan: ' + err.message)
    }
  }

  const moodData = MOODS.find(m => m.value === (result?.mood || selectedMood))
  const today = new Date().toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta' })

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:0, minHeight:'calc(100vh - 58px)', position:'relative' }}>
      <style>{`
        @keyframes verseIn {
          from { opacity:0; transform:translateY(20px) scale(0.98); }
          to   { opacity:1; transform:translateY(0)    scale(1); }
        }
        @keyframes moodPop {
          0%   { transform:scale(1); }
          40%  { transform:scale(1.1) translateY(-4px); }
          70%  { transform:scale(0.97); }
          100% { transform:scale(1.03) translateY(-3px); }
        }
        .mood-selected { animation: moodPop 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .mood-card-hover:hover { transform: translateY(-4px) !important; }
        @keyframes ctaSweep {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes dotPulse {
          0%,100% { transform:scale(1); opacity:0.8; }
          50%     { transform:scale(1.5); opacity:1; }
        }
        @media (max-width:900px) {
          .checkin-grid { grid-template-columns:1fr !important; }
          .hero-side { padding: 24px 20px 0 !important; min-height: auto !important; }
          .interaction-side { padding: 20px !important; }
        }
      `}</style>

      {/* ── LEFT HERO ── */}
      <div className="hero-side" style={{
        padding:'60px 48px 60px 60px', display:'flex', flexDirection:'column',
        justifyContent:'center', position:'relative', minHeight:'calc(100vh - 58px)'
      }}>
        {/* Label */}
        <div style={{
          fontSize:9, fontWeight:700, letterSpacing:'0.18em',
          textTransform:'uppercase', color:'var(--c-violet)',
          display:'flex', alignItems:'center', gap:10, marginBottom:20,
          opacity: visible ? 1 : 0,
          transform: visible ? 'none' : 'translateY(8px)',
          transition:'all 0.5s ease'
        }}>
          <span style={{ width:28, height:1, background:'var(--c-violet)', display:'block' }}/>
          KOMUNITAS SEL · ABBALOVE YOUTH
        </div>

        {/* Headline */}
        <h1 style={{
          fontFamily:'var(--f-editorial)',
          fontSize:'clamp(42px, 5.5vw, 72px)',
          fontWeight:700, lineHeight:1.05,
          color:'var(--c-text)', marginBottom:20,
          opacity: visible ? 1 : 0,
          transform: visible ? 'none' : 'translateY(12px)',
          transition:'all 0.6s ease 0.1s'
        }}>
          How is your<br/>
          <em style={{ fontStyle:'italic', color:'#c9a8d6', display:'block' }}>heart today?</em>
        </h1>

        {/* Sub */}
        <p style={{
          fontSize:15, lineHeight:1.8,
          color:'var(--c-text2)', maxWidth:340, marginBottom:40,
          opacity: visible ? 1 : 0,
          transition:'all 0.6s ease 0.2s'
        }}>
          Apa pun yang kamu rasakan hari ini,<br/>kamu tidak harus menjalaninya sendirian.
        </p>

        {/* Character */}
        <div style={{
          width:'min(300px,80%)', position:'relative',
          opacity: visible ? 1 : 0,
          transition:'all 0.7s ease 0.3s'
        }}>
          {/* Ambient glow behind char */}
          <div style={{
            position:'absolute', top:'30%', left:'50%',
            transform:'translate(-50%,-50%)',
            width:200, height:200, borderRadius:'50%',
            background:`radial-gradient(circle, ${
              mascotMode==='joy' ? 'rgba(212,200,138,0.25)' :
              mascotMode==='comfort' ? 'rgba(144,168,200,0.2)' :
              'rgba(87,32,57,0.3)'
            } 0%, transparent 70%)`,
            filter:'blur(20px)', pointerEvents:'none',
            transition:'background 0.8s ease'
          }}/>
          <AnimeCharacter mode={mascotMode} mouseX={mousePos.x} mouseY={mousePos.y} />
        </div>
      </div>

      {/* ── RIGHT INTERACTION ── */}
      <div className="interaction-side" style={{
        padding:'60px 60px 60px 32px',
        display:'flex', flexDirection:'column', justifyContent:'center', gap:24
      }}>

        {/* Greeting + date */}
        <div style={{
          display:'flex', justifyContent:'space-between', alignItems:'flex-start',
          opacity: visible ? 1 : 0, transition:'all 0.5s ease 0.15s'
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{
              width:36, height:36, borderRadius:'50%', overflow:'hidden',
              background:'linear-gradient(135deg, #3d1f5c, #572039)',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:14, fontWeight:700, color:'white', flexShrink:0
            }}>
              {namaUser?.[0] || '?'}
            </div>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:'var(--c-text)' }}>
                Halo, {namaUser}!
              </div>
              <div style={{ fontSize:12, color:'var(--c-text2)' }}>
                Bagaimana keadaanmu hari ini?
              </div>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:11, color:'var(--c-text2)', opacity:0.6 }}>
              {today.split(',')[0]}, {new Date().toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'})}
            </div>
            <div style={{ fontSize:10, color:'var(--c-violet)', opacity:0.8, marginTop:2 }}>
              Bersama dalam setiap langkah
            </div>
          </div>
        </div>

        {/* CHECKIN */}
        {step === 'checkin' && (
          <>
            {/* Mood grid */}
            <div style={{ opacity: visible ? 1 : 0, transition:'all 0.5s ease 0.25s' }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.12em', textTransform:'uppercase', color:'var(--c-violet)', marginBottom:12 }}>
                Perasaanmu hari ini
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
                {MOODS.map((m, i) => (
                  <Button
                    variant="secondary"
                    size="lg"
                    key={m.value}
                    data-cursor="PILIH"
                    className={`mood-card-hover ${selectedMood === m.value ? 'mood-selected' : ''}`}
                    onClick={() => handleSelectMood(m.value)}
                    aria-pressed={selectedMood === m.value}
                    style={{
                      padding:'18px 10px 16px',
                      background: selectedMood === m.value ? m.bg : 'var(--c-surface)',
                      border:`1.5px solid ${selectedMood === m.value ? m.color+'60' : 'var(--c-border)'}`,
                      borderRadius:16, cursor:'pointer', textAlign:'center', color:'var(--c-text)',
                      transition:'all 0.25s ease',
                      boxShadow: selectedMood === m.value ? `0 8px 24px ${m.color}20` : 'none',
                      position:'relative', overflow:'hidden',
                      opacity: 0,
                      animation: `staggerIn 0.4s cubic-bezier(0.16,1,0.3,1) ${160+i*55}ms forwards`
                    }}
                  >
                    {/* Selected dot */}
                    {selectedMood === m.value && (
                      <div style={{
                        position:'absolute', top:8, right:8,
                        width:6, height:6, borderRadius:'50%',
                        background: m.color,
                        animation:'dotPulse 1.5s ease-in-out infinite'
                      }}/>
                    )}
                    <div style={{ fontSize:24, marginBottom:8, lineHeight:1 }}>{m.icon}</div>
                    <div style={{
                      fontSize:12, fontWeight:700,
                      color: selectedMood === m.value ? m.color : 'var(--c-text2)',
                      marginBottom:3, transition:'color 0.2s'
                    }}>{m.label}</div>
                    <div style={{ fontSize:10, color:'var(--c-text2)', opacity:0.5 }}>{m.desc}</div>
                  </Button>
                ))}
              </div>
            </div>

            {/* Journal */}
            <div style={{ opacity: visible ? 1 : 0, transition:'all 0.5s ease 0.35s' }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.12em', textTransform:'uppercase', color:'var(--c-violet)', marginBottom:10 }}>
                Ceritakan sedikit apa yang sedang kamu rasakan... (opsional)
              </div>
              <div style={{ position:'relative' }}>
                <Field label="Catatan pribadi" hint={`${charCount}/500 karakter`}>
                <Textarea
                  className="ks-journal"
                  maxLength={500}
                  placeholder={`Misalnya: Hari ini aku bersyukur untuk...`}
                  value={catatan}
                  onChange={e => { setCatatan(e.target.value); setCharCount(e.target.value.length) }}
                  style={{ minHeight:100, paddingBottom:28 }}
                />
                </Field>
                <div style={{
                  position:'absolute', bottom:10, right:14,
                  fontSize:10, color:'var(--c-text2)', opacity:0.4
                }}>
                  {charCount}/500
                </div>
              </div>
            </div>

            {/* CTA */}
            <div style={{ opacity: visible ? 1 : 0, transition:'all 0.5s ease 0.4s' }}>
              <Button
                variant="primary"
                data-cursor={selectedMood ? 'EXPLORE' : ''}
                onClick={handleCheckin}
                disabled={!selectedMood}
                loading={step === 'loading'}
                style={{
                  width:'100%', padding:'16px 24px',
                  background: selectedMood
                    ? 'linear-gradient(135deg, #3d1f5c 0%, #572039 50%, #3d1f5c 100%)'
                    : 'rgba(42,30,53,0.5)',
                  backgroundSize:'200% auto',
                  animation: selectedMood ? 'ctaSweep 3s linear infinite' : 'none',
                  border: `1px solid ${selectedMood ? 'rgba(199,162,213,0.3)' : 'var(--c-border)'}`,
                  borderRadius:14, color:'var(--c-text)',
                  fontFamily:'var(--f-body)', fontSize:15, fontWeight:700,
                  cursor: selectedMood ? 'none' : 'not-allowed',
                  opacity: selectedMood ? 1 : 0.4,
                  transition:'all 0.3s ease',
                  display:'flex', alignItems:'center', justifyContent:'center', gap:10,
                  letterSpacing:'0.03em'
                }}
              >
                <span>📖</span>
                <span>Dapatkan Firman Hari Ini →</span>
              </Button>
            </div>
          </>
        )}

        {/* LOADING */}
        {step === 'loading' && (
          <div style={{ textAlign:'center', padding:'48px 20px', animation:'verseIn 0.4s ease' }}>
            <div style={{
              width:56, height:56, borderRadius:'50%',
              background:'linear-gradient(135deg,#3d1f5c,#572039)',
              margin:'0 auto 20px',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:22,
              animation:'dotPulse 1.5s ease-in-out infinite'
            }}>✦</div>
            <div style={{ fontSize:17, fontWeight:600, color:'var(--c-text)', marginBottom:6 }}>
              Sedang menyiapkan firman untukmu…
            </div>
            <div style={{ fontSize:13, color:'var(--c-text2)' }}>Sebentar ya 🙏</div>
          </div>
        )}

        {/* RESULT */}
        {step === 'result' && result && (
          <div style={{ animation:'verseIn 0.5s cubic-bezier(0.16,1,0.3,1) forwards' }}>
            {/* Mood badge */}
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16 }}>
              <span style={{ fontSize:16, color: moodData?.color }}>{moodData?.icon}</span>
              <span style={{ fontSize:12, fontWeight:700, color: moodData?.color }}>
                {moodData?.label}
              </span>
              <span style={{ fontSize:11, color:'var(--c-text2)', opacity:0.5 }}>· {today}</span>
            </div>

            {/* Verse */}
            <div style={{
              background:'linear-gradient(145deg,rgba(61,31,92,0.3),rgba(87,32,57,0.2))',
              border:'1px solid rgba(199,162,213,0.15)',
              borderRadius:16, padding:22, marginBottom:16
            }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'var(--c-violet)', marginBottom:12 }}>
                Firman Hari Ini
              </div>
              <p style={{ fontFamily:'var(--f-editorial)', fontStyle:'italic', fontSize:16, lineHeight:1.8, color:'var(--c-text)', marginBottom:10 }}>
                "{result.ayat}"
              </p>
              <div style={{ fontSize:12, fontWeight:600, color:'var(--c-text2)', textAlign:'right' }}>
                — {result.referensi || 'Alkitab'}
              </div>
            </div>

            {/* Renungan */}
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:'0.12em', textTransform:'uppercase', color:'var(--c-violet)', marginBottom:8 }}>Renungan</div>
              <p style={{ fontSize:14, lineHeight:1.75, color:'rgba(244,238,247,0.82)' }}>{result.renungan}</p>
            </div>

            {/* Pertanyaan */}
            {result.pertanyaan && (
              <div style={{ padding:'12px 16px', background:'rgba(101,80,128,0.12)', border:'1px solid rgba(101,80,128,0.2)', borderRadius:12, marginBottom:12, fontSize:14, fontStyle:'italic', color:'rgba(244,238,247,0.75)', lineHeight:1.7 }}>
                💭 {result.pertanyaan}
              </div>
            )}

            {/* Doa */}
            {result.doa && (
              <div style={{ padding:'16px', background:'rgba(87,32,57,0.12)', border:'1px solid rgba(87,32,57,0.25)', borderRadius:12, marginBottom:12 }}>
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:'0.12em', textTransform:'uppercase', color:'rgba(199,162,213,0.6)', marginBottom:8 }}>Doa</div>
                <p style={{ fontSize:14, lineHeight:1.75, color:'rgba(244,238,247,0.8)' }}>{result.doa}</p>
              </div>
            )}

            {!sudahCheckin && streak > 0 && (
              <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'7px 14px', background:'rgba(87,32,57,0.2)', border:'1px solid rgba(87,32,57,0.4)', borderRadius:99, fontSize:12, fontWeight:700, color:'#e07a8c' }}>
                🔥 {streak} hari berturut-turut!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
