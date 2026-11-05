import './CommunityMascot.css'

const LABEL = {
  welcome:  'welcome to the family',
  password: 'rahasia kamu aman 🤍',
  joy:      'puji Tuhan! 🙌',
  comfort:  "kamu tidak sendirian 🤍",
  thinking: 'sedang berdoa untukmu…',
}

export default function CommunityMascot({ mode = 'welcome' }) {
  const privacy  = mode === 'password'
  const isJoy    = mode === 'joy'
  const isComfort= mode === 'comfort'
  const isThink  = mode === 'thinking'

  const cls = `community-mascot ${
    privacy  ? 'privacy'  :
    isJoy    ? 'joy'      :
    isComfort? 'comfort'  :
    isThink  ? 'thinking' : ''
  }`

  // Mouth path changes per mood
  const mouthPath = isJoy
    ? 'M108 124Q120 136 132 124'   // big smile
    : isComfort
    ? 'M110 128Q120 124 130 128'   // slight frown
    : 'M109 126Q120 133 131 126'   // neutral smile

  // Eye brow positions per mood
  const browLPath = isComfort
    ? 'M97 105Q104 101 111 104'    // sad brows
    : isJoy
    ? 'M97 103Q104 99 111 103'     // raised happy
    : 'M97 104Q104 100 111 104'    // normal

  const browRPath = isComfort
    ? 'M129 104Q136 101 143 105'
    : isJoy
    ? 'M129 103Q136 99 143 103'
    : 'M129 100Q136 96 143 100'

  // Aura color per mood
  const auraColor = isJoy     ? 'rgba(168,212,160,0.12)'
                  : isComfort ? 'rgba(160,180,212,0.12)'
                  : isThink   ? 'rgba(196,164,216,0.12)'
                  : 'rgba(101,80,128,0.1)'

  return (
    <div className={cls}
         role="img"
         aria-label={LABEL[mode] || LABEL.welcome}>
      <svg viewBox="0 0 240 300" aria-hidden="true">
        <defs>
          <linearGradient id="cm-hoodie" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#4a2f72"/>
            <stop offset="1" stopColor="#2a1545"/>
          </linearGradient>
          <linearGradient id="cm-skin" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#f2c4a5"/>
            <stop offset="1" stopColor="#d9967e"/>
          </linearGradient>
          <linearGradient id="cm-hair" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#2b2031"/>
            <stop offset="1" stopColor="#1a1020"/>
          </linearGradient>
          <radialGradient id="cm-face-grad" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#f5cbb0"/>
            <stop offset="100%" stopColor="#d9967e"/>
          </radialGradient>
        </defs>

        {/* Mood aura ring */}
        <ellipse
          className="mood-aura"
          cx="120" cy="155"
          rx="95" ry="112"
          fill={auraColor}
        />

        {/* Halo / ambient glow */}
        <ellipse
          className="halo"
          cx="120" cy="155"
          rx="82" ry="98"
          fill="#7855b6"
          opacity="0.11"
        />

        {/* Floating sparks */}
        <path
          className="spark s1"
          d="M32 88v12m-6-6h12  M202 54v9m-4.5-4.5h9  M208 148v10m-5-5h10"
          stroke="#c7a8f0"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          className="spark s2"
          d="M45 180v8m-4-4h8  M195 110v8m-4-4h8"
          stroke="#a8d4d4"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.6"
        />

        {/* Body / hoodie */}
        <path
          d="M72 178Q48 198 45 238L38 272Q120 292 202 272L195 238Q192 198 168 178Z"
          fill="url(#cm-hoodie)"
          stroke="rgba(186,155,223,0.15)"
          strokeWidth="1.5"
        />

        {/* Hoodie pocket / front panel */}
        <path
          d="M90 170Q120 192 150 170L143 158H97Z"
          fill="#351c50"
          stroke="rgba(186,155,223,0.12)"
          strokeWidth="1.5"
        />

        {/* Hoodie center line */}
        <line x1="120" y1="178" x2="120" y2="272"
              stroke="rgba(186,155,223,0.1)" strokeWidth="1.5"/>

        {/* Shirt cross */}
        <g className="shirt-cross">
          <line x1="120" y1="208" x2="120" y2="232"
                stroke="rgba(220,200,240,0.7)" strokeWidth="3" strokeLinecap="round"/>
          <line x1="109" y1="216" x2="131" y2="216"
                stroke="rgba(220,200,240,0.7)" strokeWidth="3" strokeLinecap="round"/>
        </g>

        {/* Neck */}
        <rect x="108" y="144" width="24" height="30" rx="10"
              fill="url(#cm-skin)"/>

        {/* Ears */}
        <ellipse cx="74"  cy="108" rx="10" ry="14" fill="#e9b69a"/>
        <ellipse cx="166" cy="108" rx="10" ry="14" fill="#e9b69a"/>
        <ellipse cx="74"  cy="108" rx="6"  ry="9"  fill="#d9967e" opacity="0.5"/>
        <ellipse cx="166" cy="108" rx="6"  ry="9"  fill="#d9967e" opacity="0.5"/>

        {/* Head */}
        <ellipse cx="120" cy="106" rx="46" ry="52"
                 fill="url(#cm-face-grad)"/>

        {/* Cheeks */}
        <ellipse cx="86"  cy="120" rx="10" ry="7"
                 fill="rgba(220,130,110,0.22)"/>
        <ellipse cx="154" cy="120" rx="10" ry="7"
                 fill="rgba(220,130,110,0.22)"/>

        {/* Hair */}
        <path
          d="M76 100Q72 62 96 46Q118 28 144 42Q170 38 174 72L163 95L151 76Q126 86 112 68Q98 88 82 94Z"
          fill="url(#cm-hair)"
        />
        <path
          d="M88 66Q108 42 138 48Q152 50 162 62Q132 54 114 74Q99 85 84 86Z"
          fill="#3d2a40" opacity="0.6"
        />

        {/* Hair strand detail */}
        <path d="M96 48Q102 38 114 34" stroke="#4b344c" strokeWidth="2"
              fill="none" strokeLinecap="round" opacity="0.5"/>

        {/* Eyebrows */}
        <path className="brow-l" d={browLPath}
              stroke="#2a1e2b" strokeWidth="2.8"
              fill="none" strokeLinecap="round"/>
        <path className="brow-r" d={browRPath}
              stroke="#2a1e2b" strokeWidth="2.8"
              fill="none" strokeLinecap="round"/>

        {/* Eyes */}
        <g className="eyes">
          <ellipse className="eye-l" cx="107" cy="112" rx="5.5" ry="7"
                   fill="#2a1e2b"/>
          <ellipse className="eye-r" cx="133" cy="112" rx="5.5" ry="7"
                   fill="#2a1e2b"/>
          {/* Eye shine */}
          <circle cx="109" cy="110" r="2" fill="white" opacity="0.9"/>
          <circle cx="135" cy="110" r="2" fill="white" opacity="0.9"/>
          <circle cx="105" cy="114" r="1" fill="white" opacity="0.4"/>
          <circle cx="131" cy="114" r="1" fill="white" opacity="0.4"/>
        </g>

        {/* Hands covering eyes (privacy mode) */}
        <g className="hands">
          <path
            d="M74 105Q86 82 103 83Q112 84 110 94L91 116Z"
            fill="#e9b69a" stroke="#c98372" strokeWidth="1.5"
          />
          <path
            d="M166 105Q154 82 137 83Q128 84 130 94L149 116Z"
            fill="#e9b69a" stroke="#c98372" strokeWidth="1.5"
          />
          {/* Finger lines */}
          <path d="M88 88Q91 84 96 85" stroke="#c98372" strokeWidth="1"
                fill="none" strokeLinecap="round" opacity="0.6"/>
          <path d="M152 88Q149 84 144 85" stroke="#c98372" strokeWidth="1"
                fill="none" strokeLinecap="round" opacity="0.6"/>
        </g>

        {/* Mouth */}
        <path
          className="mouth"
          d={mouthPath}
          fill="none"
          stroke="#8c4655"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Waving arm */}
        <g className="wave">
          <path
            d="M172 198Q198 178 196 148L194 128Q194 120 200 120Q207 121 208 130L211 152Q215 184 188 212Z"
            fill="#e9b69a" stroke="#c98372" strokeWidth="1.5"
          />
          {/* Fingers */}
          <path
            d="M198 132L196 114Q196 107 202 107Q208 108 208 115L209 133"
            fill="#f0c0a0" stroke="#c98372" strokeWidth="1.5"
          />
          <path
            d="M207 133L211 117Q213 110 218 113Q222 117 219 124L213 140"
            fill="#f0c0a0" stroke="#c98372" strokeWidth="1.5"
          />
          <path
            d="M213 138L219 125Q222 119 226 122Q229 126 226 132L218 145"
            fill="#f0c0a0" stroke="#c98372" strokeWidth="1.5"
            opacity="0.8"
          />
        </g>

        {/* Left arm (resting) */}
        <path
          d="M68 198Q44 178 46 155L48 140Q48 133 54 133Q60 134 60 141L58 162Q56 182 72 205Z"
          fill="#4a2f72" stroke="rgba(186,155,223,0.12)" strokeWidth="1"
          opacity="0.9"
        />
        {/* Left hand */}
        <ellipse cx="60" cy="162" rx="10" ry="9"
                 fill="#e9b69a" stroke="#c98372" strokeWidth="1"/>

        {/* Shoes */}
        <ellipse cx="85"  cy="282" rx="20" ry="9" fill="#2a1545"/>
        <ellipse cx="155" cy="282" rx="20" ry="9" fill="#2a1545"/>
        <ellipse cx="85"  cy="279" rx="18" ry="7" fill="#3d2468"/>
        <ellipse cx="155" cy="279" rx="18" ry="7" fill="#3d2468"/>
        <path d="M68 278Q85 272 102 278" stroke="rgba(186,155,223,0.3)"
              strokeWidth="1" fill="none"/>
        <path d="M138 278Q155 272 172 278" stroke="rgba(186,155,223,0.3)"
              strokeWidth="1" fill="none"/>
      </svg>

      <span>{LABEL[mode] || LABEL.welcome}</span>
    </div>
  )
}