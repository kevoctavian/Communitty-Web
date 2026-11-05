// src/components/Toast.jsx
import { useState, useEffect } from 'react'

export default function Toast({ message, type = 'info', duration = 3000, onClose }) {
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setExiting(true), duration - 300)
    const t2 = setTimeout(() => onClose?.(), duration)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [duration])

  const colors = {
    info:    { bg: 'rgba(42,30,53,0.95)',  border: 'rgba(196,164,216,0.25)', icon: '✦' },
    success: { bg: 'rgba(30,53,36,0.95)',  border: 'rgba(168,212,160,0.3)',  icon: '✓' },
    error:   { bg: 'rgba(53,30,30,0.95)',  border: 'rgba(212,140,140,0.3)',  icon: '✕' },
    streak:  { bg: 'rgba(87,32,57,0.95)',  border: 'rgba(224,122,140,0.4)',  icon: '🔥' },
  }
  const c = colors[type] || colors.info

  return (
    <div
      className={exiting ? 'toast-exit' : 'toast-enter'}
      style={{
        position: 'fixed', bottom: '24px', left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 200,
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '12px 18px',
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: '12px',
        backdropFilter: 'blur(16px)',
        color: 'var(--c-text)',
        fontSize: '14px', fontWeight: '500',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        whiteSpace: 'nowrap',
        fontFamily: 'var(--f-body)',
      }}
    >
      <span style={{ fontSize: '16px' }}>{c.icon}</span>
      <span>{message}</span>
    </div>
  )
}