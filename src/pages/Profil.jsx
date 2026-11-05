// src/pages/Profil.jsx
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase'

const MOODS = [
  { emoji: '😊', value: 'bersyukur' },
  { emoji: '🔥', value: 'semangat' },
  { emoji: '😔', value: 'sedih' },
  { emoji: '😟', value: 'cemas' },
  { emoji: '😩', value: 'lelah' },
  { emoji: '🙏', value: 'butuh_doa' },
]

export default function Profil({ session, namaUser, setNamaUser }) {
  const [nama, setNama] = useState(namaUser)
  const [bio, setBio] = useState('')
  const [fotoProfil, setFotoProfil] = useState(null)
  const [streak, setStreak] = useState(0)
  const [totalCheckin, setTotalCheckin] = useState(0)
  const [moodStats, setMoodStats] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploadingFoto, setUploadingFoto] = useState(false)
  const [pesan, setPesan] = useState('')
  const fileInputRef = useRef()

  useEffect(() => { loadStats() }, [])

  const loadStats = async () => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()

    if (profile) {
      setStreak(profile.streak_count || 0)
      setNama(profile.nama || '')
      setBio(profile.bio || '')
      setFotoProfil(profile.foto_profil || null)
    }

    const { data: checkins } = await supabase
      .from('checkins')
      .select('mood')
      .eq('user_id', session.user.id)

    if (checkins) {
      setTotalCheckin(checkins.length)
      const stats = {}
      checkins.forEach(c => { stats[c.mood] = (stats[c.mood] || 0) + 1 })
      setMoodStats(stats)
    }
  }

  const handleUploadFoto = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingFoto(true)

    const fileName = `${session.user.id}/avatar-${Date.now()}`
    const { error } = await supabase.storage
      .from('profile-photos')
      .upload(fileName, file, { upsert: true })

    if (error) { alert('Gagal upload: ' + error.message); setUploadingFoto(false); return }

    const { data: urlData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(fileName)

    await supabase.from('profiles')
      .update({ foto_profil: urlData.publicUrl })
      .eq('id', session.user.id)

    setFotoProfil(urlData.publicUrl)
    setUploadingFoto(false)
    setPesan('✅ Foto profil berhasil diupdate!')
    setTimeout(() => setPesan(''), 3000)
  }

  const handleSave = async () => {
    setSaving(true)
    await supabase.from('profiles')
      .update({ nama, bio })
      .eq('id', session.user.id)
    setNamaUser(nama)
    setPesan('✅ Profil berhasil disimpan!')
    setSaving(false)
    setTimeout(() => setPesan(''), 3000)
  }

  const moodTerbanyak = Object.entries(moodStats).sort((a, b) => b[1] - a[1])[0]

  const s = {
    container: { padding: '20px', maxWidth: '600px', margin: '0 auto' },
    title: { fontSize: '22px', fontWeight: 'bold', color: 'white', marginBottom: '20px', textAlign: 'center' },
    card: { background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', marginBottom: '16px', border: '1px solid rgba(255,255,255,0.1)' },
    avatarWrapper: { display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' },
    avatar: { width: '96px', height: '96px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px', overflow: 'hidden', cursor: 'pointer', border: '3px solid rgba(102,126,234,0.5)', marginBottom: '10px' },
    avatarHint: { fontSize: '12px', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' },
    label: { fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px' },
    input: { width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', padding: '12px', color: 'white', fontSize: '15px', boxSizing: 'border-box', marginBottom: '14px' },
    textarea: { width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', padding: '12px', color: 'white', fontSize: '14px', boxSizing: 'border-box', marginBottom: '14px', resize: 'vertical', minHeight: '100px', lineHeight: '1.6' },
    btn: { padding: '11px 24px', background: 'linear-gradient(135deg, #667eea, #764ba2)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer' },
    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' },
    statBox: { background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', textAlign: 'center' },
    statNum: { fontSize: '26px', fontWeight: 'bold', color: 'white', marginBottom: '4px' },
    statLabel: { fontSize: '11px', color: 'rgba(255,255,255,0.5)' },
    moodRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' },
    moodBar: (pct) => ({ height: '6px', background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '3px', width: `${pct}%`, minWidth: '4px' }),
    pesan: { textAlign: 'center', fontSize: '13px', color: '#68d391', marginTop: '10px' }
  }

  return (
    <div style={s.container}>
      <div style={s.title}>👤 Profil</div>

      <div style={s.card}>
        {/* Avatar */}
        <div style={s.avatarWrapper}>
          <div style={s.avatar} onClick={() => fileInputRef.current.click()}>
            {fotoProfil
              ? <img src={fotoProfil} alt="profil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : (nama?.[0] || '?')
            }
          </div>
          <div style={s.avatarHint} onClick={() => fileInputRef.current.click()}>
            {uploadingFoto ? 'Mengupload...' : '📷 Ganti foto profil'}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadFoto} />
        </div>

        <div style={s.label}>Nama</div>
        <input style={s.input} value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama kamu" />

        <div style={s.label}>Bio / Kelebihan Diri</div>
        <textarea
          style={s.textarea}
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="Ceritakan sedikit tentang dirimu, kelebihan, atau talentamu..."
        />

        <div style={s.label}>Email</div>
        <input style={{ ...s.input, opacity: 0.4 }} value={session.user.email} disabled />

        <button style={s.btn} onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
        {pesan && <div style={s.pesan}>{pesan}</div>}
      </div>

      {/* Statistik */}
      <div style={s.card}>
        <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'rgba(255,255,255,0.7)', marginBottom: '14px' }}>Statistik Rohani</div>
        <div style={s.statsGrid}>
          <div style={s.statBox}>
            <div style={s.statNum}>🔥{streak}</div>
            <div style={s.statLabel}>Streak</div>
          </div>
          <div style={s.statBox}>
            <div style={s.statNum}>{totalCheckin}</div>
            <div style={s.statLabel}>Total check-in</div>
          </div>
          <div style={s.statBox}>
            <div style={s.statNum}>
              {moodTerbanyak ? MOODS.find(m => m.value === moodTerbanyak[0])?.emoji : '—'}
            </div>
            <div style={s.statLabel}>Mood terbanyak</div>
          </div>
        </div>
      </div>

      {/* Mood Chart */}
      {totalCheckin > 0 && (
        <div style={s.card}>
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'rgba(255,255,255,0.7)', marginBottom: '14px' }}>Distribusi Mood</div>
          {MOODS.map(m => {
            const count = moodStats[m.value] || 0
            const pct = Math.round((count / totalCheckin) * 100)
            if (count === 0) return null
            return (
              <div key={m.value} style={s.moodRow}>
                <div style={{ fontSize: '20px', width: '32px' }}>{m.emoji}</div>
                <div style={{ flex: 1, margin: '0 12px' }}>
                  <div style={s.moodBar(pct)} />
                </div>
                <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', minWidth: '60px', textAlign: 'right' }}>
                  {count}x ({pct}%)
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}