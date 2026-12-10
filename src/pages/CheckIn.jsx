// src/pages/CheckIn.jsx — tampilan baru (pastel, roda perasaan, firman & renungan). Logika check-in tidak berubah.
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import MoodFace from './faith/MoodFace'
import MoodWheel from './faith/MoodWheel'
import { MOOD_BY, MOOD_MODE, REKOMENDASI, SAAT_TEDUH, weekStats, initial } from './faith/faith'
import './faith/faith.css'

const REC_COLORS = ['#FFF0BF', '#D2F5F2', '#E7DEFF']
const WIB = { timeZone: 'Asia/Jakarta' }

export default function CheckIn({ session, namaUser, streak, onStreakUpdate, onMoodChange, onNavigate }) {
  const [step, setStep] = useState('checkin')            // checkin | loading | result
  const [selectedMood, setSelectedMood] = useState(null)
  const [catatan, setCatatan] = useState('')
  const [result, setResult] = useState(null)
  const [sudahCheckin, setSudahCheckin] = useState(false)
  const [error, setError] = useState('')
  const [amen, setAmen] = useState(false)
  const [openTeduh, setOpenTeduh] = useState(null)
  const [riwayat, setRiwayat] = useState([])

  const loadWeek = useCallback(async () => {
    const since = new Date(Date.now() - 16 * 864e5).toISOString()
    const { data } = await supabase.from('checkins').select('mood, created_at')
      .eq('user_id', session.user.id).gte('created_at', since).order('created_at', { ascending: true })
    if (data) setRiwayat(data)
  }, [session.user.id])

  useEffect(() => {
    let dead = false
    ;(async () => {
      const today = new Date().toLocaleDateString('en-CA', WIB)
      const { data } = await supabase.from('checkins').select('*').eq('user_id', session.user.id)
        .gte('created_at', new Date(today + 'T00:00:00+07:00').toISOString())
        .lte('created_at', new Date(today + 'T23:59:59+07:00').toISOString()).maybeSingle()
      if (!dead && data) { setSudahCheckin(true); setResult(data); setStep('result') }
      if (!dead) await loadWeek()
    })()
    return () => { dead = true }
  }, [session.user.id, loadWeek])

  const pickMood = (value) => { setSelectedMood(value); onMoodChange?.(MOOD_MODE[value] || 'welcome') }

  const handleCheckin = async () => {
    if (!selectedMood) return
    setStep('loading'); setError('')
    try {
      // Edge Function: kunci Gemini aman di server
      const { data: parsed, error: fnError } = await supabase.functions.invoke('gemini-checkin', { body: { mood: selectedMood, catatan } })
      if (fnError || !parsed?.ayat) {
        let pesan = fnError?.message || 'Renungan gagal dibuat'
        try { const j = await fnError?.context?.json?.(); if (j?.error) pesan = j.error } catch { /* abaikan */ }
        throw new Error(pesan)
      }
      const today = new Date().toLocaleDateString('en-CA', WIB)
      await supabase.from('checkins').insert({ user_id: session.user.id, mood: selectedMood, catatan, ayat: parsed.ayat, renungan: parsed.renungan, pertanyaan: parsed.pertanyaan })
      const { data: profile } = await supabase.from('profiles').select('last_checkin,streak_count,grace_used,longest_streak').eq('id', session.user.id).maybeSingle()
      const kemarin = new Date(); kemarin.setDate(kemarin.getDate() - 1)
      const kemarinStr = kemarin.toLocaleDateString('en-CA', WIB)
      const dua = new Date(); dua.setDate(dua.getDate() - 2)
      const duaStr = dua.toLocaleDateString('en-CA', WIB)
      let streakBaru = 1, graceUsed = false
      if (profile?.last_checkin === kemarinStr) { streakBaru = (profile.streak_count || 0) + 1 }
      else if (profile?.last_checkin === duaStr && !profile?.grace_used) { streakBaru = (profile.streak_count || 0) + 1; graceUsed = true }
      const longest = Math.max(streakBaru, profile?.longest_streak || 0)
      await supabase.from('profiles').update({ last_checkin: today, streak_count: streakBaru, grace_used: graceUsed, longest_streak: longest }).eq('id', session.user.id)
      onStreakUpdate?.(streakBaru)
      setResult({ ...parsed, mood: selectedMood })
      setStep('result')
      loadWeek()
    } catch (err) {
      console.error(err); setStep('checkin')
      setError('Terjadi kesalahan: ' + err.message)
    }
  }

  const mood = MOOD_BY[result?.mood || selectedMood]
  const week = weekStats(riwayat)
  const diff = week.count - week.prevCount
  const todayLabel = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', ...WIB })
  const recs = REKOMENDASI[result?.mood] || []

  return (
    <div className="fp fp-check">
      <div className="fp-blobs" aria-hidden="true" />
      <div className="fp-wrap">
        <header className="fp-top">
          <div className="fp-who">
            <div className="fp-avatar" aria-hidden="true">{initial(namaUser)}</div>
            <div style={{ minWidth: 0 }}>
              <div className="fp-hi">Selamat datang kembali!</div>
              <div className="fp-name">{namaUser}</div>
            </div>
          </div>
          <div className="fp-chips">
            <span className="fp-chip">📅 {todayLabel}</span>
            {streak > 0 && <span className="fp-chip fp-chip--hot">🔥 {streak} hari</span>}
          </div>
        </header>

        <div className="fp-grid">
          <main className="fp-main">
            <div className="fp-hero">
              <div>
                <h1 className="fp-h1">Mari check-in<br />bersama <em>Tuhan</em> hari ini</h1>
                <p className="fp-lead">Apa pun yang kamu rasakan hari ini, kamu tidak harus menjalaninya sendirian.</p>
              </div>
            </div>

            {step === 'checkin' && (
              <>
                <section className="fp-card fp-mood-card" aria-labelledby="mood-h">
                  <h2 id="mood-h" className="fp-h2" style={{ textAlign: 'center' }}>Bagaimana perasaanmu?</h2>
                  <div className="fp-bigface" aria-live="polite">
                    {mood ? <MoodFace key={mood.value} mood={mood.value} size={120} label={`Wajah ${mood.label}`} className="fp-pop" /> : <MoodFace mood="butuh_doa" size={96} />}
                  </div>
                  <p className="fp-iam">{mood ? <>Aku merasa {mood.label}<small>{mood.desc}</small></> : <>Pilih satu di roda<small>Ketuk wajah yang paling menggambarkan hatimu</small></>}</p>
                  <MoodWheel value={selectedMood} onChange={pickMood} />
                </section>

                <section className="fp-card fp-note">
                  <h2 className="fp-h2"><label htmlFor="catatan">Ceritakan sedikit (opsional)</label></h2>
                  <textarea id="catatan" maxLength={500} placeholder="Misalnya: Hari ini aku bersyukur untuk…" value={catatan} onChange={e => setCatatan(e.target.value)} />
                  <span className="fp-count">{catatan.length}/500</span>
                </section>

                {error && <div className="fp-card fp-card--tint" role="alert" style={{ background: '#FFE1DC', color: '#8A1C10' }}>{error}</div>}

                <button type="button" className="fp-cta" onClick={handleCheckin} disabled={!selectedMood}>
                  <span aria-hidden="true">📖</span> Dapatkan Firman Hari Ini →
                </button>
              </>
            )}

            {step === 'loading' && (
              <section className="fp-card fp-loading" role="status" aria-live="polite">
                <div className="fp-bounce"><MoodFace mood={selectedMood || 'bersyukur'} size={96} /></div>
                <h2 style={{ margin: '14px 0 4px', fontSize: 20 }}>Sedang menyiapkan firman untukmu…</h2>
                <p className="fp-lead" style={{ margin: '0 auto' }}>Sebentar ya 🙏</p>
              </section>
            )}

            {step === 'result' && result && (
              <article className="fp-result" aria-live="polite">
                {sudahCheckin && <div className="fp-done-banner"><span aria-hidden="true">✓</span> Kamu sudah check-in hari ini. Ini firman untukmu.</div>}
                {mood && (
                  <div className="fp-moodbar">
                    <MoodFace mood={mood.value} size={44} label={`Wajah ${mood.label}`} />
                    <div>Aku merasa {mood.label} <span>· {todayLabel}</span></div>
                  </div>
                )}
                <section className="fp-verse">
                  <div className="fp-verse-label">Firman Hari Ini</div>
                  <p>{result.ayat}</p>
                  <span className="fp-ref">{result.referensi || 'Alkitab'}</span>
                </section>
                <section className="fp-read"><h2 className="fp-h2">Renungan</h2><p>{result.renungan}</p></section>
                {result.pertanyaan && <section className="fp-ask"><h2 className="fp-h2" style={{ fontFamily: 'DM Sans, sans-serif', fontStyle: 'normal' }}>Untuk direnungkan</h2>{result.pertanyaan}</section>}
                {result.doa && (
                  <section className="fp-pray">
                    <h2 className="fp-h2">Doa</h2>
                    <p>{result.doa}</p>
                    <div className="fp-actions">
                      <button type="button" className={`fp-btn fp-amen${amen ? ' is-on' : ''}`} aria-pressed={amen} onClick={() => setAmen(a => !a)}>🙏 {amen ? 'Amin' : 'Aku mengaminkan'}</button>
                      <button type="button" className="fp-btn" onClick={() => onNavigate?.('prayer')}>Bagikan ke Dinding Doa</button>
                    </div>
                  </section>
                )}
                {recs.length > 0 && (
                  <section>
                    <h2 className="fp-h2">Langkah kecil untukmu</h2>
                    <div className="fp-recs">
                      {recs.map((r, i) => (
                        <button key={r.title} type="button" className="fp-rec" style={{ background: REC_COLORS[i % 3] }} disabled={!r.go} onClick={() => r.go && onNavigate?.(r.go)}>
                          <span className="fp-rec-ico" aria-hidden="true">{r.icon}</span>
                          <span><b>{r.title}</b><small>{r.desc}</small>{r.ref && <em>{r.ref}</em>}</span>
                          {r.go && <span className="fp-go" aria-hidden="true">›</span>}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </article>
            )}
          </main>

          <aside className="fp-side" aria-label="Ringkasan">
            <section className="fp-streak">
              <div>
                <span className="fp-streak-tag">Total Streak</span>
                <div className="fp-streak-num">{streak || 0} <small>hari</small></div>
                <div className="fp-streak-sub">{streak > 0 ? 'Terus jaga api semangatmu 🔥' : 'Check-in hari ini untuk memulai'}</div>
              </div>
              <div className="fp-flame" aria-hidden="true">🔥</div>
            </section>

            <section className="fp-card" aria-labelledby="week-h">
              <h2 id="week-h" className="fp-h2">Statistik minggu ini</h2>
              <div className="fp-week" role="img" aria-label={`Check-in minggu ini: ${week.count} dari 7 hari`}>
                {week.days.map(d => {
                  const m = d.mood ? MOOD_BY[d.mood] : null
                  return (
                    <div key={d.key} className={`fp-day${d.isToday ? ' is-today' : ''}`}>
                      <div className="fp-pill" style={m ? { '--soft': m.soft, '--main': m.main } : undefined}>
                        <div className="fp-fill" style={{ height: `${m ? m.level : d.future ? 8 : 14}%` }}>{m && <MoodFace mood={m.value} size={34} />}</div>
                      </div>
                      <span className="fp-abbr">{d.abbr}</span>
                    </div>
                  )
                })}
              </div>
              <div className="fp-week-sum">
                <span><b>{week.count}</b>/7 hari check-in</span>
                <span className={`fp-trend ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`}>{diff > 0 ? `↑ ${diff} dari minggu lalu` : diff < 0 ? `↓ ${-diff} dari minggu lalu` : 'Sama dengan minggu lalu'}</span>
              </div>
            </section>

            <section aria-labelledby="teduh-h">
              <h2 id="teduh-h" className="fp-h2">Saat teduh</h2>
              <div className="fp-teduh">
                {SAAT_TEDUH.map(t => (
                  <button key={t.id} type="button" className="fp-tile" style={{ '--bg': t.color }} aria-expanded={openTeduh === t.id} onClick={() => setOpenTeduh(o => (o === t.id ? null : t.id))}>
                    <b>{t.title}</b><small>{t.sub}</small><span className="fp-arr" aria-hidden="true">›</span>
                  </button>
                ))}
                {openTeduh && (
                  <ol className="fp-steps" aria-label={`Langkah ${SAAT_TEDUH.find(t => t.id === openTeduh)?.title}`}>
                    {SAAT_TEDUH.find(t => t.id === openTeduh)?.steps.map(s => <li key={s}>{s}</li>)}
                  </ol>
                )}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
