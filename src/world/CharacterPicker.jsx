// src/world/CharacterPicker.jsx
// Pilih 1 dari 8 karakter. Pratinjau digambar dengan fungsi yang sama dengan di World.
import { useEffect, useRef, useState } from 'react'
import { CHARACTERS, DEFAULT_CHAR } from './characters'
import { drawPlayer } from './player'

export default function CharacterPicker({ current, onPick, onClose, firstTime = false }) {
  const [sel, setSel] = useState(current || DEFAULT_CHAR)
  const canvases = useRef({})

  useEffect(() => {
    let raf, t = 0, last = performance.now()
    const tick = (now) => {
      t += Math.min(0.05, (now - last) / 1000) * 0.5; last = now
      CHARACTERS.forEach(c => {
        const cv = canvases.current[c.id]; const ctx = cv?.getContext('2d')
        if (!ctx) return
        ctx.clearRect(0, 0, cv.width, cv.height)
        ctx.save(); ctx.scale(1.6, 1.6)
        drawPlayer(ctx, { x: 36, y: 74, dir: 'down', walk: 0, moving: false, look: c.look }, t)
        ctx.restore()
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (firstTime) return
    const onKey = e => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [firstTime, onClose])

  const chosen = CHARACTERS.find(c => c.id === sel)

  return (
    <div className="wd-modal" role="dialog" aria-modal="true" aria-labelledby="wd-pick-title"
         onClick={e => { if (!firstTime && e.target === e.currentTarget) onClose?.() }}>
      <div className="wd-picker">
        <h2 id="wd-pick-title" className="wd-serif">{firstTime ? 'Pilih karaktermu' : 'Ganti karakter'}</h2>
        <p className="wd-muted">Anggota lain akan melihat karaktermu berjalan di World. Kamu bisa menggantinya kapan saja.</p>
        <div className="wd-pick-grid" role="radiogroup" aria-label="Karakter">
          {CHARACTERS.map(c => (
            <button key={c.id} type="button" role="radio" aria-checked={sel === c.id}
                    className={`wd-pick-card${sel === c.id ? ' is-on' : ''}`} onClick={() => setSel(c.id)}>
              <canvas ref={el => { canvases.current[c.id] = el }} width={116} height={132} aria-hidden="true" />
              <span className="wd-pick-name">{c.nama}</span>
              <span className="wd-pick-tag">{c.tagline}</span>
            </button>
          ))}
        </div>
        <div className="wd-pick-actions">
          {!firstTime && <button type="button" className="wd-btn wd-btn--ghost" onClick={onClose}>Batal</button>}
          <button type="button" className="wd-btn wd-btn--primary" onClick={() => onPick(sel)}>
            Pilih {chosen?.nama} →
          </button>
        </div>
      </div>
    </div>
  )
}
