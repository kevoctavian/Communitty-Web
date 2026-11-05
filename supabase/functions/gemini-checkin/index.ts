// supabase/functions/gemini-checkin/index.ts
// Membuat renungan check-in lewat Gemini. Kunci Gemini hanya ada di server
// (secret GEMINI_API_KEY), tidak pernah dikirim ke browser.
//
// Keamanan:
//  - Wajib login (JWT Supabase dicek).
//  - Klien hanya mengirim mood + catatan; prompt dan histori dibuat di server,
//    jadi fungsi ini tidak bisa dipakai sebagai proxy Gemini serbaguna.
//  - Sudah check-in hari ini → ditolak (batas pemakaian 1x per hari).

import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MOODS = ['bersyukur', 'semangat', 'sedih', 'cemas', 'lelah', 'butuh_doa']
const MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)

  try {
    // 1) Autentikasi: pakai JWT milik pengguna sehingga RLS tetap berlaku
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
    )
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return json({ error: 'Silakan login terlebih dahulu' }, 401)

    // 2) Validasi input
    const body = await req.json().catch(() => ({}))
    const mood = String(body?.mood ?? '')
    const catatan = String(body?.catatan ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500)
    if (!MOODS.includes(mood)) return json({ error: 'Mood tidak valid' }, 400)

    // 3) Batas: satu renungan per hari (zona Asia/Jakarta)
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
    const { data: sudah } = await supabase.from('checkins').select('mood')
      .eq('user_id', user.id)
      .gte('created_at', new Date(`${today}T00:00:00+07:00`).toISOString())
      .lte('created_at', new Date(`${today}T23:59:59+07:00`).toISOString())
      .limit(1)
    if (sudah && sudah.length > 0) return json({ error: 'Kamu sudah check-in hari ini' }, 409)

    // 4) Histori 7 check-in terakhir (milik pengguna ini)
    const { data: histori } = await supabase.from('checkins').select('mood, catatan')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(7)
    const historiText = histori?.map((h) =>
      `- Mood: ${h.mood}${h.catatan ? ', Catatan: ' + h.catatan : ''}`).join('\n') || 'Belum ada histori'

    // 5) Prompt (sama seperti sebelumnya, kini dibuat di server)
    const prompt = `Kamu adalah pendamping rohani Kristen yang hangat dan penuh kasih.

Pengguna hari ini merasa: ${mood}
${catatan ? `Catatan mereka: "${catatan}"` : ''}

Histori 7 hari terakhir:
${historiText}

Berikan respons HANYA dalam format JSON berikut, tanpa penjelasan apapun, tanpa backtick, langsung JSON murni:
{
  "ayat": "tulis teks ayat Alkitab yang relevan di sini",
  "referensi": "tulis referensi seperti Yosua 1:9 atau Filipi 4:6-7",
  "renungan": "tulis 2-3 kalimat renungan singkat yang personal dan hangat",
  "pertanyaan": "tulis 1 pertanyaan refleksi yang mendalam",
  "doa": "tulis doa singkat 2-3 kalimat"
}`

    // 6) Panggil Gemini (kunci dikirim lewat header, bukan di URL)
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) return json({ error: 'Layanan belum dikonfigurasi' }, 500)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 1000 },
        }),
      },
    )
    const data = await res.json()
    if (!res.ok) {
      console.error('Gemini error', res.status, JSON.stringify(data).slice(0, 500))
      return json({ error: 'Layanan renungan sedang bermasalah, coba lagi nanti' }, 502)
    }

    // 7) Parse & validasi keluaran model
    const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
    } catch {
      console.error('Keluaran Gemini bukan JSON:', text.slice(0, 300))
      return json({ error: 'Renungan gagal dibuat, coba lagi' }, 502)
    }
    const out: Record<string, string> = {}
    for (const k of ['ayat', 'referensi', 'renungan', 'pertanyaan', 'doa']) {
      out[k] = String(parsed?.[k] ?? '').slice(0, 1200)
    }
    if (!out.ayat || !out.renungan) return json({ error: 'Renungan gagal dibuat, coba lagi' }, 502)

    return json(out)
  } catch (e) {
    console.error('gemini-checkin error', e)
    return json({ error: 'Terjadi kesalahan' }, 500)
  }
})