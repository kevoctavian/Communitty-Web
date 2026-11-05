import { useEffect, useRef } from 'react'

export default function CustomCursor() {
  const dotRef   = useRef(null)
  const ringRef  = useRef(null)
  const labelRef = useRef(null)
  const trailRef = useRef([])
  const pos      = useRef({ x: -100, y: -100 })
  const ring     = useRef({ x: -100, y: -100 })
  const label    = useRef('')
  const clicking = useRef(false)
  const rafId    = useRef(null)

  useEffect(() => {
    // Only on desktop
    if (window.matchMedia('(hover: none)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const dot  = dotRef.current
    const rin  = ringRef.current
    const lab  = labelRef.current
    if (!dot || !rin || !lab) return

    // Create particle trail canvas
    const canvas = document.createElement('canvas')
    canvas.style.cssText = `
      position:fixed;inset:0;pointer-events:none;z-index:9998;
      width:100%;height:100%;
    `
    canvas.width  = window.innerWidth
    canvas.height = window.innerHeight
    document.body.appendChild(canvas)
    const ctx = canvas.getContext('2d')

    const particles = []

    const onMove = (e) => {
      pos.current = { x: e.clientX, y: e.clientY }

      // Add particle
      if (Math.random() > 0.55) {
        particles.push({
          x: e.clientX, y: e.clientY,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2 - 0.5,
          life: 1, size: Math.random() * 3 + 1
        })
      }

      // Detect label from data-cursor attribute
      const el = document.elementFromPoint(e.clientX, e.clientY)
      const cur = el?.closest('[data-cursor]')
      label.current = cur ? cur.dataset.cursor : ''
    }

    const onClick = () => {
      clicking.current = true
      // Ripple
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2
        particles.push({
          x: pos.current.x, y: pos.current.y,
          vx: Math.cos(angle) * 3, vy: Math.sin(angle) * 3,
          life: 1, size: 2
        })
      }
      setTimeout(() => { clicking.current = false }, 120)
    }

    const onResize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('click', onClick)
    window.addEventListener('resize', onResize)

    const animate = () => {
      // Dot follows instantly
      dot.style.transform = `translate(${pos.current.x - 4}px, ${pos.current.y - 4}px) scale(${clicking.current ? 0.5 : 1})`

      // Ring follows with lag
      ring.current.x += (pos.current.x - ring.current.x) * 0.12
      ring.current.y += (pos.current.y - ring.current.y) * 0.12
      rin.style.transform = `translate(${ring.current.x - 18}px, ${ring.current.y - 18}px) scale(${clicking.current ? 1.4 : 1})`

      // Label
      if (label.current) {
        lab.style.opacity = '1'
        lab.style.transform = `translate(${pos.current.x + 16}px, ${pos.current.y - 10}px)`
        lab.textContent = label.current
      } else {
        lab.style.opacity = '0'
      }

      // Trail particles
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x    += p.vx
        p.y    += p.vy
        p.life -= 0.035
        if (p.life <= 0) { particles.splice(i, 1); continue }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(199,162,213,${p.life * 0.6})`
        ctx.fill()
      }

      rafId.current = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(rafId.current)
      document.body.removeChild(canvas)
    }
  }, [])

  const isMobile = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
  if (isMobile) return null

  return (
    <>
      <style>{`
        body { cursor: none !important; }
        a, button, [data-cursor], input, textarea, select { cursor: none !important; }
        #ks-cursor-dot {
          position: fixed; top: 0; left: 0; z-index: 9999;
          width: 8px; height: 8px; border-radius: 50%;
          background: #C7A2D5;
          pointer-events: none;
          box-shadow: 0 0 8px #C7A2D5, 0 0 16px rgba(199,162,213,0.5);
          transition: transform 0.08s ease, box-shadow 0.2s ease;
          will-change: transform;
        }
        #ks-cursor-ring {
          position: fixed; top: 0; left: 0; z-index: 9998;
          width: 36px; height: 36px; border-radius: 50%;
          border: 1.5px solid rgba(199,162,213,0.5);
          pointer-events: none;
          transition: transform 0.15s ease, border-color 0.3s ease;
          will-change: transform;
        }
        #ks-cursor-label {
          position: fixed; top: 0; left: 0; z-index: 9999;
          font: 700 9px 'DM Sans', sans-serif;
          letter-spacing: 0.1em; text-transform: uppercase;
          color: #C7A2D5; pointer-events: none;
          opacity: 0; transition: opacity 0.2s ease, transform 0.1s ease;
          background: rgba(16,10,24,0.8); border: 1px solid rgba(199,162,213,0.2);
          padding: 4px 8px; border-radius: 6px;
          white-space: nowrap; will-change: transform, opacity;
        }
      `}</style>
      <div id="ks-cursor-dot"  ref={dotRef}  />
      <div id="ks-cursor-ring" ref={ringRef} />
      <div id="ks-cursor-label" ref={labelRef} />
    </>
  )
}