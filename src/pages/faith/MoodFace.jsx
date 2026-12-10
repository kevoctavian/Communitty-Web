// src/pages/faith/MoodFace.jsx
// Wajah perasaan berbentuk SVG (gaya referensi: kotak membulat, ekspresif).
import { useId } from 'react'
import { MOOD_BY } from './faith'

const INK = '#2B1B2E'
const Eye = ({ cx, cy, r = 8, px = 0, py = 0, pr = 0.55 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#fff" />
    <circle cx={cx + px} cy={cy + py} r={r * pr} fill={INK} />
    <circle cx={cx + px + 1.6} cy={cy + py - 1.6} r={r * 0.18} fill="#fff" />
  </g>
)
const stroke = { fill: 'none', stroke: INK, strokeWidth: 4.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const Cheeks = ({ o = 0.35 }) => (<g fill="#FF5D86" opacity={o}><circle cx="23" cy="62" r="7" /><circle cx="77" cy="62" r="7" /></g>)

const FACES = {
  bersyukur: () => (<g>
    <path d="M26 50 Q35 39 44 50" {...stroke} /><path d="M56 50 Q65 39 74 50" {...stroke} />
    <path d="M36 60 Q50 82 64 60 Z" fill="#7A2A1A" /><path d="M43 71 Q50 77 57 71 Q50 66 43 71Z" fill="#FF8FA3" /><Cheeks />
  </g>),
  semangat: () => (<g>
    <path d="M25 35 Q34 28 43 33" {...stroke} strokeWidth="4" /><path d="M57 33 Q66 28 75 35" {...stroke} strokeWidth="4" />
    <Eye cx={35} cy={46} py={-1} /><Eye cx={65} cy={46} py={-1} />
    <path d="M33 60 Q50 92 67 60 Z" fill="#7A2A1A" /><path d="M42 74 Q50 82 58 74 Q50 68 42 74Z" fill="#FF8FA3" /><Cheeks o={0.4} />
    <path d="M83 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFF3B0" />
  </g>),
  sedih: () => (<g>
    <path d="M25 38 Q33 33 43 31" {...stroke} strokeWidth="4" /><path d="M57 31 Q67 33 75 38" {...stroke} strokeWidth="4" />
    <Eye cx={35} cy={48} py={2.5} /><Eye cx={65} cy={48} py={2.5} />
    <path d="M38 74 Q50 62 62 74" {...stroke} /><path d="M26 58 Q22 66 26 69 Q30 66 26 58Z" fill="#CFEAFF" />
  </g>),
  cemas: () => (<g>
    <path d="M26 37 Q34 34 43 33" {...stroke} strokeWidth="4" /><path d="M57 33 Q66 34 74 37" {...stroke} strokeWidth="4" />
    <Eye cx={35} cy={47} pr={0.4} px={1} /><Eye cx={65} cy={47} pr={0.4} px={-1} />
    <path d="M35 70 Q40.5 63 46 70 T57 70 T65 70" {...stroke} strokeWidth="4" />
    <path d="M80 26 Q75 34 80 38 Q85 34 80 26Z" fill="#CFEAFF" />
  </g>),
  lelah: () => (<g>
    <path d="M26 47 Q35 55 44 47" {...stroke} /><path d="M56 47 Q65 55 74 47" {...stroke} />
    <path d="M43 68 Q50 65 57 68" {...stroke} strokeWidth="4" /><Cheeks o={0.25} />
    <text x="72" y="26" fontSize="15" fontWeight="800" fill={INK} opacity="0.55">z</text><text x="81" y="15" fontSize="10" fontWeight="800" fill={INK} opacity="0.45">z</text>
  </g>),
  butuh_doa: () => (<g>
    <ellipse cx="50" cy="9" rx="17" ry="4.5" fill="none" stroke="#FFD257" strokeWidth="3.5" />
    <path d="M26 48 Q35 56 44 48" {...stroke} /><path d="M56 48 Q65 56 74 48" {...stroke} />
    <path d="M40 64 Q50 73 60 64" {...stroke} /><Cheeks o={0.4} />
  </g>),
}

export default function MoodFace({ mood, size = 64, label, x, y, className = '' }) {
  const m = MOOD_BY[mood] || MOOD_BY.bersyukur
  const gid = 'mf' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const Face = FACES[m.value] || FACES.bersyukur
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} x={x} y={y} className={className}
         role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m.light} /><stop offset="1" stopColor={m.main} /></linearGradient></defs>
      <rect x="10" y="14" width="80" height="76" rx="28" fill={`url(#${gid})`} />
      <ellipse cx="34" cy="27" rx="15" ry="6" fill="#fff" opacity="0.32" />
      <Face />
    </svg>
  )
}
