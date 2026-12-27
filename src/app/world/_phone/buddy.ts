import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clipFor, follow, type Place, type Standing } from '@/app/world/_buddy/follow'
import type { TellyClip } from '@/app/world/_buddy/telly-model'
import { BUDDIES, DEFAULT_BUDDY } from '@/domain/buddy/persona'

/** Ahead of you: at your shoulder he is outside a phone's narrow picture. */
const IN_SIGHT: Place = { side: 1.1, behind: -1.8 }

/**
 * `<Buddy>` without React: Telly, walking beside you on a phone.
 *
 * The page lends its model loader, which already keeps one copy of every file.
 * He is yours alone here as well - nothing about him is sent anywhere.
 */
export interface PageBuddy {
  /** Where he is; name tags and bubbles hang on it. */
  group: THREE.Group
  name: string
  /** Call him or send him home. True when he is now out. */
  toggle: () => boolean
  step: (
    delta: number,
    player: { x: number; z: number },
    feet: number,
    facing: { x: number; z: number },
    dancing: boolean,
  ) => void
}

export function createBuddy(
  scene: THREE.Scene,
  load: (file: string, done: (gltf: GLTF) => void) => void,
): PageBuddy {
  const { model, name } = BUDDIES[DEFAULT_BUDDY]
  const group = new THREE.Group()
  let out = false
  let asked = false
  let at: Standing | null = null
  let mixer: THREE.AnimationMixer | null = null
  let actions: Partial<Record<TellyClip, THREE.AnimationAction>> = {}
  let playing: TellyClip | null = null

  const dress = () => {
    if (asked) return
    asked = true
    load(model, (gltf) => {
      const body = gltf.scene.clone(true)
      group.add(body)
      const made = new THREE.AnimationMixer(body)
      mixer = made
      actions = Object.fromEntries(gltf.animations.map((clip) => [clip.name, made.clipAction(clip)]))
    })
  }

  const play = (clip: TellyClip) => {
    const next = actions[clip]
    if (!next || playing === clip) return
    if (playing) actions[playing]?.fadeOut(0.2)
    next.reset().fadeIn(playing ? 0.2 : 0).play()
    playing = clip
  }

  return {
    group,
    name,
    toggle() {
      out = !out
      if (out) {
        at = null
        dress()
        scene.add(group)
      } else scene.remove(group)
      return out
    },
    step(delta, player, feet, facing, dancing) {
      if (!out) return
      const { here, speed } = follow(at, player, feet, facing, delta, IN_SIGHT)
      at = here
      group.position.set(here.x, here.y, here.z)
      group.rotation.y = here.yaw
      play(clipFor(speed, dancing))
      mixer?.update(delta)
    },
  }
}
