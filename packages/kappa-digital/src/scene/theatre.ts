import * as THREE from 'three'
import { beatAt, BOARD, clubGuests, FUSE, growth, MAILBOX, modelOf, parcels, PLANTS, readiness, ripe, ROBOT, roomOf, thingsIn, THINGS, unread, type Person, type Place, type Rocket, type Shape, type Village } from '../village'
import type { Guest } from '../net'
import { Arena } from './arena'
import { Fireworks } from './fireworks'
import { Beams, clubGeometry, clubParts } from './club-view'
import { Critter, type Move } from './critter'
import { Eye, type Aim } from './eye'
import { Flock } from './flock'
import { groundGeometry } from './ground'
import { boardGeometry, homeGeometry } from './home-view'
import { housesGeometry } from './houses'
import { Icons } from './icons'
import { Kit } from './kit'
import { Label } from './label'
import { Lens } from './lens'
import { flagGeometry, mailboxGeometry } from './mailbox'
import { moodAt, tapeAt } from './mood'
import { Motes } from './motes'
import { paint } from './paint'
import { parcelGeometry } from './parcel'
import { plantGeometry } from './plant-models'
import { robotGeometry, treatGeometry } from './robot-view'
import { roomGeometry } from './room-view'
import { Sea } from './sea'
import { shadowMaterial, SPOT } from './shadows'
import { addShape, frameGeometry } from './shape-models'
import { Sky } from './sky'
import { Sparks } from './sparks'
import { thingGeometry } from './thing-models'
import { shared } from './world-shader'

/** Everything the picture is told, once a frame. */
export interface Frame {
  village: Village
  /** Who the player is, which in somebody else's village is not who lives there. */
  wear: Village['me']
  place: Place
  dance: number
  /** Other players who are here, and what the player has just said to them. */
  guests: readonly Guest[]
  said: string | null
  me: { x: number; y: number; z: number; face: number }
  move: Move
  pace: number
  glow: string | null
  /** What the robot sold, from 0 to 1. */
  haze: { weed: number; lsd: number }
  /** The fireworks that are lit in this place. */
  rockets: readonly Rocket[]
  people: readonly Person[]
  /** Two people in a card fight: the player, where `me` says, and a neighbour or another player. */
  duel: { who: string | null; guest: string | null; ring: { x: number; y: number; z: number }; them: { x: number; y: number; z: number; face: number }; move: Move } | null
  /** What is in hand and would be put down here, and whether it fits. */
  ghost: { kind: 'thing' | 'seed'; name: string; x: number; y: number; z: number; turn: number; fits: boolean } | null
  /** The tile an action would work on. */
  mark: { x: number; y: number; z: number } | null
  /** The pieces being formed: one, or a whole sculpture. */
  held: readonly Shape[]
  aim: Aim
  bars: number
  now: number
  /** The tape held at one spot, for taking pictures. */
  tape?: number
}

const CURVE = 0.0075

/**
 * Everything that is drawn, behind one door. It owns its canvas and its loop
 * and nothing of the village: each frame it asks what to show and shows it.
 */
export class Theatre {
  readonly motes = new Motes()
  readonly sparks = new Sparks()
  readonly lens: Lens
  readonly icons: Icons
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private eye = new Eye()
  private sky = new Sky()
  private sea = new Sea()
  private material = paint()
  private ghostly = { value: 1 }
  private outside = new THREE.Group()
  private ground: THREE.Mesh | null = null
  private room: THREE.Mesh | null = null
  private roomName = ''
  private house: THREE.Mesh | null = null
  private houseName = ''
  private flock = new Flock(this.material)
  private shades = new Flock(shadowMaterial())
  private ghost: THREE.Mesh
  private built: THREE.Mesh | null = null
  private builtName = ''
  private inHand: THREE.Mesh | null = null
  private frameBox: THREE.Mesh | null = null
  private handName = ''
  private mark: THREE.Mesh
  private hero = new Critter()
  private cast = new Map<string, Critter>()
  private labels = new Map<string, Label>()
  private beams = new Beams()
  private fireworks = new Fireworks()
  private bursting = false
  private arena = new Arena()
  private dim = 0
  private struck = { colour: new THREE.Color(), much: 0 }
  private wash = new THREE.Color()
  private sunlight = new THREE.DirectionalLight('#ffffff', 2)
  private airlight = new THREE.HemisphereLight('#ffffff', '#8f7bea', 2)
  private seen = new Map<number, number>()
  private place: Place | null = null
  private wide = 1
  private high = 1
  private ratio: number
  private slow = 0
  private last = 0
  private running = 0
  private watch: ResizeObserver
  private spot = new THREE.Vector3()
  private glow = new THREE.Color()
  private spare = new THREE.Color()

  constructor(
    private host: HTMLElement,
    private ask: (dt: number) => Frame | null,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)

    const ghostPaint = paint(this.ghostly)
    this.ghost = new THREE.Mesh(thingGeometry('chair'), ghostPaint)
    this.mark = new THREE.Mesh(new Kit().box(0, 0.02, 0, 0.92, 0.02, 0.92, { colour: '#fffb96', edge: 1, glow: 1, finish: 2 }).build(), this.material)
    const houses = new THREE.Mesh(housesGeometry(), this.material)
    this.outside.add(this.sea.mesh, houses)
    this.sunlight.position.set(-5, 9, 6)
    this.scene.add(this.sky.mesh, this.outside, this.flock.group, this.shades.group, this.ghost, this.mark, this.hero.object, this.motes.points, this.beams.group, this.fireworks.points, this.arena.mesh, this.sparks.group, this.sunlight, this.airlight)
    for (const one of [houses, this.ghost, this.mark]) one.frustumCulled = false
    this.lens = new Lens(this.renderer, this.scene, this.eye.camera)
    this.icons = new Icons(this.renderer)
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.running = requestAnimationFrame(this.frame)
  }

  private size(): void {
    this.wide = Math.max(1, this.host.clientWidth)
    this.high = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(this.wide, this.high, false)
    this.lens.size(this.wide, this.high, this.ratio)
    this.eye.size(this.wide, this.high)
  }

  private frame = (now: number): void => {
    this.running = requestAnimationFrame(this.frame)
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016)
    this.last = now
    const frame = this.ask(dt)
    if (frame) this.draw(frame, dt)
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.ratio > 0.8) {
      this.slow = 0
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.size()
    }
  }

  /** Does something once: the player, or whoever goes by this name. */
  act(move: Move, who = 'me'): void {
    ;(who === 'me' ? this.hero : this.cast.get(who))?.act(move)
  }
  /** A blow: a colour that comes over the picture and slowly leaves, and a jolt. */
  strike(colour: string, much: number, jolt: number): void {
    this.struck.colour.set(colour)
    this.struck.much = Math.max(this.struck.much, much)
    if (this.lens.gentle === 1) this.eye.jolt(jolt)
  }
  /** Something has just been put into the village: it arrives with a bounce. */
  private grow(id: number, now: number): number {
    let since = this.seen.get(id)
    if (since === undefined) this.seen.set(id, (since = this.place === null ? 0 : now))
    const age = (now - since) / 380
    return age >= 1 ? 1 : 1 + Math.sin(age * Math.PI) * 0.22 - (1 - age) ** 3
  }

  private draw(frame: Frame, dt: number): void {
    const { village, place, me, now } = frame
    const out = place === 'out'
    const arrived = this.place !== place
    const air = moodAt(frame.tape ?? tapeAt(now))
    shared.uTime.value += dt
    shared.uClear.value = frame.duel ? frame.duel.ring.y + 0.3 : 999
    shared.uHere.value.set(frame.aim.x, 0, frame.aim.z)
    // On a trip the ground breathes: the bend comes and goes, and never far enough to lose a foothold.
    shared.uCurve.value = out ? CURVE * (1 + frame.haze.lsd * 0.55 * Math.sin(shared.uTime.value * 0.9)) : 0
    shared.uHaze.value.copy(air.low).lerp(air.middle, 0.45)
    shared.uShade.value.copy(air.shade)
    shared.uSun.value.copy(air.sun)
    shared.uNight.value = out ? air.night : 0.1
    if (place === 'club') shared.uNight.value = village.club.on ? 0.45 : 0.95
    shared.uFar.value.set(out ? 12 : 90, out ? 34 : 99)
    this.sunlight.intensity = 1.9 - (out ? air.night : 0) * 1.1
    this.airlight.color.copy(air.middle).lerp(WHITE, 0.55)
    this.airlight.groundColor.copy(air.shade)
    this.airlight.intensity = 1.35 - (out ? air.night : 0) * 0.6

    if (place === 'club') {
      this.sunlight.intensity = village.club.on ? 0.55 : 0.12
      this.airlight.intensity = village.club.on ? 0.75 : 0.3
    }
    this.beams.update(place === 'club' && village.club.on, village.club.track, beatAt(now))
    this.outside.visible = out
    this.sea.colour.value.copy(air.sea)
    this.sea.follow(frame.aim.x, frame.aim.z)
    if (!this.ground) {
      this.ground = new THREE.Mesh(groundGeometry(village.seed), this.material)
      this.ground.frustumCulled = false
      this.ground.name = String(village.seed)
      this.outside.add(this.ground)
    } else if (this.ground.name !== String(village.seed)) {
      this.ground.geometry.dispose()
      this.ground.geometry = groundGeometry(village.seed)
      this.ground.name = String(village.seed)
      this.seen.clear()
    }
    this.raise(village)
    this.furnish(frame)
    this.sculpt(frame)
    this.people(frame, dt, arrived)
    this.place = place

    this.eye.update(frame.aim, dt, arrived)
    this.spot.set(me.x, me.y + 0.7, me.z).project(this.eye.camera)
    const deep = this.eye.camera.position.distanceTo(new THREE.Vector3(me.x, me.y + 0.7, me.z))
    shared.uMe.value.set(this.spot.x, this.spot.y, deep, this.wide / this.high)
    this.sky.update(air, out ? this.eye.horizon(shared.uCurve.value, frame.aim.z) : -0.6, this.wide / this.high, me.x, frame.bars)
    this.bursting = this.fireworks.update(frame.rockets, now, dt, this.high * this.ratio)
    this.sparks.update(dt)
    this.arena.update(dt, shared.uTime.value, frame.duel?.ring ?? null)
    this.dim += ((frame.duel ? 1 : 0) - this.dim) * (1 - Math.exp(-dt * 4))
    // Eased in and out, so that a flurry is one long glow and never a flicker.
    this.struck.much = Math.max(0, this.struck.much - dt * 1.3)
    this.wash.lerp(this.spare.copy(this.struck.colour).multiplyScalar(this.struck.much), 1 - Math.exp(-dt * 9))
    this.motes.update(dt, this.high * this.ratio)
    this.lens.render(dt, shared.uTime.value, frame.haze, this.dim, this.spare.setRGB(Math.max(this.wash.r, this.fireworks.wash.r), Math.max(this.wash.g, this.fireworks.wash.g), Math.max(this.wash.b, this.fireworks.wash.b)), this.wide / this.high)
  }

  /** The player's own house, built anew whenever another brick has been paid for. */
  private raise({ home }: Village): void {
    const name = Object.values(home).join()
    if (name === this.houseName) return
    this.houseName = name
    if (!this.house) {
      this.house = new THREE.Mesh(new THREE.BufferGeometry(), this.material)
      this.house.frustumCulled = false
      this.outside.add(this.house)
    }
    this.house.geometry.dispose()
    this.house.geometry = homeGeometry(home)
  }

  private furnish({ village, place, people, guests, rockets, me, ghost, mark, now }: Frame): void {
    const { flock, shades } = this
    flock.open()
    shades.open()
    const shade = (x: number, y: number, z: number, size: number) => shades.add(SPOT, x, y + 0.015, z, 0, size, 1)
    if (place === 'out') {
      for (const one of village.plants) {
        const kind = PLANTS[one.kind]
        const grown = growth(one, now)
        const pop = this.grow(one.id, now)
        // A number of its own, so that no two trees stand the same.
        const turn = kind.tree ? 0 : (one.id * 2.4) % 6.28
        if (grown < 0.25) flock.add(plantGeometry(one.kind, 'sprout'), one.x, 0, one.z, turn, pop * (kind.tree ? 1.4 : 1))
        else {
          const size = (0.35 + 0.65 * ((grown - 0.25) / 0.75)) * pop
          flock.add(plantGeometry(one.kind, 'body'), one.x, 0, one.z, turn, size)
          const crop = readiness(one, now)
          if (crop > 0.05 && (!kind.tree || grown >= 1)) {
            if (kind.tree) flock.add(plantGeometry(one.kind, 'crop'), one.x, 0, one.z, turn, 1, 1)
            else flock.add(plantGeometry(one.kind, 'crop'), one.x, (1 - crop) * 0.5 * size, one.z, turn, size * crop)
          }
          if (kind.tree && crop <= 0.99 && crop > 0.05 && !ripe(one, now)) flock.add(plantGeometry(one.kind, 'sprout'), one.x + 0.35, 0, one.z + 0.3, 0, 0.5)
        }
        shade(one.x, 0, one.z, kind.tree ? 0.4 + grown * 0.75 : 0.26)
      }
      flock.add(mailboxGeometry(), MAILBOX.x, 0, MAILBOX.z)
      // The flag is up while something has not been read.
      flock.add(flagGeometry(), MAILBOX.x + 0.27, 0.95, MAILBOX.z, 0, 1, unread(village) > 0 ? 1 : 0.15)
      shade(MAILBOX.x, 0, MAILBOX.z, 0.4)
      parcels(village).slice(0, 3).forEach((one, index) => {
        flock.add(parcelGeometry(one.wrap), MAILBOX.x + [0.05, 0.75, 0.4][index], index === 2 ? 0.55 : 0, MAILBOX.z + 0.5, index * 0.5, 0.75)
      })
      flock.add(robotGeometry(), ROBOT.x, 0.02 + Math.abs(Math.sin(now / 420)) * 0.03, ROBOT.z, Math.sin(now / 1900) * 0.35)
      shade(ROBOT.x, 0, ROBOT.z, 0.45)
      flock.add(boardGeometry(), BOARD.x, 0, BOARD.z)
      shade(BOARD.x, 0, BOARD.z, 0.6)
    } else {
      const name = `${place}:${place === 'home' ? `${village.room}.${village.home.stage}` : place === 'club' ? village.club.on : 0}`
      if (this.roomName !== name) {
        this.roomName = name
        if (this.room) {
          this.scene.remove(this.room)
          this.room.geometry.dispose()
        }
        this.room = new THREE.Mesh(place === 'club' ? clubGeometry(village.club.on) : roomGeometry(place, village.room, roomOf(village, place)), this.material)
        this.room.frustumCulled = false
        this.scene.add(this.room)
      }
    }
    if (this.room) this.room.visible = place !== 'out'
    for (const { x, y, z, at } of rockets) {
      const rise = Math.max(0, now - at - FUSE * 1000)
      if (rise < 90) flock.add(treatGeometry('firework'), x, y, z, 0.6, 0.62)
    }
    if (place === 'club') clubParts((...part) => flock.add(...part), village.club, beatAt(now))
    for (const one of thingsIn(village, place)) {
      const kind = THINGS[one.kind]
      flock.add(thingGeometry(one.kind), one.x, one.y, one.z, (one.turn * Math.PI) / 2, this.grow(one.id, now))
      if (kind.h > 0) shade(one.x, one.y, one.z, Math.max(kind.w, kind.d) * 0.62)
    }
    for (const one of guests) if (one.place === place) shade(one.at.x, one.at.y, one.at.z, 0.42)
    if (place === 'club') for (const one of clubGuests(village)) shade(one.x, one.y, one.z, 0.42)
    if (place === 'out') for (const one of people) if (!one.rest) shade(one.x, Math.max(0, one.y), one.z, 0.42)
    shade(me.x, me.y, me.z, 0.42)
    flock.close()
    shades.close()

    this.ghost.visible = ghost !== null
    if (ghost) {
      this.ghost.geometry = ghost.kind === 'thing' ? thingGeometry(ghost.name) : plantGeometry(ghost.name, 'sprout')
      this.ghost.position.set(ghost.x, ghost.y, ghost.z)
      this.ghost.rotation.y = (ghost.turn * Math.PI) / 2
      this.ghostly.value = ghost.fits ? 1 : 2
    }
    this.mark.visible = mark !== null && ghost?.kind !== 'thing'
    if (mark) this.mark.position.set(mark.x, mark.y, mark.z)
  }

  /** All finished pieces are one mesh; the one being formed is another, so that forming it stays quick. */
  private sculpt({ village, place, held }: Frame): void {
    const rest = village.shapes.filter((one) => one.place === place && !held.includes(one))
    const print = (one: Shape) => `${one.id},${one.x},${one.y},${one.z},${one.w},${one.h},${one.d},${one.turn},${one.lay},${one.colour},${one.tint},${one.finish}`
    const name = `${place}|${rest.map(print).join('|')}`
    if (name !== this.builtName) {
      this.builtName = name
      const kit = new Kit()
      for (const one of rest) addShape(kit, one)
      this.built = this.swap(this.built, rest.length > 0 ? kit.build() : null)
    }
    const hand = held.map(print).join('|')
    if (hand === this.handName) return
    this.handName = hand
    const kit = new Kit()
    for (const one of held) addShape(kit, one)
    this.inHand = this.swap(this.inHand, held.length > 0 ? kit.build() : null)
    this.frameBox = this.swap(this.frameBox, held.length > 0 ? frameGeometry(held) : null)
  }
  private swap(mesh: THREE.Mesh | null, geometry: THREE.BufferGeometry | null): THREE.Mesh | null {
    if (mesh) {
      mesh.geometry.dispose()
      if (geometry) mesh.geometry = geometry
      else this.scene.remove(mesh)
      return geometry ? mesh : null
    }
    if (!geometry) return null
    const made = new THREE.Mesh(geometry, this.material)
    made.frustumCulled = false
    this.scene.add(made)
    return made
  }

  private people(frame: Frame, dt: number, arrived: boolean): void {
    const { village, place, me, people } = frame
    const beat = beatAt(frame.now)
    this.hero.wear(modelOf(frame.wear.kind, frame.wear.colour))
    this.hero.steps = { style: frame.dance, beat }
    this.hero.update(dt, me, frame.move, frame.pace, frame.glow ? this.glow.set(frame.glow) : null, arrived)
    const here = new Set<string>()
    for (const one of people) {
      const down = place === 'club' ? clubGuests(village).find(({ who }) => who === one.who) : undefined
      const inside = place === `at:${one.who}` || down !== undefined
      if (place !== 'out' && !inside) continue
      here.add(one.who)
      let critter = this.cast.get(one.who)
      if (!critter) {
        this.cast.set(one.who, (critter = new Critter()))
        this.scene.add(critter.object)
      }
      critter.object.visible = true
      critter.wear(modelOf(one.who))
      const fights = frame.duel?.who === one.who ? frame.duel : null
      const at = fights ? fights.them : down ? { x: down.x, y: down.y, z: down.z, face: down.dances ? Math.sin(beat * 0.11 + down.x) * 0.7 : 0 } : inside ? { x: 1.6, y: 0, z: 1.4, face: Math.atan2(me.x - 1.6, me.z - 1.4) } : one.rest?.on && one.rest.pose === 'sit' ? perch(one) : one
      // Whoever sees somebody dance joins in, each in their own way.
      critter.steps = { style: people.indexOf(one) % 3, beat }
      const near = Math.hypot(me.x - at.x, me.z - at.z) < 1.9
      critter.update(dt, at, fights ? fights.move : one.rest && !inside ? (one.rest.pose === 'lie' ? 'lie' : one.rest.on ? 'chair' : 'floor') : one.moving && !inside ? 'walk' : down?.dances || (!inside && frame.move === 'dance' && Math.hypot(me.x - at.x, me.z - at.z) < 5) ? 'dance' : this.bursting ? 'cheer' : near && !inside ? 'wave' : 'idle', 1.1, null, arrived)
    }
    for (const one of frame.guests) {
      const fights = frame.duel?.guest === one.from ? frame.duel : null
      if (one.place !== place && !fights) continue
      const name = `guest:${one.from}`
      here.add(name)
      let critter = this.cast.get(name)
      if (!critter) {
        this.cast.set(name, (critter = new Critter()))
        this.scene.add(critter.object)
      }
      critter.object.visible = true
      critter.wear(modelOf(one.kind, one.colour))
      critter.steps = { style: one.dance, beat }
      critter.update(dt, fights ? fights.them : one.at, fights ? fights.move : one.pose, 1, null, arrived)
      this.label(name, one.name, one.says?.text ?? null, fights ? fights.them : one.at)
    }
    if (frame.said) this.label('me', '', frame.said, me)
    for (const [name, label] of this.labels) {
      if (here.has(name) || (name === 'me' && frame.said)) continue
      this.scene.remove(label.sprite)
      label.dispose()
      this.labels.delete(name)
    }
    for (const [who, critter] of this.cast) {
      if (here.has(who)) continue
      critter.object.visible = false
      if (!people.some((one) => one.who === who) && !frame.guests.some((one) => `guest:${one.from}` === who)) {
        this.scene.remove(critter.object)
        critter.dispose()
        this.cast.delete(who)
      }
    }
  }

  private label(id: string, name: string, said: string | null, at: { x: number; y: number; z: number }): void {
    let label = this.labels.get(id)
    if (!label) {
      this.labels.set(id, (label = new Label()))
      this.scene.add(label.sprite)
    }
    label.write(name, said)
    // Sprites do not go through the bend, so this one is let down by as much as the ground is.
    const far = Math.hypot(at.x - shared.uHere.value.x, at.z - shared.uHere.value.z)
    label.sprite.position.set(at.x, at.y + 1.75 - shared.uCurve.value * far * far, at.z)
  }

  dispose(): void {
    this.beams.dispose()
    this.fireworks.dispose()
    for (const label of this.labels.values()) label.dispose()
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.hero.dispose()
    for (const critter of this.cast.values()) critter.dispose()
    this.flock.dispose()
    this.shades.dispose()
    this.lens.dispose()
    this.icons.dispose()
    for (const mesh of [this.ground, this.house, this.room, this.built, this.inHand, this.frameBox]) mesh?.geometry.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
const WHITE = new THREE.Color('#ffffff')
/** The sitting clip already has its hips at the height of a chair, so a body on a seat starts this much lower. */
const SEAT = 0.22
/** Far enough forward for short legs to hang over the edge, and for a tail to fit in front of the back rest. */
const EDGE = 0.37
/** Sat on something, somebody is lower than where they would stand on it, and far enough forward for their feet to hang down. */
export const perch = <Rest extends { x: number; y: number; z: number; face: number }>(rest: Rest): Rest => ({ ...rest, x: rest.x + Math.sin(rest.face) * EDGE, y: rest.y - SEAT, z: rest.z + Math.cos(rest.face) * EDGE })
