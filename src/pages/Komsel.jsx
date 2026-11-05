// src/pages/Komsel.jsx
import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase'

export default function Komsel({ session }) {
  const [komselData, setKomselData] = useState(null)
  const [anggota, setAnggota] = useState([])
  const [photos, setPhotos] = useState([])
  const [activeTab, setActiveTab] = useState('beranda')
  const [loading, setLoading] = useState(true)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [caption, setCaption] = useState('')
  const [selectedAnggota, setSelectedAnggota] = useState(null)
  const fileInputRef = useRef()

  useEffect(() => {
    loadKomsel()
  }, [])

  const loadKomsel = async () => {
    // Ambil komsel_id user
    const { data: profile } = await supabase
      .from('profiles')
      .select('komsel_id')
      .eq('id', session.user.id)
      .maybeSingle()

    if (!profile?.komsel_id) { setLoading(false); return }

    // Ambil data komsel
    const { data: komsel } = await supabase
      .from('komsel')
      .select('*')
      .eq('id', profile.komsel_id)
      .single()

    setKomselData(komsel)

    // Ambil anggota komsel
    const { data: members } = await supabase
      .from('profiles')
      .select('*')
      .eq('komsel_id', profile.komsel_id)

    setAnggota(members || [])

    // Ambil foto komsel
    const { data: fotoList } = await supabase
      .from('komsel_photos')
      .select('*')
      .eq('komsel_id', profile.komsel_id)
      .order('created_at', { ascending: false })

    setPhotos(fotoList || [])
    setLoading(false)
  }

  const handleUploadFoto = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingPhoto(true)

    const fileName = `${komselData.id}/${Date.now()}-${file.name}`
    const { data: uploadData, error } = await supabase.storage
      .from('komsel-photos')
      .upload(fileName, file)

    if (error) { alert('Gagal upload: ' + error.message); setUploadingPhoto(false); return }

    const { data: urlData } = supabase.storage
      .from('komsel-photos')
      .getPublicUrl(fileName)

    await supabase.from('komsel_photos').insert({
      komsel_id: komselData.id,
      url: urlData.publicUrl,
      caption,
      uploaded_by: session.user.id
    })

    setCaption('')
    setUploadingPhoto(false)
    loadKomsel()
  }

  const s = {
    container: { padding: '20px', maxWidth: '700px', margin: '0 auto' },
    header: { borderRadius: '20px', overflow: 'hidden', marginBottom: '20px', position: 'relative' },
    headerBg: { height: '160px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' },
    komselNama: { fontSize: '28px', fontWeight: 'bold', color: 'white', textAlign: 'center' },
    komselSub: { fontSize: '14px', color: 'rgba(255,255,255,0.7)', marginTop: '4px' },
    tabs: { display: 'flex', gap: '8px', marginBottom: '20px', overflowX: 'auto' },
    tab: (active) => ({
      padding: '8px 18px', borderRadius: '20px', border: 'none', cursor: 'pointer',
      fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap',
      background: active ? 'rgba(102,126,234,0.4)' : 'rgba(255,255,255,0.08)',
      color: active ? 'white' : 'rgba(255,255,255,0.5)'
    }),
    card: { background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', marginBottom: '16px', border: '1px solid rgba(255,255,255,0.1)' },
    sectionTitle: { fontSize: '16px', fontWeight: 'bold', color: 'white', marginBottom: '12px' },
    visiMisiText: { fontSize: '14px', color: 'rgba(255,255,255,0.8)', lineHeight: '1.7' },
    photoGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' },
    photoItem: { aspectRatio: '1', borderRadius: '10px', overflow: 'hidden', cursor: 'pointer', position: 'relative' },
    photoImg: { width: '100%', height: '100%', objectFit: 'cover' },
    uploadBox: { border: '2px dashed rgba(255,255,255,0.2)', borderRadius: '12px', padding: '24px', textAlign: 'center', marginBottom: '16px', cursor: 'pointer' },
    uploadText: { color: 'rgba(255,255,255,0.5)', fontSize: '14px' },
    captionInput: { width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px', color: 'white', fontSize: '14px', boxSizing: 'border-box', marginBottom: '10px' },
    uploadBtn: { width: '100%', padding: '12px', background: 'linear-gradient(135deg, #667eea, #764ba2)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 'bold', cursor: 'pointer' },
    anggotaGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' },
    anggotaCard: { background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.08)', transition: 'all 0.2s' },
    avatar: (foto) => ({
      width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 10px',
      background: foto ? 'transparent' : 'linear-gradient(135deg, #667eea, #764ba2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '24px', overflow: 'hidden'
    }),
    anggotaNama: { fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '4px' },
    anggotaRole: { fontSize: '12px', color: 'rgba(255,255,255,0.4)' },
    modal: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
    modalCard: { background: '#1a1a2e', borderRadius: '20px', padding: '30px', maxWidth: '400px', width: '100%', border: '1px solid rgba(255,255,255,0.1)' },
    modalAvatar: { width: '80px', height: '80px', borderRadius: '50%', margin: '0 auto 16px', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', overflow: 'hidden' },
    modalNama: { fontSize: '20px', fontWeight: 'bold', color: 'white', textAlign: 'center', marginBottom: '4px' },
    modalRole: { fontSize: '13px', color: 'rgba(255,255,255,0.4)', textAlign: 'center', marginBottom: '16px' },
    modalBio: { fontSize: '14px', color: 'rgba(255,255,255,0.7)', lineHeight: '1.6', textAlign: 'center' },
    closeBtn: { width: '100%', marginTop: '16px', padding: '10px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer' },
    emptyText: { textAlign: 'center', color: 'rgba(255,255,255,0.3)', padding: '30px', fontSize: '14px' }
  }

  if (loading) return <div style={{ textAlign: 'center', color: 'white', padding: '40px' }}>Loading...</div>

  if (!komselData) return (
    <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', padding: '60px 20px' }}>
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏠</div>
      <div style={{ fontSize: '18px', marginBottom: '8px', color: 'white' }}>Kamu belum terdaftar di komsel manapun</div>
      <div style={{ fontSize: '14px' }}>Hubungi admin untuk bergabung ke komsel</div>
    </div>
  )

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerBg}>
          <div style={s.komselNama}>{komselData.nama}</div>
          <div style={s.komselSub}>{anggota.length} anggota</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[
          { id: 'beranda', label: '🏠 Beranda' },
          { id: 'foto', label: '📸 Foto' },
          { id: 'anggota', label: '👥 Anggota' },
          { id: 'visimisi', label: '✨ Visi Misi' },
        ].map(tab => (
          <button key={tab.id} style={s.tab(activeTab === tab.id)} onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Beranda */}
      {activeTab === 'beranda' && (
        <>
          <div style={s.card}>
            <div style={s.sectionTitle}>✨ Visi</div>
            <div style={s.visiMisiText}>{komselData.visi || 'Belum diisi'}</div>
          </div>
          <div style={s.card}>
            <div style={s.sectionTitle}>🎯 Misi</div>
            <div style={s.visiMisiText}>{komselData.misi || 'Belum diisi'}</div>
          </div>
          <div style={s.card}>
            <div style={s.sectionTitle}>👥 Anggota ({anggota.length})</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {anggota.map(a => (
                <div key={a.id} style={{ background: 'rgba(102,126,234,0.2)', borderRadius: '20px', padding: '6px 14px', fontSize: '13px', color: '#a0b4f8' }}>
                  {a.nama || 'Anggota'}
                </div>
              ))}
            </div>
          </div>
          {photos.length > 0 && (
            <div style={s.card}>
              <div style={s.sectionTitle}>📸 Foto Terbaru</div>
              <div style={s.photoGrid}>
                {photos.slice(0, 6).map(photo => (
                  <div key={photo.id} style={s.photoItem}>
                    <img src={photo.url} alt={photo.caption} style={s.photoImg} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Foto */}
      {activeTab === 'foto' && (
        <>
          <div style={s.card}>
            <div style={s.sectionTitle}>📤 Upload Foto</div>
            <input
              style={s.captionInput}
              placeholder="Caption foto (opsional)"
              value={caption}
              onChange={e => setCaption(e.target.value)}
            />
            <div style={s.uploadBox} onClick={() => fileInputRef.current.click()}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>📷</div>
              <div style={s.uploadText}>
                {uploadingPhoto ? 'Mengupload...' : 'Klik untuk pilih foto'}
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleUploadFoto}
            />
          </div>

          {photos.length === 0 ? (
            <div style={s.emptyText}>
              <div style={{ fontSize: '40px', marginBottom: '10px' }}>📭</div>
              Belum ada foto. Upload foto keseruan komsel!
            </div>
          ) : (
            <div style={s.card}>
              <div style={s.sectionTitle}>📸 Galeri Foto ({photos.length})</div>
              <div style={s.photoGrid}>
                {photos.map(photo => (
                  <div key={photo.id} style={s.photoItem}>
                    <img src={photo.url} alt={photo.caption} style={s.photoImg} />
                    {photo.caption && (
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', padding: '4px 6px', fontSize: '10px', color: 'white' }}>
                        {photo.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Anggota */}
      {activeTab === 'anggota' && (
        <div style={s.anggotaGrid}>
          {anggota.map(a => (
            <div key={a.id} style={s.anggotaCard} onClick={() => setSelectedAnggota(a)}>
              <div style={s.avatar(a.foto_profil)}>
                {a.foto_profil
                  ? <img src={a.foto_profil} alt={a.nama} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : (a.nama?.[0] || '?')
                }
              </div>
              <div style={s.anggotaNama}>{a.nama || 'Anggota'}</div>
              <div style={s.anggotaRole}>{a.role || 'Anggota'}</div>
            </div>
          ))}
        </div>
      )}

      {/* Visi Misi */}
      {activeTab === 'visimisi' && (
        <>
          <div style={s.card}>
            <div style={s.sectionTitle}>✨ Visi Komsel</div>
            <div style={s.visiMisiText}>{komselData.visi || 'Belum diisi'}</div>
          </div>
          <div style={s.card}>
            <div style={s.sectionTitle}>🎯 Misi Komsel</div>
            <div style={s.visiMisiText}>{komselData.misi || 'Belum diisi'}</div>
          </div>
        </>
      )}

      {/* Modal Profil Anggota */}
      {selectedAnggota && (
        <div style={s.modal} onClick={() => setSelectedAnggota(null)}>
          <div style={s.modalCard} onClick={e => e.stopPropagation()}>
            <div style={s.modalAvatar}>
              {selectedAnggota.foto_profil
                ? <img src={selectedAnggota.foto_profil} alt={selectedAnggota.nama} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : (selectedAnggota.nama?.[0] || '?')
              }
            </div>
            <div style={s.modalNama}>{selectedAnggota.nama}</div>
            <div style={s.modalRole}>{selectedAnggota.role || 'Anggota Komsel'}</div>
            <div style={s.modalBio}>
              {selectedAnggota.bio || 'Belum ada biografi. Edit di halaman Profil!'}
            </div>
            <button style={s.closeBtn} onClick={() => setSelectedAnggota(null)}>Tutup</button>
          </div>
        </div>
      )}
    </div>
  )
}