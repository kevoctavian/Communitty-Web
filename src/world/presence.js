// src/world/presence.js
// Melihat anggota lain berjalan di peta secara real-time lewat Supabase Realtime.
//
//  - Posisi dikirim lewat Broadcast (ringan, tidak disimpan di database).
//  - Presence dipakai untuk tahu siapa yang keluar (leave).
//  - Channel PRIVAT: hanya pengguna yang login dan lolos kebijakan RLS pada
//    realtime.messages (lihat supabase-realtime-world.sql) yang bisa ikut.
//  - Hanya posisi di dunia virtual + nama yang dikirim. Tidak ada lokasi nyata.

import { characterLook, isCharId } from './characters'

export const CHANNEL = 'world:main'

const MOVE_INTERVAL = 180      // ms antar pesan saat bergerak (~5 pesan/detik)
const HEARTBEAT = 2000         // ms antar pesan saat diam (supaya pendatang baru melihat kita)
const STALE_AFTER = 7000       // ms tanpa kabar → dianggap sudah pergi
const MAX_REMOTES = 40         // batas pemain lain yang digambar
const DIRS = ['up', 'down', 'left', 'right']
const WORLD_W = 3200, WORLD_H = 2200

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)

// Tampilan unik per anggota (warna tunik & rambut) dari id-nya
const HAIRS = ['#3a2230', '#5a3a22', '#1f1a24', '#7a4a2c', '#8a6a3a', '#2a2a40']
export function lookFor(id) {
  const h = Math.abs(hash(id))
  const hue = h % 360
  return {
    c1: `hsl(${hue},48%,44%)`, c2: `hsl(${hue},52%,28%)`, trim: `hsl(${(hue + 40) % 360},60%,78%)`,
    hair: HAIRS[(h >> 3) % HAIRS.length],
  }
}

export function createPresence({ client, userId, nama, komsel, visible, char }) {
  const remotes = new Map()
  let charId = isCharId(char) ? char : null
  let status = 'connecting'          // 'connecting' | 'online' | 'offline'
  let show = !!visible
  let last = { x: -1, y: -1, d: '', m: false }
  let lastAt = 0
  let destroyed = false

  const channel = client.channel(CHANNEL, {
    config: { private: true, broadcast: { self: false }, presence: { key: userId } },
  })

  channel.on('broadcast', { event: 'pos' }, ({ payload }) => {
    if (!payload || payload.id === userId || typeof payload.id !== 'string') return
    const x = Number(payload.x), y = Number(payload.y)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    let r = remotes.get(payload.id)
    if (!r) {
      if (remotes.size >= MAX_REMOTES) return
      r = { id: payload.id, x: clamp(x, 0, WORLD_W), y: clamp(y, 0, WORLD_H), dir: 'down', walk: 0, moving: false, look: lookFor(payload.id), first: true }
      remotes.set(payload.id, r)
    }
    r.tx = clamp(x, 0, WORLD_W); r.ty = clamp(y, 0, WORLD_H)
    if (DIRS.includes(payload.d)) r.dir = payload.d
    if (isCharId(payload.c)) { if (r.char !== payload.c) { r.char = payload.c; r.look = characterLook(payload.c) } }
    r.name = String(payload.n || 'Anggota').slice(0, 18)
    r.komsel = String(payload.k || '').slice(0, 24)
    r.seen = performance.now()
  })

  channel.on('presence', { event: 'leave' }, ({ key }) => { remotes.delete(key) })

  channel.subscribe(async (s) => {
    if (destroyed) return
    if (s === 'SUBSCRIBED') {
      status = 'online'
      if (show) { try { await channel.track({ nama }) } catch { /* abaikan */ } }
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
      status = 'offline'
    }
  })

  return {
    get status() { return status },
    get visible() { return show },
    remotes,
    count: () => remotes.size,

    setChar(c) { charId = isCharId(c) ? c : null; last = { x: -1, y: -1, d: '', m: false } },

    setVisible(v) {
      show = !!v
      if (status !== 'online') return
      if (show) channel.track({ nama }).catch(() => {})
      else { channel.untrack().catch(() => {}); last = { x: -1, y: -1, d: '', m: false } }
    },

    // Panggil tiap frame dengan state pemain lokal; kirim hanya bila perlu
    update(player, now) {
      if (!show || status !== 'online') return
      const x = Math.round(player.x), y = Math.round(player.y)
      const changed = Math.hypot(x - last.x, y - last.y) > 3 || player.dir !== last.d || !!player.moving !== last.m
      if ((changed && now - lastAt >= MOVE_INTERVAL) || now - lastAt >= HEARTBEAT) {
        last = { x, y, d: player.dir, m: !!player.moving }
        lastAt = now
        channel.send({ type: 'broadcast', event: 'pos', payload: { id: userId, n: nama, k: komsel || '', x, y, d: player.dir, c: charId } })
          .catch(() => {})
      }
    },

    // Halus-kan gerak pemain lain & buang yang sudah lama tidak ada kabar
    step(dt, now) {
      remotes.forEach((r, id) => {
        if (now - r.seen > STALE_AFTER) { remotes.delete(id); return }
        if (r.first) { r.x = r.tx; r.y = r.ty; r.first = false }
        const dx = r.tx - r.x, dy = r.ty - r.y, dist = Math.hypot(dx, dy)
        if (dist > 700) { r.x = r.tx; r.y = r.ty; r.moving = false; return }
        const k = 1 - Math.exp(-dt * 8)
        const nx = r.x + dx * k, ny = r.y + dy * k
        const moved = Math.hypot(nx - r.x, ny - r.y)
        r.x = nx; r.y = ny
        r.moving = dist > 4
        if (r.moving) {
          r.walk += moved * 0.06
          if (Math.abs(dx) > Math.abs(dy) + 6) r.dir = dx > 0 ? 'right' : 'left'
          else if (Math.abs(dy) > Math.abs(dx) + 6) r.dir = dy > 0 ? 'down' : 'up'
        } else r.walk *= 0.8
      })
    },

    destroy() {
      destroyed = true
      try { client.removeChannel(channel) } catch { /* abaikan */ }
      remotes.clear()
    },
  }
}