// src/world3d/engine.js
// Mesin render three.js: scene, kamera, cahaya, bangunan, karakter. Tidak tahu apa pun soal React.
import * as THREE from 'three'
import { createCollision } from '../world/player'
import { S, W, H, FOUNTAIN, LAMPS, BENCHES, RIVER, RIVER_W, generateLayout, distToPoly } from './layout'
import * as MD from './models'
import { PALETTES } from './seasons'

const FOV = 32, PITCH = 52 * Math.PI / 180
const D_MIN = 4.5, D_MAX = 30

export function createEngine({ canvas, coarse = false, season: season0 = 'summer' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#bfe6a0')
  scene.fog = new THREE.Fog('#c9e8a8', 40, 95)
  const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.5, 220)

  const hemi = new THREE.HemisphereLight('#eaf6ff', '#8fae4a', 1.25)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff1d2', 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048)
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 90
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)
  const SUN_OFF = new THREE.Vector3(12, 22, -9)

  // kamera: target di tanah + jarak; dihaluskan tiap frame
  const cam = { x: 16, z: 12.5, d: 22, tx: 16, tz: 12.5, td: 22 }
  const size = { w: 800, h: 500 }

  let season = PALETTES[season0] ? season0 : 'summer'
  let lastArgs = null, lastCandles = null, layoutCache = null
  let world = null            // { group, buildings: Map, hits: [], garden, riverFx, arrows: [], ring, locations }
  let blocked = () => false
  let treesForCollision = []

  const figs = new Map()      // 'me' | id → { fig, sig }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3()

  // suasana (langit, kabut, cahaya) mengikuti musim
  function applyAtmosphere() {
    const P = PALETTES[season]
    scene.background.set(P.bg); scene.fog.color.set(P.fog); scene.fog.near = P.fogRange[0]; scene.fog.far = P.fogRange[1]
    hemi.color.set(P.hemi[0]); hemi.groundColor.set(P.hemi[1]); hemi.intensity = P.hemi[2]
    sun.color.set(P.sun[0]); sun.intensity = P.sun[1]
  }
  applyAtmosphere()

  function disposeWorld() {
    if (!world) return
    scene.remove(world.group)
    world.group.traverse(o => { if (o.isInstancedMesh) o.dispose() })
    world = null
  }

  function setWorld(locations, roadsRaw) {
    disposeWorld()
    lastArgs = { locations, roadsRaw }
    const P = PALETTES[season]
    const key = locations.map(l => `${l.id}@${l.x},${l.y}`).join('|') + roadsRaw.length
    if (!layoutCache || layoutCache.key !== key) layoutCache = { key, layout: generateLayout(locations, roadsRaw) }
    const layout = layoutCache.layout
    const group = new THREE.Group()
    group.add(MD.makeGround(P), MD.makeForest(layout, P))
    const river = MD.makeRiver(P); group.add(river.group)
    LAMPS.forEach(l => group.add(MD.makeLamp(l.x, l.y, season === 'natal' ? 1.7 : 0.9)))
    BENCHES.forEach(b => group.add(MD.makeBench(b.x, b.y)))
    group.add(MD.makeFountain(FOUNTAIN.x, FOUNTAIN.y))

    const buildings = new Map(), hits = [], arrows = []
    let garden = null
    locations.forEach(loc => {
      const b = loc.type === 'garden' ? MD.makeGarden(loc) : MD.makeBuilding(loc, P.snowCap)
      if (loc.type === 'garden') garden = b
      group.add(b.group); hits.push(b.hit); buildings.set(loc.id, { ...b, loc })
      if (loc.type === 'church' || loc.type === 'hub') {
        const a = MD.makeHubArrow(b.info.label + 0.6)
        a.position.set(loc.x * S, b.info.label + 0.6, (loc.y + b.info.dz) * S); a.userData.loc = loc
        group.add(a); arrows.push(a)
      }
    })
    const ring = MD.makeNearRing(); group.add(ring)
    const props = MD.makeSeasonProps(season, layout, locations); group.add(props.group)
    const particles = MD.makeParticles(P.particles); group.add(particles.points)
    scene.add(group)
    world = { group, buildings, hits, garden, riverFx: river, arrows, ring, locations, props, particles }
    if (lastCandles) garden?.setCandles(lastCandles)

    treesForCollision = layout.trees.filter(t => t.x > -80 && t.x < W + 80 && t.y > -80 && t.y < H + 80)
    const base = createCollision({ locations, trees: [...treesForCollision, ...props.solids], ponds: [], fountain: FOUNTAIN })
    blocked = (x, y) => base(x, y) || distToPoly(x, y, RIVER) < RIVER_W / 2 + 10
    return { blocked }
  }

  // ── kamera ──
  const upp = (d) => (2 * d * Math.tan(FOV * Math.PI / 360)) / Math.max(1, size.h)   // unit dunia per piksel layar
  const clampCam = () => {
    cam.tx = Math.min(W * S - 1, Math.max(1, cam.tx)); cam.tz = Math.min(H * S - 1, Math.max(1, cam.tz))
    cam.td = Math.min(D_MAX, Math.max(D_MIN, cam.td))
  }
  const api = {
    renderer, scene, camera,
    get blocked() { return blocked },
    setWorld,
    resize(w, h) {
      size.w = w; size.h = h
      renderer.setSize(w, h, false)
      camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix()
    },
    pan(dxPx, dyPx) { const u = upp(cam.d); cam.tx -= dxPx * u; cam.tz -= dyPx * u / Math.sin(PITCH); clampCam(); cam.x = cam.tx; cam.z = cam.tz },
    zoomBy(f) { cam.td *= f; clampCam() },
    home() { cam.tx = W * S / 2; cam.tz = H * S / 2; cam.td = 27; clampCam() },
    focus(loc, shiftPx = 0) {
      const info = MD.buildingInfo(loc)
      const d = loc.type === 'church' ? 12.5 : loc.type === 'hub' ? 10.5 : 9
      cam.td = d
      cam.tx = loc.x * S + shiftPx * upp(d); cam.tz = (loc.y + info.dz) * S
      clampCam()
    },
    visibleExtent() {   // kira-kira lebar & tinggi area tanah yang terlihat (unit)
      const wv = 2 * cam.d * Math.tan(FOV * Math.PI / 360)
      return { cx: cam.x, cz: cam.z, w: wv * camera.aspect, h: wv / Math.sin(PITCH) }
    },
    project(wx, wy, hUnits) {
      v3.set(wx * S, hUnits, wy * S).project(camera)
      return { x: (v3.x * 0.5 + 0.5) * size.w, y: (-v3.y * 0.5 + 0.5) * size.h, visible: v3.z < 1 && Math.abs(v3.x) < 1.25 && Math.abs(v3.y) < 1.25 }
    },
    // id lokasi di bawah titik layar, atau null
    pick(clientX, clientY) {
      if (!world) return null
      const r = canvas.getBoundingClientRect()
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const hit = ray.intersectObjects(world.hits, false)[0]
      return hit ? hit.object.userData.locId : null
    },
    setCandles(list) { lastCandles = list; world?.garden?.setCandles(list) },
    get season() { return season },
    setSeason(id) {
      if (!PALETTES[id] || id === season) return
      season = id; applyAtmosphere()
      if (lastArgs) this.setWorld(lastArgs.locations, lastArgs.roadsRaw)
    },

    // satu frame: gerakkan kamera, karakter, animasi, lalu gambar
    frame(dt, t, st) {
      if (!world) return
      if (st.follow) { cam.tx = st.player.x * S; cam.tz = st.player.y * S + 0.6; clampCam() }
      const k = 1 - Math.exp(-dt * 6)
      cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.d += (cam.td - cam.d) * k
      camera.position.set(cam.x, cam.d * Math.sin(PITCH), cam.z + cam.d * Math.cos(PITCH))
      camera.lookAt(cam.x, 0, cam.z)
      sun.position.set(cam.x + SUN_OFF.x, SUN_OFF.y, cam.z + SUN_OFF.z); sun.target.position.set(cam.x, 0, cam.z)
      const half = Math.min(30, Math.max(13, cam.d * 0.95))
      const sc = sun.shadow.camera
      if (Math.abs(sc.right - half) > 0.5) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix() }

      world.riverFx.update(t)
      world.props.update(t); world.particles.update(dt, t, cam.x, cam.z)
      world.garden?.update(t)
      world.arrows.forEach(a => { a.position.y = a.userData.baseY + Math.sin(t * 3.2) * 0.14; a.rotation.y = t * 1.5 })

      const nl = st.near
      world.ring.visible = !!nl
      if (nl) { const info = MD.buildingInfo(nl); const ipx = nl.x, ipy = nl.y + (nl.type === 'church' ? 270 : nl.type === 'garden' ? 135 : 120); world.ring.position.set(ipx * S, 0.06, ipy * S); world.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.12); void info }

      // karakter (diri sendiri + anggota lain)
      const seen = new Set()
      const upsert = (key, sig, look, s) => {
        seen.add(key)
        let e = figs.get(key)
        if (!e || e.sig !== sig) {
          if (e) { scene.remove(e.fig.group) }
          e = { fig: MD.makeFigure(look), sig }
          scene.add(e.fig.group); figs.set(key, e)
        }
        e.fig.update(s, t)
      }
      upsert('me', st.charSig, st.player.look, st.player)
      st.remotes?.forEach((r, id) => upsert(id, r.char || 'default:' + id, r.look, r))
      figs.forEach((e, key) => { if (!seen.has(key)) { scene.remove(e.fig.group); figs.delete(key) } })

      renderer.render(scene, camera)
    },
    dispose() {
      disposeWorld()
      figs.forEach(e => scene.remove(e.fig.group)); figs.clear()
      renderer.dispose()
    },
  }
  return api
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch { return false }
}
