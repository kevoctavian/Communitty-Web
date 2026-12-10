// src/world3d/models.js
// Model low-poly prosedural (tanpa aset eksternal): tanah, hutan, sungai, bangunan, karakter.
import * as THREE from 'three'
import { S, W, H, RIVER, RIVER_W } from './layout'
import { GARDEN_SLOTS } from '../world/villageArt'

// ── Cache material & geometri ─────────────────────────────────────
const matCache = new Map()
export function M(color, o = {}) {
  const key = color + '|' + (o.emissive || '') + (o.ei || '') + (o.double ? 'd' : '') + (o.rough ?? '') + (o.opacity ?? '')
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, flatShading: o.flat !== false, roughness: o.rough ?? 0.85, metalness: 0,
      emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 0,
      side: o.double ? THREE.DoubleSide : THREE.FrontSide,
      transparent: o.opacity != null, opacity: o.opacity ?? 1,
    })
    matCache.set(key, m)
  }
  return m
}
const geoCache = new Map()
const G = (key, make) => { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g) } return g }

function put(parent, geo, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  if (o.rx) m.rotation.x = o.rx
  if (o.ry) m.rotation.y = o.ry
  if (o.rz) m.rotation.z = o.rz
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)
  m.castShadow = o.cast !== false
  m.receiveShadow = o.receive !== false
  parent.add(m)
  return m
}
const box  = (p, w, h, d, c, x, y, z, o) => put(p, G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), M(c, o), x, y, z, o)
const cyl  = (p, rt, rb, h, seg, c, x, y, z, o) => put(p, G(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), M(c, o), x, y, z, o)
const cone = (p, r, h, seg, c, x, y, z, o) => put(p, G(`n${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), M(c, o), x, y, z, o)
const ico  = (p, r, det, c, x, y, z, o) => put(p, G(`i${r},${det}`, () => new THREE.IcosahedronGeometry(r, det)), M(c, o), x, y, z, o)
const sph  = (p, r, c, x, y, z, o) => put(p, G(`s${r}`, () => new THREE.SphereGeometry(r, 12, 9)), M(c, o), x, y, z, o)
const tor  = (p, r, t, c, x, y, z, o) => put(p, G(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 6, 14)), M(c, o), x, y, z, o)
const dome = (p, r, c, x, y, z, o) => put(p, G(`d${r}`, () => new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), M(c, o), x, y, z, o)

// Atap pelana (ridge sepanjang sumbu x)
function prism(w, h, d) {
  const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, h, 0], dd = [-w / 2, h, 0]
  const e = [w / 2, 0, -d / 2], f = [-w / 2, 0, -d / 2], g = [-w / 2, h, 0], hh = [w / 2, h, 0]
  const tris = [a, b, c, a, c, dd, e, f, g, e, g, hh, a, dd, f, b, e, c]   // 2 lereng + 2 gable (material DoubleSide)
  const pos = new Float32Array(tris.flat())
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return geo
}
const roof = (p, w, h, d, c, x, y, z, o = {}) => put(p, G(`p${w},${h},${d}`, () => prism(w, h, d)), M(c, { ...o, double: true }), x, y, z, o)

// ── Tanah ─────────────────────────────────────────────────────────
const fbm = (x, z) => Math.min(1, Math.max(0, 0.5 + 0.28 * Math.sin(x * 0.55) * Math.cos(z * 0.43) + 0.22 * Math.sin(x * 0.17 + z * 0.23)))

export function makeGround(P) {
  const g = new THREE.Group()
  const geo = new THREE.PlaneGeometry(W * S + 6, H * S + 6, 110, 76)
  geo.rotateX(-Math.PI / 2); geo.translate(W * S / 2, 0, H * S / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3)
  const a = new THREE.Color(P.ground[0]), b = new THREE.Color(P.ground[1]), c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    c.copy(a).lerp(b, fbm(pos.getX(i), pos.getZ(i)))
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
  ground.receiveShadow = true
  g.add(ground)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: new THREE.Color(P.ground[0]).multiplyScalar(0.9), roughness: 1 }))
  outer.rotation.x = -Math.PI / 2; outer.position.set(W * S / 2, -0.02, H * S / 2); outer.receiveShadow = true
  g.add(outer)
  return g
}

// ── Instancing ────────────────────────────────────────────────────
const Y_AXIS = new THREE.Vector3(0, 1, 0)
// parts: [{ geo, mat, local: Matrix4, color?: hex | 'pl', cast? }]; placements: [{ x, y, s, rot, h, l, c }]
function instanced(group, parts, placements) {
  const n = placements.length
  if (!n) return
  const meshes = parts.map(p => {
    const m = new THREE.InstancedMesh(p.geo, p.mat, n)
    m.castShadow = p.cast !== false; m.receiveShadow = true; m.frustumCulled = false
    group.add(m); return m
  })
  const Mx = new THREE.Matrix4(), Lx = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color()
  const pos = new THREE.Vector3(), sc = new THREE.Vector3()
  placements.forEach((pl, i) => {
    q.setFromAxisAngle(Y_AXIS, pl.rot || 0)
    pos.set(pl.x * S, 0, pl.y * S); sc.setScalar(pl.s || 1)
    Mx.compose(pos, q, sc)
    parts.forEach((p, k) => {
      Lx.copy(Mx).multiply(p.local)
      meshes[k].setMatrixAt(i, Lx)
      if (p.color) { C.set(p.color === 'pl' ? pl.c : p.color); if (p.color !== 'pl') C.offsetHSL(pl.h || 0, 0, pl.l || 0); meshes[k].setColorAt(i, C) }
    })
  })
  meshes.forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true })
}
const T = (x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz))
const WHITE = M('#ffffff')

export function makeForest(layout, P) {
  const g = new THREE.Group()
  const pines = layout.trees.filter(t => t.kind === 'pine'), leafy = layout.trees.filter(t => t.kind === 'leafy')
  const trunkGeo = G('trunk', () => new THREE.CylinderGeometry(0.07, 0.1, 0.5, 5))
  const coneG = (r, h) => G(`pc${r}${h}`, () => new THREE.ConeGeometry(r, h, 7))
  const tiers = [[0.62, 0.95, 0.8], [0.5, 0.85, 1.28], [0.36, 0.75, 1.72]]
  const pineParts = [{ geo: trunkGeo, mat: WHITE, local: T(0, 0.25, 0), color: '#6b4a2e' }]
  tiers.forEach(([r, h, y], i) => pineParts.push({ geo: coneG(r, h), mat: WHITE, local: T(0, y, 0), color: P.pine[i] }))
  if (P.snowCap) tiers.forEach(([r, h, y]) => pineParts.push({ geo: coneG(r * 0.9, h * 0.78), mat: WHITE, local: T(0, y + h * 0.14, 0), color: '#f4f8fb', cast: false }))
  instanced(g, pineParts, pines)

  const blob = G('blob', () => new THREE.IcosahedronGeometry(1, 1))
  const k = P.leafyScale
  const sets = P.leafy
  sets.forEach((cols, si) => {
    const group = leafy.filter((_, i) => i % sets.length === si)
    instanced(g, [
      { geo: G('trunk2', () => new THREE.CylinderGeometry(0.09, 0.13, 0.8, 5)), mat: WHITE, local: T(0, 0.4, 0), color: '#7a5434' },
      { geo: blob, mat: WHITE, local: T(0, 1.2, 0, 0.66 * k, 0.58 * k, 0.66 * k), color: cols[0] },
      { geo: blob, mat: WHITE, local: T(0.4, 0.92, 0.18, 0.46 * k, 0.42 * k, 0.46 * k), color: cols[1] },
      { geo: blob, mat: WHITE, local: T(-0.36, 0.98, -0.2, 0.48 * k, 0.44 * k, 0.48 * k), color: cols[2] },
      { geo: blob, mat: WHITE, local: T(0.05, 1.62, -0.04, 0.4 * k, 0.36 * k, 0.4 * k), color: cols[3] },
    ], group)
  })

  // semak + bunga (warna bunga mengikuti musim; musim dingin tanpa bunga)
  const recol = (arr, key) => arr.map((o, i) => (P.flowerCols ? { ...o, [key]: P.flowerCols[i % P.flowerCols.length] } : o))
  instanced(g, [
    { geo: blob, mat: WHITE, local: T(0, 0.2, 0, 0.42, 0.3, 0.42), color: P.bush[0] },
    { geo: blob, mat: WHITE, local: T(0.22, 0.17, 0.1, 0.28, 0.22, 0.28), color: P.bush[1] },
  ], layout.bushes)
  const dot = G('dot', () => new THREE.IcosahedronGeometry(1, 0))
  if (P.flowers) {
    instanced(g, [
      { geo: dot, mat: WHITE, local: T(0.1, 0.4, 0.2, 0.06, 0.06, 0.06), color: 'pl', cast: false },
      { geo: dot, mat: WHITE, local: T(-0.18, 0.34, 0.15, 0.06, 0.06, 0.06), color: 'pl', cast: false },
      { geo: dot, mat: WHITE, local: T(0.05, 0.44, -0.12, 0.06, 0.06, 0.06), color: 'pl', cast: false },
    ], recol(layout.bushes.filter(b => b.flower), 'fc').map(b => ({ ...b, c: b.fc })))
    instanced(g, [
      { geo: G('stem', () => new THREE.CylinderGeometry(0.01, 0.01, 0.16, 3)), mat: M('#4f8a2e'), local: T(0, 0.08, 0), cast: false },
      { geo: dot, mat: WHITE, local: T(0, 0.18, 0, 0.055, 0.04, 0.055), color: 'pl', cast: false },
    ], recol(layout.flowers, 'c').map(f => ({ ...f, rot: 0 })))
  }
  instanced(g, [{ geo: G('rock', () => new THREE.DodecahedronGeometry(0.28, 0)), mat: WHITE, local: T(0, 0.1, 0, 1.1, 0.7, 0.9), color: P.rock }], layout.rocks)
  instanced(g, [{ geo: G('stone', () => new THREE.DodecahedronGeometry(0.085, 0)), mat: WHITE, local: T(0, 0.02, 0, 1, 0.35, 0.85), color: '#c9a9ad', cast: false }], layout.stones)
  return g
}

// ── Sungai ────────────────────────────────────────────────────────
function ribbon(pts, width, y) {
  const pos = [], idx = []
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
    const nx = -ty, ny = tx
    pos.push((p[0] + nx * width / 2) * S, y, (p[1] + ny * width / 2) * S, (p[0] - nx * width / 2) * S, y, (p[1] - ny * width / 2) * S)
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx); geo.computeVertexNormals()
  return geo
}

export function makeRiver(P) {
  const g = new THREE.Group()
  const bank = new THREE.Mesh(ribbon(RIVER, RIVER_W + 36, 0.015), M(P.ice ? '#f4f8fa' : P.ground[1], { double: true, flat: false }))
  bank.receiveShadow = true; g.add(bank)
  const water = new THREE.Mesh(ribbon(RIVER, RIVER_W, 0.04), M(P.water[0], { double: true, flat: false, rough: P.ice ? 0.2 : 0.35, emissive: P.water[1], ei: P.water[2] }))
  water.receiveShadow = true; g.add(water)
  // kotak putih yang hanyut pelan di permukaan air
  const N = 70, geo = G('foam', () => new THREE.BoxGeometry(0.14, 0.012, 0.14))
  const foam = new THREE.InstancedMesh(geo, M('#ffffff', { opacity: 0.85, emissive: '#ffffff', ei: 0.25 }), N)
  foam.frustumCulled = false; g.add(foam)
  const seeds = Array.from({ length: N }, (_, i) => ({ u: (i * 0.6180339) % 1, v: (((i * 0.7548776) % 1) - 0.5) * 0.8, s: 0.6 + ((i * 0.31) % 1) * 0.9, sp: 0.004 + ((i * 0.17) % 1) * 0.004 }))
  const Mx = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3()
  const update = (t) => {
    if (P.ice && t > 0) return   // sungai membeku: kotak es tidak hanyut
    seeds.forEach((s, i) => {
      const u = (s.u + t * s.sp) % 1, f = u * (RIVER.length - 1), k = Math.min(RIVER.length - 2, Math.floor(f)), r = f - k
      const a = RIVER[k], b = RIVER[k + 1]
      const x = a[0] + (b[0] - a[0]) * r, y = a[1] + (b[1] - a[1]) * r
      const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1
      pos.set((x - ty / l * s.v * RIVER_W) * S, 0.052, (y + tx / l * s.v * RIVER_W) * S)
      sc.setScalar(s.s); Mx.compose(pos, q, sc); foam.setMatrixAt(i, Mx)
    })
    foam.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { group: g, update }
}

// ── Perabot desa ──────────────────────────────────────────────────
export function makeLamp(x, y, glow = 0.9) {
  const g = new THREE.Group(); g.position.set(x * S, 0, y * S)
  cyl(g, 0.03, 0.04, 1.0, 6, '#3a2a1a', 0, 0.5, 0)
  box(g, 0.2, 0.22, 0.2, '#ffd98a', 0, 1.08, 0, { emissive: '#ffbf5a', ei: glow })
  cone(g, 0.17, 0.14, 4, '#3a2a1a', 0, 1.26, 0, { ry: Math.PI / 4 })
  return g
}
export function makeBench(x, y) {
  const g = new THREE.Group(); g.position.set(x * S, 0, y * S)
  box(g, 0.7, 0.06, 0.22, '#8a5a34', 0, 0.28, 0); box(g, 0.7, 0.2, 0.05, '#7a4c2a', 0, 0.45, -0.1)
  box(g, 0.05, 0.28, 0.2, '#4a3a30', -0.3, 0.14, 0); box(g, 0.05, 0.28, 0.2, '#4a3a30', 0.3, 0.14, 0)
  return g
}
export function makeFountain(x, y) {
  const g = new THREE.Group(); g.position.set(x * S, 0, y * S)
  cyl(g, 0.8, 0.86, 0.28, 12, '#b9b2a8', 0, 0.14, 0)
  cyl(g, 0.68, 0.68, 0.03, 12, '#3aa7e8', 0, 0.27, 0, { emissive: '#1b6aa5', ei: 0.3, rough: 0.3 })
  cyl(g, 0.1, 0.14, 0.7, 8, '#cfc8bc', 0, 0.5, 0)
  cyl(g, 0.32, 0.12, 0.1, 10, '#cfc8bc', 0, 0.82, 0)
  cyl(g, 0.26, 0.26, 0.03, 10, '#6cc4f2', 0, 0.88, 0, { emissive: '#2a86c0', ei: 0.3 })
  return g
}

// ── Bangunan ──────────────────────────────────────────────────────
const PAL = {
  0: { wall: '#ddd6c4', roof: '#5b7da8', beam: '#7a5a3c' },   // atap biru
  2: { wall: '#d6bf9e', roof: '#dc9a42', beam: '#7a5a3c' },   // gubuk beratap jerami
  3: { wall: '#f1dfbf', roof: '#c4663c', beam: '#8a5a3a' },   // kafe
  4: { wall: '#cb8d62', roof: '#7d3d2c', beam: '#5a3a2a' },   // bata
}

function windows(g, z, xs, y, glow = 0.55) {
  xs.forEach(x => {
    box(g, 0.4, 0.4, 0.04, '#5a3c26', x, y, z - 0.005)
    box(g, 0.3, 0.3, 0.05, '#ffd98a', x, y, z + 0.005, { emissive: '#ffb94a', ei: glow, cast: false })
    box(g, 0.34, 0.06, 0.12, '#6a4a30', x, y - 0.24, z + 0.03)
    ico(g, 0.05, 0, '#ff8fb0', x - 0.08, y - 0.2, z + 0.08, { cast: false }); ico(g, 0.05, 0, '#ffd27a', x + 0.08, y - 0.2, z + 0.08, { cast: false })
  })
}

function cottage(g, p, style, snow) {
  box(g, 2.1, 0.2, 1.8, '#8f8a84', 0, 0.1, 0)
  box(g, 1.9, 0.9, 1.6, p.wall, 0, 0.65, 0)
  ;[-0.93, 0.93].forEach(x => box(g, 0.08, 0.92, 0.08, p.beam, x, 0.66, 0.8))
  box(g, 1.92, 0.07, 0.07, p.beam, 0, 1.08, 0.8)
  roof(g, 2.45, 0.85, 2.05, p.roof, 0, 1.1, 0)
  box(g, 0.28, 0.65, 0.28, '#8a8580', 0.65, 1.55, -0.3)
  box(g, 0.34, 0.06, 0.34, '#6a655f', 0.65, 1.9, -0.3)
  if (snow) { roof(g, 2.52, 0.9, 2.12, '#f7fafc', 0, 1.13, 0); box(g, 0.36, 0.08, 0.36, '#f7fafc', 0.65, 1.95, -0.3) }
  box(g, 0.4, 0.62, 0.05, '#5a3a22', 0, 0.55, 0.82); box(g, 0.5, 0.06, 0.22, '#9a948c', 0, 0.23, 0.95)
  sph(g, 0.025, '#e8c36a', 0.12, 0.55, 0.86, { cast: false })
  windows(g, 0.82, [-0.62, 0.62], 0.75)
  if (style === 3) {   // kafe: kanopi bergaris + meja berpayung
    ;[-0.7, -0.35, 0, 0.35, 0.7].forEach((x, i) => box(g, 0.34, 0.04, 0.5, i % 2 ? '#f6efe0' : '#c0392b', x, 1.02, 1.15, { rx: 0.35 }))
    ;[-0.7, 0.7].forEach(x => { cyl(g, 0.02, 0.02, 0.6, 5, '#5a3a22', x * 1.4, 0.3, 1.5); cone(g, 0.3, 0.16, 8, '#c0392b', x * 1.4, 0.68, 1.5); cyl(g, 0.16, 0.16, 0.04, 8, '#8a5a34', x * 1.4, 0.3, 1.5) })
  }
  if (style === 4) box(g, 0.7, 0.5, 0.9, p.wall, -1.2, 0.45, 0.3)
}

function hut(g, snow) {   // gubuk bulat beratap jerami ala Lanternfall
  cyl(g, 1.05, 1.1, 0.25, 9, '#8f8a84', 0, 0.12, 0)
  cyl(g, 0.9, 0.95, 0.85, 9, '#d6bf9e', 0, 0.65, 0)
  cone(g, 1.35, 1.05, 9, '#dc9a42', 0, 1.55, 0)
  cone(g, 1.2, 0.5, 9, '#c98530', 0, 1.2, 0, { ry: 0.3 })
  if (snow) cone(g, 1.4, 1.1, 9, '#f7fafc', 0, 1.62, 0)
  cyl(g, 0.12, 0.12, 0.35, 6, '#8a8580', 0.45, 2.0, -0.2)
  box(g, 0.4, 0.6, 0.05, '#5a3a22', 0, 0.55, 0.93)
  windows(g, 0.88, [-0.5, 0.5], 0.78)
}

function pavilion(g, accent, snow) {
  box(g, 3.0, 0.18, 2.0, '#b9a98c', 0, 0.09, 0)
  ;[[-1.3, -0.8], [1.3, -0.8], [-1.3, 0.8], [1.3, 0.8]].forEach(([x, z]) => cyl(g, 0.07, 0.08, 1.3, 6, '#6a4a30', x, 0.83, z))
  box(g, 2.9, 0.1, 0.1, '#5a3a22', 0, 1.45, 0.82); box(g, 2.9, 0.1, 0.1, '#5a3a22', 0, 1.45, -0.82)
  cone(g, 2.35, 0.95, 4, accent || '#7a2848', 0, 1.98, 0, { ry: Math.PI / 4, double: true })
  if (snow) cone(g, 2.4, 0.98, 4, '#f7fafc', 0, 2.02, 0, { ry: Math.PI / 4, double: true })
  cone(g, 0.2, 0.3, 6, '#e8c36a', 0, 2.6, 0)
  box(g, 0.14, 0.2, 0.14, '#ffd98a', 0, 1.25, 0.8, { emissive: '#ffb94a', ei: 0.8 })
  box(g, 1.5, 0.08, 0.4, '#8a5a34', 0, 0.38, -0.5); box(g, 0.2, 0.2, 0.2, accent || '#7a2848', -0.5, 0.5, 0.2)
}

function church(g, snow) {
  box(g, 3.5, 0.2, 4.6, '#9a948c', 0, 0.1, 0)
  box(g, 3.0, 1.55, 3.4, '#efe4d2', 0, 0.97, -0.25)
  roof(g, 3.5, 1.25, 4.0, '#7a2848', 0, 1.75, -0.25)
  if (snow) roof(g, 3.56, 1.3, 4.06, '#f7fafc', 0, 1.78, -0.25)
  ;[-1.55, 1.55].forEach(x => [-1.4, 0, 1.2].forEach(z => box(g, 0.14, 1.5, 0.3, '#d9cdb8', x, 0.95, z - 0.1)))
  ;[-1.52, 1.52].forEach(x => [-1.2, 0, 1.0].forEach(z => {
    box(g, 0.05, 0.62, 0.34, '#5a3a5a', x, 1.0, z - 0.1)
    box(g, 0.06, 0.5, 0.24, '#c79ae8', x, 1.0, z - 0.1, { emissive: '#a060d0', ei: 0.55, cast: false })
  }))
  // menara depan
  box(g, 1.45, 2.7, 1.45, '#f3e9d8', 0, 1.55, 1.7)
  box(g, 1.6, 0.14, 1.6, '#d9cdb8', 0, 2.95, 1.7)
  cone(g, 1.15, 1.9, 4, '#7a2848', 0, 3.95, 1.7, { ry: Math.PI / 4, double: true })
  if (snow) cone(g, 0.62, 0.95, 4, '#f7fafc', 0, 4.5, 1.7, { ry: Math.PI / 4, double: true })
  box(g, 0.08, 0.5, 0.08, '#e8c36a', 0, 5.2, 1.7, { emissive: '#e8c36a', ei: 0.4 }); box(g, 0.3, 0.08, 0.08, '#e8c36a', 0, 5.3, 1.7, { emissive: '#e8c36a', ei: 0.4 })
  ;[-0.48, 0.48].forEach(x => box(g, 0.28, 0.6, 1.5, '#4a3050', x, 3.3, 1.7))   // lubang lonceng
  box(g, 0.7, 1.1, 0.08, '#5a3a22', 0, 0.75, 2.45); box(g, 0.5, 0.2, 0.1, '#5a3a22', 0, 1.35, 2.45)
  box(g, 1.0, 0.1, 0.4, '#9a948c', 0, 0.2, 2.7); box(g, 1.2, 0.08, 0.3, '#8a847c', 0, 0.13, 3.0)
  cyl(g, 0.3, 0.3, 0.06, 14, '#c79ae8', 0, 2.1, 2.46, { rx: Math.PI / 2, emissive: '#a060d0', ei: 0.7, cast: false })
  ;[-0.9, 0.9].forEach(x => { box(g, 0.08, 0.5, 0.08, '#3a2a1a', x, 0.45, 2.7); box(g, 0.16, 0.18, 0.16, '#ffd98a', x, 0.8, 2.7, { emissive: '#ffb94a', ei: 0.9 }) })
}

// info per tipe: pergeseran pusat (px), ukuran hitbox & tinggi label
export function buildingInfo(loc) {
  if (loc.type === 'church') return { dz: -27, w: 3.8, d: 5.0, h: 5.4, label: 5.7 }
  if (loc.type === 'garden') return { dz: 0, w: 2.9, d: 2.9, h: 1.2, label: 1.7 }
  if (loc.style === 1 || loc.type === 'hub') return { dz: -33, w: 3.1, d: 2.1, h: 2.9, label: 3.1 }
  if (loc.style === 2) return { dz: -25, w: 2.4, d: 2.4, h: 2.6, label: 2.9 }
  return { dz: -25, w: 2.5, d: 2.1, h: 2.3, label: 2.7 }
}

export function makeBuilding(loc, snow = false) {
  const g = new THREE.Group()
  const info = buildingInfo(loc)
  g.position.set(loc.x * S, 0, (loc.y + info.dz) * S)
  if (loc.type === 'church') church(g, snow)
  else if (loc.style === 1 || loc.type === 'hub') pavilion(g, loc.type === 'hub' ? '#7a2848' : (loc.accent || '#6a4a9a'), snow)
  else if (loc.style === 2) hut(g, snow)
  else cottage(g, PAL[loc.style] || PAL[0], loc.style, snow)
  // hitbox tak terlihat untuk klik
  const hit = new THREE.Mesh(new THREE.BoxGeometry(info.w, info.h, info.d), new THREE.MeshBasicMaterial({ visible: false }))
  hit.position.y = info.h / 2; hit.userData.locId = loc.id; g.add(hit)
  return { group: g, hit, info }
}

// Taman Doa: pagar tanaman melingkar, monumen salib, lilin dari permintaan doa
export function makeGarden(loc) {
  const g = new THREE.Group(); g.position.set(loc.x * S, 0, loc.y * S)
  const ring = new THREE.Group(); g.add(ring)
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2, x = Math.cos(a) * 1.27, z = Math.sin(a) * 1.27
    if (Math.abs(x) < 0.42 && z > 0) continue   // gerbang di selatan
    ico(ring, 0.32, 1, i % 3 ? '#4f9132' : '#5fa339', x, 0.28, z, { sy: 0.85 })
    if (i % 4 === 0) ico(ring, 0.05, 0, '#ff8fb0', x * 1.04, 0.52, z * 1.04, { cast: false })
  }
  cyl(g, 0.55, 0.62, 0.12, 10, '#d9d2c6', 0, 0.06, 0)
  box(g, 0.34, 0.2, 0.34, '#e8e2d8', 0, 0.22, 0)
  box(g, 0.14, 0.85, 0.14, '#efe9de', 0, 0.74, 0); box(g, 0.5, 0.13, 0.14, '#efe9de', 0, 0.98, 0)
  const candles = new THREE.Group(); g.add(candles)
  const flames = []
  const setCandles = (list) => {
    candles.clear(); flames.length = 0
    ;(list || []).forEach(c => {
      const slot = GARDEN_SLOTS[c.slot]; if (!slot) return
      const k = Math.min(1, (c.count || 0) / 12)
      const cg = new THREE.Group(); cg.position.set(slot[0] * 1.3 * S, 0, (slot[1] - 4) * 1.3 * S)
      cyl(cg, 0.032, 0.036, 0.15, 6, '#f6efe0', 0, 0.075, 0)
      const f = cone(cg, 0.032 + k * 0.02, 0.1 + k * 0.05, 5, '#ffb347', 0, 0.2, 0, { emissive: '#ff9a2a', ei: 1.2 + k, cast: false })
      flames.push({ f, seed: c.seed || 0, k })
      candles.add(cg)
    })
  }
  const update = (t) => flames.forEach(o => { o.f.scale.setScalar(0.9 + Math.sin(t * 7 + o.seed) * 0.12 + Math.sin(t * 13 + o.seed * 2) * 0.06) })
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.2, 2.9), new THREE.MeshBasicMaterial({ visible: false }))
  hit.position.y = 0.6; hit.userData.locId = loc.id; g.add(hit)
  return { group: g, hit, info: buildingInfo(loc), setCandles, update }
}

// Panah penunjuk (memantul) di atas bangunan hub
export function makeHubArrow(y) {
  const g = new THREE.Group()
  cone(g, 0.28, 0.6, 4, '#e8c36a', 0, 0, 0, { rx: Math.PI, emissive: '#e8a830', ei: 0.5, cast: false })
  g.userData.baseY = y
  return g
}

// Cincin penanda saat pemain dekat pintu
export function makeNearRing() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28), new THREE.MeshBasicMaterial({ color: '#8a2a50', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.visible = false
  return m
}

// ── Karakter ──────────────────────────────────────────────────────
export function makeFigure(look) {
  const L = look || {}
  const skin = L.skin || '#f1c9a5', c1 = L.c1 || '#8a2a50', c2 = L.c2 || '#5e1a3a', trim = L.trim || '#C7A2D5'
  const hair = L.hair || '#3a2230', style = L.style || 'bob', acc = L.acc || 'none'
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.scale.setScalar(1.25)
  const body = new THREE.Group(); g.add(body)

  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.34, 0); body.add(p); box(p, 0.12, 0.34, 0.13, '#3a2a4a', 0, -0.17, 0); box(p, 0.13, 0.06, 0.19, '#251a30', 0, -0.31, 0.03); return p }
  const legL = leg(-0.09), legR = leg(0.09)
  const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 0.7, 0); body.add(p); box(p, 0.09, 0.3, 0.1, c2, 0, -0.15, 0); sph(p, 0.05, skin, 0, -0.32, 0); return p }
  const armL = arm(-0.235), armR = arm(0.235)

  box(body, 0.38, 0.4, 0.24, c1, 0, 0.54, 0)
  box(body, 0.42, 0.08, 0.28, c2, 0, 0.37, 0)
  box(body, 0.395, 0.045, 0.255, '#e8c36a', 0, 0.43, 0)
  box(body, 0.22, 0.05, 0.255, trim, 0, 0.71, 0); box(body, 0.04, 0.3, 0.255, trim, 0, 0.55, 0)

  const head = new THREE.Group(); head.position.set(0, 0.93, 0); body.add(head)
  sph(head, 0.17, skin, 0, 0, 0)
  sph(head, 0.022, '#2a1a24', -0.06, -0.005, 0.155, { cast: false }); sph(head, 0.022, '#2a1a24', 0.06, -0.005, 0.155, { cast: false })
  sph(head, 0.03, '#ff9fae', -0.105, -0.05, 0.13, { sz: 0.4, cast: false }); sph(head, 0.03, '#ff9fae', 0.105, -0.05, 0.13, { sz: 0.4, cast: false })

  // rambut
  dome(head, 0.19, hair, 0, 0.02, 0)
  sph(head, 0.17, hair, 0, -0.02, -0.06)
  if (style === 'bob' || style === 'long' || style === 'pigtails') { box(head, 0.05, 0.14, 0.16, hair, -0.175, -0.04, -0.01); box(head, 0.05, 0.14, 0.16, hair, 0.175, -0.04, -0.01) }
  if (style === 'long') { box(head, 0.36, 0.34, 0.1, hair, 0, -0.14, -0.13); box(head, 0.05, 0.18, 0.14, hair, -0.175, -0.17, -0.02); box(head, 0.05, 0.18, 0.14, hair, 0.175, -0.17, -0.02) }
  if (style === 'bun') sph(head, 0.09, hair, 0, 0.22, -0.02)
  if (style === 'spiky') for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cone(head, 0.055, 0.17, 5, hair, Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1 - 0.02, { rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5 }) }
  if (style === 'pigtails') { sph(head, 0.075, hair, -0.21, -0.1, -0.02); sph(head, 0.075, hair, 0.21, -0.1, -0.02); box(head, 0.05, 0.03, 0.05, trim, -0.2, -0.02, -0.02); box(head, 0.05, 0.03, 0.05, trim, 0.2, -0.02, -0.02) }
  if (style === 'curly') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; sph(head, 0.08, hair, Math.cos(a) * 0.15, 0.1 + (i % 2) * 0.04, Math.sin(a) * 0.15 - 0.02) }

  // aksesori
  if (acc === 'glasses') { tor(head, 0.046, 0.008, '#2a1a24', -0.065, 0.0, 0.165); tor(head, 0.046, 0.008, '#2a1a24', 0.065, 0.0, 0.165); box(head, 0.05, 0.01, 0.01, '#2a1a24', 0, 0.0, 0.17) }
  if (acc === 'headband') tor(head, 0.178, 0.018, trim, 0, 0.07, 0, { rx: Math.PI / 2 })
  if (acc === 'cap') { dome(head, 0.205, c1, 0, 0.035, 0); box(head, 0.27, 0.02, 0.15, c1, 0, 0.04, 0.21) }
  if (acc === 'beanie') { dome(head, 0.205, c1, 0, 0.03, 0); tor(head, 0.19, 0.03, trim, 0, 0.04, 0, { rx: Math.PI / 2 }); sph(head, 0.05, trim, 0, 0.23, 0) }
  if (acc === 'scarf') { tor(body, 0.15, 0.05, '#f2e6c9', 0, 0.74, 0, { rx: Math.PI / 2 }); box(body, 0.08, 0.2, 0.05, '#e4d3ac', 0.07, 0.62, 0.15) }
  if (acc === 'bag') { box(body, 0.3, 0.32, 0.12, '#7a5a3a', 0, 0.55, -0.18); box(body, 0.04, 0.36, 0.02, '#4a3426', -0.1, 0.55, 0.125); box(body, 0.04, 0.36, 0.02, '#4a3426', 0.1, 0.55, 0.125) }

  let ang = 0
  const update = (s, t) => {
    root.position.set(s.x * S, 0, s.y * S)
    const target = { down: 0, up: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 }[s.dir] ?? 0
    let d = target - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); ang += d * 0.25
    root.rotation.y = ang
    const sw = s.moving ? Math.sin(s.walk) * 0.8 : 0
    legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw; armR.rotation.x = sw
    body.position.y = s.moving ? Math.abs(Math.sin(s.walk)) * 0.05 : Math.sin(t * 2.2) * 0.008
  }
  return { group: root, update }
}

export function disposeTree(obj) {
  obj.traverse(o => { if (o.isInstancedMesh) o.dispose?.() })   // geometri/material memakai cache bersama
}

// ── Partikel musiman: kelopak, serbuk, daun gugur, salju ─────────
let dotTex = null
function dotTexture() {
  if (dotTex) return dotTex
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16)
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32)
    dotTex = new THREE.CanvasTexture(c)
  } catch { dotTex = null }
  return dotTex
}

export function makeParticles(cfg) {
  const N = cfg.count, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), C = new THREE.Color()
  const st = Array.from({ length: N }, (_, i) => {
    const r = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
    C.set(cfg.colors[i % cfg.colors.length]); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b
    return { x: (r(1) - 0.5) * 48, y: r(2) * 16, z: (r(3) - 0.5) * 36, ph: r(4) * 6.28, sp: 0.7 + r(5) * 0.6 }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const mat = new THREE.PointsMaterial({ size: cfg.size, map: dotTexture() || undefined, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, opacity: 0.95 })
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false
  const update = (dt, t, cx, cz) => {
    st.forEach((s, i) => {
      s.y -= cfg.fall * s.sp * dt
      if (s.y < 0) s.y += 16; else if (s.y > 16) s.y -= 16
      s.x += Math.sin(t * 0.8 + s.ph) * cfg.drift * dt
      s.z += Math.cos(t * 0.6 + s.ph) * cfg.drift * 0.5 * dt
      if (s.x > 24) s.x -= 48; else if (s.x < -24) s.x += 48
      if (s.z > 18) s.z -= 36; else if (s.z < -18) s.z += 36
      pos[i * 3] = cx + s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = cz + s.z
    })
    geo.attributes.position.needsUpdate = true
  }
  return { points: pts, update }
}

// ── Dekorasi musiman ──────────────────────────────────────────────
function xmasTree(parent, x, y, s) {
  const g = new THREE.Group(); g.position.set(x * S, 0, y * S); g.scale.setScalar(s); parent.add(g)
  cyl(g, 0.1, 0.14, 0.4, 6, '#6b4a2e', 0, 0.2, 0)
  ;[[0.85, 1.0, 0.75], [0.66, 0.9, 1.4], [0.46, 0.8, 1.95]].forEach(([r, h, yy]) => { cone(g, r, h, 8, '#1f6b34', 0, yy, 0); cone(g, r * 0.88, h * 0.7, 8, '#f4f8fb', 0, yy + h * 0.2, 0, { cast: false }) })
  const bc = ['#ff4d4d', '#ffd24d', '#4da6ff', '#ff4dd2', '#ffffff']
  for (let i = 0; i < 12; i++) { const a = i * 2.4, yy = 0.7 + (i / 12) * 1.4, r = 0.72 - (i / 12) * 0.5; sph(g, 0.06, bc[i % 5], Math.cos(a) * r, yy, Math.sin(a) * r, { emissive: bc[i % 5], ei: 0.5, cast: false }) }
  cone(g, 0.14, 0.3, 5, '#ffe066', 0, 2.5, 0, { emissive: '#ffcc33', ei: 1.1, cast: false })
  ;[['#c0392b', -0.5, 0.45], ['#2e86c1', 0.55, 0.35], ['#f1c40f', 0.1, 0.7]].forEach(([c, gx, gz]) => { box(g, 0.28, 0.22, 0.28, c, gx, 0.11, gz); box(g, 0.3, 0.04, 0.05, '#fff', gx, 0.22, gz, { cast: false }) })
  return g
}
function snowman(parent, x, y, s) {
  const g = new THREE.Group(); g.position.set(x * S, 0, y * S); g.scale.setScalar(s); parent.add(g)
  sph(g, 0.36, '#f7fafc', 0, 0.3, 0); sph(g, 0.27, '#f7fafc', 0, 0.78, 0); sph(g, 0.2, '#f7fafc', 0, 1.14, 0)
  sph(g, 0.025, '#222', -0.07, 1.18, 0.17, { cast: false }); sph(g, 0.025, '#222', 0.07, 1.18, 0.17, { cast: false })
  cone(g, 0.04, 0.2, 5, '#f08a24', 0, 1.12, 0.22, { rx: Math.PI / 2, cast: false })
  cyl(g, 0.15, 0.15, 0.03, 10, '#2a1a22', 0, 1.3, 0); cyl(g, 0.1, 0.1, 0.18, 10, '#2a1a22', 0, 1.4, 0)
  ;[0.85, 0.7, 0.55].forEach(yy => sph(g, 0.025, '#222', 0, yy, 0.25, { cast: false }))
  cyl(g, 0.012, 0.012, 0.5, 4, '#6b4a2e', -0.35, 0.85, 0, { rz: 0.9 }); cyl(g, 0.012, 0.012, 0.5, 4, '#6b4a2e', 0.35, 0.85, 0, { rz: -0.9 })
  return g
}

const BULB = [['#ff5555', '#ff2a2a'], ['#ffd24d', '#ffb800'], ['#55e08a', '#22c55e'], ['#55a6ff', '#2a86ff']]

// props: { group, solids: lingkaran tabrakan, update(t) }
export function makeSeasonProps(seasonId, layout, locations) {
  const group = new THREE.Group(), solids = []
  let update = () => {}
  const solid = (x, y, s) => solids.push({ x, y, s })

  if (seasonId === 'winter' || seasonId === 'natal') {
    ;layout.props.snowmen.forEach(([x, y], i) => { snowman(group, x, y, 1.1 + i * 0.08); solid(x, y, 1.5) })
  }
  if (seasonId === 'natal') {
    ;layout.props.xmas.forEach(([x, y]) => { xmasTree(group, x, y, 1.15); solid(x, y, 3) })
    const bulbMats = BULB.map(([c, e]) => M(c, { emissive: e, ei: 1.3 }))
    const bulb = (x, y, z, i) => { const m = put(group, G('bulb', () => new THREE.SphereGeometry(0.045, 6, 5)), bulbMats[i % 4], x, y, z, { cast: false }); return m }
    locations.forEach(loc => {
      const info = buildingInfo(loc), cx = loc.x * S, cz = (loc.y + info.dz) * S
      if (loc.type === 'garden') return
      if (loc.type === 'church') {
        for (let i = 0; i < 14; i++) bulb(cx - 1.75 + i * 0.27, 1.8, cz + 1.78, i)
        const w = new THREE.Group(); w.position.set(cx, 1.55, cz + 2.52); group.add(w)
        tor(w, 0.22, 0.055, '#1f7a3a', 0, 0, 0); sph(w, 0.06, '#d62828', 0, -0.22, 0.02, { emissive: '#d62828', ei: 0.4, cast: false })
      } else if (loc.style === 1 || loc.type === 'hub') {
        for (let i = 0; i < 11; i++) bulb(cx - 1.4 + i * 0.28, 1.4, cz + 0.84, i)
      } else if (loc.style === 2) {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; bulb(cx + Math.cos(a) * 1.22, 1.24, cz + Math.sin(a) * 1.22, i) }
      } else {
        for (let i = 0; i < 9; i++) bulb(cx - 1.1 + i * 0.275, 1.13, cz + 1.05, i)
      }
    })
    update = (t) => bulbMats.forEach((m, i) => { m.emissiveIntensity = 0.9 + Math.sin(t * 3 + i * 1.6) * 0.55 })
  }
  if (seasonId === 'autumn') {
    const spots = []
    locations.forEach((l, i) => { if (l.type !== 'garden') { spots.push([l.x - 150 + (i % 2) * 20, l.y + 75], [l.x + 160, l.y + 55 + (i % 3) * 10]) } })
    spots.forEach(([x, y], i) => {
      const p = new THREE.Group(); p.position.set(x * S, 0, y * S); p.rotation.y = i * 1.3; group.add(p)
      sph(p, 0.2, i % 3 ? '#e8782a' : '#d9631a', 0, 0.16, 0, { sy: 0.8 }); box(p, 0.05, 0.1, 0.05, '#4f7a2a', 0, 0.34, 0)
      if (i % 2) { sph(p, 0.14, '#e8872a', 0.3, 0.1, 0.1, { sy: 0.8 }); box(p, 0.04, 0.08, 0.04, '#4f7a2a', 0.3, 0.23, 0.1) }
    })
  }
  if (seasonId === 'summer') {
    const sun = layout.flowers.filter((_, i) => i % 3 === 0).slice(0, 50).map(f => ({ x: f.x, y: f.y, s: 0.9 + (f.s || 1) * 0.3, rot: f.x }))
    const disc = G('sfdisc', () => new THREE.CylinderGeometry(0.13, 0.13, 0.03, 10))
    instanced(group, [
      { geo: G('sfstem', () => new THREE.CylinderGeometry(0.015, 0.02, 0.7, 4)), mat: M('#4f8a2e'), local: T(0, 0.35, 0), cast: false },
      { geo: disc, mat: M('#ffd21f'), local: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.72, 0.05), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.2), new THREE.Vector3(1, 1, 1)), cast: false },
      { geo: G('sfcore', () => new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8)), mat: M('#5a3a1a'), local: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.725, 0.06), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.2), new THREE.Vector3(1, 1, 1)), cast: false },
    ], sun)
  }
  return { group, solids, update }
}
