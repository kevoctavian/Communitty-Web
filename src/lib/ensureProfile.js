// src/lib/ensureProfile.js
// Memastikan setiap akun yang login punya baris di tabel `profiles`.
//
// Kenapa perlu: saat daftar, pengguna belum punya sesi (menunggu verifikasi email),
// sehingga insert ke `profiles` dari browser ditolak RLS tanpa pesan. Nama & komsel
// kini dititipkan di user_metadata saat signUp; fungsi ini membuat profilnya setelah login.
//
// Hasil: { status: 'ok' | 'created' | 'needs-info' | 'error', ... }
//   needs-info → tidak ada profil dan tidak ada data di metadata → tampilkan form "Lengkapi profil"
//   error      → gagal memeriksa/menyimpan (jaringan, RLS); aplikasi tidak boleh terkunci karenanya

export async function ensureProfile(client, user) {
  const { data: existing, error } = await client
    .from('profiles').select('id').eq('id', user.id).maybeSingle()
  if (error) return { status: 'error', message: error.message }
  if (existing) return { status: 'ok' }

  const meta = user.user_metadata || {}
  const nama = String(meta.nama || '').trim()
  if (!nama || !meta.komsel_id) return { status: 'needs-info', nama }

  const { error: insertError } = await client
    .from('profiles').insert({ id: user.id, nama, komsel_id: meta.komsel_id })
  if (insertError) {
    if (insertError.code === '23505') return { status: 'ok' }      // sudah dibuat trigger / tab lain
    return { status: 'error', message: insertError.message }
  }
  return { status: 'created' }
}