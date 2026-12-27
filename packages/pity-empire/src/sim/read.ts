import { BUILDINGS, TOP_LEVEL } from './buildings'
import { SHIPS, TROOPS } from './forces'
import { GOODS } from './goods'
import { SIDE } from './land'
import { STANCES, type Game } from './state'

/**
 * Is this a war?
 *
 * Asked of everything that did not come from ./begin: a row out of the
 * database, a file somebody picked, a message from the other player. It says
 * yes or no and changes nothing, because two machines compare fingerprints of
 * what they hold and a tidied-up copy would have a different one.
 */
export function readGame(raw: unknown): Game | null {
  return isGame(raw) ? (raw as Game) : null
}

type Raw = Record<string, unknown>
const record = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const num = (value: unknown, low = -1e9, high = 1e9): value is number => typeof value === 'number' && value >= low && value <= high
const int = (value: unknown, low = 0, high = 1e9): value is number => num(value, low, high) && Number.isInteger(value)
const one = (value: unknown, of: readonly unknown[]): boolean => of.includes(value)
const all = (value: unknown, most: number, check: (item: unknown) => boolean): boolean => Array.isArray(value) && value.length <= most && value.every(check)
const text = (value: unknown): boolean => typeof value === 'string' && value.length > 0 && value.length <= 60
const spot = (value: unknown): boolean => Array.isArray(value) && value.length === 2 && num(value[0]) && num(value[1])

const TROOP = Object.keys(TROOPS)
const SHIP = Object.keys(SHIPS)

function isGame(raw: unknown): boolean {
  if (!record(raw) || raw.v !== 1) return false
  if (!int(raw.seed, 0, 2 ** 32) || !int(raw.rng, 0, 2 ** 32) || !int(raw.tick) || !int(raw.next, 1)) return false
  if (!one(raw.level, ['mild', 'fair', 'grim']) || !one(raw.mode, ['solo', 'together', 'against'])) return false
  if (!Array.isArray(raw.empires) || raw.empires.length < 1 || raw.empires.length > 4) return false
  if (!Array.isArray(raw.planets) || raw.planets.length < raw.empires.length || raw.planets.length > 24) return false
  const empires = raw.empires.length
  const planets = raw.planets.length
  const owner = (value: unknown) => int(value, -1, empires - 1)
  const somebody = (value: unknown) => int(value, 0, empires - 1)
  const planet = (value: unknown) => int(value, 0, planets - 1)

  const order = (value: unknown) => value === null || (record(value) && num(value.x) && num(value.y) && (value.at === undefined || int(value.at)) && (value.pace === undefined || num(value.pace, 0, 50)))
  const troop = (value: unknown) =>
    record(value) && int(value.id) && one(value.kind, TROOP) && owner(value.owner) && num(value.x, 0, SIDE) && num(value.y, 0, SIDE) && num(value.hp) && num(value.cool) && int(value.foe) && order(value.order) && one(value.stance, STANCES) && spot(value.post)
  const ship = (value: unknown) =>
    record(value) && int(value.id) && one(value.kind, SHIP) && owner(value.owner) && num(value.x) && num(value.y) && num(value.hp) && num(value.cool) && int(value.foe) && order(value.order) && one(value.stance, STANCES) && (value.post === null || spot(value.post)) && all(value.cargo, 10, (kind) => one(kind, TROOP))
  const building = (value: unknown) => {
    if (!record(value) || typeof value.kind !== 'string' || !Object.hasOwn(BUILDINGS, value.kind)) return false
    const { size } = BUILDINGS[value.kind as keyof typeof BUILDINGS]
    return int(value.id) && int(value.x, 0, SIDE - size) && int(value.y, 0, SIDE - size) && int(value.level, 1, TOP_LEVEL) && num(value.hp) && num(value.work) && num(value.cool) && int(value.staff, -1, 99)
  }

  return (
    (raw.winner === null || somebody(raw.winner)) &&
    raw.empires.every(
      (value: unknown, id: number) =>
        record(value) && value.id === id && text(value.name) && one(value.lord, ['chroma', 'static', 'cassette']) && typeof value.person === 'boolean' && typeof value.away === 'boolean' && typeof value.alive === 'boolean' &&
        int(value.tax, 0, 3) && int(value.pity, 0, 3) && num(value.sparedUntil) && num(value.nextWar) && record(value.goods) && GOODS.every((good) => num((value.goods as Raw)[good], 0)),
    ) &&
    raw.planets.every(
      (value: unknown, id: number) =>
        record(value) && value.id === id && text(value.name) && one(value.trait, ['grove', 'quarry', 'forge', 'vault', 'eden', 'dust']) && int(value.seed, 0, 2 ** 32) && num(value.x) && num(value.y) && owner(value.owner) &&
        all(value.buildings, SIDE * SIDE, building) && int(value.built) && num(value.people, 0) && num(value.mood) && all(value.troops, 1200, troop) && all(value.ships, 600, ship) &&
        all(value.drill, 40, (kind) => one(kind, TROOP)) && num(value.drilled) && all(value.dock, 40, (kind) => one(kind, SHIP)) && num(value.docked) && num(value.fought),
    ) &&
    all(raw.fleets, 200, (value) => record(value) && int(value.id) && somebody(value.owner) && planet(value.from) && planet(value.to) && num(value.left) && num(value.total, 1) && all(value.ships, 600, ship)) &&
    all(raw.rocks, 60, (value) => record(value) && int(value.id) && num(value.x) && num(value.y) && one(value.good, ['metal', 'stone', 'gold']) && num(value.left) && num(value.full, 1)) &&
    all(raw.digs, 200, (value) => record(value) && int(value.id) && somebody(value.owner) && planet(value.planet) && int(value.rock) && one(value.phase, ['out', 'dig', 'back']) && num(value.left) && num(value.total, 1) && num(value.load) && (value.good === undefined || one(value.good, ['metal', 'stone', 'gold'])) && typeof value.last === 'boolean' && all(value.ships, 60, ship))
  )
}
