import { hpOf, STRENGTH, TOWER } from './buildings'
import { remove, works } from './city'
import { AGAINST_WALLS, TROOPS } from './forces'
import { centre, standing } from './grid'
import { cell, SIDE } from './land'
import { costOf, fieldTo, NEVER, STEPS } from './paths'
import { length } from './random'
import { cityOf, DT, HZ, type Building, type Cue, type Game, type Planet, type Troop } from './state'

/**
 * A fight on the ground, or a quiet afternoon on the walls.
 *
 * Everybody does the same few things in the same order: shoot whoever is near
 * enough, go for whoever is close, otherwise walk where they were told. Troops
 * with no orders on somebody else's planet head for the citadel, because that
 * is what they came for. Returns the empire that has just broken in, if any.
 */

/** How often somebody looks round for a better target, in steps. */
const LOOK = 5
const CHASE = 4
const WATCH = 8

/** How far somebody will look for a fight, from what they were told and how. */
function eyes(planet: Planet, troop: Troop): number {
  const { range } = TROOPS[troop.kind]
  if (troop.stance === 'hold') return range
  if (troop.order) return Math.max(range, CHASE)
  if (troop.stance === 'guard') return Math.max(range, WATCH)
  return troop.owner === planet.owner ? SIDE * 2 : Math.max(range, CHASE + 2)
}

/** Too far from the post to go on chasing. */
const strayed = (troop: Troop, x: number, y: number): boolean => troop.stance === 'guard' && !troop.order && length(x - troop.post[0], y - troop.post[1]) > WATCH + 1

/** Back to where they are supposed to be standing. */
function homeward(troop: Troop): void {
  if (troop.stance === 'guard' && !troop.order && length(troop.x - troop.post[0], troop.y - troop.post[1]) > 1.6) troop.order = { x: troop.post[0], y: troop.post[1] }
}

export function ground(game: Game, planet: Planet, cues: Cue[]): number | null {
  const { troops } = planet
  const fighting = troops.some((one) => one.owner !== planet.owner)
  if (!fighting) {
    // Nobody to fight: walk, mend, and otherwise cost nothing.
    for (const troop of troops) {
      if ((game.tick + troop.id) % HZ === 0) homeward(troop)
      if (troop.order) step(planet, troop, null)
    }
    if ((game.tick + planet.id) % HZ === 0) mend(planet, game.tick)
    crowd(planet)
    return null
  }

  planet.fought = game.tick
  const by = new Map(troops.map((one) => [one.id, one]))
  let broken: number | null = null
  for (const troop of troops) {
    if (troop.hp <= 0) continue
    troop.cool = Math.max(0, troop.cool - DT)
    let foe = by.get(troop.foe)
    if (!foe || foe.hp <= 0 || (game.tick + troop.id) % LOOK === 0) {
      foe = nearest(troops, troop, eyes(planet, troop))
      troop.foe = foe?.id ?? 0
    }
    const force = TROOPS[troop.kind]
    // A walker did not come all this way to shoot at people.
    const wall = troop.kind === 'walker' && troop.owner !== planet.owner ? wallNear(planet, troop, force.range) : null
    if (foe && !wall && length(foe.x - troop.x, foe.y - troop.y) <= force.range) {
      hit(planet, troop, foe, cues)
      continue
    }
    const target = wall ?? targetOf(planet, troop)
    if (target && reach(troop, target) <= force.range) {
      if (batter(planet, troop, target, cues)) {
        if (target.kind === 'keep') broken ??= troop.owner
        else cues.push({ type: 'boom', planet: planet.id, space: false, x: centre(target)[0], y: centre(target)[1], big: 1.6 })
      }
      continue
    }
    if (foe && strayed(troop, foe.x, foe.y)) foe = undefined
    if (troop.stance === 'hold' && !troop.order) continue
    if (!foe) homeward(troop)
    step(planet, troop, foe ?? null)
  }
  towers(planet, cues)
  for (const one of troops) if (one.hp <= 0) cues.push({ type: 'boom', planet: planet.id, space: false, x: one.x, y: one.y, big: one.kind === 'walker' ? 1.2 : 0.4 })
  planet.troops = troops.filter((one) => one.hp > 0)
  if (broken === null) {
    const rubble = planet.buildings.filter((one) => one.hp <= 0)
    for (const one of rubble) remove(planet, one)
  }
  crowd(planet)
  return broken
}

function nearest(troops: readonly Troop[], me: Troop, within: number): Troop | undefined {
  let best: Troop | undefined
  let far = within * within
  for (const one of troops) {
    if (one.owner === me.owner || one.hp <= 0) continue
    const dx = one.x - me.x
    const dy = one.y - me.y
    const d = dx * dx + dy * dy
    if (d <= far) [best, far] = [one, d]
  }
  return best
}

/** From a troop to the nearest edge of a building, not its middle: a citadel is three cells wide. */
function reach(troop: Troop, building: Building): number {
  const [x, y] = centre(building)
  const half = x - building.x
  return length(Math.max(0, Math.abs(troop.x - x) - half), Math.max(0, Math.abs(troop.y - y) - half))
}

function wallNear(planet: Planet, troop: Troop, range: number): Building | null {
  let best: Building | null = null
  let far = range
  for (const one of planet.buildings) {
    if (one.kind === 'street' || one.hp <= 0) continue
    // Towers first: they are the ones shooting back.
    const d = reach(troop, one) - (one.kind === 'tower' ? 1.5 : 0)
    if (d <= far) [best, far] = [one, d]
  }
  return best
}

/** The building somebody is here to break: the one they were pointed at, or whatever is in their way. */
function targetOf(planet: Planet, troop: Troop): Building | null {
  if (troop.owner === planet.owner) return null
  if (troop.order?.at) {
    const told = planet.buildings.find((one) => one.id === troop.order?.at)
    if (!told) troop.order = null
    else if (reach(troop, told) <= TROOPS[troop.kind].range) return told
  }
  if (!troop.order) {
    const city = cityOf(planet)
    if (city && city.hp > 0 && reach(troop, city) <= TROOPS[troop.kind].range) return city
  }
  const next = ahead(planet, troop)
  if (!next) return null
  const block = standing(planet, next[0], next[1])
  return block && block.kind !== 'street' && block.hp > 0 ? block : null
}

const goalOf = (planet: Planet, troop: Troop): number | null => {
  if (troop.order) return cell(clamp(Math.floor(troop.order.x)), clamp(Math.floor(troop.order.y)))
  if (troop.owner === planet.owner || troop.stance !== 'attack') return null
  const city = cityOf(planet)
  return city ? cell(city.x + 1, city.y + 1) : null
}
const clamp = (value: number): number => Math.max(0, Math.min(SIDE - 1, value))

/** The next cell on the way, or null when this is the place. */
function ahead(planet: Planet, troop: Troop, foe: Troop | null = null): [number, number] | null {
  const friend = troop.owner === planet.owner
  const goal = foe ? cell(clamp(Math.floor(foe.x)), clamp(Math.floor(foe.y))) : goalOf(planet, troop)
  if (goal === null) return null
  const x = clamp(Math.floor(troop.x))
  const y = clamp(Math.floor(troop.y))
  const field = fieldTo(planet, friend, goal)
  let best: [number, number] | null = null
  let least = field[cell(x, y)]
  for (const [dx, dy] of STEPS) {
    const nx = x + dx
    const ny = y + dy
    if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue
    if (dx !== 0 && dy !== 0 && (!clear(planet, friend, nx, y) || !clear(planet, friend, x, ny))) continue
    const value = field[cell(nx, ny)]
    if (value < least) [best, least] = [[nx, ny], value]
  }
  return best
}

/** Can this be walked onto without breaking anything? */
const clear = (planet: Planet, friend: boolean, x: number, y: number): boolean => {
  const cost = costOf(planet, friend, cell(x, y))
  return cost < (friend ? NEVER : 9)
}

function step(planet: Planet, troop: Troop, foe: Troop | null): void {
  const friend = troop.owner === planet.owner
  const next = ahead(planet, troop, foe)
  const speed = (troop.order?.pace ?? TROOPS[troop.kind].speed) * DT
  if (!next) {
    if (foe || !troop.order) return
    // In the right cell: the last few inches, and then it is done.
    const dx = troop.order.x - troop.x
    const dy = troop.order.y - troop.y
    const far = length(dx, dy)
    if (far < 0.3 || costOf(planet, friend, cell(clamp(Math.floor(troop.order.x)), clamp(Math.floor(troop.order.y)))) >= 9) {
      troop.order = null
      return
    }
    walk(planet, troop, (dx / far) * Math.min(speed, far), (dy / far) * Math.min(speed, far))
    return
  }
  // Somebody who has been built over may always walk out.
  const stuck = !clear(planet, friend, clamp(Math.floor(troop.x)), clamp(Math.floor(troop.y)))
  if (!stuck && !clear(planet, friend, next[0], next[1])) {
    if (friend) troop.order = null
    return
  }
  const dx = next[0] + 0.5 - troop.x
  const dy = next[1] + 0.5 - troop.y
  const far = Math.max(0.001, length(dx, dy))
  const quick = standing(planet, clamp(Math.floor(troop.x)), clamp(Math.floor(troop.y)))?.kind === 'street' ? 1.35 : 1
  troop.x += (dx / far) * Math.min(speed * quick, far)
  troop.y += (dy / far) * Math.min(speed * quick, far)
}

function walk(planet: Planet, troop: Troop, dx: number, dy: number): void {
  const friend = troop.owner === planet.owner
  const x = clamp(Math.floor(troop.x + dx))
  const y = clamp(Math.floor(troop.y + dy))
  if (!clear(planet, friend, x, y)) return
  troop.x += dx
  troop.y += dy
}

/** People do not stand inside each other. */
function crowd(planet: Planet): void {
  const { troops } = planet
  if (troops.length < 2) return
  const cells = new Map<number, Troop[]>()
  for (const one of troops) {
    const at = cell(clamp(Math.floor(one.x)), clamp(Math.floor(one.y)))
    const there = cells.get(at)
    if (there) there.push(one)
    else cells.set(at, [one])
  }
  for (const one of troops) {
    const cx = clamp(Math.floor(one.x))
    const cy = clamp(Math.floor(one.y))
    for (let y = cy - 1; y <= cy + 1; y += 1) {
      for (let x = cx - 1; x <= cx + 1; x += 1) {
        if (x < 0 || y < 0 || x >= SIDE || y >= SIDE) continue
        for (const other of cells.get(cell(x, y)) ?? []) {
          if (other.id <= one.id) continue
          const dx = other.x - one.x
          const dy = other.y - one.y
          const far = length(dx, dy)
          const room = one.kind === 'walker' || other.kind === 'walker' ? 0.9 : 0.5
          if (far >= room) continue
          const push = (room - far) * 0.25
          // Two on the very same spot part along a line of their own, or they never would.
          const ux = far > 0.001 ? dx / far : one.id % 2 === 0 ? 1 : 0
          const uy = far > 0.001 ? dy / far : one.id % 2 === 0 ? 0 : 1
          walk(planet, one, -ux * push, -uy * push)
          walk(planet, other, ux * push, uy * push)
        }
      }
    }
  }
}

function hit(planet: Planet, troop: Troop, foe: Troop, cues: Cue[]): void {
  if (troop.cool > 0) return
  const force = TROOPS[troop.kind]
  troop.cool = force.every
  foe.hp -= force.damage
  cues.push({ type: 'shot', planet: planet.id, space: false, by: 'troop', kind: troop.kind, owner: troop.owner, x: troop.x, y: troop.y, tx: foe.x, ty: foe.y })
}

/** True when that was the last of it. */
function batter(planet: Planet, troop: Troop, building: Building, cues: Cue[]): boolean {
  if (troop.cool > 0) return false
  const force = TROOPS[troop.kind]
  troop.cool = force.every
  const before = building.hp
  building.hp -= force.damage * AGAINST_WALLS[troop.kind]
  const [x, y] = centre(building)
  cues.push({ type: 'shot', planet: planet.id, space: false, by: 'troop', kind: troop.kind, owner: troop.owner, x: troop.x, y: troop.y, tx: x, ty: y })
  return before > 0 && building.hp <= 0
}

function towers(planet: Planet, cues: Cue[]): void {
  for (const tower of planet.buildings) {
    if (tower.kind !== 'tower' || !works(tower) || tower.hp <= 0) continue
    tower.cool = Math.max(0, tower.cool - DT)
    if (tower.cool > 0) continue
    const [x, y] = centre(tower)
    let best: Troop | null = null
    let far = TOWER.range + (tower.level - 1) * 0.8
    for (const one of planet.troops) {
      if (one.owner === planet.owner || one.hp <= 0) continue
      const d = length(one.x - x, one.y - y)
      if (d < far) [best, far] = [one, d]
    }
    if (!best) continue
    tower.cool = TOWER.every
    best.hp -= TOWER.damage * STRENGTH[tower.level]
    cues.push({ type: 'shot', planet: planet.id, space: false, by: 'tower', kind: 'tower', owner: planet.owner, x, y, tx: best.x, ty: best.y })
  }
}

/** In peace everything heals: walls by themselves, and people because there is a club. */
function mend(planet: Planet, tick: number): void {
  if (planet.fought > 0 && tick - planet.fought < 6 * HZ) return
  for (const one of planet.buildings) {
    const full = hpOf(one.kind, one.level)
    if (one.hp < full) one.hp = Math.min(full, one.hp + full * 0.015)
  }
  for (const one of planet.troops) {
    const full = TROOPS[one.kind].hp
    if (one.hp < full) one.hp = Math.min(full, one.hp + full * 0.03)
  }
}
