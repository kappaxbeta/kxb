import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Dancer } from './dance'
import { Tuck } from './tuck'
import { bendMaterial } from './world-shader'

const PACKS = '/xp/packs'
const CLIPS = `${PACKS}/animation/Rig_Medium/Rig_Medium`
/** The site's shared clips, and which file each is in. */
const MOVES = {
  idle: ['General', 'Idle_A'],
  walk: ['MovementBasic', 'Walking_A'],
  run: ['MovementBasic', 'Running_A'],
  air: ['MovementBasic', 'Jump_Idle'],
  floor: ['Simulation', 'Sit_Floor_Idle'],
  chair: ['Simulation', 'Sit_Chair_Idle'],
  lie: ['Simulation', 'Lie_Idle'],
  wave: ['Simulation', 'Waving'],
  cheer: ['Simulation', 'Cheering'],
  use: ['General', 'Interact'],
  pick: ['General', 'PickUp'],
  throw: ['General', 'Throw'],
  hurt: ['General', 'Hit_A'],
  /** Stands there. What makes it a dance is ./dance, on top. */
  dance: ['General', 'Idle_A'],
} as const
export type Move = keyof typeof MOVES
/** These are done once, over whatever else is going on, and then it is over. */
const ONCE: readonly Move[] = ['use', 'pick', 'throw', 'hurt']
const SIZE = 0.62

const loader = new GLTFLoader()
let moves: Promise<Record<Move, THREE.AnimationClip>> | null = null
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
  dancer: Dancer
  tuck: Tuck
}

/** Somebody. Wears one of the site's critters, moves with its clips, and is bent along with the ground under them. */
export class Critter {
  readonly object = new THREE.Group()
  private body: Body | null = null
  private worn = ''
  private yaw = 0
  private once: { move: Move; left: number } | null = null
  private rim = { value: new THREE.Color('#3a1c5c') }
  private pop = 0
  private groove = 0
  /** Which dance, and where in it. */
  steps = { style: 0, beat: 0 }
  gone = false

  /** The path of a model inside the site's packs. */
  wear(model: string): void {
    if (this.worn === model) return
    this.worn = model
    this.load(model).then(
      (body) => {
        // Somebody going along the colours quickly wants only the last one.
        if (this.worn !== model || this.gone) return scrap(body)
        if (this.body) {
          this.object.remove(this.body.root)
          scrap(this.body)
          this.pop = 1
        }
        this.body = body
        this.object.add(body.root)
      },
      () => {
        if (this.worn === model) this.worn = ''
      },
    )
  }
  get ready(): boolean {
    return this.body !== null
  }

  private async load(model: string): Promise<Body> {
    const [file, clips] = await Promise.all([loader.loadAsync(`${PACKS}/${model}.glb`), loadMoves()])
    const root = file.scene
    root.scale.setScalar(SIZE)
    root.traverse((one) => {
      const mesh = one as THREE.SkinnedMesh
      if (!mesh.isMesh) return
      mesh.frustumCulled = false
      bendMaterial(mesh.material as THREE.Material, this.rim)
    })
    const tuck = new Tuck(root)
    const mixer = new THREE.AnimationMixer(root)
    const acts = Object.fromEntries(
      Object.entries(clips).map(([move, clip]) => {
        const act = mixer.clipAction(clip)
        act.play().setEffectiveWeight(move === 'idle' ? 1 : 0)
        return [move, act]
      }),
    ) as Record<Move, THREE.AnimationAction>
    // Tails, wings and eyelids: only the bones the shared clips do not know.
    const alive = file.animations.find((one) => one.name === 'Alive')
    if (alive) mixer.clipAction(alive).play()
    return { root, mixer, acts, dancer: new Dancer(root), tuck }
  }

  act(move: Move): void {
    if (!this.body) return
    this.body.acts[move].time = 0
    this.once = { move, left: this.body.acts[move].getClip().duration * 0.85 }
  }

  update(dt: number, at: { x: number; y: number; z: number; face: number }, move: Move, pace: number, glow: THREE.Color | null, snap = false): void {
    this.object.position.set(at.x, at.y, at.z)
    const turn = Math.atan2(Math.sin(at.face - this.yaw), Math.cos(at.face - this.yaw))
    this.yaw += turn * (snap ? 1 : 1 - Math.exp(-dt * 13))
    this.object.rotation.y = this.yaw
    this.pop = Math.max(0, this.pop - dt * 3)
    this.object.scale.setScalar(1 + Math.sin(this.pop * Math.PI) * 0.16)
    this.rim.value.lerp(glow ?? QUIET, 1 - Math.exp(-dt * 5))
    if (!this.body) return
    if (this.once) {
      this.once.left -= dt
      if (this.once.left <= 0 || (move !== 'idle' && !ONCE.includes(move))) this.once = null
    }
    const now = this.once?.move ?? move
    const { acts, mixer } = this.body
    const ease = snap ? 1 : 1 - Math.exp(-dt * 12)
    for (const [name, act] of Object.entries(acts)) {
      const weight = act.getEffectiveWeight() + ((name === now ? 1 : 0) - act.getEffectiveWeight()) * ease
      act.setEffectiveWeight(weight < 0.004 ? 0 : weight)
    }
    acts.walk.setEffectiveTimeScale(pace)
    acts.run.setEffectiveTimeScale(pace)
    acts.throw.setEffectiveTimeScale(1.7)
    acts.use.setEffectiveTimeScale(1.4)
    acts.pick.setEffectiveTimeScale(1.4)
    mixer.update(dt)
    this.body.tuck.pose({ lie: acts.lie.getEffectiveWeight(), floor: acts.floor.getEffectiveWeight() })
    this.groove += ((now === 'dance' ? 1 : 0) - this.groove) * ease
    const { root, dancer } = this.body
    if (this.groove < 0.01) return void root.position.set(0, 0, 0)
    dancer.pose(this.steps.style, this.steps.beat, this.groove)
    root.position.set(dancer.off.x, dancer.off.y, 0)
    root.rotation.y = dancer.off.yaw
  }

  dispose(): void {
    this.gone = true
    if (this.body) scrap(this.body)
    this.body = null
  }
}
const QUIET = new THREE.Color('#3a1c5c')

function scrap({ root, mixer }: Body): void {
  mixer.stopAllAction()
  root.traverse((one) => {
    const mesh = one as THREE.SkinnedMesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    mesh.skeleton?.dispose()
    const material = mesh.material as THREE.MeshStandardMaterial
    material.map?.dispose()
    material.dispose()
  })
}
