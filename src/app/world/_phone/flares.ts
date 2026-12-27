import * as THREE from 'three'
import type { PhoneFlare as Flare } from '@/app/world/_phone/phone-flare'
import {
  BEAM_LENGTH,
  BEAM_LIFE,
  BEAM_WIDTH,
  CHEST,
  rainbowMaterial,
  wind,
} from '@/app/world/lounge/_canvas/beam-light'
import { BOLT_LIFE, flicker, GLOW, makeBolt } from '@/app/world/lounge/_canvas/bolt-light'
import {
  AHEAD,
  BOW_LIFE,
  BOW_RING,
  makeMaterials,
  makeSparks,
  OUTER,
  place,
  sweep,
} from '@/app/world/lounge/_canvas/bow-light'
import { envelope, yawOf } from '@/app/world/lounge/_canvas/flare-clock'

/** `<Flares>` without React: what a written word throws into the phone's room. */

interface Lit {
  object: THREE.Object3D
  life: number
  /** One frame: how far through its life it is, and how long the frame was. */
  step: (through: number, delta: number) => void
  dispose: () => void
}

export interface FlareBox {
  cast: (flare: Flare) => void
  step: (delta: number) => void
}

export function castFlares(scene: THREE.Scene, camera: THREE.Camera): FlareBox {
  let alive: { lit: Lit; age: number }[] = []

  return {
    cast(flare) {
      const lit =
        flare.kind === 'beam'
          ? beam(flare)
          : flare.kind === 'lightning'
            ? bolt(flare)
            : bow(flare, camera)
      scene.add(lit.object)
      alive.push({ lit, age: 0 })
    },
    step(delta) {
      if (alive.length === 0) return
      alive = alive.filter((one) => {
        one.age += delta
        const through = one.age / one.lit.life
        one.lit.step(through, delta)
        if (through < 1) return true
        scene.remove(one.lit.object)
        one.lit.dispose()
        return false
      })
    },
  }
}

/** Two planes crossed along the beam's axis - see `Beam` in `flares.tsx`. */
function beam(flare: Flare): Lit {
  const material = rainbowMaterial(0, 1)
  const geometry = new THREE.PlaneGeometry(BEAM_WIDTH, BEAM_LENGTH)
  const object = new THREE.Group()
  object.position.set(flare.from.x, flare.from.y + CHEST, flare.from.z)
  object.rotation.y = yawOf(flare.towards)
  for (const roll of [0, Math.PI / 2]) {
    const plane = new THREE.Mesh(geometry, material)
    plane.position.z = BEAM_LENGTH / 2
    plane.rotation.x = Math.PI / 2
    const side = new THREE.Group()
    side.rotation.z = roll
    side.add(plane)
    object.add(side)
  }
  return {
    object,
    life: BEAM_LIFE,
    step: (through, delta) => wind(material, envelope(through) * 1.6, delta * 0.55),
    dispose: () => {
      material.dispose()
      geometry.dispose()
    },
  }
}

function bolt(flare: Flare): Lit {
  const made = makeBolt(flare)
  const object = new THREE.Group()
  const forks = made.forks.map((fork) => {
    const group = new THREE.Group()
    group.add(new THREE.Mesh(fork.core, made.core), new THREE.Mesh(fork.glow, made.glow))
    object.add(group)
    return group
  })
  const flash = new THREE.PointLight(GLOW, 0, 9)
  flash.position.copy(made.to)
  object.add(flash)
  return {
    object,
    life: BOLT_LIFE,
    step: (through) => flicker(forks, flash, through),
    dispose: () => {
      for (const fork of made.forks) {
        fork.core.dispose()
        fork.glow.dispose()
      }
      made.core.dispose()
      made.glow.dispose()
    },
  }
}

/** How much nearer a phone's bow stands, so a room's far wall is behind it. */
const NEARER = 0.6

/**
 * The web's bow is as wide as a desktop's view of it. A phone held upright sees
 * less than half of that, so the whole arc would be off both sides: there it is
 * drawn down to what fits.
 */
function fitBow(object: THREE.Object3D, camera: THREE.Camera) {
  if (!(camera instanceof THREE.PerspectiveCamera)) return
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * AHEAD
  if (half >= OUTER) return
  object.scale.setScalar(((half * 0.95) / OUTER) * NEARER)
  const floor = object.position.y
  object.position.lerpVectors(camera.position, object.position, NEARER).setY(floor)
}

function bow(flare: Flare, camera: THREE.Camera): Lit {
  const made = makeMaterials()
  const ring = new THREE.RingGeometry(...BOW_RING)
  const glitter = makeSparks()
  const stand = place(camera, flare)
  const object = new THREE.Group()
  object.position.copy(stand.position)
  object.rotation.y = stand.yaw
  fitBow(object, camera)
  const sparks = new THREE.Points(glitter, made.spark)
  // Placed by the shader, so there is no box to cull by.
  sparks.frustumCulled = false
  object.add(new THREE.Mesh(ring, made.arc), sparks)
  return {
    object,
    life: BOW_LIFE,
    step: (through) => sweep(made.uniforms, through * BOW_LIFE),
    dispose: () => {
      made.arc.dispose()
      made.spark.dispose()
      ring.dispose()
      glitter.dispose()
    },
  }
}
