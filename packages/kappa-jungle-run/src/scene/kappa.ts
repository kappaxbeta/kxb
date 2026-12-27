import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { chargesIn } from '../run'
import type { Dragon } from '../dragons'
import type { Piece, View } from './view'

const BODIES = '/xp/packs/critters'
const CLIPS = '/xp/packs/animation/Rig_Medium/Rig_Medium'

/** The site's shared clips this game moves him with, and which file each is in. */
const MOVES = {
  idle: ['General', 'Idle_A'],
  run: ['MovementBasic', 'Running_A'],
  air: ['MovementBasic', 'Jump_Idle'],
  slide: ['MovementAdvanced', 'Crouching'],
} as const
type Move = keyof typeof MOVES

/** Two metres twenty to the tips of his horns is a lot of dragon to look past. */
const SIZE = 0.8
const MIDDLE = 0.85

const loader = new GLTFLoader()
let moves: Promise<Record<Move, THREE.AnimationClip>> | null = null

/** Fetched once, whichever dragons are tried on. */
function loadMoves(): Promise<Record<Move, THREE.AnimationClip>> {
  moves ??= (async () => {
    const files = [...new Set(Object.values(MOVES).map(([file]) => file))]
    const packs = new Map(await Promise.all(files.map(async (file) => [file, (await loader.loadAsync(`${CLIPS}_${file}.glb`)).animations] as const)))
    return Object.fromEntries(
      Object.entries(MOVES).map(([move, [file, name]]) => {
        const clip = packs.get(file)?.find((one) => one.name === name)
        if (!clip) throw new Error(`No clip ${name}`)
        return [move, clip]
      }),
    ) as Record<Move, THREE.AnimationClip>
  })()
  // A failed fetch is not remembered: the next try may have a network.
  moves.catch(() => (moves = null))
  return moves
}

interface Body {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  acts: Record<Move, THREE.AnimationAction>
  /** His wings at rest, and beating. The only two things that move them. */
  folded: THREE.AnimationAction | null
  beating: THREE.AnimationAction | null
}

/** Splits the loop he brings along in two, because a wing told to idle and to beat does half of each. */
function wingsApart(clip: THREE.AnimationClip): [rest: THREE.AnimationClip, wings: THREE.AnimationClip] {
  const isWing = (track: THREE.KeyframeTrack) => track.name.startsWith('wing')
  return [
    new THREE.AnimationClip('alive', clip.duration, clip.tracks.filter((track) => !isWing(track))),
    new THREE.AnimationClip('folded', clip.duration, clip.tracks.filter(isWing)),
  ]
}

/**
 * Kappa, in one of his colours.
 *
 * The rules know him as a point with a height; everything that makes him a
 * dragon doing parkour is here - which clip, how he leans, the somersault off a
 * mushroom, his feet on the wall - and none of it can change where he lands.
 */
export class Kappa implements Piece {
  readonly object = new THREE.Group()
  /** Called when a colour is on, or could not be had. */
  onReady: ((id: string, ok: boolean) => void) | null = null
  private pivot = new THREE.Group()
  private bodies = new Map<string, Promise<Body>>()
  private body: Body | null = null
  private wanted = ''
  private yaw = 0
  private roll = 0
  private pitch = 0
  /** What is left of a somersault, in turns, and which way. */
  private spin = 0
  private flapping = 0
  private squash = 0
  /** A little hop when a colour is put on. */
  private hop = 0
  private rim = { uAura: { value: new THREE.Color() }, uPower: { value: 0 } }
  private halo: THREE.Sprite

  constructor() {
    this.pivot.position.y = MIDDLE
    this.object.add(this.pivot)
    const soft = document.createElement('canvas')
    soft.width = soft.height = 128
    const pen = soft.getContext('2d')
    if (pen) {
      const fade = pen.createRadialGradient(64, 64, 4, 64, 64, 64)
      fade.addColorStop(0, 'rgba(255,255,255,0.9)')
      fade.addColorStop(0.4, 'rgba(255,255,255,0.32)')
      fade.addColorStop(1, 'rgba(255,255,255,0)')
      pen.fillStyle = fade
      pen.fillRect(0, 0, 128, 128)
    }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(soft), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))
    this.halo.position.y = MIDDLE
    this.halo.renderOrder = 2
    this.object.add(this.halo)
  }

  wear(dragon: Dragon): void {
    if (this.wanted === dragon.id) return
    this.wanted = dragon.id
    let body = this.bodies.get(dragon.id)
    if (!body) this.bodies.set(dragon.id, (body = this.load(dragon)))
    body.then(
      (ready) => {
        // Somebody going along the colours quickly wants the last one only.
        if (this.wanted !== dragon.id) return
        // He is simply there the first time, and hops into every colour after that.
        this.hop = this.body ? 1 : 0
        if (this.body) this.pivot.remove(this.body.root)
        this.body = ready
        this.pivot.add(ready.root)
        this.onReady?.(dragon.id, true)
      },
      () => {
        this.bodies.delete(dragon.id)
        if (this.wanted === dragon.id) this.wanted = ''
        this.onReady?.(dragon.id, false)
      },
    )
  }

  private async load(dragon: Dragon): Promise<Body> {
    const [file, clips] = await Promise.all([loader.loadAsync(`${BODIES}/${dragon.file}.glb`), loadMoves()])
    const root = file.scene
    root.scale.setScalar(SIZE)
    root.position.y = -MIDDLE
    root.traverse((one) => {
      const mesh = one as THREE.SkinnedMesh
      if (!mesh.isMesh) return
      mesh.frustumCulled = false
      this.light(mesh.material as THREE.MeshStandardMaterial)
    })
    const mixer = new THREE.AnimationMixer(root)
    const acts = Object.fromEntries(
      Object.entries(clips).map(([move, clip]) => {
        const act = mixer.clipAction(clip).play()
        act.setEffectiveWeight(move === 'idle' ? 1 : 0)
        return [move, act]
      }),
    ) as Record<Move, THREE.AnimationAction>
    const alive = file.animations.find((one) => one.name === 'Alive')
    const beat = file.animations.find((one) => one.name === 'WingFlap')
    let folded: THREE.AnimationAction | null = null
    if (alive) {
      const [rest, wings] = wingsApart(alive)
      mixer.clipAction(rest).play()
      folded = mixer.clipAction(wings).play()
    }
    const beating = beat ? mixer.clipAction(beat).play().setEffectiveWeight(0) : null
    return { root, mixer, acts, folded, beating }
  }

  /** A rim of his own aura, so that he never disappears into the jungle he is the colour of. */
  private light(material: THREE.MeshStandardMaterial): void {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.rim)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uAura;\nuniform float uPower;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uAura * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6) * uPower;')
    }
  }

  update({ run, s, x, y, dt, cues, aura, posing, time }: View): void {
    this.object.position.set(x, y, -s)
    for (const cue of cues) {
      if (cue.type === 'flap') this.flapping = 0.5
      else if (cue.type === 'bounce') this.spin = 1
      else if (cue.type === 'jump' && cue.from === 'wall') this.spin = 1
      else if (cue.type === 'land') this.squash = cue.hard ? 1 : 0.55
      else if (cue.type === 'grab') this.squash = 1
      else if (cue.type === 'jump') this.squash = -0.7
    }
    const ease = (rate: number) => 1 - Math.exp(-dt * rate)
    this.flapping = Math.max(0, this.flapping - dt)
    this.squash *= Math.exp(-dt * 9)
    this.spin = Math.max(0, this.spin - dt * 1.55)
    this.hop = Math.max(0, this.hop - dt * 2.2)

    const flying = run.lift !== null
    const aloft = !run.ground && !posing
    // Facing whoever is choosing him; then round, and off.
    const yaw = posing ? 0.32 + Math.sin(time * 0.5) * 0.12 : Math.PI - THREE.MathUtils.clamp(run.vx * 0.05, -0.55, 0.55)
    this.yaw += (yaw - this.yaw) * ease(posing ? 5 : 11)
    // Turned away from the camera, so his left is the right of the screen's: feet to the wall, and into the bend.
    const roll = run.wall ? -run.wall.side * 0.95 : aloft ? -run.vx * 0.035 : -run.vx * 0.02
    this.roll += (roll - this.roll) * ease(12)
    const pitch = posing ? 0 : flying ? 0.95 : run.stopped ? -0.9 : run.ducking > 0 ? -0.5 : run.gliding ? 0.75 : run.dazed > 0.3 ? 0.55 : aloft && !run.wall ? THREE.MathUtils.clamp(-run.vy * 0.018, -0.25, 0.35) : 0.12
    this.pitch += (pitch - this.pitch) * ease(12)
    // A somersault starts fast and arrives gently.
    const over = this.spin > 0 && !run.ground ? (1 - (1 - this.spin) ** 2 * (3 - 2 * (1 - this.spin))) * -Math.PI * 2 : 0
    if (run.ground) this.spin = 0

    // Yaw is half a turn when he runs away from the camera, so leaning forward is still leaning forward.
    this.object.rotation.set(0, this.yaw, 0)
    this.pivot.rotation.set(this.pitch - over, 0, this.roll, 'ZXY')
    const hop = Math.sin(this.hop * Math.PI) * 0.5
    this.pivot.position.y = MIDDLE * (1 - this.squash * 0.16) + hop - (run.ducking > 0 ? 0.28 : 0)
    this.pivot.scale.set(1 + this.squash * 0.12, 1 - this.squash * 0.2, 1 + this.squash * 0.12)

    const charges = chargesIn(run.aura)
    const glow = flying ? 2.4 : posing ? 0.5 : 0.35 + charges * 0.35
    this.rim.uAura.value.copy(aura)
    this.rim.uPower.value += (glow - this.rim.uPower.value) * ease(6)
    this.halo.material.color.copy(aura)
    this.halo.material.opacity = Math.min(0.6, this.rim.uPower.value * 0.2)
    this.halo.scale.setScalar((flying ? 6 : 3.4) * (1 + Math.sin(time * 6) * 0.05))

    this.animate(posing ? 'idle' : run.ducking > 0 && run.ground ? 'slide' : aloft && !run.wall ? 'air' : 'run', run.speed, dt, flying || run.gliding || hop > 0)
  }

  private animate(move: Move, speed: number, dt: number, soaring: boolean): void {
    if (!this.body) return
    const { acts, folded, beating, mixer } = this.body
    const ease = 1 - Math.exp(-dt * 16)
    for (const [name, act] of Object.entries(acts)) {
      const weight = act.getEffectiveWeight() + ((name === move ? 1 : 0) - act.getEffectiveWeight()) * ease
      act.setEffectiveWeight(weight < 0.004 ? 0 : weight)
    }
    acts.run.setEffectiveTimeScale(0.75 + speed / 17)
    if (folded && beating) {
      const on = this.flapping > 0 || soaring ? 1 : move === 'air' ? 0.6 : 0
      const beat = beating.getEffectiveWeight() + (on - beating.getEffectiveWeight()) * ease
      beating.setEffectiveWeight(beat)
      folded.setEffectiveWeight(1 - beat)
      beating.setEffectiveTimeScale(this.flapping > 0 ? 3.2 : soaring ? 2 : 1.3)
    }
    mixer.update(dt)
  }

  dispose(): void {
    for (const body of this.bodies.values()) {
      body.then(
        ({ root, mixer }) => {
          mixer.stopAllAction()
          root.traverse((one) => {
            const mesh = one as THREE.Mesh
            if (!mesh.isMesh) return
            mesh.geometry.dispose()
            ;(mesh.material as THREE.Material).dispose()
          })
        },
        () => {},
      )
    }
    this.halo.material.map?.dispose()
    this.halo.material.dispose()
  }
}
