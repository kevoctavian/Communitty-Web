# Update: Dunia 3D ala LanternWick + navigasi bangunan + Quest harian + 8 karakter + sinkron Supabase + musik jazz rohani

1. `npm install`  (menambah paket `three`)
2. Jalankan `supabase/migrations/20261207_quest_karakter.sql` di Supabase → SQL Editor (aman diulang).
3. Salin `src/`, `index.html`, `package.json` ke proyek (timpa berkas yang sama), lalu `npm run dev`.

Musik: dibangkitkan langsung di browser (orisinal, tanpa berkas audio). Tombol 🎵 + volume ada di pill kanan atas World.
Ingin rekaman sendiri? Isi `src/world/audio/musicConfig.js` (hanya berkas yang kamu punya lisensinya).
Peta 2D lama dipakai otomatis bila WebGL gagal; paksa dengan `?world=2d`.

## Lima musim (3D)
Semi · Panas · Gugur · Dingin · Natal — berganti otomatis menurut tanggal WIB (aturan & sumber ada di src/world3d/seasons.js).
Mode bawaan: meteorologis (1 Mar, 1 Jun, 1 Sep, 1 Des). Ganti ke astronomis lewat SEASON_MODE di seasons.js.
Pratinjau tiap musim: tambahkan ?season=spring|summer|autumn|winter|natal di URL.

## Tampilan baru Check-in & Doa
- Check-in: roda perasaan + wajah ekspresif, firman/renungan/doa, statistik mingguan, kartu streak, "Saat teduh".
- Doa: ritme doa harian (Pagi/Siang/Petang/Malam), kategori pokok doa, kartu berwarna.
- Opsional: jalankan supabase/migrations/20261210_doa_kategori.sql agar kategori pokok doa tersimpan.
  Tanpa kolom itu, pokok doa tetap tersimpan (kategori dianggap "Lainnya").
