import './CommunityCharacter.css'

export default function CommunityCharacter({ privacy = false }) {
  return (
    <div className={`community-character${privacy ? ' is-private' : ''}`} role="img" aria-label={privacy ? 'Karakter AbbaYouth, privasi password aktif' : 'Karakter komunitas AbbaYouth full-body'}>
      <svg viewBox="0 0 320 560" aria-hidden="true">
        <defs>
          <linearGradient id="ay-person-coat" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#A887B8" /><stop offset=".55" stopColor="#65456F" /><stop offset="1" stopColor="#572039" /></linearGradient>
          <linearGradient id="ay-person-skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F4CFB4" /><stop offset="1" stopColor="#CA8E78" /></linearGradient>
          <linearGradient id="ay-person-trousers" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#30243A" /><stop offset="1" stopColor="#171020" /></linearGradient>
          <radialGradient id="ay-person-aura"><stop stopColor="#C7A2D5" stopOpacity=".22" /><stop offset="1" stopColor="#572039" stopOpacity="0" /></radialGradient>
          <radialGradient id="ay-person-face" cx="38%" cy="28%"><stop stopColor="#F8DCC6" /><stop offset="1" stopColor="#D4957D" /></radialGradient>
        </defs>
        <ellipse cx="160" cy="500" rx="106" ry="32" fill="#090610" opacity=".6" />
        <ellipse cx="160" cy="282" rx="145" ry="239" fill="url(#ay-person-aura)" />
        <path d="M113 333 103 467q-1 18 11 23l32 2 14-137-7-26zm47-5 6 164q1 12 14 13l30-2 3-18-23-160z" fill="url(#ay-person-trousers)" stroke="#A887B8" strokeOpacity=".3" strokeWidth="3" />
        <path d="M108 474q-25 8-26 23 0 9 15 10l55-2q8-5 3-17l-13-12zm83 20q-1 13 8 14l57-2q12-3 8-13-4-11-29-20l-25 8z" fill="#22172A" stroke="#C7A2D5" strokeOpacity=".48" strokeWidth="3" />
        <path d="M111 184q-34 13-43 57l-14 72q-3 19 13 26l24 8 18-63-5 72q57 24 116-1l-7-80 21 73 25-11q14-7 10-25l-19-72q-9-39-43-55l-27-11h-45z" fill="url(#ay-person-coat)" stroke="#D8BFE2" strokeOpacity=".38" strokeWidth="3" />
        <path d="m139 187 21 37 22-37-7-30h-29z" fill="#572039" />
        <path d="M144 217q16 19 32 0l-4 49-12 15-13-16z" fill="#C7A2D5" opacity=".86" />
        <path d="M160 282v31m-13-16h26" stroke="#F4EEF7" strokeOpacity=".88" strokeWidth="4" strokeLinecap="round" />
        <path d="M140 95q0-44 23-52 29-10 46 13 15 21 8 61-5 37-31 47-27 10-42-20-8-17-4-49z" fill="url(#ay-person-face)" stroke="#F5DCCB" strokeOpacity=".48" strokeWidth="2" />
        <path d="M137 105q-8-43 18-66 22-18 48-3 24 14 23 49l-8 30q-7-20-15-32-22 8-39-8-5 19-25 30z" fill="#211725" />
        <path d="M146 117q9-6 17 0m18 0q9-6 17 0" fill="none" stroke="#382832" strokeWidth="3" strokeLinecap="round" />
        <path className="community-character__eyes" d="M157 141q8 7 16 0" fill="none" stroke="#8C4655" strokeWidth="3" strokeLinecap="round" />
        <path d="M73 284q-18 8-31-4l-16-18q-7-8-1-14 7-5 13 2l12 12 12-41q3-10 11-6 7 3 3 12l-6 32z" fill="url(#ay-person-skin)" />
        <path d="M246 284q19 8 31-4l16-18q7-8 1-14-7-5-13 2l-12 12-12-41q-3-10-11-6-7 3-3 12l6 32z" fill="url(#ay-person-skin)" />
        <g className="community-character__privacy-hands">
          <path d="M137 121q4-20 15-22 7-1 12 6l8 13-8 12q-13 5-27-1zm73 0q-4-20-15-22-7-1-12 6l-8 13 8 12q13 5 27-1z" fill="url(#ay-person-skin)" stroke="#B87769" strokeWidth="2" strokeLinejoin="round" />
          <path d="M148 101q7-4 13 1m40-1q-7-4-13 1" fill="none" stroke="#B87769" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
      <span>{privacy ? 'Password kamu aman' : 'Bertumbuh bersama'}</span>
    </div>
  )
}
