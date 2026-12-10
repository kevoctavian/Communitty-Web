// src/pages/faith/PeriodIcon.jsx — ikon bulat pagi/siang/petang/malam (gaya referensi Huda)
import { useId } from 'react'

export default function PeriodIcon({ id, className = 'fp-pico' }) {
  const u = 'pi' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const sky = { pagi: ['#FFD6A5', '#FFF1B8'], siang: ['#7CC8F5', '#D8F1FF'], petang: ['#FF9A62', '#B58AE8'], malam: ['#14335A', '#2C7A86'] }[id] || ['#ddd', '#fff']
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient>
        <clipPath id={u + 'c'}><circle cx="24" cy="24" r="23" /></clipPath>
      </defs>
      <g clipPath={`url(#${u}c)`}>
        <rect width="48" height="48" fill={`url(#${u}g)`} />
        {id === 'pagi' && <><circle cx="27" cy="31" r="9" fill="#FFC857" /><path d="M0 40 Q14 26 30 36 T48 34 V48 H0Z" fill="#7FB069" /></>}
        {id === 'siang' && <><circle cx="17" cy="16" r="7" fill="#FFE066" /><ellipse cx="29" cy="25" rx="11" ry="5" fill="#fff" /><ellipse cx="22" cy="27" rx="7" ry="4" fill="#fff" /><path d="M0 42 Q16 34 48 41 V48 H0Z" fill="#5DB36A" /></>}
        {id === 'petang' && <><circle cx="30" cy="29" r="8" fill="#FFD27A" /><path d="M0 38 Q12 28 26 38 T48 36 V48 H0Z" fill="#6B3FA0" /></>}
        {id === 'malam' && <><path d="M31 11 a10 10 0 1 0 8 15 a8 8 0 0 1 -8 -15z" fill="#FFE9A8" /><circle cx="14" cy="14" r="1.3" fill="#fff" /><circle cx="20" cy="26" r="1" fill="#fff" /><circle cx="38" cy="30" r="1.2" fill="#fff" /><path d="M0 42 Q14 36 28 41 T48 40 V48 H0Z" fill="#1E4A5A" /></>}
      </g>
    </svg>
  )
}
