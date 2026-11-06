import { useState } from 'react'
import { motion } from 'motion/react'
import { Avatar, Badge, Button, Card, Chip, Dialog, EmptyState, Field, Feedback, IconButton, Input, Select, SegmentedControl, Sheet, Skeleton, Spinner, Tabs, Textarea, Toast } from '../components/ui'
import { fadeUp } from '../lib/motion'
import './DesignShowcase.css'

const demoTabs = [
  { value: 'refleksi', label: 'Refleksi' },
  { value: 'komunitas', label: 'Komunitas' },
  { value: 'perjalanan', label: 'Perjalanan' },
]

export default function DesignShowcase() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [tab, setTab] = useState('refleksi')
  const [segmented, setSegmented] = useState('hari-ini')
  const [chipSelected, setChipSelected] = useState(true)
  const [notice, setNotice] = useState('Pratinjau komponen aktif.')

  return (
    <main className="design-showcase">
      <header className="design-showcase__header">
        <div>
          <p className="design-showcase__eyebrow">ABBAYOUTH · DESIGN SYSTEM</p>
          <h1>Komponen dengan rasa kebersamaan</h1>
          <p>Pratinjau state, interaksi, dan pola dasar untuk antarmuka Komunitas Sel.</p>
        </div>
        <Badge variant="accent">DEV ONLY</Badge>
      </header>

      <motion.section className="design-showcase__grid" variants={fadeUp} initial="initial" animate="animate">
        <Card className="design-showcase__section">
          <h2>Tombol</h2>
          <div className="design-showcase__row">
            <Button onClick={() => setNotice('Aksi utama dipilih.')}>Aksi utama</Button>
            <Button variant="secondary">Sekunder</Button>
            <Button variant="ghost">Teks</Button>
            <Button variant="danger">Hapus item</Button>
          </div>
          <div className="design-showcase__row">
            <Button disabled>Nonaktif</Button>
            <Button loading loadingText="Menyimpan...">Simpan</Button>
            <IconButton icon="＋" label="Tambah item" onClick={() => setNotice('Item baru siap ditambahkan.')} />
          </div>
        </Card>

        <Card className="design-showcase__section">
          <h2>Field</h2>
          <div className="design-showcase__fields">
            <Field label="Nama lengkap" hint="Nama ini terlihat oleh komunitas." required>
              <Input name="nama-demo" autoComplete="name" placeholder="Nama yang ingin kami panggil" />
            </Field>
            <Field label="Email" error="Periksa kembali alamat email ini.">
              <Input name="email-demo" type="email" autoComplete="email" placeholder="nama@email.com" error />
            </Field>
            <Field label="Cerita singkat">
              <Textarea name="cerita-demo" placeholder="Tulis dengan tenang..." />
            </Field>
            <Field label="Kelompok sel">
              <Select defaultValue=""><option value="">Pilih kelompok</option><option value="utara">Komsel Utara</option><option value="selatan">Komsel Selatan</option></Select>
            </Field>
          </div>
        </Card>

        <Card className="design-showcase__section">
          <h2>Card, chip, badge, dan avatar</h2>
          <div className="design-showcase__row">
            <Card className="design-showcase__sample-card"><strong>Card informasi</strong><span>Konten yang tidak memerlukan aksi.</span></Card>
            <Card interactive onClick={() => setNotice('Card komunitas dipilih.')} className="design-showcase__sample-card"><strong>Card interaktif</strong><span>Bisa dipilih dengan klik atau keyboard.</span></Card>
          </div>
          <div className="design-showcase__row">
            <Badge>Netral</Badge><Badge variant="success">Selesai</Badge><Badge variant="warning">Menunggu</Badge><Badge variant="danger">Perlu perhatian</Badge><Badge variant="info">Informasi</Badge>
          </div>
          <div className="design-showcase__row">
            <Chip selected={chipSelected} interactive onClick={() => setChipSelected(value => !value)}>Bersyukur</Chip>
            <Chip>Hari ini</Chip><Avatar name="Abba Youth" size="sm" /><Avatar name="Komunitas Sel" size="md" /><Avatar name="Doa Bersama" size="lg" />
          </div>
        </Card>

        <Card className="design-showcase__section">
          <h2>Tab dan pilihan segmen</h2>
          <Tabs value={tab} onChange={setTab} items={demoTabs} label="Bagian pratinjau" />
          <div className="design-showcase__tab-panel" id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
            <strong>{demoTabs.find(item => item.value === tab)?.label}</strong>
            <p>Panel mengikuti pilihan aktif dan dapat dipilih dengan tombol panah.</p>
          </div>
          <SegmentedControl label="Rentang waktu" value={segmented} onChange={setSegmented} items={[{ value: 'hari-ini', label: 'Hari ini' }, { value: 'minggu', label: 'Minggu ini' }]} />
        </Card>

        <Card className="design-showcase__section">
          <h2>Feedback dan status</h2>
          <Feedback variant="success" title="Tersimpan">Perubahan profil sudah tersimpan.</Feedback>
          <Feedback variant="warning" title="Perhatian">Lengkapi pilihan kelompok sel.</Feedback>
          <Feedback variant="error" title="Belum berhasil">Periksa koneksi lalu coba lagi.</Feedback>
          <Toast message={notice} type="info" onClose={() => setNotice('Notifikasi ditutup.')} />
        </Card>

        <Card className="design-showcase__section">
          <h2>Memuat dan kosong</h2>
          <div className="design-showcase__row"><Spinner label="Memuat aktivitas" /><Spinner size="lg" label="Memuat daftar" /></div>
          <div className="design-showcase__skeletons"><Skeleton width="45%" height={18} /><Skeleton width="78%" /><Skeleton width="100%" height={92} /></div>
          <EmptyState title="Belum ada cerita" description="Cerita komunitas akan muncul di sini." action={<Button variant="secondary" onClick={() => setNotice('Aksi cerita dipilih.')}>Mulai berbagi</Button>} />
        </Card>

        <Card className="design-showcase__section">
          <h2>Dialog dan sheet</h2>
          <p>Dialog mengunci fokus, menutup dengan Escape, dan mengembalikan fokus ke pemicunya.</p>
          <div className="design-showcase__row">
            <Button onClick={() => setDialogOpen(true)}>Buka dialog</Button>
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>Buka panel bawah</Button>
          </div>
        </Card>
      </motion.section>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Satu langkah kecil" className="design-showcase__dialog">
        <p>Komponen dialog menjaga fokus dan menutup dengan tombol atau tombol Escape.</p>
        <Button onClick={() => setDialogOpen(false)}>Selesai</Button>
      </Dialog>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Pilihan komunitas">
        <p>Sheet menggunakan pola dialog yang sama dengan posisi nyaman untuk ponsel.</p>
        <Button onClick={() => setSheetOpen(false)}>Tutup panel</Button>
      </Sheet>
    </main>
  )
}
