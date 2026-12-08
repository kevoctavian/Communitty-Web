// src/world/HubPanel.jsx
// Kartu bergaya landing page untuk bangunan hub (menggantikan navbar).
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { HUBS } from './hubs'

export default function HubPanel({ location, session, stats, quests, onOpenRoom, onNext, onClose }) {
  const hub = HUBS[location.id]
  const [prayerCount, setPrayerCount] = useState(null)
  const [komselNama, setKomselNama] = useState(null)
  const uid = session?.user?.id

  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        if (location.id === 'abbayouth-palem') {
          const { count, error } = await supabase.from('prayer_requests')
            .select('id', { count: 'exact', head: true }).eq('status', 'active')
          if (!dead && !error && Number.isFinite(count)) setPrayerCount(count)
        } else if (uid) {
          const { data: p } = await supabase.from('profiles').select('komsel_id').eq('id', uid).maybeSingle()
          if (p?.komsel_id) {
            const { data: k } = await supabase.from('komsel').select('nama').eq('id', p.komsel_id).maybeSingle()
            if (!dead && k?.nama) setKomselNama(k.nama)
          }
        }
      } catch { /* statistik opsional */ }
    })()
    return () => { dead = true }
  }, [location.id, uid])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!hub) return null

  const statOf = id => {
    if (id === 'dashboard') return stats?.sudahCheckin ? '✓ Sudah check-in hari ini' : 'Belum check-in hari ini'
    if (id === 'prayer') return prayerCount != null ? `${prayerCount} permintaan doa aktif` : ''
    if (id === 'streak') return stats?.streak > 0 ? `🔥 ${stats.streak} hari beruntun` : 'Mulai streak-mu hari ini'
    if (id === 'komsel') return komselNama || ''
    if (id === 'profil') return stats?.namaUser || ''
    return ''
  }
  const questFor = id => quests?.quests.find(q => q.target === id && q.kind !== 'manual' && !quests.done.has(q.id))

  return (
    <section className="wd-hub" aria-labelledby="wd-hub-title">
      <div className="wd-hub-top">
        <span className="wd-kicker"><b className="wd-num">{hub.number}</b> {hub.kicker}</span>
        <button type="button" className="wd-x" onClick={onClose} aria-label="Tutup">✕</button>
      </div>

      <h2 id="wd-hub-title" className="wd-serif wd-hub-title">{location.name}</h2>
      <p className="wd-hub-tag">{hub.tagline}</p>
      <p className="wd-muted">{hub.description}</p>

      <ul className="wd-rooms">
        {hub.rooms.map(r => {
          const st = statOf(r.id), qq = questFor(r.id)
          return (
            <li key={r.id}>
              <button type="button" className="wd-room" onClick={() => onOpenRoom(r.id)}>
                <span className="wd-room-ico" aria-hidden="true">{r.icon}</span>
                <span className="wd-room-body">
                  <span className="wd-room-title">{r.title}{qq && <i className="wd-badge">Quest</i>}</span>
                  <span className="wd-room-desc">{r.desc}</span>
                  {st && <span className="wd-room-stat">{st}</span>}
                </span>
                <span className="wd-room-go" aria-hidden="true">→</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="wd-hub-actions">
        <button type="button" className="wd-btn wd-btn--primary" onClick={() => onOpenRoom(hub.rooms[0].id)}>
          {hub.rooms[0].cta} →
        </button>
        <button type="button" className="wd-btn" onClick={onNext}>Bangunan berikutnya →</button>
      </div>
    </section>
  )
}
