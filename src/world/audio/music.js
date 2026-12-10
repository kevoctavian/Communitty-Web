// src/world/audio/music.js
// Satu antarmuka untuk dua sumber musik:
//  - bila TRACKS (musicConfig.js) berisi berkas, memutar berkas itu bergantian (acak, mengalun);
//  - bila kosong, memutar jazz rohani generatif dari synth.js (orisinal, tanpa hak cipta).
import { TRACKS } from './musicConfig'
import { createJazzPlayer } from './synth'

function createFilePlayer(tracks) {
  const a = new Audio(); a.preload = 'auto'
  let idx = Math.floor(Math.random() * tracks.length), vol = 0.5, playing = false, fade = null
  const load = () => { a.src = tracks[idx % tracks.length] }
  a.addEventListener('ended', () => { idx++; load(); if (playing) a.play().catch(() => {}) })
  const ramp = (to, ms, done) => {
    clearInterval(fade)
    const from = a.volume, steps = Math.max(1, Math.round(ms / 50)); let i = 0
    fade = setInterval(() => { i++; a.volume = Math.min(1, Math.max(0, from + (to - from) * (i / steps))); if (i >= steps) { clearInterval(fade); done?.() } }, 50)
  }
  load(); a.volume = 0
  return {
    get playing() { return playing },
    start() { playing = true; a.play().catch(() => {}); ramp(vol, 1500) },
    stop(f = 1.6) { playing = false; ramp(0, f * 1000, () => a.pause()) },
    setVolume(v) { vol = Math.min(1, Math.max(0, v)); if (playing) ramp(vol, 150) },
    suspend() { a.pause() }, resume() { if (playing) a.play().catch(() => {}) },
    destroy() { clearInterval(fade); a.pause(); a.removeAttribute('src'); a.load() },
  }
}

export const createMusic = () => (TRACKS.length ? createFilePlayer(TRACKS) : createJazzPlayer())
