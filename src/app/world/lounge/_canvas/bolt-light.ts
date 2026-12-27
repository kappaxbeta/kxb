import * as THREE from 'three'
import type { PhoneFlare } from '@/app/world/_phone/phone-flare'

/**
 * The bolt, without the component: drawn by React on the web (`lightning.tsx`)
 * and by a plain script on the phone's world page (`world/_phone/flares.ts`).
 */

export const BOLT_LIFE = 0.7
const FORKS = 5
/** Chest height, off the feet a flare is cast from. */
const CHEST = 1.15
/** How far a bolt with nobody to strike gets. */
const SHORT = 7

const CORE = new THREE.Color('#f4fbff')
export const GLOW = new THREE.Color('#3fa2ff')

/** A jagged run of points, straight at both ends and wild in the middle. */
function jagged(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
  const steps = Math.max(6, Math.round(from.distanceTo(to) * 1.4))
  const reach = Math.min(1.1, from.distanceTo(to) * 0.12)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const wild = Math.sin((i / steps) * Math.PI) * reach
    return from
      .clone()
      .lerp(to, i / steps)
      .add(
        new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .multiplyScalar(2 * wild),
      )
  })
}

/** One fork, as a tube with corners in it rather than a curve. */
function bolt(points: THREE.Vector3[], width: number): THREE.TubeGeometry {
  const path = new THREE.CurvePath<THREE.Vector3>()
  for (let i = 1; i < points.length; i++) {
    path.add(new THREE.LineCurve3(points[i - 1], points[i]))
  }
  return new THREE.TubeGeometry(path, points.length * 2, width, 5)
}

function light(colour: THREE.Color, opacity: number) {
  return new THREE.MeshBasicMaterial({
    color: colour,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
}

export function makeBolt(flare: PhoneFlare) {
  const from = new THREE.Vector3(flare.from.x, flare.from.y + CHEST, flare.from.z)
  const to = flare.to
    ? new THREE.Vector3(flare.to.x, flare.to.y, flare.to.z)
    : from.clone().add(new THREE.Vector3(flare.towards.x, 0, flare.towards.z).multiplyScalar(SHORT))

  const forks = Array.from({ length: FORKS }, () => {
    const points = jagged(from, to)
    return { core: bolt(points, 0.045), glow: bolt(points, 0.17) }
  })
  return { to, forks, core: light(CORE, 1), glow: light(GLOW, 0.45) }
}

/** Which forks show at this point of its life, and how bright the flash is. */
export function flicker(
  forks: readonly THREE.Object3D[],
  flash: THREE.PointLight | null,
  through: number,
) {
  const lit = Math.floor(through * 14) % FORKS
  forks.forEach((fork, index) => {
    fork.visible = through < 1 && (index === lit || (through < 0.35 && index === (lit + 2) % FORKS))
  })
  if (flash) flash.intensity = 60 * Math.max(0, 1 - through) ** 2
}
