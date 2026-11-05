import { useEffect, useRef } from 'react'

export default function AtmosphericBg({ mood }) {
  const canvasRef = useRef(null)
  const rafId     = useRef(null)
  const mousePos  = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width  = window.innerWidth
    canvas.height = window.innerHeight

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', e => {
      mousePos.current = { x: e.clientX, y: e.clientY }
    })

    // Stars
    const stars = []
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.5 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.005
      })
    }

    // Particles
    const particles = []
    for (let i = 0; i < 25; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vy: -(Math.random() * 0.3 + 0.1),
        vx: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 1.5 + 0.5,
        life: Math.random()
      })
    }

    // Crosses
    const crosses = [
      { x: canvas.width * 0.08, y: canvas.height * 0.25, phase: 0 },
      { x: canvas.width * 0.92, y: canvas.height * 0.72, phase: 1 },
      { x: canvas.width * 0.5,  y: canvas.height * 0.85, phase: 2 },
    ]

    let t = 0

    const draw = () => {
      try {
        t += 0.008
        const W = canvas.width
        const H = canvas.height
        ctx.clearRect(0, 0, W, H)

        // Mood color
        const mc = mood === 'joy'     ? [220, 180, 120]
                 : mood === 'comfort' ? [140, 170, 220]
                 : [87, 32, 57]

        // Background glow
        const g = ctx.createRadialGradient(W * 0.3, H * 0.7, 0, W * 0.3, H * 0.7, H * 0.8)
        g.addColorStop(0, `rgba(${mc[0]},${mc[1]},${mc[2]},0.07)`)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)

        const g2 = ctx.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, H * 0.6)
        g2.addColorStop(0, 'rgba(61,31,92,0.08)')
        g2.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g2
        ctx.fillRect(0, 0, W, H)

        // Stars
        stars.forEach(s => {
          s.phase += s.speed
          const a = Math.sin(s.phase) * 0.3 + 0.6
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(199,162,213,${a * 0.8})`
          ctx.fill()

          // 4-pointed sparkle for bigger stars
          if (s.r > 1.0) {
            ctx.strokeStyle = `rgba(199,162,213,${a * 0.25})`
            ctx.lineWidth   = 0.5
            ctx.beginPath()
            ctx.moveTo(s.x - s.r * 3, s.y)
            ctx.lineTo(s.x + s.r * 3, s.y)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(s.x, s.y - s.r * 3)
            ctx.lineTo(s.x, s.y + s.r * 3)
            ctx.stroke()
          }
        })

        // Constellation lines near mouse
        const mx = mousePos.current.x
        const my = mousePos.current.y
        for (let i = 1; i < 10; i++) {
          const a = stars[i], b = stars[i - 1]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 160) {
            const prox = Math.max(0, 1 - Math.hypot(mx - a.x, my - a.y) / 280)
            if (prox > 0.1) {
              ctx.strokeStyle = `rgba(199,162,213,${prox * 0.15})`
              ctx.lineWidth   = 0.5
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.stroke()
            }
          }
        }

        // Particles
        particles.forEach(p => {
          p.x    += p.vx + Math.sin(t + p.life * 10) * 0.15
          p.y    += p.vy
          p.life += 0.002
          if (p.y < -5 || p.life > 1) {
            p.x    = Math.random() * W
            p.y    = H + 5
            p.life = 0
          }
          const a = (1 - p.life) * 0.4
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(199,162,213,${a})`
          ctx.fill()
        })

        // Crosses
        crosses.forEach(c => {
          const a = Math.sin(t * 0.4 + c.phase) * 0.03 + 0.07
          ctx.strokeStyle = `rgba(199,162,213,${a})`
          ctx.lineWidth   = 1.5
          ctx.lineCap     = 'round'
          const sz = 18
          ctx.beginPath()
          ctx.moveTo(c.x, c.y - sz)
          ctx.lineTo(c.x, c.y + sz)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(c.x - sz * 0.6, c.y - sz * 0.2)
          ctx.lineTo(c.x + sz * 0.6, c.y - sz * 0.2)
          ctx.stroke()
        })

        // Prayer note cards
        const noteData = [
          { x: W * 0.88, y: H * 0.28, rot: 8,  text1: 'Efesus 2:10', text2: 'Ciptaan-Nya...' },
          { x: W * 0.05, y: H * 0.45, rot: -5, text1: 'Tuhan selalu',  text2: 'bersama kita.' },
        ]
        noteData.forEach(n => {
          ctx.save()
          ctx.translate(n.x, n.y)
          ctx.rotate(n.rot * Math.PI / 180)
          // Card bg
          ctx.fillStyle   = 'rgba(33,23,43,0.7)'
          ctx.strokeStyle = 'rgba(199,162,213,0.12)'
          ctx.lineWidth   = 1
          ctx.beginPath()
          ctx.rect(-46, -32, 92, 64)
          ctx.fill()
          ctx.stroke()
          // Lines
          ctx.strokeStyle = 'rgba(199,162,213,0.08)'
          ctx.lineWidth   = 0.5
          for (let i = 0; i < 3; i++) {
            ctx.beginPath()
            ctx.moveTo(-38, -12 + i * 14)
            ctx.lineTo(38,  -12 + i * 14)
            ctx.stroke()
          }
          // Text
          ctx.fillStyle = 'rgba(170,160,181,0.55)'
          ctx.font      = '8px sans-serif'
          ctx.fillText(n.text1, -38, -16)
          ctx.fillText(n.text2, -38, -2)
          ctx.restore()
        })

        rafId.current = requestAnimationFrame(draw)
      } catch (err) {
        console.warn('AtmosphericBg draw error:', err)
        cancelAnimationFrame(rafId.current)
      }
    }

    draw()

    return () => {
      cancelAnimationFrame(rafId.current)
      window.removeEventListener('resize', resize)
    }
  }, [mood])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.85
      }}
    />
  )
}