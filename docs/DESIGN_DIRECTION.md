# Arah desain AbbaYouth

**Arah:** *Warm Premium Community Experience* — komunitas yang terasa hangat, matang, dan personal; World ilustratif tetap menjadi pusat pengalaman.

## Prinsip visual

- **Warna:** gunakan token AbbaYouth: `#100A18` (latar), `#171020` (latar sekunder), `#21172B` (permukaan), `#572039` (burgundy), `#655080` (violet), `#C7A2D5` (lavender), dan `#F4EEF7` (teks terang). Turunan semantik untuk status dipasangkan dengan teks/ikon, tidak menjadi satu-satunya pembeda. Logo resmi selalu berupa aset asli, tidak direka ulang atau diwarnai ulang.
- **Tipografi:** DM Sans untuk kontrol, navigasi, dan teks isi; gunakan font editorial yang sudah tersedia hanya pada judul reflektif/hero. Jaga teks isi sekitar 16px, line-height 1.5–1.7, dan judul fluid. Tidak menambahkan font eksternal atau font merek lain.
- **Spacing:** sistem 4px dengan langkah umum 8/12/16/24/32/48px. Target 44px untuk kontrol sentuh; ruang rapat hanya untuk metadata, bukan aksi utama.
- **Kartu:** permukaan plum bertingkat, border tipis lavender yang tenang, radius 16–24px, satu tingkat bayangan untuk elevasi. Kartu foto/anggota memakai crop yang konsisten, nama dan konteks teks; interaksi hanya pada item yang memang membuka detail atau navigasi.
- **Tombol:** satu CTA utama berwarna burgundy/lavender, tombol sekunder berpermukaan plum, dan ghost untuk aksi ringan. Pilihan singkat dapat memakai bentuk pil/segmen. State hover, pressed, fokus, loading, disabled harus terlihat; tidak ada pergeseran posisi saat hover.
- **Gerak:** transisi 150–240ms, easing lembut, memakai opacity/transform untuk menjelaskan perubahan state. Sheet masuk dari bawah, dialog muncul dengan scale/fade halus, daftar boleh stagger singkat. Maksimal satu-dua fokus gerak per area; reduced-motion menghilangkan gerak nonesensial. World canvas dan geraknya tidak disentuh.

## Sintesis referensi

- **Taste Skill:** konsistensi sistem, tipografi dan jarak yang tegas, komposisi yang tidak terasa sebagai template, serta micro-interaction yang tenang. Filter Taste berdasarkan produk aktual dan palet AbbaYouth; instruksi palet yang tidak sesuai tidak diikuti.
- **UI/UX Pro Max:** pencarian lokal gagal dijalankan karena Windows menolak `python.exe`. Checklist dari dokumentasi skill tetap dipakai: kontras, label dan pesan error yang terhubung, fokus terlihat, target sentuh, tanpa overflow horizontal, animasi yang menghormati reduced-motion, dan loading yang menjelaskan aksi. Tidak memakai rekomendasi generik bergaya hitam-emas/Cormorant/Montserrat.
- **Oura:** ambil kehangatan editorial dan ritme whitespace untuk refleksi; bukan warna krem, mustard, atau CTA biru Oura.
- **Slack:** ambil rasa komunitas dari aubergine dan tombol pil; bukan logo, gradient hero, atau palet Slack.
- **Airbnb:** ambil kartu foto dengan hierarki metadata yang terbaca dan radius bersahabat; bukan putih/Rausch, pola marketplace/pencarian perjalanan, atau aset/font berlisensi Airbnb.

## Yang sengaja tidak diambil

Scroll-Triggered Storytelling dan Liquid Glass tidak cocok sebagai bahasa menyeluruh untuk ruang komunitas/refleksi dan bisa mengganggu fokus atau performa. Palet hitam-emas serta Cormorant/Montserrat tidak sesuai identitas AbbaYouth. Tidak menyalin komponen, logo, foto, ilustrasi, atau font milik Oura, Slack, maupun Airbnb. World tetap menjadi pengalaman inti, bukan diganti dashboard generik.
