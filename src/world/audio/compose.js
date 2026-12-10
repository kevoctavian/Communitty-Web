// src/world/audio/compose.js
// Komposer jazz rohani generatif (murni data, tanpa Web Audio) — mudah diuji.
// Gaya: tempo santai, voicing mewah (maj9/m9/13), bas berjalan, melodi jarang & lembut,
// dan penutup "amen" (IV → I) di akhir tiap putaran. Semua orisinal; tidak mengutip lagu mana pun.

export const PC = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }

const Q = {
  maj9: { comp: [4, 11, 14, 7], scale: [0, 2, 4, 7, 9, 11], third: 4, tones: [4, 7, 11, 14] },
  maj7: { comp: [4, 11, 7, 14], scale: [0, 2, 4, 7, 9, 11], third: 4, tones: [4, 7, 11, 14] },
  min9: { comp: [3, 10, 14, 7], scale: [0, 2, 3, 5, 7, 9, 10], third: 3, tones: [3, 7, 10, 14] },
  min7: { comp: [3, 10, 7, 14], scale: [0, 2, 3, 5, 7, 9, 10], third: 3, tones: [3, 7, 10, 14] },
  13:   { comp: [4, 10, 14, 21], scale: [0, 2, 4, 5, 7, 9, 10], third: 4, tones: [4, 10, 14, 21] },
  7:    { comp: [4, 10, 7, 14], scale: [0, 2, 4, 5, 7, 9, 10], third: 4, tones: [4, 10, 7, 14] },
}
const QMAP = { maj9: 'maj9', maj7: 'maj7', m9: 'min9', m7: 'min7', 13: '13', 7: '7' }

export function parseChord(name) {
  const m = /^([A-G](?:#|b)?)(maj9|maj7|m9|m7|13|7)$/.exec(name)
  if (!m) throw new Error('Akor tidak dikenal: ' + name)
  return { name, pc: PC[m[1]], q: Q[QMAP[m[2]]] }
}

// Tiap elemen = 1 bar (4 ketukan); dua akor dipisah spasi = 2 ketukan masing-masing.
export const PROGRESSIONS = [
  ['Fmaj9', 'Dm9', 'Gm9', 'C13', 'Fmaj9', 'Bbmaj7', 'Gm7 C7', 'Fmaj9'],            // F — hangat
  ['Cmaj9', 'Am9', 'Dm9', 'G13', 'Em7 A7', 'Dm9 G13', 'Cmaj9', 'Fmaj7 Cmaj9'],      // C — "amen" di akhir
  ['Bbmaj9', 'Gm9', 'Cm9', 'F13', 'Bbmaj9', 'Ebmaj9', 'Cm7 F13', 'Bbmaj9'],         // Bb — gospel
  ['Gmaj9', 'Em9', 'Am9', 'D13', 'Gmaj9', 'Cmaj9', 'Am7 D13', 'Gmaj9'],             // G — teduh
]

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const COMP_SINGLE = [[[0, 3.5]], [[0, 1.9], [2.5, 1.2]], [[0.5, 1.4], [2.5, 1.2]], [[0, 1], [1.5, 1], [3, 0.9]]]
const MEL_RHYTHMS = [[0, 1.5, 3], [0.5, 2, 3.5], [1, 2.5], [0, 2], [2, 3], [0.5, 1.5, 2.5], [0, 1, 2.5], []]

export class Composer {
  constructor(seed = Date.now(), { density = 0.6 } = {}) {
    this.r = mulberry32(seed)
    this.density = density
    this.order = this._shuffle([0, 1, 2, 3])
    this.pi = 0; this.loop = 0; this.bar = 0
    this.mel = 74
    this.progBars = PROGRESSIONS[this.order[0]]
  }
  _shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  _chordsOf(barStr) { const c = barStr.split(' ').map(parseChord); return c.map((ch, i) => ({ ...ch, start: i * (4 / c.length), len: 4 / c.length })) }
  _nextBarStr() {
    if (this.bar + 1 < this.progBars.length) return this.progBars[this.bar + 1]
    const lastLoop = this.loop >= 1
    const pi = lastLoop ? (this.pi + 1) % this.order.length : this.pi
    return PROGRESSIONS[this.order[pi]][0]
  }
  _pick(a) { return a[Math.floor(this.r() * a.length)] }

  nextBar() {
    const chords = this._chordsOf(this.progBars[this.bar])
    const nextFirst = this._chordsOf(this._nextBarStr())[0]
    const events = []

    // ── piano elektrik: voicing rapat di register tengah ──
    const voicing = (ch) => ch.q.comp.map(iv => { let m = 48 + ch.pc + iv; while (m > 76) m -= 12; while (m < 52) m += 12; return m }).sort((a, b) => a - b)
    if (chords.length === 1) {
      this._pick(COMP_SINGLE).forEach(([b, d]) => events.push({ kind: 'comp', beat: b, dur: d, notes: voicing(chords[0]), vel: 0.62 + this.r() * 0.2 }))
    } else {
      chords.forEach((ch) => events.push({ kind: 'comp', beat: ch.start, dur: ch.len - 0.1, notes: voicing(ch), vel: 0.66 + this.r() * 0.15 }))
      if (this.r() < 0.4) events.push({ kind: 'comp', beat: 1.5, dur: 0.5, notes: voicing(chords[0]).slice(1), vel: 0.45 })
    }

    // ── bas berjalan ──
    let prev = this.lastBass ?? 36 + chords[0].pc
    chords.forEach((ch, ci) => {
      const root = 36 + ch.pc
      const upNext = ci + 1 < chords.length ? chords[ci + 1] : nextFirst
      let target = 36 + upNext.pc
      if (target - root > 7) target -= 12; else if (root - target > 7) target += 12
      const third = root + ch.q.third, fifth = root + 7
      const L = ch.len
      const seq = L === 4
        ? [root, this._pick([third, fifth]), this._pick([fifth, root + 12 - 0, third + 0]), target + (this.r() < 0.5 ? 1 : -1)]
        : [root, this._pick([fifth, third])]
      seq.forEach((n, i) => {
        let m = n
        while (m - prev > 7) m -= 12            // pilih oktaf terdekat dari nada sebelumnya
        while (prev - m > 7) m += 12
        while (m > 50) m -= 12; while (m < 31) m += 12
        events.push({ kind: 'bass', beat: ch.start + i, dur: 0.92, note: m, vel: i === 0 ? 0.85 : 0.65 })
        prev = m
      })
    })

    this.lastBass = prev

    // ── melodi jarang & lembut ──
    const chordAt = (b) => chords.find(c => b >= c.start && b < c.start + c.len) || chords[0]
    const rhythm = this.r() < 0.14 ? [] : this._pick(MEL_RHYTHMS)
    rhythm.forEach((b, i) => {
      if (this.r() > this.density + 0.25) return
      const ch = chordAt(b)
      const rel = (m) => ((m - ch.pc) % 12 + 12) % 12
      const pool = []
      for (let m = 66; m <= 84; m++) if (ch.q.scale.includes(rel(m))) pool.push(m)
      let idx = 0, best = 1e9
      pool.forEach((m, k) => { const d = Math.abs(m - this.mel); if (d < best) { best = d; idx = k } })
      const strong = b === 0 || b === ch.start
      if (strong) {
        const tones = pool.filter(m => ch.q.tones.some(t => t % 12 === rel(m)))
        let bd = 1e9, tm = pool[idx]
        tones.forEach(m => { const d = Math.abs(m - this.mel); if (d < bd) { bd = d; tm = m } })
        this.mel = tm
      } else {
        const step = this._pick([-2, -1, -1, 1, 1, 2])
        this.mel = pool[Math.min(pool.length - 1, Math.max(0, idx + step))]
      }
      const next = rhythm[i + 1] ?? 4
      const dur = Math.min(2.6, Math.max(0.8, (next - b) * 0.95))
      events.push({ kind: 'mel', beat: b, dur, note: this.mel, vel: 0.5 + this.r() * 0.25 })
    })

    // ── sapu (brush): ride + chick di ketukan 2 & 4 ──
    ;[[0, 0.5], [1, 0.38], [1.5, 0.26], [2, 0.5], [3, 0.38], [3.5, 0.26]].forEach(([b, v]) => events.push({ kind: 'ride', beat: b, vel: v * (0.85 + this.r() * 0.3) }))
    ;[1, 3].forEach(b => events.push({ kind: 'chick', beat: b, vel: 0.5 + this.r() * 0.15 }))

    const name = chords.map(c => c.name).join(' ')
    // maju ke bar berikutnya
    this.bar++
    if (this.bar >= this.progBars.length) {
      this.bar = 0
      if (this.loop >= 1) { this.loop = 0; this.pi = (this.pi + 1) % this.order.length } else this.loop++
      this.progBars = PROGRESSIONS[this.order[this.pi]]
    }
    return { name, events }
  }
}
