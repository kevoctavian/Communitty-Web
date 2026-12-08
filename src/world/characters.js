// src/world/characters.js
// 8 karakter pilihan. Hanya tampilan (warna, gaya rambut, aksesori) — tidak ada data pribadi.
// Pilihan disimpan per akun di perangkat ini dan dikirim lewat presence agar anggota lain
// melihat karaktermu di World.

export const DEFAULT_CHAR = 'dara'

// style rambut: bob | short | long | bun | spiky | pigtails | curly
// acc (aksesori): none | bag | scarf | cap | glasses | headband | beanie
export const CHARACTERS = [
  { id: 'dara',  nama: 'Dara',  tagline: 'Hatinya penuh syukur',
    look: { c1: '#8a2a50', c2: '#5e1a3a', trim: '#C7A2D5', hair: '#3a2230', skin: '#f1c9a5', style: 'bob', acc: 'none' } },
  { id: 'bima',  nama: 'Bima',  tagline: 'Tenang dan setia',
    look: { c1: '#2f5d9a', c2: '#1f3f6e', trim: '#cfe3ff', hair: '#1f1a24', skin: '#c98f64', style: 'short', acc: 'bag' } },
  { id: 'sari',  nama: 'Sari',  tagline: 'Hangat dan ramah',
    look: { c1: '#3f8a5a', c2: '#2a5e3c', trim: '#d9f0c8', hair: '#2a1a14', skin: '#e2b088', style: 'bun', acc: 'scarf' } },
  { id: 'rafi',  nama: 'Rafi',  tagline: 'Semangat tak habis',
    look: { c1: '#d9772b', c2: '#a8501a', trim: '#ffe2b8', hair: '#2a2a40', skin: '#a8714a', style: 'spiky', acc: 'cap' } },
  { id: 'nia',   nama: 'Nia',   tagline: 'Ceria dan penyemangat',
    look: { c1: '#c2547f', c2: '#8e3358', trim: '#ffd6e6', hair: '#5a3a22', skin: '#d9a273', style: 'pigtails', acc: 'none' } },
  { id: 'yosua', nama: 'Yosua', tagline: 'Pemberani dan tekun',
    look: { c1: '#b98a1e', c2: '#7a5a10', trim: '#fff0b8', hair: '#1f1a24', skin: '#7b4a2e', style: 'curly', acc: 'glasses' } },
  { id: 'maria', nama: 'Maria', tagline: 'Lembut dan tekun berdoa',
    look: { c1: '#2a8a86', c2: '#1b5e5b', trim: '#c8f0ec', hair: '#7a4a2c', skin: '#efc29b', style: 'long', acc: 'headband' } },
  { id: 'elia',  nama: 'Elia',  tagline: 'Pendiam, suka merenung',
    look: { c1: '#6a5a9a', c2: '#46386e', trim: '#e6dcff', hair: '#8a6a3a', skin: '#e0ac82', style: 'short', acc: 'beanie' } },
]

const byId = Object.fromEntries(CHARACTERS.map(c => [c.id, c]))

export const isCharId = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(byId, id)
export const getCharacter = id => byId[isCharId(id) ? id : DEFAULT_CHAR]
export const characterLook = id => ({ ...getCharacter(id).look })

import { supabase } from '../supabase'

const key = uid => `world_char:${uid || 'anon'}`

export function loadChar(uid) {
  try { const v = localStorage.getItem(key(uid)); return isCharId(v) ? v : null } catch { return null }
}
export function saveChar(uid, id) {
  try { localStorage.setItem(key(uid), id) } catch { /* abaikan */ }
}

// ── Sinkron ke akun (profiles.karakter). Gagal/kolom belum ada → diam-diam pakai penyimpanan lokal.
export async function fetchRemoteChar(uid) {
  try {
    const { data, error } = await supabase.from('profiles').select('karakter').eq('id', uid).maybeSingle()
    if (error) return null
    return isCharId(data?.karakter) ? data.karakter : null
  } catch { return null }
}
export async function saveRemoteChar(uid, id) {
  try {
    const { error } = await supabase.from('profiles').update({ karakter: id }).eq('id', uid)
    return !error
  } catch { return false }
}
