import './CommunityMascot.css'

const LABEL = {
  welcome: 'welcome to the family',
  password: 'rahasia kamu aman',
  joy: 'puji Tuhan!',
  comfort: 'kamu tidak sendirian',
  thinking: 'sedang berdoa untukmu…',
}

export default function CommunityMascot({ mode = 'welcome' }) {
  const privacy = mode === 'password'
  const isJoy = mode === 'joy'
  const isComfort = mode === 'comfort'
  const isThink = mode === 'thinking'
  const cls = `community-mascot ${privacy ? 'privacy' : isJoy ? 'joy' : isComfort ? 'comfort' : isThink ? 'thinking' : 'welcome'}`
  const mouthPath = isJoy ? 'M108 127Q120 141 132 127' : isComfort ? 'M110 131Q120 126 130 131' : 'M109 127Q120 136 131 127'
  const browLPath = isComfort ? 'M97 103Q104 100 111 104' : isJoy ? 'M97 101Q104 97 111 102' : 'M97 103Q104 99 111 103'
  const browRPath = isComfort ? 'M129 104Q136 100 143 103' : isJoy ? 'M129 102Q136 97 143 101' : 'M129 103Q136 99 143 103'

  return (
    <div className={cls} role="img" aria-label={LABEL[mode] || LABEL.welcome}>
      <svg viewBox="0 0 240 300" aria-hidden="true">
        <defs>
          <linearGradient id="cm-hoodie" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8066A5" /><stop offset="1" stopColor="#572039" /></linearGradient>
          <linearGradient id="cm-skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F6CEB2" /><stop offset="1" stopColor="#D99C82" /></linearGradient>
          <linearGradient id="cm-hair" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#382C3C" /><stop offset="1" stopColor="#211725" /></linearGradient>
          <radialGradient id="cm-face-grad" cx="42%" cy="32%" r="75%"><stop stopColor="#F8D8C0" /><stop offset="1" stopColor="#D99C82" /></radialGradient>
        </defs>

        <ellipse className="mood-aura" cx="120" cy="157" rx="91" ry="112" />
        <ellipse className="halo" cx="120" cy="157" rx="77" ry="96" />
        <path className="spark s1" d="M34 91v10m-5-5h10M202 67v8m-4-4h8" />
        <path className="spark s2" d="M42 174v7m-3.5-3.5h7M199 157v7m-3.5-3.5h7" />

        {/* Hoodie silhouette and warm lining */}
        <path d="M82 171Q59 181 49 211L39 273Q120 293 201 273L191 211Q181 181 158 171L144 163H96Z" fill="url(#cm-hoodie)" stroke="#A88DB8" strokeOpacity=".3" strokeWidth="2" />
        <path d="M91 174Q120 195 149 174L140 159H100Z" fill="#572039" />
        <path d="M102 181L108 206M138 181L132 206" fill="none" stroke="#BDA9C8" strokeOpacity=".62" strokeWidth="2" strokeLinecap="round" />
        <path d="M120 211v22m-9-13h18" fill="none" stroke="#F2B59D" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 231Q120 246 160 231L156 256Q120 267 84 256Z" fill="#40243F" stroke="#A88DB8" strokeOpacity=".22" strokeWidth="1.5" />

        {/* Neck, ears and face */}
        <path d="M106 143h28v31q-14 13-28 0z" fill="url(#cm-skin)" />
        <ellipse cx="75" cy="108" rx="10" ry="14" fill="#E4AE91" />
        <ellipse cx="165" cy="108" rx="10" ry="14" fill="#E4AE91" />
        <ellipse cx="120" cy="106" rx="46" ry="53" fill="url(#cm-face-grad)" />
        <ellipse cx="87" cy="121" rx="9" ry="6" fill="#D88681" opacity=".24" />
        <ellipse cx="153" cy="121" rx="9" ry="6" fill="#D88681" opacity=".24" />

        {/* Recognizable swept dark hair */}
        <path d="M75 103Q70 69 91 49Q111 30 137 39Q165 39 173 67Q177 81 164 100L154 83Q132 88 113 69Q99 88 81 95Z" fill="url(#cm-hair)" />
        <path d="M82 73Q99 42 132 44Q151 45 164 62Q139 54 119 72Q101 86 82 87Z" fill="#584359" opacity=".58" />
        <path d="M94 49Q102 39 114 36" fill="none" stroke="#806B83" strokeWidth="2" strokeLinecap="round" opacity=".45" />

        {/* Expression */}
        <path className="brow-l" d={browLPath} />
        <path className="brow-r" d={browRPath} />
        <g className="eyes">
          <ellipse className="eye-l" cx="107" cy="112" rx="5" ry="6.5" />
          <ellipse className="eye-r" cx="133" cy="112" rx="5" ry="6.5" />
          <circle cx="109" cy="110" r="1.7" fill="#FFF" />
          <circle cx="135" cy="110" r="1.7" fill="#FFF" />
        </g>
        <path className="mouth" d={mouthPath} />

        {/* Welcoming raised hand; hidden while protecting privacy */}
        <g className="wave">
          <path d="M163 192Q184 187 190 168L194 145Q195 138 201 139Q207 140 206 147L204 174Q201 198 179 214Z" fill="url(#cm-skin)" stroke="#B87769" strokeWidth="1.5" />
          <path d="M196 151L195 129Q195 122 201 122Q207 122 207 129L208 151M205 151L211 132Q213 126 218 128Q223 130 220 137L213 158M211 155L220 141Q224 136 228 139Q232 143 227 149L217 165" fill="url(#cm-skin)" stroke="#B87769" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        <path d="M77 193Q58 187 53 169L49 149Q48 142 54 141Q60 141 61 148L65 171Q69 185 86 193Z" fill="#694B7D" stroke="#A88DB8" strokeOpacity=".25" strokeWidth="1.5" />
        <path d="M51 152Q47 146 51 142Q56 139 61 145L66 157" fill="url(#cm-skin)" stroke="#B87769" strokeWidth="1.3" />

        {/* Both hands cover eyes in password mode */}
        <g className="privacy-hands">
          <path d="M78 111Q79 91 93 85Q101 82 108 89L116 105L106 119Q94 124 81 120Z" fill="url(#cm-skin)" stroke="#B87769" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M162 111Q161 91 147 85Q139 82 132 89L124 105L134 119Q146 124 159 120Z" fill="url(#cm-skin)" stroke="#B87769" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M91 89q6-3 11 1m34-1q6-4 11-1" fill="none" stroke="#B87769" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
      <span>{LABEL[mode] || LABEL.welcome}</span>
    </div>
  )
}
