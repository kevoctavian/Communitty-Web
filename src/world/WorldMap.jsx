// src/world/WorldMap.jsx
// Illustrated 2D Living Village — Canvas + SVG rendering
import { useEffect, useRef, useState } from 'react'
import {
  buildGround, makeTreeSprites, generateTrees, drawTree, smoothPath,
  drawChurch, drawGarden, KOMSEL_DRAWERS, drawPicketSegments,
  drawWaterLife, drawDuskLight, drawVignette, locationSign, drawLocationSign,
  layoutCandles, candleAt, CANDLE_MAX,
} from './villageArt'
import { supabase } from '../supabase'
import { createPresence } from './presence'
import { resolveLocations, buildRoads, fetchKomselRows } from './worldData'
import {
  createPlayer, updatePlayer, drawPlayer, drawNameTag, createCollision, nearestLocation,
  interactPoint, INTERACT_RANGE, PLAYER_SPEED,
} from './player'
import { characterLook } from './characters'
import { HUBS, HUB_IDS } from './hubs'
import './worldUi.css'

// ── World configuration ──────────────────────────────────────────
const W = 3200, H = 2200  // world dimensions

// Environmental decoration groups
const ENV = {
  treeGroups: [
    // Top left forest
    [{x:200,y:200,s:1.3},{x:320,y:150,s:1.1},{x:260,y:320,s:1.0},{x:400,y:200,s:0.9},{x:150,y:350,s:1.2}],
    // Top right forest
    [{x:2800,y:200,s:1.2},{x:2950,y:150,s:1.0},{x:2700,y:300,s:1.1},{x:3000,y:350,s:0.9}],
    // Left side
    [{x:180,y:800,s:1.0},{x:250,y:900,s:0.9},{x:140,y:1000,s:1.1}],
    // Bottom forest
    [{x:1600,y:2050,s:1.2},{x:1750,y:2100,s:1.0},{x:1500,y:2150,s:1.1},{x:1900,y:2080,s:0.9},{x:2050,y:2050,s:1.3}],
    // Right bottom
    [{x:2900,y:2000,s:1.1},{x:3050,y:1900,s:1.0},{x:3100,y:2100,s:0.9}],
    // Around prayer garden
    [{x:580,y:460,s:0.8},{x:520,y:540,s:0.7},{x:840,y:480,s:0.9}],
    // Around church
    [{x:1380,y:920,s:0.8},{x:1820,y:940,s:0.8}],
  ],
  lanterns: [
    {x:1050,y:870},{x:2150,y:920},
    {x:1050,y:1200},{x:2150,y:1250},
    {x:750,y:1100},{x:1350,y:1700},
    {x:900,y:650},{x:2350,y:1100},
  ],
  flowers: [
    {x:650,y:820,c:'#ff9db0'},{x:720,y:780,c:'#ffd6a0'},
    {x:1300,y:950,c:'#c9b4f0'},{x:1380,y:980,c:'#b4d4f0'},
    {x:1800,y:960,c:'#b0e0b8'},{x:1880,y:940,c:'#f0d4b4'},
    {x:2000,y:1350,c:'#f0b4d4'},{x:1200,y:1550,c:'#d4f0b4'},
    {x:500,y:1350,c:'#b4d4f0'},{x:2450,y:1100,c:'#f0c8b4'},
  ],
  ponds: [
    {x:1050,y:400,rx:150,ry:85},
    {x:2100,y:450,rx:120,ry:70},
  ],
  benches: [
    {x:1330,y:1340,rot:0},{x:1870,y:1340,rot:0},
    {x:1400,y:1570,rot:0},{x:1800,y:1570,rot:0},
  ],
  noticeboard: {x:1870,y:1440},
  fences: [],   // [x1,y1,x2,y2] segmen pagar kayu putih (opsional)
}

// Jalan setapak (dihaluskan) + plaza & air mancur di depan gereja
const PLAZA    = { x: 1600, y: 1320, rx: 420, ry: 300 }
const FOUNTAIN = { x: 1600, y: 1530 }

// Seluruh seni statis dibuat sekali, lalu di-cache
function createArt(LOCATIONS, ROADS_RAW) {
  const ROADS = ROADS_RAW.map(p => smoothPath(p))
  const ground  = buildGround({ roads: ROADS, ponds: ENV.ponds, plaza: PLAZA, fountain: FOUNTAIN, locations: LOCATIONS })
  const sprites = makeTreeSprites()
  const trees   = generateTrees({
    locations: LOCATIONS, roads: ROADS, ponds: ENV.ponds, plaza: PLAZA,
    extra: ENV.treeGroups.flat(),
  })
  // Urutan gambar berdasarkan kedalaman (y): pohon & bangunan saling menutupi secara natural
  const items = [
    ...trees.map(tr => ({ y: tr.y, tree: tr })),
    ...LOCATIONS.map(loc => ({ y: loc.y + (loc.type === 'church' ? 190 : 90), loc })),
    ...LOCATIONS.map(loc => ({ y: locationSign(loc).base, sign: loc })),
  ].sort((a, b) => a.y - b.y)
  const lights = [
    ...ENV.lanterns.map(l => ({ x: l.x, y: l.y - 30, r: 130 })),
    { x: 1600, y: 1250, r: 300 },
    ...LOCATIONS.filter(l => l.type !== 'church').map(l => ({ x: l.x, y: l.y + 40, r: 170 })),
  ]
  const blocked = createCollision({ locations: LOCATIONS, trees, ponds: ENV.ponds, fountain: FOUNTAIN })
  return { ground, sprites, items, lights, blocked }
}

// Satu 'dunia' = daftar lokasi + jalan + seni yang di-cache. Dibangun ulang saat data berubah.
function waktuLalu(ts) {
  if (!ts) return ''
  const d = new Date(String(ts).endsWith('Z') || /[+-]\d\d:?\d\d$/.test(String(ts)) ? ts : ts + 'Z')
  const m = Math.floor((Date.now() - d.getTime()) / 60000)
  if (!Number.isFinite(m) || m < 1) return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  if (m < 1440) return `${Math.floor(m / 60)} jam lalu`
  return `${Math.floor(m / 1440)} hari lalu`
}

function buildWorld(locations) {
  const roadsRaw = buildRoads(locations)
  return { locations, roadsRaw, art: createArt(locations, roadsRaw) }
}

// ── Drawing primitives ───────────────────────────────────────────


function drawFlower(ctx, x, y, color, t) {
  ctx.save()
  ctx.translate(x, y)
  const bob = Math.sin(t * 0.6 + x * 0.05) * 1.5
  ctx.translate(0, bob)

  // Stem
  ctx.strokeStyle = '#3a6030'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 0); ctx.lineTo(0, -12)
  ctx.stroke()

  // Petals
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.rotate((i / 5) * Math.PI * 2)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, -16, 4, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  // Center
  ctx.fillStyle = '#ffe080'
  ctx.beginPath()
  ctx.arc(0, -13, 3.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawLantern(ctx, x, y, t) {
  const flicker = Math.sin(t * 2.8 + x * 0.01) * 0.12 + 0.88
  ctx.save()
  ctx.translate(x, y)

  // Glow pool
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 55)
  pool.addColorStop(0, `rgba(255,200,100,${0.18 * flicker})`)
  pool.addColorStop(0.5, `rgba(255,160,60,${0.08 * flicker})`)
  pool.addColorStop(1, 'rgba(255,140,40,0)')
  ctx.fillStyle = pool
  ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.fill()

  // Post
  const postG = ctx.createLinearGradient(-3, 0, 3, 0)
  postG.addColorStop(0, '#2a1a08')
  postG.addColorStop(0.5, '#5a3a18')
  postG.addColorStop(1, '#2a1a08')
  ctx.fillStyle = postG
  ctx.beginPath()
  ctx.roundRect(-2.5, -4, 5, 35, 1)
  ctx.fill()

  // Lamp housing
  ctx.fillStyle = `rgba(60,40,15,0.85)`
  ctx.strokeStyle = '#6a4a20'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-10, -4); ctx.lineTo(10, -4)
  ctx.lineTo(8, -26); ctx.lineTo(-8, -26); ctx.closePath()
  ctx.fill(); ctx.stroke()

  // Glass panels (warm light)
  const glass = ctx.createLinearGradient(-7, -25, 7, -5)
  glass.addColorStop(0, `rgba(255,200,100,${0.7 * flicker})`)
  glass.addColorStop(1, `rgba(255,140,40,${0.4 * flicker})`)
  ctx.fillStyle = glass
  ctx.beginPath()
  ctx.moveTo(-7, -6); ctx.lineTo(7, -6)
  ctx.lineTo(5.5, -24); ctx.lineTo(-5.5, -24); ctx.closePath()
  ctx.fill()

  // Cap
  ctx.fillStyle = '#4a3010'
  ctx.beginPath()
  ctx.moveTo(-12, -26); ctx.lineTo(12, -26)
  ctx.lineTo(8, -32); ctx.lineTo(-8, -32); ctx.closePath()
  ctx.fill()

  ctx.restore()
}

function drawBench(ctx, x, y, rot) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot * Math.PI / 180)

  // Legs
  ctx.fillStyle = '#4a3018'
  ;[[-14,0],[14,0]].forEach(([lx]) => {
    ctx.beginPath(); ctx.rect(lx-2, -4, 4, 12); ctx.fill()
  })
  // Seat
  const seatG = ctx.createLinearGradient(-18, -6, 18, -6)
  seatG.addColorStop(0, '#5a3820')
  seatG.addColorStop(0.5, '#7a5030')
  seatG.addColorStop(1, '#5a3820')
  ctx.fillStyle = seatG
  ctx.beginPath(); ctx.roundRect(-18, -8, 36, 5, 2); ctx.fill()
  // Backrest
  ctx.beginPath(); ctx.roundRect(-18, -18, 36, 4, 2); ctx.fill()
  ctx.restore()
}

function drawNoticeboard(ctx, x, y, t) {
  ctx.save()
  ctx.translate(x, y)
  // Post
  ctx.fillStyle = '#4a3018'
  ctx.beginPath(); ctx.rect(-3, -50, 6, 55); ctx.fill()
  // Board
  const bg = ctx.createLinearGradient(-40, -95, 40, -45)
  bg.addColorStop(0, '#2a1f10')
  bg.addColorStop(1, '#1a1208')
  ctx.fillStyle = bg
  ctx.strokeStyle = '#6a4a20'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.roundRect(-42, -95, 84, 50, 4); ctx.fill(); ctx.stroke()
  // "Notice" text
  ctx.fillStyle = 'rgba(199,162,213,0.8)'
  ctx.font = 'bold 8px DM Sans, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('PAPAN INFO', 0, -76)
  // Divider
  ctx.strokeStyle = 'rgba(199,162,213,0.2)'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(-35, -70); ctx.lineTo(35, -70); ctx.stroke()
  // Lines
  ctx.fillStyle = 'rgba(244,238,247,0.4)'
  ctx.font = '6px DM Sans, sans-serif'
  ctx.fillText('Ibadah: Minggu 10.00', 0, -60)
  ctx.fillText('Komsel: Setiap Selasa', 0, -50)
  ctx.fillStyle = `rgba(199,162,213,${Math.sin(t * 1.5) * 0.2 + 0.6})`
  ctx.fillText('✦ Selamat Datang ✦', 0, -40)
  ctx.restore()
}

// Penanda bangunan hub: lencana bernomor + panah yang memantul di atas atap
function drawHubMarker(ctx, loc, t, zoom) {
  const hub = HUBS[loc.id]
  if (!hub) return
  const k = Math.min(2.2, Math.max(1, 0.85 / zoom))
  const top = loc.type === 'church' ? loc.y - 330 : loc.y - 215
  const bounce = Math.sin(t * 3.2) * 6
  ctx.save()
  ctx.translate(loc.x, top + bounce); ctx.scale(k, k)
  ctx.font = '700 15px DM Sans, sans-serif'
  const label = hub.badge
  const tw = ctx.measureText(label).width
  const w = tw + 58, h = 34
  ctx.fillStyle = 'rgba(20,12,30,0.94)'; ctx.strokeStyle = 'rgba(232,195,106,0.85)'; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 17); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#8a2a50'
  ctx.beginPath(); ctx.arc(-w / 2 + 18, -h / 2, 12, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = '700 11px DM Sans, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(hub.number, -w / 2 + 18, -h / 2 + 1)
  ctx.fillStyle = '#F4EEF7'; ctx.font = '700 15px DM Sans, sans-serif'; ctx.textAlign = 'left'
  ctx.fillText(label, -w / 2 + 38, -h / 2 + 1)
  ctx.fillStyle = 'rgba(232,195,106,0.95)'
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(8, 2); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill()
  ctx.restore()
}

function drawInteractionHint(ctx, loc, t) {
  const pulse = Math.sin(t * 2.5) * 0.2 + 0.8
  ctx.save()
  ctx.translate(loc.x, loc.y - loc.h / 2 - 36)

  // Expanding ring
  ctx.strokeStyle = `rgba(199,162,213,${pulse * 0.4})`
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, 16 + Math.sin(t * 2) * 4, 0, Math.PI * 2)
  ctx.stroke()

  // Inner dot
  ctx.fillStyle = `rgba(199,162,213,${pulse})`
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill()

  // Label
  const label = 'Klik untuk menjelajahi'
  ctx.font = 'bold 10px DM Sans, sans-serif'
  const tw = ctx.measureText(label).width
  ctx.fillStyle = 'rgba(16,10,24,0.9)'
  ctx.strokeStyle = `rgba(199,162,213,${pulse * 0.5})`
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.roundRect(-tw/2 - 10, 12, tw + 20, 22, 5); ctx.fill(); ctx.stroke()
  ctx.fillStyle = `rgba(199,162,213,${pulse})`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(label, 0, 23)
  ctx.restore()
}

function drawMinimap(ctx, W, H, cam, hovered, player, world, others = []) {
  const mm = { x: W - 170, y: H - 130, w: 150, h: 110 }
  const sx = mm.w / W_WORLD, sy = mm.h / H_WORLD

  // Panel
  ctx.fillStyle = 'rgba(10,6,18,0.88)'
  ctx.strokeStyle = 'rgba(199,162,213,0.18)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.roundRect(mm.x - 2, mm.y - 2, mm.w + 4, mm.h + 4, 8); ctx.fill(); ctx.stroke()

  // Terrain dots
  ctx.fillStyle = '#4a8f43'
  ctx.beginPath(); ctx.roundRect(mm.x, mm.y, mm.w, mm.h, 6); ctx.fill()

  // Kolam
  ENV.ponds.forEach(p => {
    ctx.fillStyle = '#4aa6d4'
    ctx.beginPath(); ctx.ellipse(mm.x + p.x*sx, mm.y + p.y*sy, p.rx*sx, p.ry*sy, 0, 0, Math.PI*2); ctx.fill()
  })

  // Roads
  world.roadsRaw.forEach(pts => {
    ctx.strokeStyle = '#e7cf98'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(mm.x + pts[0][0]*sx, mm.y + pts[0][1]*sy)
    for (let i = 1; i < pts.length; i++) ctx.lineTo(mm.x + pts[i][0]*sx, mm.y + pts[i][1]*sy)
    ctx.stroke()
  })

  // Locations
  world.locations.forEach(loc => {
    const mx = mm.x + loc.x*sx, my = mm.y + loc.y*sy
    const isH = hovered === loc.id
    ctx.fillStyle = loc.type === 'church' ? (isH ? '#F4EEF7' : '#C7A2D5')
                  : loc.type === 'hub' ? (isH ? '#F4EEF7' : '#e0a8b8')
                  : loc.type === 'garden' ? (isH ? '#F4EEF7' : '#B6D8B1')
                  : (isH ? '#F4EEF7' : '#8a6aa6')
    ctx.beginPath()
    ctx.arc(mx, my, loc.type === 'church' || loc.type === 'hub' ? 6 : 4, 0, Math.PI*2)
    ctx.fill()
    if (isH) {
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.5
      ctx.stroke()
    }
  })

  // Anggota lain
  others.forEach(o => {
    ctx.fillStyle = '#C7A2D5'; ctx.strokeStyle = '#2a1545'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(mm.x + o.x*sx, mm.y + o.y*sy, 2.6, 0, Math.PI*2); ctx.fill(); ctx.stroke()
  })

  // Pemain
  if (player) {
    const px = mm.x + player.x*sx, py = mm.y + player.y*sy
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7a2848'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI*2); ctx.fill(); ctx.stroke()
  }

  // Viewport
  const vpW = (W / cam.zoom) * sx, vpH = (H / cam.zoom) * sy
  const vpX = mm.x + cam.x * sx - vpW/2, vpY = mm.y + cam.y * sy - vpH/2
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.roundRect(vpX, vpY, vpW, vpH, 2); ctx.stroke()

  ctx.fillStyle = 'rgba(170,160,181,0.45)'
  ctx.font = '7px DM Sans, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('PETA DUNIA', mm.x + 3, mm.y - 6)
}

const W_WORLD = W, H_WORLD = H

// ── Main component ───────────────────────────────────────────────
export default function WorldMap({ onLocationSelect, komselRows, session, active = true, apiRef, panelOpen = false, charId }) {
  const canvasRef  = useRef(null)
  const worldRef   = useRef(null)
  const rafId      = useRef(null)
  const tRef       = useRef(0)
  const lastRef    = useRef(0)
  const camRef     = useRef({ x: 1600, y: 1100, tx: 1600, ty: 1100, zoom: 0.62, tz: 0.62 })
  const hovRef     = useRef(null)
  const prayersRef  = useRef(null)    // lilin doa (null = belum dimuat)
  const candleHovRef = useRef(null)
  const dragRef    = useRef({ on: false, sx: 0, sy: 0, cx: 0, cy: 0 })
  const [hovId, setHovId] = useState(null)
  const [tip, setTip]     = useState(null)

  // Pemain
  const playerRef   = useRef(createPlayer(1460, 1480))
  const keysRef     = useRef({})
  const followRef   = useRef(false)
  const nearRef     = useRef(null)
  const interactRef = useRef(null)
  const selectRef   = useRef(onLocationSelect)
  const [near, setNear] = useState(null)
  const charRef = useRef(charId)
  const guideEls = useRef({})

  // Multiplayer: anggota lain di peta
  const presenceRef = useRef(null)
  const onlineRef   = useRef(0)
  const statusRef   = useRef('connecting')
  const [online, setOnline]       = useState(0)
  const [netStatus, setNetStatus] = useState('connecting')
  const [visible, setVisible]     = useState(() => {
    try { return localStorage.getItem('world_visible') !== '0' } catch { return true }
  })
  const visibleRef = useRef(visible)
  const userId = session?.user?.id
  const [fetchedRows, setFetchedRows] = useState(null)
  const rows = komselRows ?? fetchedRows
  const [touch, setTouch]   = useState(false)
  useEffect(() => { selectRef.current = onLocationSelect })

  // Lilin doa: ambil permintaan doa aktif (sama seperti PrayerWall), segarkan tiap 45 detik
  useEffect(() => {
    if (!userId) return
    let dead = false
    const load = async () => {
      const { data, error } = await supabase.from('prayer_requests')
        .select('id, nama_user, is_anonymous, isi_doa, pray_count, created_at')
        .eq('status', 'active').order('created_at', { ascending: false }).limit(CANDLE_MAX)
      if (!dead && !error && data) prayersRef.current = layoutCandles(data)
    }
    load()
    const timer = setInterval(load, 45000)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [userId])

  // Gabung channel realtime bila pengguna login
  useEffect(() => {
    if (!userId) return
    let dead = false, net = null
    ;(async () => {
      let nama = 'Anggota', komsel = ''
      try {
        const { data: prof } = await supabase.from('profiles').select('nama, komsel_id').eq('id', userId).maybeSingle()
        if (prof?.nama) nama = prof.nama
        if (prof?.komsel_id) {
          const { data: k } = await supabase.from('komsel').select('nama').eq('id', prof.komsel_id).maybeSingle()
          if (k?.nama) komsel = k.nama
        }
      } catch { /* pakai nama bawaan */ }
      if (dead) return
      // Kartu nama untuk karakter sendiri (tetap tampil walau sedang "disembunyikan" dari orang lain)
      playerRef.current.name = nama.slice(0, 18)
      playerRef.current.komsel = komsel.slice(0, 24)
      net = createPresence({ client: supabase, userId, nama: nama.slice(0, 18), komsel: komsel.slice(0, 24), visible: visibleRef.current, char: charRef.current })
      presenceRef.current = net
    })()
    return () => { dead = true; net?.destroy(); presenceRef.current = null }
  }, [userId])

  // Karakter pilihan: tampilan sendiri + kabari anggota lain
  useEffect(() => {
    charRef.current = charId
    playerRef.current.look = characterLook(charId)
    presenceRef.current?.setChar?.(charId)
  }, [charId])

  // Tombol "Tampilkan saya": simpan pilihan & beri tahu channel
  useEffect(() => {
    visibleRef.current = visible
    presenceRef.current?.setVisible(visible)
    try { localStorage.setItem('world_visible', visible ? '1' : '0') } catch { /* abaikan */ }
  }, [visible])

  // Ambil daftar komsel dari Supabase (atau pakai prop komselRows untuk uji/dev)
  useEffect(() => {
    if (komselRows) return
    let dead = false
    fetchKomselRows(supabase)
      .then(r => { if (!dead) setFetchedRows(r) })
      .catch(e => console.warn('Komsel tidak bisa dimuat dari Supabase, memakai data bawaan:', e))
    return () => { dead = true }
  }, [komselRows])

  // Bangun ulang dunia saat data komsel berubah (komsel baru langsung muncul)
  useEffect(() => {
    if (rows === null) return
    worldRef.current = buildWorld(resolveLocations(rows))
    nearRef.current = undefined   // paksa deteksi ulang lokasi terdekat di frame berikutnya
    hovRef.current = null
  }, [rows])

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (!worldRef.current) worldRef.current = buildWorld(resolveLocations(null))

    const resize = () => {
      const width = canvas.offsetWidth
      const height = canvas.offsetHeight
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
    }
    resize()
    window.addEventListener('resize', resize)

    // Kamera menghampiri bangunan; digeser ke kiri agar tidak tertutup kartu di kanan
    const focusLoc = (loc) => {
      followRef.current = false
      const tz = loc.type === 'church' ? 0.9 : loc.type === 'hub' ? 0.95 : 1.1
      const shift = window.innerWidth > 820 ? 210 : 0
      camRef.current.tz = tz
      camRef.current.tx = loc.x + shift / tz
      camRef.current.ty = loc.y
    }
    if (apiRef) apiRef.current = {
      zoomIn:  () => { camRef.current.tz = Math.min(2.2, camRef.current.tz * 1.25) },
      zoomOut: () => { camRef.current.tz = Math.max(0.2, camRef.current.tz / 1.25) },
      home:    () => { followRef.current = false; camRef.current.tx = 1600; camRef.current.ty = 1100; camRef.current.tz = 0.62 },
      focus:   (id) => {
        const loc = worldRef.current?.locations.find(l => l.id === id)
        if (loc) focusLoc(loc)
        return loc || null
      },
    }

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect()
      const sx = e.clientX - r.left, sy = e.clientY - r.top
      const cam = camRef.current
      const cW = canvas.width, cH = canvas.height
      const wx = (sx - cW/2) / cam.zoom + cam.x
      const wy = (sy - cH/2) / cam.zoom + cam.y

      // Drag pan
      if (dragRef.current.on && !hovRef.current) {
        const dx = (e.clientX - dragRef.current.sx) / cam.zoom
        const dy = (e.clientY - dragRef.current.sy) / cam.zoom
        cam.tx = Math.max(200, Math.min(W_WORLD-200, dragRef.current.cx - dx))
        cam.ty = Math.max(200, Math.min(H_WORLD-200, dragRef.current.cy - dy))
      }

      // Hover check
      let found = null
      worldRef.current.locations.forEach(loc => {
        if (Math.hypot(wx - loc.x, wy - loc.y) < loc.radius) found = loc.id
      })
      if (found !== hovRef.current) {
        hovRef.current = found
        setHovId(found)
        canvas.style.cursor = found ? 'pointer' : (dragRef.current.on ? 'grabbing' : 'grab')
      }
      if (found) {
        const loc = worldRef.current.locations.find(l => l.id === found)
        const lilin = loc.type === 'garden' ? candleAt(loc, prayersRef.current, wx, wy) : null
        candleHovRef.current = lilin ? lilin.id : null
        if (lilin) {
          setTip({ cx: e.clientX, cy: e.clientY, loc: {
            name: lilin.name,
            subtitle: `Permintaan doa · ${lilin.count} didoakan · ${waktuLalu(lilin.created)}`,
            description: lilin.text, accent: loc.accent,
          } })
        } else setTip({ cx: e.clientX, cy: e.clientY, loc })
      } else { candleHovRef.current = null; setTip(null) }
    }

    const onDown = (e) => {
      followRef.current = false
      dragRef.current = { on: true, sx: e.clientX, sy: e.clientY, cx: camRef.current.x, cy: camRef.current.y }
      canvas.style.cursor = 'grabbing'
    }
    const onUp = () => {
      dragRef.current.on = false
      canvas.style.cursor = hovRef.current ? 'pointer' : 'grab'
    }
    const onClick = (e) => {
      if (Math.hypot(e.clientX - dragRef.current.sx, e.clientY - dragRef.current.sy) > 5) return
      const r = canvas.getBoundingClientRect()
      const sx = e.clientX - r.left, sy = e.clientY - r.top
      const cam = camRef.current
      const wx = (sx - canvas.width/2) / cam.zoom + cam.x
      const wy = (sy - canvas.height/2) / cam.zoom + cam.y
      worldRef.current.locations.forEach(loc => {
        if (Math.hypot(wx - loc.x, wy - loc.y) < loc.radius) {
          focusLoc(loc)
          selectRef.current?.(loc)
        }
      })
    }
    const onWheel = (e) => {
      e.preventDefault()
      const f = e.deltaY > 0 ? 0.88 : 1.14
      camRef.current.tz = Math.max(0.2, Math.min(2.2, camRef.current.tz * f))
    }

    // ── Keyboard: WASD / panah untuk jalan, E untuk masuk lokasi ──
    const KEYMAP = {
      KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
      KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    }
    const typing = () => {
      const a = document.activeElement
      return !!a && ((a.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(a.type)) || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)
    }
    const interact = () => {
      const loc = worldRef.current.locations.find(l => l.id === nearRef.current)
      if (!loc) return
      focusLoc(loc)
      selectRef.current?.(loc)
    }
    interactRef.current = interact
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing()) return
      const k = KEYMAP[e.code]
      if (k) {
        const a = document.activeElement
        if (!a || a === document.body || a === canvas) e.preventDefault()
        keysRef.current[k] = true
      } else if (e.code === 'KeyE' && !e.repeat) interact()
    }
    const onKeyUp = (e) => { const k = KEYMAP[e.code]; if (k) keysRef.current[k] = false }
    const onBlur  = () => { keysRef.current = {} }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup',   onKeyUp)
    window.addEventListener('blur',    onBlur)
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false)

    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mousedown', onDown)
    canvas.addEventListener('mouseup',   onUp)
    canvas.addEventListener('click',     onClick)
    canvas.addEventListener('wheel',     onWheel, { passive: false })
    canvas.style.cursor = 'grab'

    const render = () => {
      try {
        const now = performance.now()
        const dt  = Math.min(0.05, (now - (lastRef.current || now)) / 1000)
        lastRef.current = now
        tRef.current += dt * 0.5   // 0.5 = animasi setengah kecepatan, sama di semua monitor
        const t   = tRef.current
        const cam = camRef.current
        const cW  = canvas.width, cH = canvas.height

        // ── Pemain: gerak, tabrakan, lokasi terdekat, kamera mengikuti ──
        const player = playerRef.current
        updatePlayer(player, keysRef.current, dt, worldRef.current.art.blocked)
        if (player.moving) {
          if (!followRef.current) { followRef.current = true; if (cam.tz > 1.0) cam.tz = 1.0 }
        }
        if (followRef.current) { cam.tx = player.x; cam.ty = player.y - 30 }
        const nl = nearestLocation(player, worldRef.current.locations)
        const nid = nl ? nl.id : null
        if (nid !== nearRef.current) { nearRef.current = nid; setNear(nl) }

        // Panah penunjuk arah ke tiap hub (langsung ke DOM, tanpa re-render React)
        HUB_IDS.forEach(id => {
          const el = guideEls.current[id]
          const loc = worldRef.current.locations.find(l => l.id === id)
          if (!el || !loc) return
          const ip = interactPoint(loc)
          const dx = ip.x - player.x, dy = ip.y - player.y, dist = Math.hypot(dx, dy)
          const arrow = el.querySelector('.wd-guide-arrow'), txt = el.querySelector('.wd-guide-dist')
          if (arrow) arrow.style.transform = dist < INTERACT_RANGE ? 'none' : `rotate(${Math.atan2(dx, -dy) * 180 / Math.PI}deg)`
          if (arrow) arrow.textContent = dist < INTERACT_RANGE ? '✓' : '↑'
          if (txt) txt.textContent = dist < INTERACT_RANGE ? 'Kamu di sini' : `±${Math.max(1, Math.round(dist / PLAYER_SPEED))} dtk berjalan`
        })

        // ── Multiplayer: kirim posisi sendiri, haluskan posisi anggota lain ──
        const net = presenceRef.current
        if (net) {
          const nowMs = performance.now()
          net.update(player, nowMs)
          net.step(dt, nowMs)
          if (net.remotes.size !== onlineRef.current) { onlineRef.current = net.remotes.size; setOnline(net.remotes.size) }
          if (net.status !== statusRef.current) { statusRef.current = net.status; setNetStatus(net.status) }
        }

        // Batasi zoom & posisi kamera supaya dunia selalu memenuhi layar.
        // Target dijepit memakai zoom TARGET (bukan zoom saat ini), kalau tidak target
        // tertimpa nilai yang salah saat kamera masih sedang memperbesar.
        const minZoom = Math.max(cW / W_WORLD, cH / H_WORLD)
        cam.tz = Math.max(minZoom, Math.min(2.2, cam.tz))
        if (cam.zoom < minZoom) cam.zoom = minZoom
        const hwT = cW / (2 * cam.tz), hhT = cH / (2 * cam.tz)
        cam.tx = Math.max(hwT, Math.min(W_WORLD - hwT, cam.tx))
        cam.ty = Math.max(hhT, Math.min(H_WORLD - hhT, cam.ty))
        // Smooth camera
        cam.x    += (cam.tx - cam.x) * 0.09
        cam.y    += (cam.ty - cam.y) * 0.09
        cam.zoom += (cam.tz - cam.zoom) * 0.09
        const hw = cW / (2 * cam.zoom), hh = cH / (2 * cam.zoom)
        cam.x = Math.max(hw, Math.min(W_WORLD - hw, cam.x))
        cam.y = Math.max(hh, Math.min(H_WORLD - hh, cam.y))

        ctx.clearRect(0, 0, cW, cH)
        ctx.save()
        ctx.translate(cW/2, cH/2)
        ctx.scale(cam.zoom, cam.zoom)
        ctx.translate(-cam.x, -cam.y)

        // ── Dunia ilustrasi ──
        const art = worldRef.current.art
        ctx.drawImage(art.ground, 0, 0)

        if (ENV.fences.length) drawPicketSegments(ctx, ENV.fences)
        ENV.flowers.forEach(f => drawFlower(ctx, f.x, f.y, f.c, t))
        ENV.benches.forEach(b => drawBench(ctx, b.x, b.y, b.rot))
        drawNoticeboard(ctx, ENV.noticeboard.x, ENV.noticeboard.y, t)
        drawWaterLife(ctx, ENV.ponds, FOUNTAIN, t)

        // Pohon & bangunan, diurutkan berdasarkan kedalaman
        const vw = cW / cam.zoom / 2 + 260, vh = cH / cam.zoom / 2 + 300
        const actors = [player]
        if (net) net.remotes.forEach(r => actors.push(r))
        actors.sort((a, b) => a.y - b.y)
        let ai = 0
        art.items.forEach(it => {
          while (ai < actors.length && actors[ai].y < it.y) drawPlayer(ctx, actors[ai++], t)
          if (it.tree) {
            const tr = it.tree
            if (Math.abs(tr.x - cam.x) > vw || Math.abs(tr.y - cam.y) > vh) return
            drawTree(ctx, art.sprites, tr.v, tr.x, tr.y, tr.s)
            return
          }
          if (it.sign) {
            drawLocationSign(ctx, it.sign, hovRef.current === it.sign.id || nearRef.current === it.sign.id)
            return
          }
          const loc = it.loc
          const hovered = hovRef.current === loc.id || nearRef.current === loc.id
          if (loc.type === 'church') drawChurch(ctx, loc, hovered, t)
          else if (loc.type === 'garden') drawGarden(ctx, loc, hovered, t, prayersRef.current, candleHovRef.current)
          else KOMSEL_DRAWERS[(loc.style || 0) % KOMSEL_DRAWERS.length](ctx, loc, hovered, t)
        })

        while (ai < actors.length) drawPlayer(ctx, actors[ai++], t)

        ENV.lanterns.forEach(l => drawLantern(ctx, l.x, l.y, t))

        // Cahaya senja ungu + cahaya hangat dari lentera & jendela
        drawDuskLight(ctx, art.lights, t)

        worldRef.current.locations.forEach(loc => { if (HUBS[loc.id]) drawHubMarker(ctx, loc, t, cam.zoom) })

        actors.forEach(a => drawNameTag(ctx, a))   // label nama selalu terbaca

        worldRef.current.locations.forEach(loc => { if (hovRef.current === loc.id) drawInteractionHint(ctx, loc, t) })

        ctx.restore()

        drawVignette(ctx, cW, cH)

        // ── Minimap (screen space) ──
        drawMinimap(ctx, cW, cH, cam, hovRef.current, player, worldRef.current, net ? [...net.remotes.values()] : [])

        rafId.current = requestAnimationFrame(render)
      } catch(err) {
        console.warn('WorldMap render error:', err)
        rafId.current = requestAnimationFrame(render)
      }
    }
    render()

    return () => {
      cancelAnimationFrame(rafId.current)
      if (apiRef) apiRef.current = null
      keysRef.current = {}
      dragRef.current.on = false
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mousedown', onDown)
      canvas.removeEventListener('mouseup',   onUp)
      canvas.removeEventListener('click',     onClick)
      canvas.removeEventListener('wheel',     onWheel)
      window.removeEventListener('resize',    resize)
      window.removeEventListener('keydown',   onKeyDown)
      window.removeEventListener('keyup',     onKeyUp)
      window.removeEventListener('blur',      onBlur)
    }
  }, [active, apiRef])

  return (
    <div style={{ position:'relative', width:'100%', height:'100%' }}>
      <canvas ref={canvasRef} style={{ width:'100%', height:'100%', display:'block' }} />

      {/* Tooltip */}
      {tip && (
        <div style={{
          position:'fixed', left: tip.cx+16, top: tip.cy-14,
          background:'rgba(10,6,18,0.94)',
          border:`1px solid ${tip.loc.accent || 'rgba(199,162,213,0.3)'}50`,
          borderRadius:10, padding:'10px 16px',
          pointerEvents:'none', zIndex:20,
          fontFamily:'DM Sans,sans-serif',
          boxShadow:'0 8px 24px rgba(0,0,0,0.5)'
        }}>
          <div style={{ fontSize:13, fontWeight:700, color:'#F4EEF7', marginBottom:3 }}>
            {tip.loc.name}
          </div>
          <div style={{ fontSize:10, color:tip.loc.accent||'#AAA0B5', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:5 }}>
            {tip.loc.subtitle}
          </div>
          <div style={{ fontSize:12, color:'rgba(170,160,181,0.7)', maxWidth:200, lineHeight:1.5 }}>
            {tip.loc.description}
          </div>
        </div>
      )}

      {/* Zoom (gaya LanternWick) */}
      <div className={`wd-zoom${panelOpen ? ' is-shifted' : ''}`} role="group" aria-label="Zoom peta">
        <button type="button" onClick={() => apiRef?.current?.zoomIn()} aria-label="Perbesar">+</button>
        <button type="button" onClick={() => apiRef?.current?.zoomOut()} aria-label="Perkecil">−</button>
        <button type="button" onClick={() => apiRef?.current?.home()} aria-label="Lihat seluruh desa">⌂</button>
      </div>

      {!touch && <div className="wd-hint">WASD jalan · E masuk · Scroll zoom · Klik bangunan</div>}

      {/* Panah penunjuk ke bangunan */}
      <div className="wd-guides">
        {HUB_IDS.map(id => (
          <button key={id} type="button" className="wd-guide" ref={el => { guideEls.current[id] = el }}
                  onClick={() => { const loc = apiRef?.current?.focus(id); if (loc) onLocationSelect?.(loc) }}
                  aria-label={`Menuju ${HUBS[id].badge}`}>
            <span className="wd-guide-arrow" aria-hidden="true">↑</span>
            <span className="wd-guide-txt">
              <span>{HUBS[id].badge}</span>
              <span className="wd-guide-dist"> </span>
            </span>
          </button>
        ))}
      </div>

      {/* Status multiplayer */}
      {session && (
        <div style={{
          position:'absolute', left:16, top:14, zIndex:5,
          display:'flex', alignItems:'center', gap:10,
          background:'rgba(16,10,24,0.85)', border:'1px solid rgba(199,162,213,0.18)',
          borderRadius:12, padding:'7px 12px', color:'#F4EEF7',
          fontFamily:'DM Sans,sans-serif', fontSize:12,
        }}>
          <span style={{
            width:8, height:8, borderRadius:'50%',
            background: netStatus === 'online' ? '#7ad05e' : netStatus === 'offline' ? '#a0607a' : '#d4c49b',
          }} />
          <span>{netStatus === 'offline' ? 'Multiplayer tidak aktif' : `${online} anggota lain online`}</span>
          {netStatus !== 'offline' && (
            <label style={{ display:'flex', alignItems:'center', gap:6, color:'#AAA0B5', cursor:'pointer' }}>
              <input type="checkbox" checked={visible}
                onChange={e => { setVisible(e.target.checked); e.target.blur() }} />
              Tampilkan saya
            </label>
          )}
        </div>
      )}

      {/* Prompt interaksi saat dekat sebuah lokasi */}
      {near && (() => {
        const nl = near
        return (
          <button
            onClick={() => interactRef.current?.()}
            style={{
              position:'absolute', left:'50%', bottom:touch ? 190 : 28, transform:'translateX(-50%)',
              display:'flex', alignItems:'center', gap:12,
              background:'rgba(16,10,24,0.92)', color:'#F4EEF7',
              border:`1px solid ${nl.accent || '#C7A2D5'}`, borderRadius:14,
              padding:'10px 18px', cursor:'pointer',
              fontFamily:'DM Sans,sans-serif', fontSize:14, fontWeight:600,
              boxShadow:'0 8px 28px rgba(0,0,0,0.5)',
            }}>
            <span style={{
              display:'inline-flex', alignItems:'center', justifyContent:'center',
              width:28, height:28, borderRadius:7, background:'#C7A2D5', color:'#100A18',
              fontWeight:800, boxShadow:'0 3px 0 #655080',
            }}>E</span>
            Masuk — {nl.name}
          </button>
        )
      })()}

      {/* D-pad untuk layar sentuh */}
      {touch && (() => {
        const hold = (k, v) => () => { keysRef.current[k] = v }
        const btn = (k, label, col, row) => (
          <button
            key={k}
            onPointerDown={hold(k, true)} onPointerUp={hold(k, false)}
            onPointerLeave={hold(k, false)} onPointerCancel={hold(k, false)}
            onContextMenu={e => e.preventDefault()}
            style={{
              gridColumn:col, gridRow:row, width:54, height:54, borderRadius:14,
              background:'rgba(16,10,24,0.82)', color:'#F4EEF7', fontSize:22,
              border:'1px solid rgba(199,162,213,0.35)', touchAction:'none',
              userSelect:'none', WebkitUserSelect:'none',
            }}>{label}</button>
        )
        return (
          <div style={{ position:'absolute', left:16, bottom:active ? 96 : 24, display:'grid',
                        gridTemplateColumns:'repeat(3,54px)', gridTemplateRows:'repeat(2,54px)', gap:6 }}>
            {btn('up','▲',2,1)}{btn('left','◀',1,2)}{btn('down','▼',2,2)}{btn('right','▶',3,2)}
          </div>
        )
      })()}
    </div>
  )
}
