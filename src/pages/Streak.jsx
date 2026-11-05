// src/pages/Streak.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../supabase'

const MILESTONES = [
  { hari: 7,   label: '7 Hari',   emoji: '✦', warna: '#a8d4a0', desc: 'Satu minggu setia' },
  { hari: 14,  label: '2 Minggu', emoji: '◆', warna: '#d4cca0', desc: 'Dua minggu bersama' },
  { hari: 30,  label: '1 Bulan',  emoji: '◈', warna: '#d4a8a0', desc: 'Satu bulan iman' },
  { hari: 60,  label: '2 Bulan',  emoji: '⚡', warna: '#a0b4d4', desc: 'Dua bulan setia' },
  { hari: 100, label: '100 Hari', emoji: '✧', warna: '#c4a0d4', desc: 'Seratus hari berjalan' },
  { hari: 365, label: '1 Tahun',  emoji: '◉', warna: '#d4a0c4', desc: 'Setahun penuh kasih' },
]

export default function Streak({ session }) {
  const [streak, setStreak] = useState(0)
  const [longestStreak, setLongestStreak] = useState(0)
  const [graceUsed, setGraceUsed] = useState(false)
  const [checkinDates, setCheckinDates] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    const { data: profile } = await supabase
      .from('profiles').select('streak_count, longest_streak, grace_used')
      .eq('id', session.user.id).maybeSingle()
    if (profile) {
      setStreak(profile.streak_count || 0)
      setLongestStreak(profile.longest_streak || 0)
      setGraceUsed(profile.grace_used || false)
    }
    const { data: checkins } = await supabase
      .from('checkins').select('created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false }).limit(365)
    if (checkins) {
      const dates = checkins.map(c => {
        const utc = c.created_at.endsWith('Z') ? c.created_at : c.created_at + 'Z'
        return new Date(utc).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
      })
      setCheckinDates([...new Set(dates)])
    }
    setLoading(false)
  }

  const generateKalender = () => {
    const hari = []
    for (let i = 89; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
      hari.push({
        date: dateStr, hadir: checkinDates.includes(dateStr),
        label: date.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' })
      })
    }
    return hari
  }

  const kalender = generateKalender()

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 60 }}>
      <div className="spin" style={{ width: 32, height: 32, border: '2px solid rgba(196,164,216,0.2)', borderTopColor: 'rgba(196,164,216,0.6)', borderRadius: '50%', margin: '0 auto' }} />
    </div>
  )

  return (
    <div className="page-enter" style={{ maxWidth: 680, margin: '0 auto', padding: '32px 20px' }}>

      {/* Header */}
      <div className="anim-fadeup" style={{ marginBottom: 32 }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
          textTransform: 'uppercase', color: 'var(--c-violet)',
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10
        }}>
          <span style={{ display: 'inline-block', width: 20, height: 1, background: 'var(--c-violet)' }}/>
          KOMUNITAS SEL
        </div>
        <h2 style={{
          fontFamily: 'var(--f-editorial)',
          fontSize: 'clamp(28px, 4vw, 40px)',
          fontWeight: 700, color: 'var(--c-text)', marginBottom: 8
        }}>
          Jejak <em style={{ fontStyle: 'italic', color: '#c9a8d6' }}>Kesetiaan</em>
        </h2>
        <p style={{ fontSize: 14, color: 'var(--c-text2)', lineHeight: 1.7 }}>
          Setiap hari yang kamu setia adalah kesaksian yang hidup.
        </p>
      </div>

      {/* Stats row */}
      <div className="anim-fadeup delay-60" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { num: streak,           label: 'Streak sekarang', icon: '🔥' },
          { num: longestStreak,    label: 'Terpanjang',      icon: '⚡' },
          { num: checkinDates.length, label: 'Total hari',   icon: '◎' },
        ].map((s, i) => (
          <div key={i} style={{
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            borderRadius: 16, padding: '18px 14px', textAlign: 'center'
          }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--c-text)', marginBottom: 4 }}>
              {s.icon} {s.num}
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text2)', fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Grace period */}
      {graceUsed && (
        <div className="anim-fadeup delay-120" style={{
          background: 'rgba(87,32,57,0.12)',
          border: '1px solid rgba(87,32,57,0.3)',
          borderRadius: 12, padding: '12px 16px',
          marginBottom: 20, fontSize: 13,
          color: 'rgba(244,238,247,0.75)', lineHeight: 1.6
        }}>
          🛡️ <strong>Grace period aktif</strong> — kamu melewatkan 1 hari tapi streak tetap terjaga. Jangan skip lagi ya!
        </div>
      )}

      {/* Kalender */}
      <div className="anim-fadeup delay-180" style={{
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 20, padding: 24, marginBottom: 20
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--c-violet)', marginBottom: 16 }}>
          Kalender 90 Hari Terakhir
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {kalender.map((hari, i) => (
            <div key={i} title={`${hari.label}${hari.hadir ? ' ✦' : ''}`} style={{
              width: 24, height: 24, borderRadius: 5,
              background: hari.hadir
                ? 'linear-gradient(135deg, #3d1f5c, #572039)'
                : 'rgba(42,30,53,0.5)',
              border: hari.hadir ? 'none' : '1px solid rgba(196,164,216,0.06)',
              transition: 'transform 0.15s ease',
              cursor: 'default'
            }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 14, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <div style={{ width: 12, height: 12, borderRadius: 3, background: 'linear-gradient(135deg, #3d1f5c, #572039)' }} />
            <span style={{ fontSize: 11, color: 'var(--c-text2)' }}>Check-in</span>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <div style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(42,30,53,0.5)', border: '1px solid rgba(196,164,216,0.06)' }} />
            <span style={{ fontSize: 11, color: 'var(--c-text2)' }}>Tidak check-in</span>
          </div>
        </div>
      </div>

      {/* Milestones */}
      <div className="anim-fadeup delay-240" style={{
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 20, padding: 24
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--c-violet)', marginBottom: 20 }}>
          Pencapaian
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
          {MILESTONES.map(m => {
            const unlocked = longestStreak >= m.hari
            return (
              <div key={m.hari} style={{
                borderRadius: 14, padding: '16px 10px', textAlign: 'center',
                background: unlocked ? `rgba(${m.warna.slice(1).match(/../g).map(h=>parseInt(h,16)).join(',')},0.08)` : 'rgba(42,30,53,0.3)',
                border: `1px solid ${unlocked ? m.warna + '40' : 'rgba(196,164,216,0.06)'}`,
                opacity: unlocked ? 1 : 0.5,
                transition: 'all 0.3s ease'
              }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>
                  {unlocked ? m.emoji : '○'}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: unlocked ? m.warna : 'var(--c-text2)', marginBottom: 2 }}>
                  {m.label}
                </div>
                <div style={{ fontSize: 10, color: 'var(--c-text2)', opacity: 0.6 }}>
                  {unlocked ? m.desc : `${m.hari} hari`}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}