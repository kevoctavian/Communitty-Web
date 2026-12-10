// src/pages/faith/MoodWheel.jsx
// Roda perasaan setengah lingkaran (gaya referensi). Sepenuhnya bisa dipakai dengan keyboard.
import { useRef } from 'react'
import { MOODS } from './faith'
import MoodFace from './MoodFace'

const CX = 180, CY = 176, RO = 168, RI = 98, STEP = Math.PI / MOODS.length
const pt = (r, phi) => [CX + r * Math.cos(phi), CY - r * Math.sin(phi)]
const f = n => Math.round(n * 100) / 100

function seg(i) {
  const a0 = Math.PI - i * STEP, a1 = a0 - STEP
  const [x0, y0] = pt(RO, a0), [x1, y1] = pt(RO, a1), [x2, y2] = pt(RI, a1), [x3, y3] = pt(RI, a0)
  return `M${f(x0)} ${f(y0)} A${RO} ${RO} 0 0 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${RI} ${RI} 0 0 0 ${f(x3)} ${f(y3)} Z`
}

export default function MoodWheel({ value, onChange }) {
  const refs = useRef({})
  const idx = MOODS.findIndex(m => m.value === value)
  const deg = idx < 0 ? 0 : ((Math.PI / 2 - (Math.PI - (idx + 0.5) * STEP)) * 180) / Math.PI

  const onKey = (e, i) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (i + d + MOODS.length) % MOODS.length
    onChange(MOODS[n].value); refs.current[n]?.focus()
  }

  return (
    <svg className="fp-wheel" viewBox="0 0 360 192" role="radiogroup" aria-label="Pilih perasaanmu hari ini">
      {MOODS.map((m, i) => {
        const on = m.value === value
        const [fx, fy] = pt((RO + RI) / 2, Math.PI - (i + 0.5) * STEP)
        const sz = on ? 54 : 44
        return (
          <g key={m.value} ref={el => { refs.current[i] = el }} className={`fp-seg${on ? ' is-on' : ''}`} role="radio" aria-checked={on} aria-label={m.label}
             tabIndex={on || (idx < 0 && i === 0) ? 0 : -1} onClick={() => onChange(m.value)} onKeyDown={e => onKey(e, i)}>
            <path d={seg(i)} fill={on ? m.main : m.soft} stroke="#FFF6EC" strokeWidth="3" />
            <MoodFace mood={m.value} size={sz} x={f(fx - sz / 2)} y={f(fy - sz / 2)} />
          </g>
        )
      })}
      <path d={`M${CX - RI + 6} ${CY} A${RI - 6} ${RI - 6} 0 0 1 ${CX + RI - 6} ${CY} Z`} fill="#FFF6EC" />
      <g className="fp-needle" style={{ transform: `rotate(${f(deg)}deg)` }}>
        <path d={`M${CX - 9} ${CY} Q${CX - 8} ${CY - 34} ${CX} ${CY - 74} Q${CX + 8} ${CY - 34} ${CX + 9} ${CY} Z`} fill={idx < 0 ? '#E9D9CF' : '#FFB99A'} />
        <circle cx={CX} cy={CY - 8} r="4" fill="#fff" />
      </g>
    </svg>
  )
}
