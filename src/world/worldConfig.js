// src/world/worldConfig.js
// Ini akan diganti dengan data dari Supabase nanti
// Sekarang hardcode dulu untuk development

export const WORLD_CONFIG = {
  width:  2400,
  height: 1600,
  background: '#100A18',
}

export const LOCATIONS = [
  {
    id: 'abbayouth-palem',
    type: 'church',
    name: 'AbbaYouth Palem',
    subtitle: 'Pusat Komunitas',
    x: 1200, y: 800,
    width: 280, height: 220,
    color: '#3d1f5c',
    accentColor: '#C7A2D5',
    icon: '⛪',
    isPublic: true,
    description: 'Selamat datang di AbbaYouth Palem — rumah bagi generasi muda yang bertumbuh dalam kasih Tuhan.',
    interactionRadius: 140,
  },
  {
    id: 'prayer-garden',
    type: 'garden',
    name: 'Prayer Garden',
    subtitle: 'Taman Doa',
    x: 600, y: 500,
    width: 180, height: 150,
    color: '#1f3d2c',
    accentColor: '#B6D8B1',
    icon: '🌿',
    isPublic: true,
    description: 'Tempat yang tenang untuk berdoa, merenung, dan mendengar suara Tuhan.',
    interactionRadius: 100,
  },
  {
    id: 'komsel-nachum',
    type: 'komsel',
    name: 'Komsel Nachum',
    subtitle: 'Komsel',
    x: 400, y: 1100,
    width: 160, height: 130,
    color: '#2a1545',
    accentColor: '#9b8fd4',
    icon: '🏠',
    isPublic: true,
    description: 'Komsel Nachum — komunitas sel yang hangat dan penuh kasih.',
    interactionRadius: 90,
  },
  {
    id: 'komsel-alpha',
    type: 'komsel',
    name: 'Komsel Alpha',
    subtitle: 'Komsel',
    x: 1800, y: 600,
    width: 160, height: 130,
    color: '#2a1545',
    accentColor: '#9b8fd4',
    icon: '🏠',
    isPublic: true,
    description: 'Komsel Alpha — bertumbuh bersama dalam iman.',
    interactionRadius: 90,
  },
  {
    id: 'komsel-beta',
    type: 'komsel',
    name: 'Komsel Beta',
    subtitle: 'Komsel',
    x: 1900, y: 1200,
    width: 160, height: 130,
    color: '#2a1545',
    accentColor: '#9b8fd4',
    icon: '🏠',
    isPublic: true,
    description: 'Komsel Beta — menjadi terang bagi generasi muda.',
    interactionRadius: 90,
  },
  {
    id: 'komsel-gamma',
    type: 'komsel',
    name: 'Komsel Gamma',
    subtitle: 'Komsel',
    x: 700, y: 1300,
    width: 160, height: 130,
    color: '#2a1545',
    accentColor: '#9b8fd4',
    icon: '🏠',
    isPublic: true,
    description: 'Komsel Gamma — berdoa, belajar, bermisi bersama.',
    interactionRadius: 90,
  },
]

// Dekorasi: pohon, batu, lentera, dll
export const DECORATIONS = [
  // Pohon-pohon
  { type: 'tree', x: 300,  y: 300,  scale: 1.2 },
  { type: 'tree', x: 450,  y: 280,  scale: 0.9 },
  { type: 'tree', x: 900,  y: 350,  scale: 1.1 },
  { type: 'tree', x: 1500, y: 300,  scale: 1.3 },
  { type: 'tree', x: 1700, y: 400,  scale: 0.8 },
  { type: 'tree', x: 2000, y: 350,  scale: 1.0 },
  { type: 'tree', x: 2100, y: 900,  scale: 1.2 },
  { type: 'tree', x: 250,  y: 900,  scale: 0.9 },
  { type: 'tree', x: 350,  y: 1500, scale: 1.1 },
  { type: 'tree', x: 1100, y: 1400, scale: 1.0 },
  { type: 'tree', x: 1600, y: 1400, scale: 1.2 },
  { type: 'tree', x: 2200, y: 1300, scale: 0.9 },
  // Lentera
  { type: 'lantern', x: 850,  y: 650  },
  { type: 'lantern', x: 1550, y: 700  },
  { type: 'lantern', x: 800,  y: 1000 },
  { type: 'lantern', x: 1400, y: 1100 },
  { type: 'lantern', x: 1000, y: 1300 },
  // Batu
  { type: 'rock', x: 500,  y: 700  },
  { type: 'rock', x: 1700, y: 1000 },
  { type: 'rock', x: 900,  y: 1200 },
]

// Jalan penghubung
export const PATHS = [
  // Dari pusat ke prayer garden
  { x1: 1060, y1: 800,  x2: 780, y2: 500  },
  // Dari pusat ke komsel nachum
  { x1: 1060, y1: 900,  x2: 560, y2: 1100 },
  // Dari pusat ke komsel alpha
  { x1: 1340, y1: 700,  x2: 1800, y2: 600 },
  // Dari pusat ke komsel beta
  { x1: 1340, y1: 900,  x2: 1900, y2: 1200 },
  // Dari pusat ke komsel gamma
  { x1: 1060, y1: 950,  x2: 700,  y2: 1300 },
  // Prayer garden ke komsel nachum
  { x1: 600,  y1: 575,  x2: 480,  y2: 1100 },
]