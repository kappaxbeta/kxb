import type { BuildingKind } from './buildings'
import { BUILDINGS, priceOf } from './buildings'
import { build, doomedBy, put, raze, refusal, shortOf, upgrade } from './city'
import { launch, land, type Manifest } from './fleets'
import { drawUp, SHAPES, type Shape } from './formation'
import { forceOf, isForce, TROOP_KINDS, type ForceKind } from './forces'
import { jobsOf } from './economy'
import { lacking, pay } from './goods'
import { ARENA } from './space'
import { cancel, train } from './muster'
import { SIDE } from './land'
import { mine, recall } from './rocks'
import { STANCES, type Cue, type Empire, type Game, type Planet, type Ship, type Stance, type Tax, type Troop } from './state'

/**
 * Everything a player can do, as plain JSON.
 *
 * A person's click, a lord's thought and a message from the other player are
 * all one of these, and `obey` is the only way any of them changes a game. It
 * answers with the reason it refused, or null, and it trusts nothing: half of
 * these arrive over a wire.
 */
export type Command =
  | { do: 'build'; planet: number; kind: BuildingKind; x: number; y: number }
  /** Streets, walls and gates, painted a cell at a time. */
  | { do: 'lay'; planet: number; kind: 'street' | 'wall' | 'gate'; cells: [number, number][] }
  | { do: 'upgrade'; planet: number; id: number }
  | { do: 'raze'; planet: number; id: number }
  /** One cell takes whatever stands there; a stroke of them takes what was laid by the stroke. */
  | { do: 'clear'; planet: number; cells: [number, number][] }
  | { do: 'staff'; planet: number; id: number; count: number }
  | { do: 'tax'; tax: Tax }
  | { do: 'train'; planet: number; kind: ForceKind; count: number }
  | { do: 'cancel'; planet: number; kind: ForceKind }
  | { do: 'march'; planet: number; ids: number[]; x: number; y: number; at?: number; shape?: Shape }
  | { do: 'steer'; planet: number; ids: number[]; x: number; y: number; at?: number; shape?: Shape }
  | { do: 'stance'; planet: number; ids: number[]; stance: Stance }
  | { do: 'launch'; from: number; to: number; ships: number[]; troops: Manifest }
  | { do: 'mine'; planet: number; rock: number; ships: number[] }
  | { do: 'recall'; dig: number }
  | { do: 'land'; planet: number; side: number }

const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value)
const real = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const NONSENSE = 'That cannot be done.'

export function obey(game: Game, empireId: number, command: Command, cues: Cue[]): string | null {
  const empire = game.empires[empireId]
  if (!empire?.alive || game.winner !== null) return NONSENSE
  if (command.do === 'tax') {
    if (![0, 1, 2, 3].includes(command.tax)) return NONSENSE
    empire.tax = command.tax
    return null
  }
  if (command.do === 'launch') {
    const from = game.planets[command.from]
    const to = game.planets[command.to]
    if (!from || !to || !Array.isArray(command.ships)) return NONSENSE
    const troops: Manifest = {}
    for (const kind of TROOP_KINDS) {
      const count = command.troops?.[kind]
      if (whole(count) && count > 0) troops[kind] = count
    }
    return launch(game, empire, from, to, command.ships, troops, cues)
  }
  if (command.do === 'recall') return recall(game, empire, command.dig)
  const planet = game.planets[command.planet]
  if (!planet) return NONSENSE
  if (command.do === 'land') return land(game, empire, planet, command.side, cues)
  if (command.do === 'stance') return pose(planet, empire, command)
  if (command.do === 'march' || command.do === 'steer') return direct(planet, empire, command)
  if (planet.owner !== empireId) return 'That planet is not yours.'

  switch (command.do) {
    case 'mine':
      return Array.isArray(command.ships) ? mine(game, empire, planet, command.rock, command.ships) : NONSENSE
    case 'build':
      if (!Object.hasOwn(BUILDINGS, command.kind) || !whole(command.x) || !whole(command.y)) return NONSENSE
      return build(game, empire, planet, command.kind, command.x, command.y)
    case 'lay':
      return lay(game, empire, planet, command)
    case 'clear':
      return clear(empire, planet, command.cells)
    case 'staff': {
      const building = planet.buildings.find((one) => one.id === command.id)
      if (!building || !whole(command.count)) return NONSENSE
      building.staff = Math.max(-1, Math.min(jobsOf(building), command.count))
      return null
    }
    case 'upgrade':
    case 'raze': {
      const building = planet.buildings.find((one) => one.id === command.id)
      if (!building) return NONSENSE
      return command.do === 'upgrade' ? upgrade(empire, planet, building) : raze(empire, planet, building)
    }
    case 'train': {
      if (!isForce(command.kind) || !whole(command.count)) return NONSENSE
      let no: string | null = null
      for (let index = 0; index < Math.min(12, command.count); index += 1) {
        no = train(game, empire, planet, command.kind)
        // Four out of five is an answer, not a refusal.
        if (no) return index > 0 ? null : no
      }
      return no
    }
    case 'cancel':
      return isForce(command.kind) ? cancel(empire, planet, command.kind) : NONSENSE
    default:
      return NONSENSE
  }
}

function lay(game: Game, empire: Empire, planet: Planet, { kind, cells }: Extract<Command, { do: 'lay' }>): string | null {
  if (!['street', 'wall', 'gate'].includes(kind) || !Array.isArray(cells)) return NONSENSE
  const price = priceOf(kind)
  let laid = 0
  let why: string | null = NONSENSE
  for (const at of cells.slice(0, 80)) {
    if (!Array.isArray(at) || !whole(at[0]) || !whole(at[1])) return NONSENSE
    // A gate may be cut into a wall that is already there.
    const old = kind === 'gate' ? planet.buildings.find((one) => one.kind === 'wall' && one.x === at[0] && one.y === at[1]) : undefined
    const no = old ? null : refusal(planet, kind, at[0], at[1])
    const short = lacking(empire.goods, price)
    if (short) return laid > 0 ? null : shortOf(short)
    if (no) {
      why = no
      continue
    }
    if (old) raze(empire, planet, old)
    pay(empire.goods, price)
    put(game, planet, kind, at[0], at[1])
    laid += 1
  }
  return laid > 0 ? null : why
}

function clear(empire: Empire, planet: Planet, cells: [number, number][]): string | null {
  if (!Array.isArray(cells) || !cells.every((at) => Array.isArray(at) && whole(at[0]) && whole(at[1]))) return NONSENSE
  const doomed = doomedBy(planet, cells.slice(0, 80))
  if (doomed.length === 0) return 'There is nothing there to tear down.'
  let why: string | null = null
  let gone = 0
  for (const building of doomed) {
    const no = raze(empire, planet, building)
    if (no) why = no
    else gone += 1
  }
  return gone > 0 ? null : why
}

function pose(planet: Planet, empire: Empire, { ids, stance }: Extract<Command, { do: 'stance' }>): string | null {
  if (!STANCES.includes(stance) || !Array.isArray(ids)) return NONSENSE
  for (const troop of planet.troops) {
    if (troop.owner !== empire.id || !ids.includes(troop.id)) continue
    troop.stance = stance
    troop.order = null
    troop.post = [troop.x, troop.y]
  }
  for (const ship of planet.ships) {
    if (ship.owner !== empire.id || !ids.includes(ship.id)) continue
    ship.stance = stance
    ship.order = null
    ship.post = stance === 'attack' ? null : [ship.x, ship.y]
  }
  return null
}

function direct(planet: Planet, empire: Empire, command: Extract<Command, { do: 'march' | 'steer' }>): string | null {
  if (!real(command.x) || !real(command.y) || !Array.isArray(command.ids)) return NONSENSE
  const ground = command.do === 'march'
  const all: (Troop | Ship)[] = ground ? planet.troops : planet.ships
  const told = all.filter((one) => one.owner === empire.id && command.ids.includes(one.id))
  if (told.length === 0) return 'Nobody heard that.'
  const at = whole(command.at) && command.at > 0 ? { at: command.at } : {}
  if (at.at) {
    for (const one of told) {
      one.order = { x: command.x, y: command.y, ...at }
      one.foe = ground ? 0 : at.at
    }
    return null
  }
  const low = ground ? 0.5 : -ARENA
  const high = ground ? SIDE - 0.5 : ARENA
  const within = (value: number) => Math.max(low, Math.min(high, value))
  const from: [number, number] = [told.reduce((sum, one) => sum + one.x, 0) / told.length, told.reduce((sum, one) => sum + one.y, 0) / told.length]
  // The heavy ones stand in the middle of a diamond and at the front of everything else.
  told.sort((a, b) => forceOf(b.kind).weight - forceOf(a.kind).weight || a.id - b.id)
  const pace = Math.min(...told.map((one) => forceOf(one.kind).speed))
  const shape = SHAPES.includes(command.shape as Shape) ? (command.shape as Shape) : 'square'
  drawUp(shape, told.length, from, [command.x, command.y], ground ? 0.8 : 2.2).forEach(([x, y], index) => {
    const one = told[index]
    one.order = { x: within(x), y: within(y), pace }
    one.post = [within(x), within(y)]
    one.foe = 0
  })
  return null
}
