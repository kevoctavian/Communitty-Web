import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { Button, Card, Feedback, Field, Input, Select } from '../components/ui'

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

  return (
    <main className="complete-profile-page">
      <Card as="section" className="complete-profile-card" aria-labelledby="complete-profile-title">
        <p className="complete-profile-kicker">ABBAYOUTH COMMUNITY</p>
        <h1 id="complete-profile-title">Lengkapi profil</h1>
        <p className="complete-profile-description">
          Profilmu belum lengkap. Isi nama dan pilih komsel supaya kamu terdaftar di komsel dan namamu muncul di peta.
        </p>
        <div className="complete-profile-fields">
          <Field label="Nama lengkap" id="complete-profile-name" required>
            <Input name="nama" autoComplete="name" value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama lengkap" />
          </Field>
          <Field label="Komsel" id="complete-profile-komsel" required>
            <Select name="komsel" value={komselId} onChange={e => setKomselId(e.target.value)}>
              <option value="">Pilih komsel</option>
              {list.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </Select>
          </Field>
          {pesan && <Feedback variant="error">{pesan}</Feedback>}
        <Button onClick={simpan} loading={saving} loadingText="Menyimpan...">Simpan profil</Button>
        </div>
      </Card>
    </main>
  )
}
