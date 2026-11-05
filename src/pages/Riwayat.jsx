// src/pages/Riwayat.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../supabase'

const MOODS = [
  { emoji: '✦', label: 'Bersyukur', value: 'bersyukur', color: '#a8d4a0' },
  { emoji: '◆', label: 'Semangat',  value: 'semangat',  color: '#d4a8a0' },
  { emoji: '◇', label: 'Sedih',     value: 'sedih',     color: '#a0b4d4' },
  { emoji: '○', label: 'Cemas',     value: 'cemas',     color: '#d4cca0' },
  { emoji: '◑', label: 'Lelah',     value: 'lelah',     color: '#c4a0d4' },
  { emoji: '✧', label: 'Butuh Doa', value: 'butuh_doa', color: '#d4a0c4' },
]

export default function Riwayat({ session }) {
  const [riwayat, setRiwayat] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadRiwayat() }, [])

  const loadRiwayat = async () => {
    const { data } = await supabase
      .from('checkins').select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false }).limit(30)
    if (data) setRiwayat(data)
    setLoading(false)
  }

  const getMood = (value) => MOODS.find(m => m.value === value)

  const formatTanggal = (timestamp) => {
    const utc = timestamp.endsWith('Z') ? timestamp : timestamp + 'Z'
    return new Date(utc).toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long', day: 'numeric', month: 'long'
    })
  }

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 60, color: 'var(--c-text2)' }}>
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
          Perjalanan <em style={{ fontStyle: 'italic', color: '#c9a8d6' }}>Rohani</em>
        </h2>
        <p style={{ fontSize: 14, color: 'var(--c-text2)', lineHeight: 1.7 }}>
          {riwayat.length} check-in tercatat. Setiap hari adalah langkah iman.
        </p>
      </div>

      {riwayat.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--c-text2)' }}>
          <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.4 }}>◎</div>
          <div style={{ fontSize: 15 }}>Belum ada riwayat check-in</div>
        </div>
      ) : (
        <div className="stagger-children" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {riwayat.map(item => {
            const mood = getMood(item.mood)
            const isOpen = selected === item.id
            return (
              <div key={item.id}>
                <div
                  className="hover-glow"
                  onClick={() => setSelected(isOpen ? null : item.id)}
                  style={{
                    background: isOpen ? 'rgba(42,30,53,0.8)' : 'var(--c-surface)',
                    border: `1px solid ${isOpen ? 'rgba(196,164,216,0.2)' : 'var(--c-border)'}`,
                    borderRadius: isOpen ? '16px 16px 0 0' : 16,
                    padding: '16px 20px', cursor: 'pointer',
                    transition: 'all 0.25s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 18, color: mood?.color }}>{mood?.emoji}</span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text)', marginBottom: 2 }}>
                          {mood?.label}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--c-text2)', opacity: 0.6 }}>
                          {formatTanggal(item.created_at)}
                        </div>
                      </div>
                    </div>
                    <span style={{
                      fontSize: 12, color: 'var(--c-text2)', opacity: 0.5,
                      transition: 'transform 0.25s ease',
                      transform: isOpen ? 'rotate(180deg)' : 'none'
                    }}>▾</span>
                  </div>
                  {!isOpen && item.ayat && (
                    <p style={{
                      fontSize: 12, color: 'var(--c-text2)', opacity: 0.6,
                      marginTop: 8, fontStyle: 'italic',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                    }}>
                      "{item.ayat}"
                    </p>
                  )}
                </div>

                {isOpen && (
                  <div style={{
                    background: 'rgba(23,16,32,0.8)',
                    border: '1px solid rgba(196,164,216,0.1)',
                    borderTop: 'none',
                    borderRadius: '0 0 16px 16px',
                    padding: '20px',
                    animation: 'fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1) forwards'
                  }}>
                    {/* Ayat */}
                    <div style={{
                      background: 'linear-gradient(145deg, rgba(42,30,53,0.6), rgba(23,16,32,0.8))',
                      border: '1px solid rgba(196,164,216,0.12)',
                      borderRadius: 12, padding: 16, marginBottom: 14
                    }}>
                      <p style={{ fontFamily: 'var(--f-editorial)', fontStyle: 'italic', fontSize: 14, lineHeight: 1.7, color: 'var(--c-text)', marginBottom: 8 }}>
                        "{item.ayat}"
                      </p>
                      <div style={{ fontSize: 11, color: 'var(--c-text2)', textAlign: 'right', fontWeight: 600 }}>
                        — {item.referensi || 'Alkitab'}
                      </div>
                    </div>

                    {item.renungan && (
                      <>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--c-violet)', marginBottom: 6 }}>Renungan</div>
                        <p style={{ fontSize: 13, lineHeight: 1.7, color: 'rgba(244,238,247,0.75)', marginBottom: 14 }}>{item.renungan}</p>
                      </>
                    )}

                    {item.pertanyaan && (
                      <div style={{ padding: '12px 14px', background: 'rgba(101,80,128,0.12)', border: '1px solid rgba(101,80,128,0.2)', borderRadius: 10, fontSize: 13, fontStyle: 'italic', color: 'rgba(244,238,247,0.7)', lineHeight: 1.6, marginBottom: 14 }}>
                        💭 {item.pertanyaan}
                      </div>
                    )}

                    {item.catatan && (
                      <>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--c-violet)', marginBottom: 6 }}>Catatanku</div>
                        <p style={{ fontSize: 13, lineHeight: 1.7, color: 'rgba(244,238,247,0.65)' }}>{item.catatan}</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}