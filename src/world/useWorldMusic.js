// src/world/useWorldMusic.js
// Musik latar World. Browser melarang suara otomatis, jadi musik baru mulai setelah klik/tekan tombol
// pertama. Pilihan (nyala/mati, volume) diingat. Musik hanya terdengar saat berada di World.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createMusic } from './audio/music'

const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k, v) => { try { localStorage.setItem(k, String(v)) } catch { /* abaikan */ } }

export function useWorldMusic(active) {
  const [on, setOn] = useState(() => read('world_music') !== '0')
  const [volume, setVol] = useState(() => { const v = parseFloat(read('world_music_vol')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5 })
  const player = useRef(null), volRef = useRef(volume), wantRef = useRef(false)

  const ensure = useCallback(() => {
    if (!player.current) { player.current = createMusic(); player.current.setVolume(volRef.current) }
    return player.current
  }, [])
  const begin = useCallback(() => { if (wantRef.current) { try { ensure().start() } catch (e) { console.warn('Musik tidak bisa diputar:', e) } } }, [ensure])

  // nyala/mati mengikuti pilihan pengguna dan apakah World sedang tampil
  useEffect(() => {
    wantRef.current = on && active
    if (!wantRef.current) { player.current?.stop(1.4); return }
    if (player.current?.playing) return
    // menunggu gerakan pertama pengguna (kebijakan autoplay browser)
    const go = () => { cleanup(); begin() }
    const cleanup = () => { window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go) }
    window.addEventListener('pointerdown', go); window.addEventListener('keydown', go)
    return cleanup
  }, [on, active, begin])

  useEffect(() => {
    const onVis = () => { if (document.hidden) player.current?.suspend(); else player.current?.resume() }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  useEffect(() => () => { player.current?.destroy(); player.current = null }, [])

  const toggle = useCallback(() => {
    const next = !on
    write('world_music', next ? '1' : '0')
    wantRef.current = next && active
    setOn(next)
    if (next && active) begin()      // klik ini sendiri adalah gerakan pengguna → boleh langsung bunyi
  }, [on, active, begin])
  const setVolume = useCallback((v) => { volRef.current = v; setVol(v); write('world_music_vol', v); player.current?.setVolume(v) }, [])

  return { on, volume, toggle, setVolume }
}
