import * as THREE from 'three'
import type { StandKind } from '../world'
import type { WeaponKind } from '../rules'

/**
 * The things you can hold or pick up, out of boxes and cones.
 *
 * One place for every gun, because each is drawn three times - floating on a
 * stand, in somebody's hands, and in yours - and should be the same gun each
 * time. Built pointing down -z, muzzle at about z = -1.
 */

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const tube = (r: number, long: number, x = 0, y = 0, z = 0, sides = 8, r2 = r) =>
  new THREE.CylinderGeometry(r, r2, long, sides).rotateX(Math.PI / 2).translate(x, y, z)

/** The dark part and the lit part of each gun. */
export const GUNS: Record<WeaponKind, () => { body: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[] }> = {
  blaster: () => ({
    body: [box(0.16, 0.2, 0.62, 0, 0, -0.3), box(0.12, 0.3, 0.14, 0, -0.2, -0.02), tube(0.055, 0.4, 0, 0.03, -0.78)],
    lit: [box(0.175, 0.03, 0.44, 0, 0.05, -0.32), tube(0.065, 0.05, 0, 0.03, -0.98)],
  }),
  scatter: () => ({
    body: [
      box(0.24, 0.2, 0.5, 0, 0, -0.24),
      box(0.12, 0.3, 0.14, 0, -0.2, 0),
      tube(0.08, 0.5, -0.075, 0.03, -0.7),
      tube(0.08, 0.5, 0.075, 0.03, -0.7),
      box(0.2, 0.1, 0.24, 0, -0.1, -0.62),
    ],
    lit: [tube(0.09, 0.05, -0.075, 0.03, -0.96), tube(0.09, 0.05, 0.075, 0.03, -0.96), box(0.255, 0.03, 0.3, 0, 0.06, -0.24)],
  }),
  rail: () => ({
    body: [
      box(0.12, 0.18, 0.7, 0, 0, -0.2),
      box(0.12, 0.3, 0.14, 0, -0.2, 0.05),
      box(0.045, 0.06, 0.95, 0, 0.09, -0.88),
      box(0.045, 0.06, 0.95, 0, -0.05, -0.88),
      tube(0.05, 0.3, 0, 0.18, -0.2),
    ],
    lit: [box(0.025, 0.035, 1, 0, 0.02, -0.85), tube(0.055, 0.02, 0, 0.18, -0.04)],
  }),
  lobber: () => ({
    body: [tube(0.14, 0.62, 0, 0.02, -0.62, 10, 0.12), box(0.18, 0.2, 0.4, 0, -0.02, -0.16), box(0.12, 0.3, 0.14, 0, -0.2, 0)],
    lit: [new THREE.TorusGeometry(0.145, 0.02, 6, 14).translate(0, 0.02, -0.93), tube(0.09, 0.2, 0, -0.14, -0.38, 8)],
  }),
}

function heart(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, -0.42)
  shape.bezierCurveTo(-0.62, 0.02, -0.46, 0.5, -0.2, 0.44)
  shape.bezierCurveTo(-0.06, 0.42, 0, 0.3, 0, 0.24)
  shape.bezierCurveTo(0, 0.3, 0.06, 0.42, 0.2, 0.44)
  shape.bezierCurveTo(0.46, 0.5, 0.62, 0.02, 0, -0.42)
  return new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 }).translate(
    0,
    0,
    -0.08,
  )
}

export const makeHeart = heart

/** What floats over each stand. */
export function thing(kind: StandKind): THREE.BufferGeometry[] {
  switch (kind) {
    case 'heart':
      return [heart()]
    case 'overdrive':
      return [
        new THREE.OctahedronGeometry(0.34).scale(0.6, 1.5, 0.6),
        new THREE.OctahedronGeometry(0.3).scale(1.5, 0.4, 0.4),
        new THREE.OctahedronGeometry(0.3).scale(0.4, 0.4, 1.5),
      ]
    case 'haste':
      return [0, 1].map((back) =>
        new THREE.ConeGeometry(0.3, 0.42, 4).rotateX(-Math.PI / 2).scale(1, 0.4, 1).translate(0, 0, back * 0.36 - 0.2),
      )
    case 'wings':
      return [-1, 1].flatMap((side) =>
        [0, 1, 2].map((feather) =>
          new THREE.ConeGeometry(0.1, 0.72 - feather * 0.16, 4)
            .rotateZ(side * (-0.7 - feather * 0.42))
            .translate(side * 0.34, 0.12 - feather * 0.16, 0),
        ),
      )
    case 'shield':
      return [new THREE.TorusGeometry(0.36, 0.07, 6, 6), new THREE.OctahedronGeometry(0.16)]
    default: {
      const { body, lit } = GUNS[kind]()
      return [...body, ...lit].map((part) => part.translate(0, 0, 0.45))
    }
  }
}
