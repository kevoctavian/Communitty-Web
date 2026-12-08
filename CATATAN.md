# Update: Dunia 3D ala LanternWick + World sebagai navigasi + Quest harian + 8 karakter + sinkron Supabase

1. `npm install`  (menambah paket `three`)
2. Jalankan `supabase/migrations/20261207_quest_karakter.sql` di Supabase → SQL Editor (aman diulang).
3. Salin `src/`, `index.html`, `package.json` ke proyek (timpa berkas yang sama), lalu `npm run dev`.

Peta 2D lama tetap ada sebagai cadangan: dipakai otomatis bila WebGL tidak tersedia / dunia 3D gagal dimuat.
Paksa 2D untuk pengujian: tambahkan `?world=2d` di URL.
