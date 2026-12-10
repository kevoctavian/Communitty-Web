// src/pages/WorldPage.jsx
// World = navigasi utama. Bangunan hub menggantikan navbar:
//   01 AbbaYouth Palem  → Check-in, Doa, Riwayat, Streak
//   02 Balai Komunitas  → Komsel, Profil
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import WorldMap from '../world/WorldMap'
import PlacePanel from '../world/PlacePanel'
import HubPanel from '../world/HubPanel'
import QuestPanel from '../world/QuestPanel'
import CharacterPicker from '../world/CharacterPicker'
import { HUBS } from '../world/hubs'
import { TARGET_HUB } from '../world/quests'
import { loadChar, saveChar, fetchRemoteChar, saveRemoteChar } from '../world/characters'
import { useWorldMusic } from '../world/useWorldMusic'

// Dunia 3D (three.js) dimuat terpisah. Bila gagal (WebGL tidak ada / error), otomatis memakai peta 2D.
const World3D = lazy(() => import('../world/World3D'))
class Guard extends Component {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e) { console.warn('Dunia 3D gagal dimuat, memakai peta 2D:', e); this.props.onFail?.() }
  render() { return this.state.err ? null : this.props.children }
}
const wantsFlat = () => {
  try { if (new URLSearchParams(window.location.search).get('world') === '2d') return true } catch { /* abaikan */ }
  try { const c = document.createElement('canvas'); return !(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))) } catch { return true }
}

export default function WorldPage({ session, embedded = false, active = true, onNavigate, quests, stats }) {
  const uid = session?.user?.id
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [questOpen, setQuestOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 900)
  const [charId, setCharId] = useState(() => loadChar(uid))
  const [charReady, setCharReady] = useState(() => !!loadChar(uid))   // tahu pasti sudah punya/belum
  const [pickerOpen, setPickerOpen] = useState(false)
  const apiRef = useRef(null)
  const music = useWorldMusic(active)
  const [flat, setFlat] = useState(wantsFlat)   // true = peta 2D

  // Karakter di akun menang atas penyimpanan lokal (supaya sama di semua perangkat).
  // Belum ada di akun tapi ada di perangkat ini → kirim ke akun.
  useEffect(() => {
    if (!uid) return
    let dead = false
    fetchRemoteChar(uid).then(remote => {
      if (dead) return
      const local = loadChar(uid)
      if (remote) { saveChar(uid, remote); setCharId(remote) }
      else if (local) saveRemoteChar(uid, local)
      setCharReady(true)
    })
    return () => { dead = true }
  }, [uid])

  const openHub = useCallback((id) => {
    const loc = apiRef.current?.focus(id)
    if (loc) setSelectedLocation(loc)
  }, [])

  const enterFeature = (location) => {
    if (location.type === 'garden' && location.id === 'prayer-garden') onNavigate?.('prayer')
    else if (location.type === 'komsel') onNavigate?.('komsel')
  }
  const getFeatureLabel = (location) => {
    if (location.type === 'garden' && location.id === 'prayer-garden') return 'Buka Prayer Wall'
    if (location.type === 'komsel') return 'Buka Komsel'
    return null
  }

  const goQuest = (q) => openHub(TARGET_HUB[q.target] || 'abbayouth-palem')

  const pick = (id) => { saveChar(uid, id); setCharId(id); setPickerOpen(false); saveRemoteChar(uid, id) }

  const hub = selectedLocation && HUBS[selectedLocation.id]
  const pillHub = (id) => `wd-pill${selectedLocation?.id === id ? ' is-on' : ''}`

  return (
    <div style={{
      width: embedded ? '100%' : '100vw', height: embedded ? '100%' : '100vh',
      background: '#100A18', position: 'relative', overflow: 'hidden', fontFamily: 'DM Sans, sans-serif',
    }}>
      {/* Semua HUD berada di bawah topbar (58px + garis) */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: embedded ? 59 : 0 }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        {flat ? (
          <WorldMap onLocationSelect={setSelectedLocation} session={session} active={active}
                    apiRef={apiRef} panelOpen={!!selectedLocation} charId={charId} />
        ) : (
          <Guard onFail={() => setFlat(true)}>
            <Suspense fallback={<div className="wd-loading">Memuat desa…</div>}>
              <World3D onLocationSelect={setSelectedLocation} session={session} active={active}
                       apiRef={apiRef} panelOpen={!!selectedLocation} charId={charId} onFail={() => setFlat(true)} />
            </Suspense>
          </Guard>
        )}
      </div>

      {/* Pill navigasi: pengganti navbar */}
      <nav className="wd-nav" aria-label="Menuju bangunan">
        <button type="button" className={pillHub('abbayouth-palem')} onClick={() => openHub('abbayouth-palem')}>
          <span aria-hidden="true">✦</span><span>Check-in <span className="wd-lbl-long">& Doa</span></span>
        </button>
        <button type="button" className={pillHub('balai-komunitas')} onClick={() => openHub('balai-komunitas')}>
          <span aria-hidden="true">◈</span><span>Komsel <span className="wd-lbl-long">& Profil</span></span>
        </button>
        <span className="wd-sep" aria-hidden="true" />
        {quests && (
          <button type="button" className={`wd-pill${questOpen ? ' is-on' : ''}`} onClick={() => setQuestOpen(o => !o)}
                  aria-expanded={questOpen}>
            <span aria-hidden="true">📜</span><span className="wd-lbl-long">Quest</span>
            <span className={`wd-count${quests.allDone ? ' is-full' : ''}`}>{quests.count}/{quests.total}</span>
          </button>
        )}
        <button type="button" className="wd-pill" onClick={() => setPickerOpen(true)} aria-label="Ganti karakter">
          <span aria-hidden="true">🙂</span><span className="wd-lbl-long">Karakter</span>
        </button>
        <button type="button" className={`wd-pill${music.on ? ' is-on' : ''}`} onClick={music.toggle}
                aria-pressed={music.on} aria-label={music.on ? 'Matikan musik latar' : 'Nyalakan musik latar'}>
          <span aria-hidden="true">{music.on ? '🎵' : '🔇'}</span><span className="wd-lbl-long">Musik</span>
        </button>
        {music.on && (
          <input type="range" className="wd-vol" min="0" max="1" step="0.05" value={music.volume}
                 onChange={e => music.setVolume(parseFloat(e.target.value))} aria-label="Volume musik" />
        )}
      </nav>

      {questOpen && quests && <QuestPanel quests={quests} onGo={goQuest} onClose={() => setQuestOpen(false)} />}

      {selectedLocation && (hub ? (
        <HubPanel
          key={selectedLocation.id}
          location={selectedLocation} session={session} stats={stats} quests={quests}
          onOpenRoom={(room) => onNavigate?.(room)}
          onNext={() => openHub(hub.next)}
          onClose={() => setSelectedLocation(null)}
        />
      ) : (
        <PlacePanel
          key={selectedLocation.id}
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
          onEnter={() => enterFeature(selectedLocation)}
          featureLabel={getFeatureLabel(selectedLocation)}
          onNextHub={() => openHub('abbayouth-palem')}
        />
      ))}

      {(pickerOpen || (charReady && !charId)) && (
        <CharacterPicker current={charId} firstTime={!charId} onPick={pick} onClose={() => setPickerOpen(false)} />
      )}
      </div>
    </div>
  )
}
