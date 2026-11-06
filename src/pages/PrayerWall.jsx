// src/pages/PrayerWall.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Avatar, Button, Card, EmptyState, Field, Textarea } from '../components/ui'

export default function PrayerWall({ session, namaUser }) {
  const [doaList, setDoaList] = useState([])
  const [isiDoa, setIsiDoa] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sudahDoa, setSudahDoa] = useState({})
  const [focused, setFocused] = useState(false)

  useEffect(() => { loadDoa() }, [])

  const loadDoa = async () => {
    const { data } = await supabase
      .from('prayer_requests').select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
    if (data) {
      setDoaList(data)
      const { data: supports } = await supabase
        .from('prayer_supports').select('prayer_id')
        .eq('user_id', session.user.id)
      const map = {}
      supports?.forEach(s => { map[s.prayer_id] = true })
      setSudahDoa(map)
    }
  }

  const handlePostDoa = async () => {
    if (!isiDoa.trim()) return
    setLoading(true)
    await supabase.from('prayer_requests').insert({
      user_id: session.user.id,
      nama_user: isAnonymous ? 'Anonim' : namaUser,
      isi_doa: isiDoa,
      is_anonymous: isAnonymous
    })
    setIsiDoa('')
    setLoading(false)
    loadDoa()
  }

  const handleDoakan = async (doaId, sudah) => {
    if (sudah) {
      await supabase.from('prayer_supports').delete()
        .eq('prayer_id', doaId).eq('user_id', session.user.id)
      await supabase.from('prayer_requests')
        .update({ pray_count: doaList.find(d => d.id === doaId).pray_count - 1 })
        .eq('id', doaId)
    } else {
      await supabase.from('prayer_supports').insert({ prayer_id: doaId, user_id: session.user.id })
      await supabase.from('prayer_requests')
        .update({ pray_count: doaList.find(d => d.id === doaId).pray_count + 1 })
        .eq('id', doaId)
    }
    loadDoa()
  }

  const formatWaktu = (timestamp) => {
    const utc = timestamp.endsWith('Z') ? timestamp : timestamp + 'Z'
    const date = new Date(utc)
    const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000)
    const hari = wib.getUTCDate()
    const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][wib.getUTCMonth()]
    const jam = String(wib.getUTCHours()).padStart(2,'0')
    const menit = String(wib.getUTCMinutes()).padStart(2,'0')
    return `${hari} ${bulan}, ${jam}.${menit}`
  }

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
          Tembok <em style={{ fontStyle: 'italic', color: '#c9a8d6' }}>Doa</em>
        </h2>
        <p style={{ fontSize: 14, color: 'var(--c-text2)', lineHeight: 1.7 }}>
          Bagikan pokok doamu. Komunitas akan mendoakanmu.
        </p>
      </div>

      {/* Post box */}
      <Card as="section" className="anim-fadeup delay-60" style={{
        background: 'var(--c-surface)',
        border: `1px solid ${focused ? 'rgba(196,164,216,0.3)' : 'var(--c-border)'}`,
        borderRadius: 20, padding: 24, marginBottom: 28,
        transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
        boxShadow: focused ? '0 0 0 3px rgba(196,164,216,0.08)' : 'none'
      }}>
        <Field label="Pokok doa" id="prayer-request-field" hint="Hanya bagikan hal yang nyaman kamu ceritakan kepada komunitas.">
        <Textarea
          id="prayer-request-field"
          style={{
            width: '100%', background: 'transparent',
            border: 'none', outline: 'none',
            color: 'var(--c-text)', fontFamily: 'var(--f-body)',
            fontSize: 14, lineHeight: 1.7,
            resize: 'vertical', minHeight: 80,
            boxSizing: 'border-box', marginBottom: 16
          }}
          placeholder="Apa yang sedang ada di hatimu? Komunitas siap mendoakanmu... 🙏"
          value={isiDoa}
          onChange={e => setIsiDoa(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        </Field>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <label style={{
            display: 'flex', alignItems: 'center', gap: 8,
            color: 'var(--c-text2)', fontSize: 13, cursor: 'pointer',
            userSelect: 'none'
          }}>
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={e => setIsAnonymous(e.target.checked)}
              style={{ accentColor: '#C7A2D5', width: 20, height: 20 }}
            />
            {/* visual state is carried by the native, keyboard-operable checkbox */}
            {/*
              style={{
                width: 18, height: 18, borderRadius: 5,
                border: `1.5px solid ${isAnonymous ? 'rgba(196,164,216,0.6)' : 'rgba(196,164,216,0.25)'}`,
                background: isAnonymous ? 'rgba(101,80,128,0.4)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s ease', cursor: 'pointer', flexShrink: 0
              }}
            >
              {isAnonymous && <span style={{ fontSize: 10, color: '#c9a8d6' }}>✓</span>}
            </div> */}
            Kirim sebagai anonim
          </label>
          <Button
            variant="primary"
            onClick={handlePostDoa}
            disabled={loading || !isiDoa.trim()}
            loading={loading}
            className="hover-lift"
            style={{
              padding: '10px 20px',
              background: isiDoa.trim()
                ? 'linear-gradient(135deg, #3d1f5c, #572039)'
                : 'rgba(42,30,53,0.5)',
              border: '1px solid rgba(196,164,216,0.15)',
              borderRadius: 12, color: 'var(--c-text)',
              fontFamily: 'var(--f-body)', fontSize: 13,
              fontWeight: 700, cursor: loading || !isiDoa.trim() ? 'not-allowed' : 'pointer',
              transition: 'all 0.25s ease', opacity: !isiDoa.trim() ? 0.5 : 1
            }}
          >
            {loading ? '...' : 'Bagikan ✦'}
          </Button>
        </div>
      </Card>

      {/* Prayer list */}
      {doaList.length === 0 ? (
        <EmptyState title="Belum ada pokok doa" description="Jadilah yang pertama berbagi." icon="✦" />
        /*
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--c-text2)' }}>
          <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.4 }}>✧</div>
          <div style={{ fontSize: 15, marginBottom: 6 }}>Belum ada pokok doa</div>
          <div style={{ fontSize: 13, opacity: 0.6 }}>Jadilah yang pertama berbagi</div>
        </div> */
      ) : (
        <div className="stagger-children" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {doaList.map(doa => (
            <Card as="article" key={doa.id} className="hover-glow" style={{
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 16, padding: '18px 20px',
              transition: 'all 0.25s ease'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={doa.is_anonymous ? 'Anonim' : (doa.nama_user || 'Anggota')} alt={doa.is_anonymous ? 'Anggota anonim' : `Avatar ${doa.nama_user || 'anggota'}`} size="sm" />
                  {/*
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3d1f5c, #572039)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0
                  }}>
                    {doa.is_anonymous ? '?' : (doa.nama_user?.[0] || '?')}
                  </div> */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text)' }}>
                      {doa.is_anonymous ? 'Anonim' : doa.nama_user}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--c-text2)', opacity: 0.6 }}>
                      {formatWaktu(doa.created_at)}
                    </div>
                  </div>
                </div>
              </div>

              <p style={{
                fontSize: 14, lineHeight: 1.7,
                color: 'rgba(244,238,247,0.85)',
                marginBottom: 14
              }}>
                {doa.isi_doa}
              </p>

              <Button
                variant="secondary"
                onClick={() => handleDoakan(doa.id, sudahDoa[doa.id])}
                aria-pressed={Boolean(sudahDoa[doa.id])}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 14px',
                  background: sudahDoa[doa.id]
                    ? 'rgba(87,32,57,0.25)'
                    : 'rgba(42,30,53,0.5)',
                  border: `1px solid ${sudahDoa[doa.id]
                    ? 'rgba(196,164,216,0.35)'
                    : 'rgba(196,164,216,0.1)'}`,
                  borderRadius: 99, cursor: 'pointer',
                  fontSize: 12, fontWeight: 600,
                  color: sudahDoa[doa.id] ? '#c9a8d6' : 'var(--c-text2)',
                  transition: 'all 0.2s ease',
                  fontFamily: 'var(--f-body)'
                }}
              >
                <span>{sudahDoa[doa.id] ? '✦' : '○'}</span>
                <span>{sudahDoa[doa.id] ? 'Sudah mendoakan' : 'Doakan'}</span>
                <span style={{
                  padding: '1px 7px',
                  background: 'rgba(196,164,216,0.1)',
                  borderRadius: 99, fontSize: 11
                }}>
                  {doa.pray_count}
                </span>
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
