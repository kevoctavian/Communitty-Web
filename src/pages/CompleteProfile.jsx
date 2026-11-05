import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

// Ditampilkan bila akun sudah login tetapi belum punya profil (mis. akun lama yang
// profilnya gagal tersimpan saat daftar). Pengguna melengkapi nama & komsel sekali saja.
export default function CompleteProfile({ session, defaultNama = '', onDone }) {
  const [nama, setNama] = useState(defaultNama)
  const [komselId, setKomselId] = useState('')
  const [list, setList] = useState([])
  const [saving, setSaving] = useState(false)
  const [pesan, setPesan] = useState('')

  useEffect(() => {
    supabase.from('komsel').select('id, nama').order('nama').then(({ data }) => { if (data) setList(data) })
  }, [])

  const simpan = async () => {
    if (!nama.trim()) { setPesan('Nama harus diisi'); return }
    if (!komselId) { setPesan('Pilih komsel kamu dulu'); return }
    setSaving(true); setPesan('')
    const { error } = await supabase.from('profiles')
      .insert({ id: session.user.id, nama: nama.trim(), komsel_id: komselId })
    if (error && error.code !== '23505') {
      setPesan('Gagal menyimpan profil: ' + error.message)
      setSaving(false)
      return
    }
    onDone?.()
  }

  const field = {
    width: '100%', padding: '13px 16px', boxSizing: 'border-box', fontSize: 15, color: 'white',
    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 12, outline: 'none',
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: '#100A18', padding: 20, fontFamily: 'DM Sans, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 400, background: '#171020', border: '1px solid rgba(199,162,213,0.2)',
                    borderRadius: 20, padding: 28, color: '#F4EEF7' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>Lengkapi profil</h2>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: 'rgba(244,238,247,0.6)', lineHeight: 1.5 }}>
          Profilmu belum lengkap. Isi nama dan pilih komsel supaya kamu terdaftar di komsel dan namamu muncul di peta.
        </p>
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama lengkap" style={{ ...field, marginBottom: 12 }} />
        <select value={komselId} onChange={e => setKomselId(e.target.value)} style={{ ...field, marginBottom: 16 }}>
          <option value="" style={{ color: '#000' }}>Pilih komsel</option>
          {list.map(k => <option key={k.id} value={k.id} style={{ color: '#000' }}>{k.nama}</option>)}
        </select>
        {pesan && <div style={{ color: '#ffb4c4', fontSize: 13, marginBottom: 12 }}>{pesan}</div>}
        <button onClick={simpan} disabled={saving} style={{
          width: '100%', padding: 14, border: 'none', borderRadius: 12, cursor: saving ? 'default' : 'pointer',
          background: 'linear-gradient(135deg,#9b6dff,#c7a2d5)', color: '#100A18', fontWeight: 700, fontSize: 15,
          opacity: saving ? 0.7 : 1,
        }}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
      </div>
    </div>
  )
}