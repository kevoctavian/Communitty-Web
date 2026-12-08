// src/world/hubs.js
// Bangunan "hub" di World menggantikan navbar. Tiap ruangan membuka halaman fitur yang sudah ada.
export const HUBS = {
  'abbayouth-palem': {
    number: '01', badge: 'Check-in & Doa', kicker: 'Rumah Check-in & Doa',
    tagline: 'Mulai harimu bersama Tuhan.',
    description: 'Tempat berhenti sejenak: ceritakan perasaanmu, terima ayat dan renungan, lalu bawa pergumulanmu ke Dinding Doa.',
    next: 'balai-komunitas',
    rooms: [
      { id: 'dashboard', icon: '✦', title: 'Check-in Harian', desc: 'Ceritakan perasaanmu, terima ayat dan renungan singkat.', cta: 'Buka Check-in' },
      { id: 'prayer',    icon: '🕊', title: 'Dinding Doa',     desc: 'Bagikan pokok doa dan doakan sesama.', cta: 'Buka Dinding Doa' },
      { id: 'riwayat',   icon: '◎', title: 'Riwayat',         desc: 'Lihat kembali jejak check-in dan renunganmu.', cta: 'Buka Riwayat' },
      { id: 'streak',    icon: '⚡', title: 'Streak',          desc: 'Jaga api semangatmu menyala setiap hari.', cta: 'Buka Streak' },
    ],
  },
  'balai-komunitas': {
    number: '02', badge: 'Komsel & Profil', kicker: 'Balai Komunitas',
    tagline: 'Bertumbuh bersama, saling mengenal.',
    description: 'Rumah bagi komselmu dan identitasmu di komunitas: temui anggota, lihat kegiatan, dan atur profilmu.',
    next: 'abbayouth-palem',
    rooms: [
      { id: 'komsel', icon: '◈', title: 'Komsel', desc: 'Anggota, visi, dan kegiatan komselmu.', cta: 'Buka Komsel' },
      { id: 'profil', icon: '◉', title: 'Profil', desc: 'Atur nama, bio, dan fotomu.', cta: 'Buka Profil' },
    ],
  },
}
export const HUB_IDS = Object.keys(HUBS)
