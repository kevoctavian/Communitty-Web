import { useEffect, useRef, useState } from 'react'

const EXPRESSIONS = {
  welcome: { eyeH: 7, eyeOffY: 0, mouthD: 'M108 126Q120 136 132 126', browTilt: 0, blushOpacity: 0.3 },
  joy:     { eyeH: 5, eyeOffY: 1, mouthD: 'M104 122Q120 138 136 122', browTilt: -2, blushOpacity: 0.6 },
  comfort: { eyeH: 6, eyeOffY: 1, mouthD: 'M110 128Q120 125 130 128', browTilt: 3,  blushOpacity: 0.2 },
  thinking:{ eyeH: 7, eyeOffY: 0, mouthD: 'M110 126Q118 130 128 124', browTilt: 2,  blushOpacity: 0.15 },
}

export default function AnimeCharacter({ mode = 'welcome', mouseX = 0, mouseY = 0 }) {
  const [blink, setBlink] = useState(false)
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 })
  const svgRef = useRef(null)

  // Blinking
  useEffect(() => {
    const blinkLoop = () => {
      const delay = 2000 + Math.random() * 3000
      setTimeout(() => {
        setBlink(true)
        setTimeout(() => setBlink(false), 120)
        blinkLoop()
      }, delay)
    }
    blinkLoop()
  }, [])

  // Eye tracking
  useEffect(() => {
    if (!svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width  * 0.5
    const cy = rect.top  + rect.height * 0.42
    const dx = mouseX - cx, dy = mouseY - cy
    const dist = Math.hypot(dx, dy)
    const maxDist = 300
    if (dist < maxDist) {
      const factor = Math.min(dist / maxDist, 1) * 2.5
      setEyeOffset({ x: (dx / dist) * factor, y: (dy / dist) * factor })
    } else {
      setEyeOffset({ x: 0, y: 0 })
    }
  }, [mouseX, mouseY])

  const expr = EXPRESSIONS[mode] || EXPRESSIONS.welcome
  const eyeScaleY = blink ? 0.05 : 1

  return (
    <div style={{
      width: '100%', maxWidth: 340,
      filter: 'drop-shadow(0 20px 40px rgba(87,32,57,0.4))',
      animation: 'animeFloat 5s ease-in-out infinite'
    }}>
      <style>{`
        @keyframes animeFloat {
          0%,100% { transform: translateY(0) rotate(-0.5deg); }
          50%      { transform: translateY(-12px) rotate(0.5deg); }
        }
        @keyframes hairFlow {
          0%,100% { transform: skewX(0deg); }
          50%      { transform: skewX(1deg); }
        }
        @keyframes cloakSway {
          0%,100% { transform: rotate(0deg); }
          50%      { transform: rotate(0.8deg); }
        }
        @keyframes joyGlow {
          0%,100% { filter: brightness(1); }
          50%      { filter: brightness(1.15); }
        }
        @keyframes sparkle {
          0%,100% { opacity:0; transform:scale(0.5) rotate(0deg); }
          50%      { opacity:1; transform:scale(1.2) rotate(180deg); }
        }
      `}</style>

      <svg ref={svgRef} viewBox="0 0 240 340" style={{ width:'100%', overflow:'visible' }}>
        <defs>
          <radialGradient id="ac-skin" cx="45%" cy="35%" r="65%">
            <stop offset="0%"   stopColor="#f5c9a8"/>
            <stop offset="100%" stopColor="#d08060"/>
          </radialGradient>
          <radialGradient id="ac-hair" cx="50%" cy="20%" r="80%">
            <stop offset="0%"   stopColor="#3a2830"/>
            <stop offset="60%"  stopColor="#241820"/>
            <stop offset="100%" stopColor="#180e15"/>
          </radialGradient>
          <linearGradient id="ac-hoodie" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%"   stopColor="#1e1428"/>
            <stop offset="50%"  stopColor="#160e22"/>
            <stop offset="100%" stopColor="#0e0818"/>
          </linearGradient>
          <linearGradient id="ac-hoodie-inner" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"   stopColor="#2a1f38"/>
            <stop offset="100%" stopColor="#1a1228"/>
          </linearGradient>
          <radialGradient id="ac-eye-l" cx="35%" cy="30%" r="70%">
            <stop offset="0%"   stopColor="#4a3a6a"/>
            <stop offset="100%" stopColor="#1a1228"/>
          </radialGradient>
          <radialGradient id="ac-eye-r" cx="35%" cy="30%" r="70%">
            <stop offset="0%"   stopColor="#4a3a6a"/>
            <stop offset="100%" stopColor="#1a1228"/>
          </radialGradient>
          <filter id="ac-glow">
            <feGaussianBlur stdDeviation="3" result="blur"/>
            <feComposite in="SourceGraphic" in2="blur" operator="over"/>
          </filter>
          <filter id="ac-soft">
            <feGaussianBlur stdDeviation="1.5"/>
          </filter>
          <radialGradient id="ac-bg-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="rgba(87,32,57,0.3)"/>
            <stop offset="100%" stopColor="rgba(87,32,57,0)"/>
          </radialGradient>
        </defs>

        {/* Background atmosphere */}
        <ellipse cx="120" cy="200" rx="100" ry="120"
                 fill="url(#ac-bg-glow)" opacity="0.6"
                 style={{ animation: mode==='joy' ? 'joyGlow 2s ease-in-out infinite' : 'none' }}/>

        {/* Joy sparkles */}
        {mode === 'joy' && [
          [40,80], [200,60], [30,160], [210,140], [60,260], [190,240]
        ].map(([x,y],i) => (
          <g key={i} style={{ animation:`sparkle ${1.2+i*0.3}s ${i*0.2}s ease-in-out infinite` }}>
            <path d={`M${x} ${y-6} L${x} ${y+6} M${x-6} ${y} L${x+6} ${y}`}
                  stroke="#d4c88a" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
          </g>
        ))}

        {/* Hoodie / body */}
        <path d="M52 230 Q40 210 38 280 L202 280 Q200 210 188 230 Q160 200 140 190 L120 198 L100 190 Q80 200 52 230 Z"
              fill="url(#ac-hoodie)"
              style={{ animation:'cloakSway 4s ease-in-out infinite' }}/>

        {/* Hoodie front panel */}
        <path d="M100 190 L120 198 L140 190 L145 230 Q120 240 95 230 Z"
              fill="url(#ac-hoodie-inner)"/>

        {/* Hoodie front zipper */}
        <line x1="120" y1="198" x2="120" y2="278"
              stroke="rgba(199,162,213,0.15)" strokeWidth="1.5"/>

        {/* Hood behind head */}
        <path d="M72 155 Q60 120 65 90 Q70 50 120 45 Q170 50 175 90 Q180 120 168 155 Q150 140 120 138 Q90 140 72 155 Z"
              fill="#0e0818" opacity="0.85"/>

        {/* Cross emblem on hoodie */}
        <g opacity="0.5" filter="url(#ac-soft)">
          <line x1="120" y1="220" x2="120" y2="248" stroke="#C7A2D5" strokeWidth="2.5" strokeLinecap="round"/>
          <line x1="108" y1="229" x2="132" y2="229" stroke="#C7A2D5" strokeWidth="2.5" strokeLinecap="round"/>
        </g>

        {/* Left arm */}
        <path d="M72 238 Q50 220 45 255 Q42 270 55 275 Q65 278 75 265 Z"
              fill="url(#ac-hoodie)"/>
        {/* Right arm */}
        <path d="M168 238 Q190 220 195 255 Q198 270 185 275 Q175 278 165 265 Z"
              fill="url(#ac-hoodie)"/>

        {/* Left hand */}
        <ellipse cx="52" cy="270" rx="11" ry="9" fill="url(#ac-skin)"/>
        {/* Right hand */}
        <ellipse cx="188" cy="270" rx="11" ry="9" fill="url(#ac-skin)"/>

        {/* Neck */}
        <path d="M106 168 Q110 185 120 188 Q130 185 134 168 Q126 175 120 175 Q114 175 106 168 Z"
              fill="url(#ac-skin)"/>

        {/* Ears */}
        <ellipse cx="74"  cy="118" rx="9" ry="13" fill="url(#ac-skin)"/>
        <ellipse cx="166" cy="118" rx="9" ry="13" fill="url(#ac-skin)"/>
        <ellipse cx="74"  cy="118" rx="5" ry="8"  fill="#c07858" opacity="0.4"/>
        <ellipse cx="166" cy="118" rx="5" ry="8"  fill="#c07858" opacity="0.4"/>

        {/* Head base */}
        <ellipse cx="120" cy="112" rx="46" ry="52" fill="url(#ac-skin)"/>

        {/* Face shadow */}
        <ellipse cx="120" cy="130" rx="38" ry="28" fill="rgba(160,80,60,0.08)"/>

        {/* Hair - base layer */}
        <path d="M74 100 Q68 58 92 40 Q108 28 120 28 Q132 28 148 40 Q172 58 166 100"
              fill="url(#ac-hair)"
              style={{ animation:'hairFlow 3s ease-in-out infinite' }}/>

        {/* Hair - top volume */}
        <path d="M82 96 Q74 55 96 36 Q108 25 120 25 Q132 25 144 36 Q166 55 158 96 Q148 72 136 66 Q128 62 120 63 Q112 62 104 66 Q92 72 82 96 Z"
              fill="url(#ac-hair)"/>

        {/* Hair strands */}
        <path d="M90 35 Q84 20 78 28 Q74 35 82 44" fill="url(#ac-hair)"/>
        <path d="M100 30 Q98 14 108 22" fill="url(#ac-hair)"/>
        <path d="M150 35 Q156 20 162 28 Q166 35 158 44" fill="url(#ac-hair)"/>
        <path d="M140 30 Q142 14 132 22" fill="url(#ac-hair)"/>
        {/* Side hair */}
        <path d="M74 100 Q68 120 72 145 Q78 158 88 162" fill="url(#ac-hair)" opacity="0.9"/>
        <path d="M166 100 Q172 120 168 145 Q162 158 152 162" fill="url(#ac-hair)" opacity="0.9"/>
        {/* Hair highlight */}
        <path d="M100 38 Q112 30 130 38 Q120 33 100 38 Z" fill="rgba(255,255,255,0.06)"/>

        {/* Eyebrows */}
        <path d={`M93 ${99+expr.browTilt} Q102 ${95+expr.browTilt} 113 ${98+expr.browTilt}`}
              stroke="#2a1e2b" strokeWidth="2.5" fill="none" strokeLinecap="round"
              style={{ transform:'none', transition:'d 0.3s ease' }}/>
        <path d={`M127 ${98+expr.browTilt} Q138 ${95+expr.browTilt} 147 ${99+expr.browTilt}`}
              stroke="#2a1e2b" strokeWidth="2.5" fill="none" strokeLinecap="round"/>

        {/* Upper eyelid shadow */}
        <ellipse cx="107" cy="112" rx="11" ry="4" fill="rgba(42,30,53,0.25)"/>
        <ellipse cx="133" cy="112" rx="11" ry="4" fill="rgba(42,30,53,0.25)"/>

        {/* Eyes white */}
        <ellipse cx="107" cy="114" rx="10" ry="10" fill="rgba(245,235,250,0.95)"/>
        <ellipse cx="133" cy="114" rx="10" ry="10" fill="rgba(245,235,250,0.95)"/>

        {/* Iris */}
        <ellipse cx={107+eyeOffset.x} cy={114+eyeOffset.y} rx="7" ry={expr.eyeH * eyeScaleY}
                 fill="url(#ac-eye-l)"
                 style={{ transition:'ry 0.08s ease, cx 0.05s ease, cy 0.05s ease' }}/>
        <ellipse cx={133+eyeOffset.x} cy={114+eyeOffset.y} rx="7" ry={expr.eyeH * eyeScaleY}
                 fill="url(#ac-eye-r)"
                 style={{ transition:'ry 0.08s ease, cx 0.05s ease, cy 0.05s ease' }}/>

        {/* Pupil */}
        <ellipse cx={107+eyeOffset.x} cy={114+eyeOffset.y+1} rx="3.5" ry={4 * eyeScaleY}
                 fill="#0d0818"
                 style={{ transition:'ry 0.08s ease' }}/>
        <ellipse cx={133+eyeOffset.x} cy={114+eyeOffset.y+1} rx="3.5" ry={4 * eyeScaleY}
                 fill="#0d0818"
                 style={{ transition:'ry 0.08s ease' }}/>

        {/* Eye shine */}
        <circle cx={109+eyeOffset.x} cy={111+eyeOffset.y} r="2.5" fill="rgba(255,255,255,0.9)"/>
        <circle cx={135+eyeOffset.x} cy={111+eyeOffset.y} r="2.5" fill="rgba(255,255,255,0.9)"/>
        <circle cx={106+eyeOffset.x} cy={115+eyeOffset.y} r="1.2" fill="rgba(255,255,255,0.5)"/>
        <circle cx={132+eyeOffset.x} cy={115+eyeOffset.y} r="1.2" fill="rgba(255,255,255,0.5)"/>

        {/* Eyelashes top */}
        {[-4,-1,2,5].map((dx,i) => (
          <line key={i}
                x1={107+dx} y1={104} x2={107+dx-1} y2={100}
                stroke="#2a1e2b" strokeWidth="1" strokeLinecap="round" opacity="0.7"/>
        ))}
        {[-4,-1,2,5].map((dx,i) => (
          <line key={i}
                x1={133+dx} y1={104} x2={133+dx-1} y2={100}
                stroke="#2a1e2b" strokeWidth="1" strokeLinecap="round" opacity="0.7"/>
        ))}

        {/* Nose */}
        <path d="M117 128 Q120 134 123 128" stroke="rgba(160,80,60,0.4)"
              strokeWidth="1.5" fill="none" strokeLinecap="round"/>

        {/* Cheeks */}
        <ellipse cx="88"  cy="126" rx="12" ry="7"
                 fill={`rgba(220,120,100,${expr.blushOpacity})`}
                 filter="url(#ac-soft)"/>
        <ellipse cx="152" cy="126" rx="12" ry="7"
                 fill={`rgba(220,120,100,${expr.blushOpacity})`}
                 filter="url(#ac-soft)"/>

        {/* Mouth */}
        <path d={expr.mouthD} fill="none" stroke="#9a5060"
              strokeWidth="2.5" strokeLinecap="round"
              style={{ transition:'d 0.4s ease' }}/>

        {/* Bottom lip highlight */}
        <path d="M114 130 Q120 133 126 130" stroke="rgba(255,180,160,0.3)"
              strokeWidth="1" fill="none" strokeLinecap="round"/>

        {/* Comfort: hand on chest gesture */}
        {mode === 'comfort' && (
          <g opacity="0.9">
            <path d="M95 218 Q105 208 115 212 Q118 215 116 222 Q108 232 98 228 Z"
                  fill="url(#ac-skin)" stroke="rgba(180,100,80,0.3)" strokeWidth="1"/>
          </g>
        )}

        {/* Joy: small wave */}
        {mode === 'joy' && (
          <g style={{ animation:'cloakSway 0.8s ease-in-out infinite', transformOrigin:'170px 240px' }}>
            <path d="M172 242 Q190 228 195 248 Q198 260 186 262 Q178 264 172 255 Z"
                  fill="url(#ac-skin)" stroke="rgba(180,100,80,0.3)" strokeWidth="1"/>
          </g>
        )}

        {/* Thinking: hand near chin */}
        {mode === 'thinking' && (
          <g>
            <path d="M104 172 Q112 164 118 168 Q120 172 118 178 Q112 185 106 180 Z"
                  fill="url(#ac-skin)" stroke="rgba(180,100,80,0.3)" strokeWidth="1"/>
          </g>
        )}

        {/* Shoes */}
        <ellipse cx="90"  cy="290" rx="24" ry="10" fill="#100818"/>
        <ellipse cx="150" cy="290" rx="24" ry="10" fill="#100818"/>
        <ellipse cx="90"  cy="287" rx="21" ry="7.5" fill="#1e1430"/>
        <ellipse cx="150" cy="287" rx="21" ry="7.5" fill="#1e1430"/>
        {/* Shoe accent */}
        <path d="M70 285 Q90 279 110 285" stroke="rgba(199,162,213,0.2)"
              strokeWidth="1" fill="none"/>
        <path d="M130 285 Q150 279 170 285" stroke="rgba(199,162,213,0.2)"
              strokeWidth="1" fill="none"/>
        <ellipse cx="92" cy="285" rx="6" ry="4" fill="rgba(199,162,213,0.1)"/>
        <ellipse cx="152" cy="285" rx="6" ry="4" fill="rgba(199,162,213,0.1)"/>
      </svg>
    </div>
  )
}