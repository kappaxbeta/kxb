import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { fileOf, type Critter, type Pose } from '../village'
import { bendable } from './bend'
import { PACKS, shadow } from './kit'

/**
 * Kappa, the turtle and the butterfly, and how they move.
 *
 * All three stand on the site's shared skeleton, so they walk, sit and lie down
 * with the clips every other character on the site uses; what is their own - a
 * tail, wings, a jaw - is in a loop each of them brings along, and the two
 * never fight because they move different bones.
 */
/** Half a tile to a unit: a dragon a little over a tile tall, as furniture built for the same rig expects. */
export const SIZE = 0.5

const MOVES = {
  idle: ['General', 'Idle_A'],
  walk: ['MovementBasic', 'Walking_A'],
  run: ['MovementBasic', 'Running_A'],
  chair: ['Simulation', 'Sit_Chair_Idle'],
  floor: ['Simulation', 'Sit_Floor_Idle'],
  lie: ['Simulation', 'Lie_Idle'],
  wave: ['Simulation', 'Waving'],
  cheer: ['Simulation', 'Cheering'],
  // The shared rig has no dance, so this is the cheer, over and over, and ./critter does the rest with the whole body.
  dance: ['Simulation', 'Cheering'],
  pick: ['General', 'PickUp'],
  use: ['General', 'Interact'],
} as const
export type Move = keyof typeof MOVES
/** How far behind its own feet a body lies down, in tiles. Read off a dragon on a bed. */
const LIE_BACK = 0.45
/** Beats a second when somebody dances. The tune in ../play/sound keeps the same time. */
export const BEATS = 2
/** The ones done once and then over. */
const ONCE: readonly Move[] = ['wave', 'cheer', 'pick', 'use']

const loader = new GLTFLoader()
let moves: Promise<Record<Move, THREE.AnimationClip>> | null = null

function loadMoves(): Promise<Record<Move, THREE.AnimationClip>> {
  moves ??= (async () => {
    const names = [...new Set(Object.values(MOVES).map(([file]) => file))]
    const packs = new Map(await Promise.all(names.map(async (file) => [file, (await loader.loadAsync(`${PACKS}/animation/Rig_Medium/Rig_Medium_${file}.glb`)).animations] as const)))
    return Object.fromEntries(
      Object.entries(MOVES).map(([move, [file, name]]) => {
        const clip = packs.get(file)?.find((one) => one.name === name)
        if (!clip) throw new Error(`No clip ${name}`)
        // A mixer keeps one action per clip, and a cheer done once and a cheer done for ever are two.
        return [move, move === 'dance' ? clip.clone() : clip]
      }),
    ) as Record<Move, THREE.AnimationClip>
  })()
  moves.catch(() => (moves = null))
  return moves
}

const bodies = new Map<string, Promise<GLTF>>()
function loadBody(file: string): Promise<GLTF> {
  let body = bodies.get(file)
  if (!body) {
    body = loader.loadAsync(`${PACKS}/critters/${file}.glb`).then((gltf) => {
      gltf.scene.traverse((one) => {
        const mesh = one as THREE.SkinnedMesh
        if (!mesh.isMesh) return
        // Bent on the way to the screen, so the box three.js would cull by is in the wrong place.
        mesh.frustumCulled = false
        bendable(mesh.material as THREE.Material)
      })
      return gltf
    })
    body.catch(() => bodies.delete(file))
    bodies.set(file, body)
  }
  return body
}

/** Everything the first frame needs, so the cover is not a village with nobody in it. */
export const warmCritters = (looks: readonly { kind: Critter; colour: string }[]): Promise<unknown> =>
  Promise.all([loadMoves(), ...looks.map((look) => loadBody(fileOf(look.kind, look.colour)))])

interface Body {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  acts: Record<Move, THREE.AnimationAction>
  talk: THREE.AnimationAction | null
  flap: THREE.AnimationAction | null
}

export interface Stance {
  kind: Critter
  colour: string
  x: number
  z: number
  face: number
  pose: Pose
  /** Sitting on a seat, as against the ground. */
  seated: boolean
  /** How high what they are on is. */
  high: number
  /** 0 standing still, 1 flat out. */
  going: number
  talking: boolean
}

export class Figure {
  readonly object = new THREE.Group()
  private turner = new THREE.Group()
  private body: Body | null = null
  private wanted = ''
  private shade = shadow(0.9)
  private once: { move: Move; left: number } | null = null
  private yaw = 0
  private placed = false
  private hop = 0
  private lain = 0
  /** How much they are dancing, 0 to 1, and how far into the tune. */
  private groove = 0
  private beat = 0

  constructor() {
    this.object.add(this.turner, this.shade)
  }

  /** Does something once: a wave, a cheer, a reach down. */
  play(move: Move): void {
    if (!this.body || !ONCE.includes(move)) return
    this.once = { move, left: this.body.acts[move].getClip().duration }
    this.body.acts[move].reset().play()
  }

  /** A little jump: into a new colour, or for a present. */
  jump(): void {
    this.hop = 1
  }

  private wear(kind: Critter, colour: string): void {
    const file = fileOf(kind, colour)
    if (this.wanted === file) return
    this.wanted = file
    Promise.all([loadBody(file), loadMoves()]).then(
      ([gltf, clips]) => {
        // Somebody going along the colours quickly wants the last one only.
        if (this.wanted !== file) return
        if (this.body) {
          this.body.mixer.stopAllAction()
          this.turner.remove(this.body.root)
          this.hop = 1
        }
        const root = gltf.scene
        root.scale.setScalar(SIZE)
        const mixer = new THREE.AnimationMixer(root)
        const acts = Object.fromEntries(
          Object.entries(clips).map(([move, clip]) => {
            const act = mixer.clipAction(clip)
            if (ONCE.includes(move as Move)) act.setLoop(THREE.LoopOnce, 1)
            act.play().setEffectiveWeight(move === 'idle' ? 1 : 0)
            return [move, act]
          }),
        ) as Record<Move, THREE.AnimationAction>
        const own = (name: string) => gltf.animations.find((one) => one.name === name)
        const alive = own('Alive')
        if (alive) mixer.clipAction(alive).play()
        const talk = own('Talk') ? mixer.clipAction(own('Talk')!).play().setEffectiveWeight(0) : null
        const flap = own('WingFlap') ? mixer.clipAction(own('WingFlap')!).play().setEffectiveWeight(0) : null
        this.body = { root, mixer, acts, talk, flap }
        this.turner.add(root)
      },
      () => {
        if (this.wanted === file) this.wanted = ''
      },
    )
  }

  update(stance: Stance, dt: number): void {
    this.wear(stance.kind, stance.colour)
    const ease = (rate: number) => 1 - Math.exp(-dt * rate)
    const { position } = this.object
    // The first time, and through a door, they are simply there.
    const far = Math.hypot(stance.x - position.x, stance.z - position.z)
    if (!this.placed || far > 3) {
      position.set(stance.x, 0, stance.z)
      this.yaw = stance.face
      this.placed = true
    } else {
      const glide = stance.pose === 'up' ? 1 : ease(10)
      position.x += (stance.x - position.x) * glide
      position.z += (stance.z - position.z) * glide
    }
    let turn = stance.face - this.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    this.yaw += turn * ease(14)
    this.hop = Math.max(0, this.hop - dt * 2.4)
    const lying = stance.pose === 'lie'
    // Dancing is the clip's arms and everything else from here: a bounce on the beat, a sway over two, and a spin every eighth.
    const dancing = stance.pose === 'dance'
    this.groove += ((dancing ? 1 : 0) - this.groove) * ease(8)
    this.beat = dancing ? this.beat + dt * BEATS : 0
    const spin = this.beat % 8 > 7 ? THREE.MathUtils.smootherstep(this.beat % 1, 0, 1) * Math.PI * 2 : 0
    const bounce = Math.abs(Math.sin(this.beat * Math.PI)) * 0.16 * this.groove
    this.turner.rotation.y = this.yaw + (Math.sin(this.beat * Math.PI * 0.5) * 0.55 + spin) * this.groove
    this.turner.rotation.z = Math.sin(this.beat * Math.PI) * 0.1 * this.groove
    // The lying clip puts the body behind where it stood. Moved forward by as much, so it lies on what it is on.
    this.lain += ((lying ? LIE_BACK : 0) - this.lain) * ease(10)
    this.turner.position.x = Math.sin(this.yaw) * this.lain
    this.turner.position.z = Math.cos(this.yaw) * this.lain
    this.turner.position.y += (stance.high + Math.sin(this.hop * Math.PI) * 0.35 - this.turner.position.y) * ease(12)
    this.body?.root.position.setY(bounce)
    this.shade.visible = stance.high < 0.15
    this.shade.scale.set(lying ? 1.5 : 0.9, 1, lying ? 1.5 : 0.9)

    if (!this.body) return
    const { acts, mixer, talk, flap } = this.body
    if (this.once && (this.once.left -= dt) <= 0) this.once = null
    // Anything they are told to do interrupts a wave.
    if (this.once && (stance.going > 0.1 || stance.pose !== 'up')) this.once = null
    const move: Move = this.once ? this.once.move : dancing ? 'dance' : lying ? 'lie' : stance.pose === 'sit' ? (stance.seated ? 'chair' : 'floor') : stance.going > 0.75 ? 'run' : stance.going > 0.08 ? 'walk' : 'idle'
    const blend = ease(12)
    for (const [name, act] of Object.entries(acts)) {
      const weight = act.getEffectiveWeight() + ((name === move ? 1 : 0) - act.getEffectiveWeight()) * blend
      act.setEffectiveWeight(weight < 0.004 ? 0 : weight)
    }
    acts.walk.setEffectiveTimeScale(0.9 + stance.going * 0.8)
    // Two cheers to the bar.
    acts.dance.setEffectiveTimeScale((acts.dance.getClip().duration * BEATS) / 4)
    // Louder than the loop that also moves the jaw and the wings, so it wins while it is on.
    talk?.setEffectiveWeight(stance.talking ? 4 : 0)
    if (flap) {
      const beat = stance.going > 0.75 || this.hop > 0 || dancing ? 4 : stance.kind === 'butterfly' && stance.going > 0.08 ? 1.2 : 0
      flap.setEffectiveWeight(flap.getEffectiveWeight() + (beat - flap.getEffectiveWeight()) * ease(8))
    }
    mixer.update(dt)
  }

  dispose(): void {
    this.body?.mixer.stopAllAction()
  }
}
