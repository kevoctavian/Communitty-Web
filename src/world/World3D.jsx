// src/world/World3D.jsx
// Dunia 3D low-poly bergaya LanternWick. Antarmuka (props) sama dengan WorldMap 2D,
// jadi WorldPage bisa memakai salah satunya.
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../supabase'
import { createPlayer, updatePlayer, nearestLocation, interactPoint, INTERACT_RANGE, PLAYER_SPEED } from './player'
import { createPresence } from './presence'
import { resolveLocations, buildRoads, fetchKomselRows } from './worldData'
import { layoutCandles, CANDLE_MAX } from './villageArt'
import { characterLook } from './characters'
import { HUBS, HUB_IDS } from './hubs'
import { createEngine } from '../world3d/engine'
import { seasonFor, seasonOverride, nextChange, fmtTanggal } from '../world3d/seasons'
import { buildingInfo } from '../world3d/models'
import { W as WW, H as WH } from '../world3d/layout'
import './worldUi.css'

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
}
const typing = () => {
  const a = document.activeElement
  return !!a && ((a.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(a.type)) || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }

export default function World3D({ onLocationSelect, komselRows, session, active = true, apiRef, panelOpen = false, charId, onFail }) {
  const hostRef = useRef(null), canvasRef = useRef(null), labelsRef = useRef(null), miniRef = useRef(null)
  const engRef = useRef(null), worldRef = useRef(null)
  const playerRef = useRef(createPlayer(1460, 1480))
  const keysRef = useRef({}), followRef = useRef(false)
  const nearRef = useRef(undefined), interactRef = useRef(null)
  const selectRef = useRef(onLocationSelect)
  const charRef = useRef(charId), guideEls = useRef({})
  const labelEls = useRef(new Map()), tagEls = useRef(new Map())
  const presenceRef = useRef(null), onlineRef = useRef(0), statusRef = useRef('connecting')
  const [near, setNear] = useState(null)
  const [online, setOnline] = useState(0)
  const [netStatus, setNetStatus] = useState('connecting')
  const [touch, setTouch] = useState(false)
  const [visible, setVisible] = useState(() => { try { return localStorage.getItem('world_visible') !== '0' } catch { return true } })
  const visibleRef = useRef(visible)
  const userId = session?.user?.id
  const [fetchedRows, setFetchedRows] = useState(null)
  const rows = komselRows ?? fetchedRows
  const [engineReady, setEngineReady] = useState(false)

  // Musim mengikuti tanggal (WIB). Dicek ulang tiap menit; ?season=... untuk pratinjau.
  const [season, setSeason] = useState(() => seasonOverride() || seasonFor(new Date()))
  const seasonRef = useRef(season)
  useEffect(() => {
    const t = setInterval(() => { const s = seasonOverride() || seasonFor(new Date()); setSeason(prev => (prev.id === s.id ? prev : s)) }, 60000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { seasonRef.current = season; engRef.current?.setSeason(season.id) }, [season, engineReady])
  const seasonHint = useMemo(() => {
    if (seasonOverride()) return 'Pratinjau musim (?season=)'
    const n = nextChange(new Date())
    return n ? `Berganti ke ${n.to.nama} pada ${fmtTanggal(n.wib)} (WIB)` : season.nama
  }, [season])

  useEffect(() => { selectRef.current = onLocationSelect })

  // ── data: komsel, lilin doa, multiplayer (sama seperti versi 2D) ──
  useEffect(() => {
    if (komselRows) return
    let dead = false
    fetchKomselRows(supabase).then(r => { if (!dead) setFetchedRows(r) }).catch(e => console.warn('Komsel memakai data bawaan:', e))
    return () => { dead = true }
  }, [komselRows])

  useEffect(() => {
    if (!userId) return
    let dead = false
    const load = async () => {
      const { data, error } = await supabase.from('prayer_requests')
        .select('id, nama_user, is_anonymous, isi_doa, pray_count, created_at')
        .eq('status', 'active').order('created_at', { ascending: false }).limit(CANDLE_MAX)
      if (!dead && !error && data) engRef.current?.setCandles(layoutCandles(data))
    }
    load()
    const timer = setInterval(load, 45000)
    const onVis = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVis)
    return () => { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVis) }
  }, [userId, engineReady])

  useEffect(() => {
    if (!userId) return
    let dead = false, net = null
    ;(async () => {
      let nama = 'Anggota', komsel = ''
      try {
        const { data: prof } = await supabase.from('profiles').select('nama, komsel_id').eq('id', userId).maybeSingle()
        if (prof?.nama) nama = prof.nama
        if (prof?.komsel_id) { const { data: k } = await supabase.from('komsel').select('nama').eq('id', prof.komsel_id).maybeSingle(); if (k?.nama) komsel = k.nama }
      } catch { /* nama bawaan */ }
      if (dead) return
      playerRef.current.name = nama.slice(0, 18); playerRef.current.komsel = komsel.slice(0, 24)
      net = createPresence({ client: supabase, userId, nama: nama.slice(0, 18), komsel: komsel.slice(0, 24), visible: visibleRef.current, char: charRef.current })
      presenceRef.current = net
    })()
    return () => { dead = true; net?.destroy(); presenceRef.current = null }
  }, [userId])

  useEffect(() => {
    charRef.current = charId
    playerRef.current.look = characterLook(charId)
    presenceRef.current?.setChar?.(charId)
  }, [charId])

  useEffect(() => {
    visibleRef.current = visible
    presenceRef.current?.setVisible(visible)
    try { localStorage.setItem('world_visible', visible ? '1' : '0') } catch { /* abaikan */ }
  }, [visible])

  // ── mesin 3D: dibuat sekali ──
  useEffect(() => {
    const canvas = canvasRef.current, host = hostRef.current
    if (!canvas || !host) return
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
    let eng
    try { eng = createEngine({ canvas, coarse, season: seasonRef.current.id }) } catch (e) { console.warn('WebGL gagal, pindah ke peta 2D:', e); onFail?.(); return }
    engRef.current = eng
    const first = resolveLocations(null)
    worldRef.current = { locations: first, ...eng.setWorld(first, buildRoads(first)) }
    eng.home(); eng.focus({ x: 1600, y: 1250, type: 'plaza' }, 0); eng.zoomBy(1.8)
    const ro = new ResizeObserver(() => { const r = host.getBoundingClientRect(); eng.resize(Math.max(1, r.width), Math.max(1, r.height)) })
    ro.observe(host)
    const r0 = host.getBoundingClientRect(); eng.resize(Math.max(1, r0.width), Math.max(1, r0.height))
    const ready = requestAnimationFrame(() => setEngineReady(true))
    return () => { cancelAnimationFrame(ready); ro.disconnect(); eng.dispose(); engRef.current = null; setEngineReady(false) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── bangun ulang dunia saat daftar komsel berubah ──
  useEffect(() => {
    const eng = engRef.current
    if (!eng || rows === null) return
    const locs = resolveLocations(rows)
    worldRef.current = { locations: locs, ...eng.setWorld(locs, buildRoads(locs)) }
    nearRef.current = undefined
  }, [rows, engineReady])

  // label bangunan (pil bernomor ala LanternWick)
  useEffect(() => {
    const box = labelsRef.current, w = worldRef.current
    if (!box || !w || !engineReady) return
    box.replaceChildren(); labelEls.current.clear()
    w.locations.forEach(loc => {
      const hub = HUBS[loc.id]
      const b = el('button', 'w3-label'); b.type = 'button'
      b.append(el('b', null, hub ? hub.number : (loc.name || '?').trim().charAt(0).toUpperCase()), el('span', null, hub ? hub.badge : loc.name))
      b.addEventListener('click', () => { const l = apiRef?.current?.focus(loc.id); if (l) selectRef.current?.(l) })
      box.appendChild(b); labelEls.current.set(loc.id, { el: b, loc, h: buildingInfo(loc).label })
    })
  }, [rows, engineReady, apiRef])

  // ── input + loop ──
  useEffect(() => {
    const eng = engRef.current, canvas = canvasRef.current
    if (!active || !eng || !canvas) return
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false)
    const shiftPx = () => (window.innerWidth > 820 ? 210 : 0)

    if (apiRef) apiRef.current = {
      zoomIn: () => eng.zoomBy(1 / 1.25), zoomOut: () => eng.zoomBy(1.25),
      home: () => { followRef.current = false; eng.home() },
      focus: (id) => {
        const loc = worldRef.current?.locations.find(l => l.id === id)
        if (loc) { followRef.current = false; eng.focus(loc, shiftPx()) }
        return loc || null
      },
    }
    const interact = () => {
      const loc = worldRef.current?.locations.find(l => l.id === nearRef.current)
      if (!loc) return
      followRef.current = false; eng.focus(loc, shiftPx()); selectRef.current?.(loc)
    }
    interactRef.current = interact

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing()) return
      const k = KEYMAP[e.code]
      if (k) { const a = document.activeElement; if (!a || a === document.body || a === canvas) e.preventDefault(); keysRef.current[k] = true }
      else if (e.code === 'KeyE' && !e.repeat) interact()
    }
    const onKeyUp = (e) => { const k = KEYMAP[e.code]; if (k) keysRef.current[k] = false }
    const onBlur = () => { keysRef.current = {} }
    window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur)

    // geser (drag) · cubit (pinch) · klik bangunan
    const ptrs = new Map(); let moved = 0, pinch = 0
    const onDown = (e) => { canvas.setPointerCapture?.(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; pinch = 0; canvas.style.cursor = 'grabbing' }
    const onMove = (e) => {
      const p = ptrs.get(e.pointerId)
      if (!p) { canvas.style.cursor = eng.pick(e.clientX, e.clientY) ? 'pointer' : 'grab'; return }
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y)
        p.x = e.clientX; p.y = e.clientY
        const [c, d] = [...ptrs.values()]; const d1 = Math.hypot(c.x - d.x, c.y - d.y)
        if (pinch && d1 > 0) eng.zoomBy(pinch / d1)
        pinch = d1 || d0; moved = 99; return
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy)
      if (moved > 6) { followRef.current = false; eng.pan(dx, dy) }
    }
    const onUp = (e) => {
      const had = ptrs.delete(e.pointerId); canvas.style.cursor = 'grab'
      if (had && ptrs.size === 0 && moved <= 6) {
        const id = eng.pick(e.clientX, e.clientY)
        const loc = id && worldRef.current?.locations.find(l => l.id === id)
        if (loc) { followRef.current = false; eng.focus(loc, shiftPx()); selectRef.current?.(loc) }
      }
    }
    const onWheel = (e) => { e.preventDefault(); eng.zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12) }
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.style.cursor = 'grab'

    let raf = 0, last = performance.now(), t = 0, frameNo = 0
    const render = (now) => {
      raf = requestAnimationFrame(render)
      try {
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
        const w = worldRef.current; if (!w) return
        const player = playerRef.current
        updatePlayer(player, keysRef.current, dt, eng.blocked)
        if (player.moving) followRef.current = true

        const nl = nearestLocation(player, w.locations)
        const nid = nl ? nl.id : null
        if (nid !== nearRef.current) { nearRef.current = nid; setNear(nl) }

        HUB_IDS.forEach(id => {
          const g = guideEls.current[id], loc = w.locations.find(l => l.id === id)
          if (!g || !loc) return
          const ip = interactPoint(loc), dx = ip.x - player.x, dy = ip.y - player.y, dist = Math.hypot(dx, dy)
          const arrow = g.querySelector('.wd-guide-arrow'), txt = g.querySelector('.wd-guide-dist')
          if (arrow) { arrow.style.transform = dist < INTERACT_RANGE ? 'none' : `rotate(${Math.atan2(dx, -dy) * 180 / Math.PI}deg)`; arrow.textContent = dist < INTERACT_RANGE ? '✓' : '↑' }
          if (txt) txt.textContent = dist < INTERACT_RANGE ? 'Kamu di sini' : `±${Math.max(1, Math.round(dist / PLAYER_SPEED))} dtk berjalan`
        })

        const net = presenceRef.current
        if (net) {
          const nowMs = performance.now(); net.update(player, nowMs); net.step(dt, nowMs)
          if (net.remotes.size !== onlineRef.current) { onlineRef.current = net.remotes.size; setOnline(net.remotes.size) }
          if (net.status !== statusRef.current) { statusRef.current = net.status; setNetStatus(net.status) }
        }

        eng.frame(dt, t, { player, charSig: charRef.current || 'default', remotes: net?.remotes, follow: followRef.current, near: nl })

        // label bangunan
        const sel = nid
        labelEls.current.forEach(({ el: e, loc, h }) => {
          const info = buildingInfo(loc)
          const p = eng.project(loc.x, loc.y + info.dz, h)
          e.style.display = p.visible ? '' : 'none'
          e.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`
          e.classList.toggle('is-near', loc.id === sel)
        })
        // kartu nama (aku + anggota lain). Teks diisi lewat textContent (aman dari XSS).
        const tags = tagEls.current, box = labelsRef.current, seen = new Set()
        const tag = (key, name, komsel, x, y) => {
          if (!name) return
          seen.add(key)
          let e = tags.get(key)
          if (!e) { e = el('div', 'w3-tag'); e.append(el('span', 'w3-tag-name'), el('span', 'w3-tag-komsel')); box?.appendChild(e); tags.set(key, e) }
          const n = e.firstChild, k = e.lastChild
          if (n.textContent !== name) n.textContent = name
          const kt = komsel || ''
          if (k.textContent !== kt) { k.textContent = kt; k.style.display = kt ? '' : 'none' }
          const p = eng.project(x, y, 1.9)
          e.style.display = p.visible ? '' : 'none'
          e.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`
        }
        tag('me', player.name, player.komsel, player.x, player.y)
        net?.remotes.forEach((r, id) => tag(id, r.name, r.komsel, r.x, r.y))
        tags.forEach((e, k) => { if (!seen.has(k)) { e.remove(); tags.delete(k) } })

        if (++frameNo % 3 === 0) drawMinimap(miniRef.current, eng, w, player, net)
      } catch (err) { console.error('World3D frame error:', err) }
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      if (apiRef) apiRef.current = null
      keysRef.current = {}
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur)
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [active, apiRef, engineReady])

  return (
    <div ref={hostRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
      <div ref={labelsRef} className="w3-labels" />

      <div className={`wd-zoom${panelOpen ? ' is-shifted' : ''}`} role="group" aria-label="Zoom peta">
        <button type="button" onClick={() => apiRef?.current?.zoomIn()} aria-label="Perbesar">+</button>
        <button type="button" onClick={() => apiRef?.current?.zoomOut()} aria-label="Perkecil">−</button>
        <button type="button" onClick={() => apiRef?.current?.home()} aria-label="Lihat seluruh desa">⌂</button>
      </div>

      {!touch && <div className="wd-hint">Seret untuk melihat sekitar · WASD jalan · Scroll zoom · Klik bangunan</div>}

      <div className="wd-guides">
        {HUB_IDS.map(id => (
          <button key={id} type="button" className="wd-guide" ref={e => { guideEls.current[id] = e }}
                  onClick={() => { const loc = apiRef?.current?.focus(id); if (loc) onLocationSelect?.(loc) }}
                  aria-label={`Menuju ${HUBS[id].badge}`}>
            <span className="wd-guide-arrow" aria-hidden="true">↑</span>
            <span className="wd-guide-txt"><span>{HUBS[id].badge}</span><span className="wd-guide-dist"> </span></span>
          </button>
        ))}
      </div>

      <canvas ref={miniRef} className="wd-mini" width={150} height={110} aria-hidden="true" />

      {session && (
        <div className="wd-status">
          <span className={`wd-led is-${netStatus}`} />
          <span>{netStatus === 'offline' ? 'Multiplayer tidak aktif' : `${online} anggota lain online`}</span>
          <span className="wd-season" title={seasonHint}>{season.icon} {season.nama}</span>
          {netStatus !== 'offline' && (
            <label className="wd-status-opt">
              <input type="checkbox" checked={visible} onChange={e => { setVisible(e.target.checked); e.target.blur() }} /> Tampilkan saya
            </label>
          )}
        </div>
      )}

      {near && (
        <button type="button" className={`wd-prompt${touch ? ' is-touch' : ''}`} onClick={() => interactRef.current?.()}>
          <kbd>E</kbd> Masuk — {near.name}
        </button>
      )}

      {touch && (() => {
        const hold = (k, v) => () => { keysRef.current[k] = v }
        const btn = (k, label, col, row) => (
          <button key={k} type="button" className="wd-dpad-btn" style={{ gridColumn: col, gridRow: row }}
                  onPointerDown={hold(k, true)} onPointerUp={hold(k, false)} onPointerLeave={hold(k, false)} onPointerCancel={hold(k, false)}
                  onContextMenu={e => e.preventDefault()} aria-label={k}>{label}</button>
        )
        return <div className="wd-dpad">{btn('up', '▲', 2, 1)}{btn('left', '◀', 1, 2)}{btn('down', '▼', 2, 2)}{btn('right', '▶', 3, 2)}</div>
      })()}
    </div>
  )
}

// Peta mini: sungai, jalan, bangunan, pemain, dan kotak area yang terlihat
function drawMinimap(cv, eng, w, player, net) {
  const ctx = cv?.getContext('2d'); if (!ctx) return
  const W = cv.width, H = cv.height, sx = W / WW, sy = H / WH
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(122,170,60,0.95)'; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#3aa7e8'; ctx.lineWidth = 3; ctx.beginPath()
  ;[[-200, 2125], [600, 2150], [1200, 2112], [1800, 2160], [2500, 2122], [3400, 2160]].forEach(([x, y], i) => i ? ctx.lineTo(x * sx, y * sy) : ctx.moveTo(x * sx, y * sy))
  ctx.stroke()
  ctx.strokeStyle = 'rgba(214,190,170,0.9)'; ctx.lineWidth = 1.2
  w.locations.forEach(l => { ctx.beginPath(); ctx.moveTo(1600 * sx, 1180 * sy); ctx.lineTo(l.x * sx, l.y * sy); ctx.stroke() })
  w.locations.forEach(l => {
    const hub = HUBS[l.id]
    ctx.fillStyle = hub ? '#8a2a50' : l.type === 'garden' ? '#e8a8c0' : '#7a4a22'
    ctx.beginPath(); ctx.arc(l.x * sx, l.y * sy, hub ? 4.5 : 3, 0, Math.PI * 2); ctx.fill()
  })
  net?.remotes.forEach(r => { ctx.fillStyle = '#2a86c0'; ctx.beginPath(); ctx.arc(r.x * sx, r.y * sy, 2.4, 0, Math.PI * 2); ctx.fill() })
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8a2a50'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.arc(player.x * sx, player.y * sy, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  const v = eng.visibleExtent()
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2
  ctx.strokeRect((v.cx - v.w / 2) * 100 * sx, (v.cz - v.h / 2) * 100 * sy, v.w * 100 * sx, v.h * 100 * sy)
}
