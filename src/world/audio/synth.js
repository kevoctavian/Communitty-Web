// src/world/audio/synth.js
// Pemutar jazz generatif lewat Web Audio: piano elektrik, bas, vibrafon lembut, sapu (brush),
// gema ruangan, dan sedikit derak piringan hitam agar terasa hangat.
import { Composer } from './compose'

const hz = m => 440 * Math.pow(2, (m - 69) / 12)
const swing = b => (Math.abs((b % 1) - 0.5) < 1e-6 ? Math.floor(b) + 0.667 : b)

export function createJazzPlayer({ bpm = 68, density = 0.6, loudness = 0.9 } = {}) {
  let ctx = null, master = null, buses = null, noiseBuf = null, timer = null, stopTimer = null
  let composer = null, nextBarT = 0, vol = 0.5, playing = false
  const beat = 60 / bpm

  function impulse(c, seconds, decay) {
    const len = Math.floor(c.sampleRate * seconds), buf = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) }
    return buf
  }

  function init() {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC({ latencyHint: 'playback' })
    master = ctx.createGain(); master.gain.value = 0.0001
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3
    master.connect(lp); lp.connect(comp); comp.connect(ctx.destination)

    const conv = ctx.createConvolver(); conv.buffer = impulse(ctx, 2.8, 2.2)
    const rev = ctx.createGain(); rev.gain.value = 0.55; conv.connect(rev); rev.connect(master)
    const bus = (send) => { const g = ctx.createGain(); g.connect(master); const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(conv); return g }
    buses = { ep: bus(0.34), bass: bus(0.04), mel: bus(0.55), drums: bus(0.16) }

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

    // derak piringan hitam: letupan kecil acak, sangat pelan
    const cr = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), cd = cr.getChannelData(0)
    for (let i = 0; i < cd.length; i++) if (Math.random() < 0.0005) cd[i] = (Math.random() * 2 - 1) * (0.2 + Math.random() * 0.5)
    const src = ctx.createBufferSource(); src.buffer = cr; src.loop = true
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500
    const cg = ctx.createGain(); cg.gain.value = 0.05
    src.connect(hp); hp.connect(cg); cg.connect(master); src.start()
    composer = new Composer(Date.now() % 1e9, { density })
  }

  const osc = (type, f, t, end, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; o.start(t); o.stop(end); return o }

  function ep(t, midi, dBeats, vel, delay) {
    t += delay
    const f = hz(midi), end = t + dBeats * beat + 1.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.1, t + 0.012)
    g.gain.exponentialRampToValueAtTime(vel * 0.04, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, end)
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'
    lp.frequency.setValueAtTime(900 + vel * 2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.8)
    osc('sine', f, t, end).connect(g)
    const tri = ctx.createGain(); tri.gain.value = 0.35; osc('triangle', f * 1.003, t, end).connect(tri); tri.connect(g)
    const tg = ctx.createGain(); tg.gain.setValueAtTime(vel * 0.05, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    osc('sine', f * 7, t, t + 0.25).connect(tg); tg.connect(lp)
    g.connect(lp); lp.connect(buses.ep)
  }
  function bass(t, midi, dBeats, vel) {
    const f = hz(midi), end = t + dBeats * beat + 0.15
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.3, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, end)
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420
    osc('triangle', f, t, end).connect(g); osc('sine', f * 2, t, end).connect(g)
    g.connect(lp); lp.connect(buses.bass)
  }
  function mel(t, midi, dBeats, vel) {
    const f = hz(midi), end = t + dBeats * beat + 0.8
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.075, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, end)
    const a = osc('sine', f, t, end), b = osc('sine', f * 2, t, end)
    const bg = ctx.createGain(); bg.gain.value = 0.12; b.connect(bg); bg.connect(g)
    a.connect(g)
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.8; const lg = ctx.createGain(); lg.gain.value = 6
    lfo.connect(lg); lg.connect(a.detune); lfo.start(t); lfo.stop(end)
    g.connect(buses.mel)
  }
  function hit(t, vel, kind) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    if (kind === 'ride') { f.type = 'bandpass'; f.frequency.value = 7200; f.Q.value = 0.9; g.gain.setValueAtTime(vel * 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22) }
    else { f.type = 'highpass'; f.frequency.value = 2600; g.gain.setValueAtTime(vel * 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07) }
    s.connect(f); f.connect(g); g.connect(buses.drums); s.start(t, Math.random() * 1.5); s.stop(t + 0.3)
  }

  function playBar(bar, t0) {
    bar.events.forEach(e => {
      const t = t0 + swing(e.beat) * beat + (Math.random() - 0.5) * 0.012
      if (e.kind === 'comp') e.notes.forEach((n, i) => ep(t, n, e.dur, e.vel, i * 0.011))
      else if (e.kind === 'bass') bass(t, e.note, e.dur, e.vel)
      else if (e.kind === 'mel') mel(t, e.note, e.dur, e.vel)
      else hit(t, e.vel, e.kind)
    })
  }
  function schedule() {
    if (!ctx) return
    const horizon = ctx.currentTime + 0.7
    while (nextBarT < horizon) { playBar(composer.nextBar(), nextBarT); nextBarT += 4 * beat }
  }
  const level = () => Math.max(0.0001, vol * loudness)

  return {
    get playing() { return playing },
    start() {
      clearTimeout(stopTimer); stopTimer = null
      if (!ctx) init()
      ctx.resume?.()
      if (!timer) { nextBarT = ctx.currentTime + 0.35; schedule(); timer = setInterval(schedule, 150) }
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(level(), now, 1.4)
      playing = true
    },
    stop(fade = 1.6) {
      if (!ctx) { playing = false; return }
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(0.0001, now, fade / 3)
      playing = false
      clearTimeout(stopTimer)
      stopTimer = setTimeout(() => { clearInterval(timer); timer = null; const c = ctx; ctx = null; c?.close?.() }, fade * 1000 + 300)
    },
    setVolume(v) { vol = Math.min(1, Math.max(0, v)); if (ctx && playing) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.12) },
    suspend() { ctx?.suspend?.() },
    resume() { if (playing) ctx?.resume?.() },
    destroy() { clearInterval(timer); clearTimeout(stopTimer); timer = null; try { ctx?.close?.() } catch { /* abaikan */ } ctx = null; playing = false },
  }
}
