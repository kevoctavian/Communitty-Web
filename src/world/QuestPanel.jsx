// src/world/QuestPanel.jsx
// Kartu "Quest Harian": 3 misi rohani ringan, reset tiap 00.00 WIB.
const fmtReset = ms => {
  const m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60)
  return h > 0 ? `${h} jam ${m % 60} menit` : `${m} menit`
}
const DAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S']   // Minggu..Sabtu

export default function QuestPanel({ quests: Q, onGo, onClose }) {
  const pct = Math.round((Q.count / Q.total) * 100)
  return (
    <aside className="wd-quest" aria-label="Quest harian">
      <header className="wd-quest-head">
        <div>
          <div className="wd-kicker">Quest harian</div>
          <div className="wd-quest-sub">Reset dalam {fmtReset(Q.resetMs)} · 00.00 WIB</div>
        </div>
        <button type="button" className="wd-x" onClick={onClose} aria-label="Tutup quest">✕</button>
      </header>

      <div className="wd-bar" role="progressbar" aria-valuemin={0} aria-valuemax={Q.total} aria-valuenow={Q.count}
           aria-label={`${Q.count} dari ${Q.total} quest selesai`}>
        <span style={{ width: `${pct}%` }} />
      </div>

      <ul className="wd-quest-list">
        {Q.quests.map(q => {
          const ok = Q.done.has(q.id)
          return (
            <li key={q.id} className={`wd-q${ok ? ' is-done' : ''}`}>
              <span className="wd-q-ico" aria-hidden="true">{ok ? '✓' : q.icon}</span>
              <div className="wd-q-body">
                <div className="wd-q-title">{q.title}</div>
                <div className="wd-q-desc">{q.desc}</div>
                <div className="wd-q-meta">±{q.menit} menit</div>
              </div>
              {!ok && (q.kind === 'manual'
                ? <button type="button" className="wd-btn wd-btn--sm" onClick={() => Q.complete(q.id)}>Sudah</button>
                : <button type="button" className="wd-btn wd-btn--sm wd-btn--primary" onClick={() => onGo(q)}>Pergi →</button>)}
            </li>
          )
        })}
      </ul>

      {Q.allDone && (
        <div className="wd-quest-done" role="status">
          🕊 Semua quest hari ini selesai. Sampai jumpa besok!
        </div>
      )}

      <footer className="wd-quest-foot">
        <div className="wd-week" aria-label="7 hari terakhir">
          {Q.week.map(d => (
            <span key={d.key} className={`wd-dot${d.full ? ' is-on' : ''}`}
                  title={d.key + (d.full ? ' · selesai semua' : '')}>
              {DAYS[new Date(d.key + 'T12:00:00Z').getUTCDay()]}
            </span>
          ))}
        </div>
        <div className="wd-quest-streak">{Q.streak > 0 ? `🔥 ${Q.streak} hari beruntun` : 'Selesaikan 3 quest untuk memulai rangkaian'}</div>
      </footer>
    </aside>
  )
}
