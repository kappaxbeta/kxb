import * as THREE from 'three'
import { called } from '../german'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { HIGH, tileOf, WIDE, type Night } from '../night'
import { mine, nightOf, poseOf, type Session } from '../net'
import { ahead, PICK, reachOf, shows } from '../rules'
import { Building, isFloor } from './building'
import { Cone } from './cone'
import { Figure, scrap } from './figures'
import { INK, JOB_COLOURS } from './palette'
import { biscuitModel, doorModels, Dots, lootModel, MarkModel, type DoorModel } from './props'
import { Tags } from './tags'

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas and its loop and nothing of the heist: each frame it asks
 * for the session, and draws what the thief at this screen would see. No React
 * in here, because guards walk sixty times a second and are not components.
 */
type Seen = { x: number; y: number; fx: number; fy: number }

export class Stage {
  /** Called before each frame with real seconds, however many. */
  onFrame: ((elapsed: number) => void) | null = null
  session: Session | null = null
  /** What guards are saying, by guard, until when. */
  readonly says = new Map<number, { text: string; until: number }>()

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(40, 1, 0.5, 120)
  private composer: EffectComposer
  private lamp = new THREE.PointLight('#cdb8ff', 16, 12, 1.6)
  private tags: Tags
  private dots = new Dots()
  private biscuit = biscuitModel()
  private marks = [new MarkModel(), new MarkModel(), new MarkModel()]
  private building: Building | null = null
  private doors: DoorModel[] = []
  private loot: THREE.Group[] = []
  private guards: { figure: Figure; cone: Cone; at: Seen }[] = []
  private thieves = new Map<string, Figure>()
  private night: Night | null = null
  private eye = new THREE.Vector3((WIDE - 1) / 2, 0, HIGH / 2)
  private time = 0
  private last = 0
  private running = 0
  private slow = 0
  private ratio: number
  private wide = 1
  private tall = 1
  private watch: ResizeObserver

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.tags = new Tags(host)
    this.scene.background = new THREE.Color(INK)
    this.scene.add(new THREE.HemisphereLight('#8f7bff', '#1a0d3a', 1.5), this.lamp, this.dots.mesh, this.biscuit)
    const moon = new THREE.DirectionalLight('#9fc4ff', 0.9)
    moon.position.set(-6, 14, 8)
    this.scene.add(moon)
    for (const mark of this.marks) this.scene.add(mark.group)
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.45, 0.78))
    this.composer.addPass(new OutputPass())
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.running = requestAnimationFrame(this.frame)
  }

  private size(): void {
    this.wide = Math.max(1, this.host.clientWidth)
    this.tall = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(this.wide, this.tall, false)
    this.composer.setPixelRatio(this.ratio)
    this.composer.setSize(this.wide, this.tall)
    this.camera.aspect = this.wide / this.tall
    this.camera.updateProjectionMatrix()
  }

  private frame = (now: number): void => {
    this.running = requestAnimationFrame(this.frame)
    const elapsed = Math.max(0, (now - (this.last || now)) / 1000)
    this.last = now
    this.onFrame?.(elapsed)
    const dt = Math.min(0.1, elapsed)
    this.draw(dt)
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.ratio > 0.8) {
      this.slow = 0
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.size()
    }
  }

  /** Where on the floor a spot on the screen is, or null if it is not floor. */
  pick(clientX: number, clientY: number): { x: number; y: number } | null {
    const box = this.host.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), this.camera)
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
    return hit && this.night && isFloor(this.night, hit.x, hit.z) ? { x: hit.x, y: hit.z } : null
  }

  private draw(dt: number): void {
    this.time += dt
    const { session } = this
    if (session) this.show(session, dt)
    this.composer.render(dt)
  }

  private build(night: Night): void {
    this.clearNight()
    this.night = night
    this.building = new Building(night)
    this.doors = doorModels(night)
    this.loot = night.loot.map((piece) => lootModel(piece.kind))
    this.guards = night.rounds.map(({ path }) => ({ figure: new Figure('guard'), cone: new Cone(), at: { x: path[0].x, y: path[0].y, fx: 0, fy: 1 } }))
    this.scene.add(this.building.group, ...this.doors.map((door) => door.group), ...this.loot, ...this.guards.flatMap(({ figure, cone }) => [figure.group, cone.mesh]))
    this.says.clear()
  }

  private clearNight(): void {
    const gone = [this.building?.group, ...this.doors.map((door) => door.group), ...this.loot, ...this.guards.flatMap(({ figure, cone }) => [figure.group, cone.mesh])]
    for (const one of gone) if (one) this.scene.remove(one)
    this.building?.dispose()
    for (const door of this.doors) door.dispose()
    for (const piece of this.loot) scrap(piece)
    for (const { figure, cone } of this.guards) {
      figure.dispose()
      cone.dispose()
    }
  }

  private show(session: Session, dt: number): void {
    const night = nightOf(session)
    if (night !== this.night) this.build(night)
    const { heist } = session
    const me = mine(session)
    const playing = heist.phase === 'night' && me !== null
    this.tags.begin()
    this.follow(session, playing, dt)
    this.building?.light(playing ? this.eye.x : -99, playing ? this.eye.z : -99, heist.alarm >= 0 && heist.phase === 'night' ? 1 : 0, dt)

    this.dots.begin()
    this.biscuit.visible = false
    heist.guards.forEach((guard, index) => {
      const drawn = this.guards[index]
      // The state is corrected a few times a second; the feet are not.
      const ease = Math.hypot(guard.x - drawn.at.x, guard.y - drawn.at.y) > 3 ? 1 : Math.min(1, dt * 11)
      drawn.at.x += (guard.x - drawn.at.x) * ease
      drawn.at.y += (guard.y - drawn.at.y) * ease
      const seen = !playing || shows(heist, night, me, guard)
      drawn.figure.group.visible = seen
      const looking = seen && guard.mind === 'round'
      drawn.cone.mesh.visible = looking
      if (!seen) return
      drawn.figure.stand(drawn.at.x, drawn.at.y, guard.fx, guard.fy, guard.wait <= 0 && heist.phase !== 'done', dt)
      const worry = Math.max(0, ...heist.thieves.filter((one) => one.held < 0 && Math.hypot(one.x - guard.x, one.y - guard.y) < reachOf(heist.alert)).map((one) => one.meter))
      if (looking) drawn.cone.shine(heist, night, drawn.at.x, drawn.at.y, guard.fx, guard.fy, reachOf(heist.alert), guard.wait > 0 ? worry : 0, dt)
      if (playing) ahead(night, me, guard, index).forEach((tile, step) => this.dots.add(tile.x, tile.y, 1.1 - step * 0.09 + Math.sin(this.time * 6 - step) * 0.16))
      const say = this.says.get(index)
      if (say && say.until > this.time) this.tag(`say${index}`, 'say', say.text, drawn.at.x, 1.6, drawn.at.y)
      if (guard.mind !== 'escort') return
      this.biscuit.visible = true
      this.biscuit.position.set(drawn.at.x - guard.fx * 0.4, 1 + Math.sin(this.time * 5) * 0.05, drawn.at.y - guard.fy * 0.4)
      this.biscuit.rotation.y = this.time * 2
    })
    this.dots.end()

    this.people(session, dt)
    this.things(session, night, dt)
    this.marks.forEach((mark, index) => {
      const said = session.marks[session.marks.length - 1 - index]
      mark.group.visible = said !== undefined
      if (said) mark.show(said.x, said.y, session.link.clock - said.at)
    })
    this.tags.end()
  }

  private tag(id: string, kind: 'name' | 'meter' | 'say', text: string, x: number, high: number, y: number, amount = 0): void {
    this.tags.show(id, kind, text, x, high, y, this.camera, this.wide, this.tall, amount)
  }

  private people(session: Session, dt: number): void {
    const { heist } = session
    for (const [id, figure] of this.thieves) {
      if (heist.thieves.some((one) => one.id === id)) continue
      this.scene.remove(figure.group)
      figure.dispose()
      this.thieves.delete(id)
    }
    for (const thief of heist.thieves) {
      const me = thief.id === session.me.id
      let figure = this.thieves.get(thief.id)
      if (!figure) {
        figure = new Figure('thief', me)
        this.thieves.set(thief.id, figure)
        this.scene.add(figure.group)
      }
      const pose = poseOf(session, thief)
      const [first = 'hands', second = first] = thief.jobs
      figure.wear(JOB_COLOURS[first], JOB_COLOURS[second])
      figure.stand(pose.x, pose.y, pose.fx, pose.fy, pose.moving && heist.phase === 'night', dt)
      if (!me) this.tag(`name${thief.id}`, 'name', called(thief.name), pose.x, 1.35, pose.y)
      if (thief.meter > 0.02 && thief.held < 0) this.tag(`meter${thief.id}`, 'meter', '!', pose.x, me ? 1.4 : 1.85, pose.y, thief.meter)
    }
  }

  private things(session: Session, night: Night, dt: number): void {
    const { heist } = session
    heist.bags.forEach((bag, index) => {
      const model = this.loot[index]
      const holder = heist.thieves.find((one) => one.id === bag.by)
      model.visible = !bag.out
      const spot = holder ? poseOf(session, holder) : bag
      model.position.set(spot.x, holder ? 1.12 : 0.12 + Math.sin(this.time * 2 + index) * 0.06, spot.y)
      model.rotation.y = this.time * (holder ? 0.4 : 1.2)
    })
    const passing = new Set(heist.guards.map((guard) => night.plan.doorAt[tileOf(guard)]))
    heist.doors.forEach((door, index) => this.doors[index].set(door.open, door.work / PICK, passing.has(index), dt))
  }

  /** Over the shoulder during a night; over the whole building otherwise. */
  private follow(session: Session, playing: boolean, dt: number): void {
    const thief = mine(session)
    const at = playing && thief ? poseOf(session, thief) : { x: (WIDE - 1) / 2 + Math.sin(this.time * 0.12) * 5, y: HIGH / 2 }
    // Near the outside wall it stops short: there is nothing out there to look at.
    const tall = this.camera.aspect < 1
    const spot = playing ? { x: Math.min(WIDE - 5, Math.max(4, at.x)), y: Math.min(HIGH - (tall ? 8 : 4.5), Math.max(3, at.y)) } : at
    const ease = Math.min(1, dt * 7)
    this.eye.x += (spot.x - this.eye.x) * ease
    this.eye.z += (spot.y - this.eye.z) * ease
    // As much to the sides on a narrow screen as there can be without everybody becoming ants.
    const far = playing ? Math.min(23, 15.5 * Math.max(1, 1.15 / Math.max(0.5, this.camera.aspect))) : 30
    const was = this.camera.position.distanceTo(this.eye) || far
    const long = was + (far - was) * Math.min(1, dt * 2.5)
    this.camera.position.set(this.eye.x, this.eye.y + long * 0.84, this.eye.z + long * 0.542)
    this.camera.lookAt(this.eye)
    this.camera.updateMatrixWorld()
    this.lamp.position.set(this.eye.x, 3.2, this.eye.z)
    this.lamp.visible = playing
  }

  say(guard: number, text: string, seconds = 3.2): void {
    this.says.set(guard, { text, until: this.time + seconds })
  }

  dispose(): void {
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.clearNight()
    for (const figure of this.thieves.values()) figure.dispose()
    for (const mark of this.marks) mark.dispose()
    scrap(this.biscuit)
    this.dots.dispose()
    this.tags.dispose()
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
    // Not forceContextLoss: a strict-mode remount gets the same canvas slot and would find it dead.
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
