// src/world/LocationPanel.jsx
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function LocationPanel({ location, onClose, session, onEnterFeature, featureLabel }) {
  const [komselData, setKomselData] = useState(null)
  const [anggota, setAnggota]       = useState([])
  const [photos, setPhotos]         = useState([])
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (!location) return
    if (location.type === 'komsel') loadKomselData()
  }, [location])

  const loadKomselData = async () => {
    setLoading(true)
    try {
      // Pakai id dari database bila ada (peta dibaca dari tabel komsel);
      // jika tidak (data bawaan/offline), cari berdasarkan nama seperti sebelumnya
      const q = supabase.from('komsel').select('*')
      const { data: komsel } = await (location.komselId
        ? q.eq('id', location.komselId)
        : q.ilike('nama', `%${location.name}%`)
      ).maybeSingle()

      if (komsel) {
        setKomselData(komsel)
        const { data: members } = await supabase
          .from('profiles').select('nama, foto_profil, bio, role')
          .eq('komsel_id', komsel.id)
        setAnggota(members || [])

        const { data: pics } = await supabase
          .from('komsel_photos').select('*')
          .eq('komsel_id', komsel.id)
          .order('created_at', { ascending: false }).limit(6)
        setPhotos(pics || [])
      }
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  if (!location) return null

  const typeColors = {
    church: { accent: '#C7A2D5', bg: 'rgba(61,31,92,0.3)' },
    komsel: { accent: '#9b8fd4', bg: 'rgba(42,21,69,0.3)' },
    garden: { accent: '#B6D8B1', bg: 'rgba(31,61,44,0.3)' },
  }
  const colors = typeColors[location.type] || typeColors.komsel

  return (
    <>
      <style>{`
        @keyframes panelIn {
          from { opacity:0; transform:translateX(32px); }
          to   { opacity:1; transform:translateX(0); }
        }
        .loc-panel { animation: panelIn 0.35s cubic-bezier(0.16,1,0.3,1) forwards; }
        .photo-item { transition: transform 0.2s ease; cursor: pointer; }
        .photo-item:hover { transform: scale(1.04); }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position:'absolute', inset:0, zIndex:20, background:'rgba(0,0,0,0.3)', backdropFilter:'blur(2px)' }}
      />

      {/* Panel */}
      <div className="loc-panel" style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width: 'min(420px, 90vw)',
        background: 'rgba(16,10,24,0.97)',
        backdropFilter: 'blur(20px)',
        borderLeft: `1px solid ${colors.accent}30`,
        zIndex: 30, overflowY: 'auto',
        fontFamily: 'DM Sans, sans-serif'
      }}>
        {/* Header */}
        <div style={{
          background: colors.bg, borderBottom: `1px solid ${colors.accent}20`,
          padding: '28px 24px 24px', position: 'relative'
        }}>
          <button onClick={onClose} style={{
            position: 'absolute', top: 16, right: 16,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '6px 10px',
            color: '#AAA0B5', cursor: 'pointer',
            fontFamily: 'DM Sans, sans-serif', fontSize: 12
          }}>✕ Tutup</button>

          <div style={{ fontSize: 28, marginBottom: 10 }}>
            {location.type === 'church' ? '⛪'
           : location.type === 'garden' ? '🌿'
           : '🏠'}
          </div>
          <div style={{
            fontSize: 9, fontWeight: 700, letterSpacing: '0.14em',
            textTransform: 'uppercase', color: colors.accent, marginBottom: 8
          }}>
            {location.subtitle}
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 700, color: '#F4EEF7', marginBottom: 8, lineHeight: 1.2 }}>
            {location.name}
          </h2>
          <p style={{ fontSize: 13, color: '#AAA0B5', lineHeight: 1.7 }}>
            {location.description}
          </p>
          {featureLabel && onEnterFeature && (
            <button type="button" onClick={onEnterFeature} style={{
              display:'inline-flex', alignItems:'center', gap:8, marginTop:18,
              padding:'10px 15px', border:'1px solid rgba(242,181,157,0.28)',
              borderRadius:10, background:'linear-gradient(120deg,#6E548F,#572039)',
              color:'#F4EEF7', fontFamily:'DM Sans,sans-serif', fontSize:13,
              fontWeight:700, cursor:'pointer'
            }}>
              {featureLabel} <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        <div style={{ padding: 24 }}>
          {/* Church content */}
          {location.type === 'church' && (
            <>
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: colors.accent, marginBottom: 12 }}>
                  Tentang AbbaYouth Palem
                </div>
                <p style={{ fontSize: 14, color: 'rgba(244,238,247,0.8)', lineHeight: 1.75 }}>
                  AbbaYouth Palem adalah komunitas pemuda yang bertumbuh dalam kasih Tuhan. Kami percaya bahwa setiap orang muda memiliki potensi untuk menjadi terang bagi dunia.
                </p>
              </div>
              <div style={{
                background: 'rgba(87,32,57,0.15)',
                border: '1px solid rgba(87,32,57,0.3)',
                borderRadius: 14, padding: 18, marginBottom: 20
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: colors.accent, marginBottom: 8 }}>Direktori Komsel</div>
                {LOCATIONS_DISPLAY.filter(l => l.type === 'komsel').map(k => (
                  <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ fontSize: 16 }}>🏠</span>
                    <span style={{ fontSize: 13, color: '#F4EEF7' }}>{k.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Garden content */}
          {location.type === 'garden' && (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🌿</div>
              <div style={{ fontFamily: 'Playfair Display, serif', fontStyle: 'italic', fontSize: 18, color: '#F4EEF7', lineHeight: 1.7, marginBottom: 16 }}>
                "Marilah kepada-Ku, semua yang letih lesu dan berbeban berat, Aku akan memberi kelegaan kepadamu."
              </div>
              <div style={{ fontSize: 12, color: colors.accent }}>— Matius 11:28</div>
              <p style={{ fontSize: 13, color: '#AAA0B5', marginTop: 20, lineHeight: 1.7 }}>
                Temukan ketenangan di Prayer Garden. Sebuah tempat untuk berhenti sejenak dan mendengar suara Tuhan.
              </p>
            </div>
          )}

          {/* Komsel content */}
          {location.type === 'komsel' && (
            <>
              {loading ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#AAA0B5' }}>
                  <div style={{ fontSize: 24, marginBottom: 12, opacity: 0.5 }}>◎</div>
                  Memuat data komsel...
                </div>
              ) : (
                <>
                  {/* Visi Misi */}
                  {komselData && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: colors.accent, marginBottom: 10 }}>Visi</div>
                      <p style={{ fontSize: 13, color: 'rgba(244,238,247,0.8)', lineHeight: 1.7, marginBottom: 16 }}>
                        {komselData.visi || 'Menjadi komunitas yang bertumbuh dalam kasih Tuhan'}
                      </p>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: colors.accent, marginBottom: 10 }}>Misi</div>
                      <p style={{ fontSize: 13, color: 'rgba(244,238,247,0.8)', lineHeight: 1.7 }}>
                        {komselData.misi || 'Beribadah bersama, saling mendukung, dan melayani sesama'}
                      </p>
                    </div>
                  )}

                  {/* Anggota */}
                  {anggota.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: colors.accent, marginBottom: 12 }}>
                        Anggota ({anggota.length})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {anggota.map((a, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(42,30,53,0.5)', borderRadius: 99, padding: '5px 12px 5px 5px', border: '1px solid rgba(199,162,213,0.1)' }}>
                            <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#3d1f5c,#572039)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'white', overflow: 'hidden', flexShrink: 0 }}>
                              {a.foto_profil ? <img src={a.foto_profil} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (a.nama?.[0] || '?')}
                            </div>
                            <span style={{ fontSize: 12, color: '#F4EEF7' }}>{a.nama}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Foto galeri */}
                  {photos.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: colors.accent, marginBottom: 12 }}>
                        Galeri ({photos.length})
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
                        {photos.map(p => (
                          <div key={p.id} className="photo-item" style={{ aspectRatio: '1', borderRadius: 8, overflow: 'hidden', background: 'rgba(42,30,53,0.5)' }}>
                            <img src={p.url} alt={p.caption} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state */}
                  {!komselData && !loading && (
                    <div style={{ textAlign: 'center', padding: '30px 0', color: '#AAA0B5' }}>
                      <div style={{ fontSize: 32, marginBottom: 10, opacity: 0.4 }}>🏠</div>
                      <p style={{ fontSize: 13 }}>Data komsel belum tersedia</p>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Login prompt for members-only */}
          {!session && location.type === 'komsel' && (
            <div style={{
              background: 'rgba(87,32,57,0.15)',
              border: '1px solid rgba(87,32,57,0.3)',
              borderRadius: 12, padding: 16, marginTop: 16
            }}>
              <div style={{ fontSize: 13, color: '#AAA0B5', marginBottom: 10 }}>
                Login untuk melihat informasi anggota dan konten eksklusif komsel ini.
              </div>
              <button style={{
                padding: '9px 18px',
                background: 'linear-gradient(135deg,#3d1f5c,#572039)',
                border: 'none', borderRadius: 8,
                color: '#F4EEF7', fontFamily: 'DM Sans, sans-serif',
                fontSize: 13, fontWeight: 700, cursor: 'pointer'
              }}>
                Masuk / Daftar
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

// LOCATIONS sudah ada di file yang sama via WorldMap, 
// tapi untuk panel kita definisikan ulang:
const LOCATIONS_DISPLAY = [
  { id: 'komsel-nachum',  name: 'Komsel Nachum',  type: 'komsel' },
  { id: 'komsel-alpha',   name: 'Komsel Alpha',   type: 'komsel' },
  { id: 'komsel-beta',    name: 'Komsel Beta',    type: 'komsel' },
  { id: 'komsel-gamma',   name: 'Komsel Gamma',   type: 'komsel' },
  { id: 'komsel-serenus', name: 'Komsel Serenus', type: 'komsel' },
  { id: 'komsel-karys',   name: 'Komsel Karys',   type: 'komsel' },
]
