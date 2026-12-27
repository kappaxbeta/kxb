import * as THREE from 'three'
import { STAGE, BOOTH, CLUB, FLOOR, KIOSK, STACKS, SWITCH, TRACKS } from '../village'
import { Kit, type Look } from './kit'

/** The club under the square: the way in, the room, and everything in it that keeps time. */
const lit = (colour: string, glow = 1): Look => ({ colour, glow, edge: 0 })
const BLACK: Look = { colour: '#1b0f3d', edge: 0.35 }
/** One set of colours for each record. */
export const LIGHTS = [
  ['#ff2fa0', '#01e6ff', '#7a4dff', '#ffffff'],
  ['#05ffa1', '#01cdfe', '#fffb96', '#2f6bff'],
  ['#ff9a3c', '#ff3f7f', '#fffb96', '#b967ff'],
] as const
const OFF = '#33226b'
if (LIGHTS.length !== TRACKS.length) throw new Error('Every record needs its lights')

export function kioskParts(kit: Kit): void {
  const { x, z, w, d, h, door } = KIOSK
  kit.at(x, 0, z)
  kit.box(0, 0, -0.1, w, h, d - 0.2, BLACK).box(0, h, 0, w + 0.2, 0.16, d + 0.2, { colour: '#ff71ce', glow: 0.9, edge: 0 })
  // Stairs down, drawn, because the ground is where it is.
  for (let step = 0; step < 6; step += 1) kit.box(0, 0.05 + step * 0.3, d / 2 - 0.16 + step * 0.004, door - step * 0.14, 0.3, 0.02, lit(['#5b2fd0', '#4a25b0', '#3a1c90', '#2c1470', '#1f0d52', '#140838'][step]))
  for (const side of [-1, 1]) kit.box(side * (door / 2 + 0.1), 0, d / 2 - 0.1, 0.1, 1.95, 0.1, lit('#01e6ff'))
  kit.box(0, 1.92, d / 2 - 0.1, door + 0.3, 0.1, 0.1, lit('#01e6ff'))
  // A record on the roof. It turns at a speed nobody can prove.
  kit.ring(0, h + 0.75, 0, 0.6, 0.18, 0.1, { colour: '#1b0f3d', edge: 0.9 }).ring(0, h + 0.75, 0.02, 0.26, 0.07, 0.12, lit('#ff71ce')).ring(0, h + 0.75, 0.04, 0.46, 0.43, 0.1, lit('#01e6ff', 0.7))
  kit.at()
}

export function clubGeometry(on: boolean): THREE.BufferGeometry {
  const kit = new Kit()
  const { w, d, mat } = CLUB
  const high = 3.4
  const wall: Look = { colour: '#2c1766', edge: 0.12 }
  for (let x = 0.5 - w; x < w; x += 1) for (let z = 0.5 - d; z < d; z += 1) kit.quad([x - 0.5, 0, z + 0.5], [x + 0.5, 0, z + 0.5], [x + 0.5, 0, z - 0.5], [x - 0.5, 0, z - 0.5], { colour: (x + z) & 1 ? '#251258' : '#1b0d45', edge: 0.08 })
  kit.box(0, 0, -d - 0.1, w * 2 + 0.4, high, 0.2, wall)
  const line = lit(on ? '#ff2fa0' : OFF, on ? 1 : 0.4)
  for (const side of [-1, 1]) {
    kit.box(side * (w + 0.1), 0, 0, 0.2, high, d * 2, wall)
    for (let post = 0; post < 5; post += 1) kit.box(side * (w - 0.02), 0.3, -d + 1.2 + post * 2.1, 0.05, high - 0.8, 0.07, line)
    kit.box(side * (w / 2 + 0.55), 0, d + 0.1, w - 0.9, 0.3, 0.2, { colour: '#2c1766', edge: 0.6 })
  }
  // The sun, again. It gets in everywhere.
  kit.ring(0, 2.15, -d + 0.05, 1.15, 0, 0.05, lit(on ? '#ff9a3c' : OFF, on ? 1 : 0.4))
  for (let bar = 0; bar < 6; bar += 1) kit.box(0, 1.12 + bar * 0.22, -d + 0.1, 2.4, 0.09 - bar * 0.012, 0.03, wall)
  kit.box(0, 0, mat + 0.35, 1.8, 0.03, 0.9, lit('#01e6ff', 0.8))
  // The booth, with two decks and a face, and something behind it to stand on.
  const { x, z, w: wide, d: deep, h } = BOOTH
  kit.at(x, 0, z).box(0, 0, -0.75, wide, STAGE, 0.5, { colour: '#3b1f8a', edge: 0.9 }).at(x, 0, z).box(0, 0, 0, wide, h, deep, { colour: '#3b1f8a', edge: 0.9 }).box(0, h, 0, wide + 0.1, 0.06, deep + 0.1, line)
  for (const side of [-1, 1]) kit.drum(side * 0.85, h + 0.06, 0, 0.36, 0.36, 0.05, 20, { colour: '#0f0728', edge: 0 }).drum(side * 0.85, h + 0.11, 0, 0.11, 0.11, 0.02, 12, lit(on ? '#fffb96' : OFF))
  for (let bar = 0; bar < 9; bar += 1) kit.box(-1.2 + bar * 0.3, 0.2, deep / 2 + 0.02, 0.16, 0.2 + ((bar * 5) % 7) * 0.08, 0.03, line)
  // The switch. As large as it is, people walk past it.
  kit.at(SWITCH.x, 1, -d + 0.06).box(0, 0, 0, 0.62, 0.9, 0.12, { colour: '#fff6fd', edge: 0.5 }).box(0, on ? 0.45 : 0.1, 0.08, 0.26, 0.34, 0.14, lit(on ? '#05ffa1' : '#ff3f7f'))
  kit.at()
  return kit.build()
}

const tiles = new Map<string, THREE.BufferGeometry>()
function tile(colour: string, glow: number): THREE.BufferGeometry {
  const name = colour + glow
  let geometry = tiles.get(name)
  if (!geometry) tiles.set(name, (geometry = new Kit().box(0, 0.005, 0, 0.94, 0.02, 0.94, { colour, glow, edge: 0.5 }).build()))
  return geometry
}
let stack: THREE.BufferGeometry | null = null
function speakers(): THREE.BufferGeometry {
  if (stack) return stack
  const kit = new Kit()
  for (const y of [0, 1.3]) {
    kit.box(0, y, 0, 1.4, 1.25, 1, { colour: '#140a30', edge: 0.7 })
    kit.ring(0, y + 0.5, 0.52, 0.42, 0, 0.05, { colour: '#3a2a70', edge: 0 }).ring(0, y + 0.5, 0.56, 0.44, 0.36, 0.06, lit('#ff71ce', 0.7)).ring(0, y + 0.5, 0.58, 0.14, 0, 0.06, lit('#01e6ff', 0.7)).ring(0, y + 1.06, 0.52, 0.12, 0, 0.05, { colour: '#3a2a70', edge: 0 })
  }
  return (stack = kit.build())
}
let ball: THREE.BufferGeometry | null = null
const mirrorBall = () => (ball ??= new Kit().ball(0, 0, 0, 0.42, 0.42, 0.42, { colour: '#dfe6ff', edge: 1, glow: 0.35 }, 12).box(0, 0.4, 0, 0.03, 1, 0.03, { colour: '#ffffff' }).build())

type Put = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, turn?: number, scale?: number, tall?: number) => void
/** Everything that moves with the music. Slow enough for anybody's eyes: nothing here blinks faster than the kick, and nothing blinks all at once. */
export function clubParts(put: Put, { on, track }: { on: boolean; track: number }, beat: number): void {
  const colours = LIGHTS[track % LIGHTS.length]
  const now = Math.floor(beat / 2)
  const push = on ? Math.max(0, 1 - (beat % 1) * 3) : 0
  for (let x = -FLOOR.x; x <= FLOOR.x; x += 1)
    for (let z = FLOOR.far; z <= FLOOR.near; z += 1) {
      const figure = [Math.abs(x) + Math.abs(z), x + z + 20, Math.round(Math.hypot(x, z)), x * z + 20][Math.floor(beat / 16) & 3]
      const pick = (figure + now) & 3
      put(on ? tile(colours[pick], pick === 3 ? 0.25 : 0.75) : tile(OFF, 0.1), x, 0, z)
    }
  for (const { x, z } of STACKS) put(speakers(), x, 0, z, x < 0 ? 0.3 : -0.3, 1 + push * 0.03, 1 + push * 0.05)
  put(mirrorBall(), -2.7, 3.2, -1.2, on ? beat * 0.12 : 0)
}

/** The beams: light that is only added, from the ceiling to somewhere on the floor. */
export class Beams {
  readonly group = new THREE.Group()
  private cones: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []

  constructor() {
    const shape = new THREE.CylinderGeometry(0.06, 0.75, 3.6, 18, 1, true).translate(0, -1.8, 0)
    for (let index = 0; index < 5; index += 1) {
      const cone = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))
      cone.position.set((index - 2) * 1.7, 3.4, -2.2 + (index % 2) * 1.4)
      this.cones.push(cone)
      this.group.add(cone)
    }
  }
  update(show: boolean, track: number, beat: number): void {
    this.group.visible = show
    if (!show) return
    this.cones.forEach((cone, index) => {
      cone.material.color.set(LIGHTS[track % LIGHTS.length][index % 3])
      cone.rotation.set(Math.sin(beat * 0.39 + index * 1.9) * 0.45 - 0.1, 0, Math.sin(beat * 0.27 + index * 1.3) * 0.6)
      cone.material.opacity = 0.075 + 0.05 * Math.max(0, 1 - (beat % 1) * 2)
    })
  }
  dispose(): void {
    this.cones[0].geometry.dispose()
    for (const cone of this.cones) cone.material.dispose()
  }
}
