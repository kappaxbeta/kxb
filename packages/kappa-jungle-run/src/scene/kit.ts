import * as THREE from 'three'
import type { Random } from '../course'

/**
 * How a thing is built here: plain shapes, knocked about a little, painted one
 * triangle at a time and welded into one geometry.
 *
 * Painting by triangle is the whole look. The painter is told which way the
 * triangle faces and where it is, so "moss on top, stone on the sides" is one
 * line, and no picture is ever downloaded.
 */
export interface Facet {
  /** Its middle. */
  at: THREE.Vector3
  /** How much it faces the sky: 1 is a floor, 0 a wall, -1 a ceiling. */
  up: number
  /** Which way it faces along the course: 1 is toward whoever is coming. */
  back: number
}
type Paint = string | THREE.Color | ((facet: Facet) => string)

interface Extra {
  /** Shines by itself, 0 to 1. More so at night. */
  glow?: number
  /** Moves in the wind, by how much at each height. */
  wind?: number | ((at: THREE.Vector3) => number)
  /** How far corners are knocked out of place. */
  rough?: number
  /** How much one triangle differs from the next. */
  speckle?: number
}

const known = new Map<string, THREE.Color>()
export function ink(hex: string): THREE.Color {
  let colour = known.get(hex)
  if (!colour) known.set(hex, (colour = new THREE.Color(hex)))
  return colour
}

const A = new THREE.Vector3()
const B = new THREE.Vector3()
const C = new THREE.Vector3()
const EDGE = new THREE.Vector3()
const FACE = new THREE.Vector3()

export class Kit {
  private at: number[] = []
  private colour: number[] = []
  private feel: number[] = []

  constructor(readonly random: Random) {}

  between(low: number, high: number): number {
    return low + this.random() * (high - low)
  }

  /** Paints a shape in. The shape is used up. */
  add(shape: THREE.BufferGeometry, paint: Paint, { glow = 0, wind = 0, rough = 0, speckle = 0.09 }: Extra = {}): this {
    const from = shape.getAttribute('position') as THREE.BufferAttribute
    if (rough > 0) this.knock(from, rough)
    const index = shape.getIndex()
    const count = index ? index.count : from.count
    const facet: Facet = { at: new THREE.Vector3(), up: 0, back: 0 }
    for (let n = 0; n < count; n += 3) {
      const corners = [A, B, C]
      corners.forEach((corner, i) => corner.fromBufferAttribute(from, index ? index.getX(n + i) : n + i))
      FACE.subVectors(C, B).cross(EDGE.subVectors(A, B)).normalize()
      facet.at.copy(A).add(B).add(C).divideScalar(3)
      facet.up = FACE.y
      facet.back = FACE.z
      const painted = typeof paint === 'function' ? ink(paint(facet)) : typeof paint === 'string' ? ink(paint) : paint
      const light = 1 + (this.random() * 2 - 1) * speckle
      for (const corner of corners) {
        this.at.push(corner.x, corner.y, corner.z)
        this.colour.push(painted.r * light, painted.g * light, painted.b * light)
        this.feel.push(glow, typeof wind === 'function' ? wind(corner) : wind)
      }
    }
    shape.dispose()
    return this
  }

  /** Moves corners about, but the same corner the same way, so nothing comes apart at the seams. */
  private knock(from: THREE.BufferAttribute, rough: number): void {
    const moved = new Map<string, [number, number, number]>()
    for (let n = 0; n < from.count; n += 1) {
      const key = `${from.getX(n).toFixed(3)},${from.getY(n).toFixed(3)},${from.getZ(n).toFixed(3)}`
      let by = moved.get(key)
      if (!by) moved.set(key, (by = [this.between(-rough, rough), this.between(-rough, rough), this.between(-rough, rough)]))
      from.setXYZ(n, from.getX(n) + by[0], from.getY(n) + by[1], from.getZ(n) + by[2])
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3))
    geometry.setAttribute('feel', new THREE.Float32BufferAttribute(this.feel, 2))
    return geometry
  }
}

export const box = (wide: number, tall: number, deep: number, x: number, y: number, z: number, cuts: [number, number, number] = [1, 1, 1]) =>
  new THREE.BoxGeometry(wide, tall, deep, ...cuts).translate(x, y, z)

/** A round stick between two places. */
export function stick(from: THREE.Vector3, to: THREE.Vector3, thick: number, thin = thick, sides = 6): THREE.BufferGeometry {
  const long = from.distanceTo(to)
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())
  return new THREE.CylinderGeometry(thin, thick, long, sides).applyQuaternion(turn).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
}

/** A blade: a leaf, a frond, a vine. Bends down along its length by `droop`. */
export function blade(long: number, wide: number, droop: number, cuts = 4): THREE.BufferGeometry {
  const shape = new THREE.PlaneGeometry(wide, long, 2, cuts).translate(0, long / 2, 0)
  const at = shape.getAttribute('position')
  for (let n = 0; n < at.count; n += 1) {
    const out = at.getY(n) / long
    const width = Math.sin(Math.min(1, out * 0.86 + 0.14) * Math.PI) ** 0.7
    at.setXYZ(n, at.getX(n) * width, Math.sin(out * 1.25) * long * 0.8 - droop * out * out, -out * long * 0.62 + Math.abs(at.getX(n)) * 0.25)
  }
  return shape
}
