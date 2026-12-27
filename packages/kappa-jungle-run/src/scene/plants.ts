import * as THREE from 'three'
import { seeded } from '../course'
import { blade, box, Kit, stick } from './kit'
import { leg, someOf, STONE, vine } from './pieces/growth'

/**
 * What the jungle is planted with. One of each is built, and ./jungle puts
 * them everywhere. All stand on y = 0 unless they hang, and then they hang
 * from it.
 */
const kit = (seed: number) => new Kit(seeded(seed))
const GREENS = ['#3f8f3a', '#57ad42', '#357f3c', '#74c24c'] as const

/** A giant: the feet of it, and so much trunk that nobody sees the end. */
export function giant(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  const paint = () => someOf(k, ['#6d5140', '#5e4637', '#7b5f4a'])
  const lean = k.between(-2, 2)
  const line = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.2, 18, 0), new THREE.Vector3(lean, 46, 1)])
  k.add(new THREE.TubeGeometry(line, 7, 2, 9), (f) => (f.at.x > 0.8 && k.random() < 0.35 ? '#5d8a3e' : paint()), { rough: 0.16 })
  for (let n = 0; n < 6; n += 1) {
    const turn = (n / 6) * Math.PI * 2 + k.between(-0.2, 0.2)
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn))
    k.add(stick(out.clone().multiplyScalar(4.4), out.clone().multiplyScalar(1.1).setY(k.between(6, 9)), 0.8, 0.45, 5), paint, { rough: 0.12 })
  }
  // Shelves of leaves on the way up, and the roof.
  for (let n = 0; n < 5; n += 1) {
    const turn = k.random() * 6.3
    const y = 19 + n * 5.2
    const out = k.between(3, 6.5)
    const at = new THREE.Vector3(Math.cos(turn) * out, y, Math.sin(turn) * out)
    k.add(stick(new THREE.Vector3(0, y - 3, 0), at, 0.5, 0.25, 5), paint)
    k.add(new THREE.IcosahedronGeometry(k.between(3.4, 5.4), 1).scale(1.25, 0.5, 1.25).translate(at.x, at.y, at.z), (f) => (f.up > 0.35 ? '#6fbf45' : f.up > -0.3 ? '#3f8f3a' : '#2b6a34'), { rough: 0.5, wind: 0.5 })
  }
  for (let n = 0; n < 5; n += 1) vine(k, k.between(-6, 6), 22 + n, k.between(-6, 6), k.between(7, 14))
  return k.build()
}

/** The tops of smaller trees: what the jungle floor looks like from up here. */
export function bush(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  const [dark, light] = someOf(k, [['#2f7a3a', '#5cb245'], ['#3a8a35', '#86c94a'], ['#2c6f49', '#4fae62']] as const)
  for (let n = 0; n < 5; n += 1) {
    const r = k.between(1.6, 3.2)
    k.add(new THREE.IcosahedronGeometry(r, 1).scale(1.1, 0.8, 1.1).translate(k.between(-3, 3), k.between(0, 1.6), k.between(-3, 3)), (f) => (f.up > 0.4 ? light : f.up > -0.1 ? someOf(k, GREENS) : dark), { rough: 0.32, wind: 0.6 })
  }
  return k.build()
}

/** A tree fern: a thin stem and a green firework. */
export function fern(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  const tall = k.between(9, 13)
  k.add(stick(new THREE.Vector3(0, 0, 0), new THREE.Vector3(k.between(-0.8, 0.8), tall, 0), 0.42, 0.26), ['#6b4d33', '#5d422c'][seed % 2], { rough: 0.05 })
  const colour = ['#69c04a', '#4fae52', '#8fd24a'][seed % 3]
  for (let n = 0; n < 13; n += 1) {
    const turn = (n / 13) * Math.PI * 2 + k.between(-0.1, 0.1)
    const up = n % 2 === 0 ? 0 : 0.35
    k.add(blade(k.between(4.4, 5.8), 1.25, 2.6 - up * 3, 5).rotateY(turn).translate(0, tall - 0.2, 0), (f) => (Math.abs(f.at.y - tall) < 0.6 ? '#b9e86a' : colour), { wind: (at) => Math.hypot(at.x, at.z) * 0.32 })
  }
  return k.build()
}

/** Banana leaves: wide, close, and in the way of the view in a good way. */
export function banana(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  for (let n = 0; n < 8; n += 1) {
    const turn = (n / 8) * Math.PI * 2 + k.between(-0.3, 0.3)
    k.add(blade(k.between(4.5, 7), k.between(1.7, 2.3), 1.4, 5).rotateY(turn), (f) => (f.at.y > 3 ? '#a6de58' : someOf(k, ['#5cb548', '#4aa345'])), { wind: (at) => Math.max(0, at.y) * 0.16 })
  }
  return k.build()
}

/** A bunch of vines hanging out of the roof, with a flower or two that glows after dark. */
export function curtain(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  for (let n = 0; n < 5; n += 1) {
    const x = k.between(-1.6, 1.6)
    const z = k.between(-1.6, 1.6)
    const long = k.between(8, 17)
    vine(k, x, 0, z, long)
    k.add(new THREE.OctahedronGeometry(0.34).scale(1, 1.4, 1).translate(x, -long, z), someOf(k, ['#ffd84d', '#ff8fb8', '#9fe8ff']), { glow: 0.9, wind: long * 0.25 })
  }
  return k.build()
}

/** What is left of a temple: columns, and Kappa's face, because somebody was here first. */
export function ruin(seed: number): THREE.BufferGeometry {
  const k = kit(seed)
  const paint = () => someOf(k, STONE)
  if (seed % 2 === 0) {
    for (const [x, tall] of [[-2.6, 13], [2.6, k.between(7, 11)]] as const) {
      for (let y = 0; y < tall; y += 1.7) k.add(new THREE.CylinderGeometry(1, 1.06, 1.62, 9).translate(x + k.between(-0.06, 0.06), y + 0.8, 0), paint, { rough: 0.05 })
      k.add(box(2.7, 0.7, 2.7, x, tall + 0.4, 0), (f) => (f.up > 0.5 ? '#7cc142' : '#b8b7a2'), { rough: 0.07 })
      vine(k, x + 1.2, tall, 0.8, 5)
    }
    return k.build()
  }
  leg(k, 0, 2, 0, 5.4)
  // A head: snout, horns, and eyes that wake up at night.
  k.add(box(4.4, 4, 3.8, 0, 4, 0, [2, 2, 2]), (f) => (f.up > 0.6 ? '#7cc142' : paint()), { rough: 0.16 })
  k.add(box(3, 1.9, 2.4, 0, 3.1, 2.6, [2, 1, 1]), paint, { rough: 0.12 })
  k.add(box(2.6, 0.5, 2.1, 0, 1.75, 2.4), '#8b8f80', { rough: 0.08 })
  for (const side of [-1, 1]) {
    k.add(new THREE.ConeGeometry(0.62, 3.2, 6).rotateX(-0.45).rotateZ(-side * 0.22).translate(side * 1.4, 7.2, -0.7), '#cfcab0', { rough: 0.06 })
    k.add(new THREE.IcosahedronGeometry(0.55, 0).scale(1, 1.1, 0.5).translate(side * 1.25, 4.7, 1.95), '#ffd86a', { glow: 0.9 })
    k.add(new THREE.IcosahedronGeometry(0.2, 0).translate(side * 0.7, 3.7, 3.85), '#5f6358')
  }
  vine(k, 1.9, 5.8, 1.9, 3)
  return k.build()
}

/** A gate over the way, wide enough and high enough to run through whatever one is standing on. */
export function gate(): THREE.BufferGeometry {
  const k = kit(77)
  const paint = () => someOf(k, STONE)
  for (const side of [-1, 1]) {
    leg(k, side * 11, 20, 0, 3.2)
    leg(k, side * 11, 0, 0, 3.6)
    k.add(box(4.4, 1.2, 4.4, side * 11, 20.4, 0), paint, { rough: 0.08 })
    vine(k, side * 9.3, 19, 1.7, 8)
    for (let y = 5; y < 18; y += 3) k.add(box(1.1, 1.1, 0.2, side * 11, y, 1.66).rotateZ(0), '#ffd86a', { glow: 0.8 })
  }
  k.add(box(27, 2.2, 3, 0, 22, 0, [9, 1, 1]), (f) => (f.up > 0.6 ? '#7cc142' : paint()), { rough: 0.16 })
  k.add(box(21, 1.4, 2.6, 0, 23.8, 0, [7, 1, 1]), (f) => (f.up > 0.6 ? '#8fd24a' : paint()), { rough: 0.14 })
  for (let x = -9; x <= 9; x += 3) vine(k, x, 21, 1.2, k.between(1.5, 4))
  return k.build()
}
