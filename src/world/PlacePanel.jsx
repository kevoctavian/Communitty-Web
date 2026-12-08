// src/world/PlacePanel.jsx
// Kartu detail untuk komsel & Taman Doa (gaya LanternWick: kicker, judul serif, baris info, tombol).
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function PlacePanel({ location, onClose, onEnter, featureLabel, onNextHub }) {
  const [info, setInfo] = useState(null)
  const isGarden = location.type === 'garden'

  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        if (isGarden) {
          const { count } = await supabase.from('prayer_requests').select('id', { count: 'exact', head: true }).eq('status', 'active')
          if (!dead) setInfo({ doa: Number.isFinite(count) ? count : null })
        } else if (location.komselId || location.id?.startsWith('komsel-')) {
          const id = location.komselId || location.dbId
          if (!id) return
          const { data: k } = await supabase.from('komsel').select('nama, visi').eq('id', id).maybeSingle()
          const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('komsel_id', id)
          if (!dead) setInfo({ visi: k?.visi || '', anggota: Number.isFinite(count) ? count : null })
        }
      } catch { /* info opsional */ }
    })()
    return () => { dead = true }
  }, [location.id, location.komselId, location.dbId, isGarden])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const rows = isGarden
    ? [['Tempat', 'Taman Doa'], ['Lilin menyala', info?.doa != null ? `${info.doa} permintaan doa` : '—']]
    : [['Jenis', 'Kelompok sel'], ['Anggota', info?.anggota != null ? `${info.anggota} orang` : '—']]

  return (
    <section className="wd-hub" aria-labelledby="wd-place-title">
      <div className="wd-hub-top">
        <span className="wd-kicker"><b className="wd-num">{isGarden ? '✦' : (location.name || '?').trim().charAt(0).toUpperCase()}</b> {isGarden ? 'Taman Doa' : 'Komsel'}</span>
        <button type="button" className="wd-x" onClick={onClose} aria-label="Tutup">✕</button>
      </div>
      <h2 id="wd-place-title" className="wd-serif wd-hub-title">{location.name}</h2>
      <p className="wd-muted">{(!isGarden && info?.visi) || location.description || ''}</p>
      <dl className="wd-facts">
        {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
      <div className="wd-hub-actions">
        {featureLabel && <button type="button" className="wd-btn wd-btn--primary" onClick={onEnter}>{featureLabel} →</button>}
        {onNextHub && <button type="button" className="wd-btn" onClick={onNextHub}>Ke pusat desa →</button>}
      </div>
    </section>
  )
}
