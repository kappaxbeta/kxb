import { KEEP_PEOPLE, TOP_LEVEL, type BuildingKind } from '../sim/buildings'
import { bedsOn, keepLevel, shelvesOf, upgradeRefusal, works } from '../sim/city'
import { findSpot } from '../sim/begin'
import { obey } from '../sim/commands'
import { flowOf } from '../sim/economy'
import { gridOf } from '../sim/grid'
import { cell, HALF, inside, landOf, SIDE, VOID } from '../sim/land'
import { cityOf, planetsOf, type Building, type Cue, type Empire, type Game, type Planet } from '../sim/state'

/**
 * A lord's city: the first thing on the list that is missing gets built, and
 * if there is no money for it, there is no money for anything after it either.
 * That is all the saving up a lord ever does, and it is enough.
 */
export function cityPlan(game: Game, empire: Empire, cues: Cue[]): void {
  const mine = planetsOf(game, empire.id)
  const mood = mine.reduce((sum, one) => sum + one.mood, 0) / Math.max(1, mine.length)
  const tax = mood > 62 ? 2 : mood > 42 ? 1 : 0
  if (tax !== empire.tax && game.tick % 100 < 15) obey(game, empire.id, { do: 'tax', tax }, cues)
  for (const planet of mine) {
    if (planet.buildings.filter((one) => !works(one)).length >= 2) continue
    improve(game, empire, planet, cues)
  }
}

function improve(game: Game, empire: Empire, planet: Planet, cues: Cue[]): void {
  const have = (kind: BuildingKind) => planet.buildings.filter((one) => one.kind === kind).length
  const level = keepLevel(planet)
  const flow = flowOf(game, empire)
  const { goods } = empire
  const room = shelvesOf(game, empire.id)
  const careful = empire.lord === 'static'
  const home = planetsOf(game, empire.id)[0] === planet

  const list: [boolean, BuildingKind][] = [
    [have('lumber') < 1, 'lumber'],
    [have('farm') < 1, 'farm'],
    [have('quarry') < 1, 'quarry'],
    [planet.people > bedsOn(planet) - 3 && have('home') < 3 + level * 3, 'home'],
    [have('mine') < 1, 'mine'],
    [have('barracks') < 1, 'barracks'],
    [goods.grain < 120 && goods.meals < 80 && flow.grain < 0.2 && have('farm') < 4, 'farm'],
    [have('goldmine') < 1, 'goldmine'],
    [have('tower') < (careful ? 3 : 1), 'tower'],
    [planet.people > 20 && have('mill') < 1, 'mill'],
    [planet.people > 20 && have('diner') < 1, 'diner'],
    [planet.people > 26 && have('club') < 1, 'club'],
    [level >= 2 && home && have('yard') < 1, 'yard'],
    [have('lumber') < 2, 'lumber'],
    [have('depot') < 1 && Math.max(goods.wood, goods.stone, goods.metal) > room.stuff * 0.8, 'depot'],
    [have('granary') < 1 && Math.max(goods.grain, goods.meals) > room.food * 0.8 && level >= 2, 'granary'],
    [level >= 2 && have('mine') < 2, 'mine'],
    [level >= 2 && have('quarry') < 2, 'quarry'],
    [level >= 2 && have('brewery') < 1, 'brewery'],
    [level >= 2 && have('tower') < (careful ? 7 : 4), 'tower'],
    [level >= 2 && have('cannon') < (careful ? 2 : 1), 'cannon'],
    [level >= 3 && have('depot') < 2, 'depot'],
    [level >= 3 && have('yard') < 1, 'yard'],
    [level >= 3 && home && have('barracks') < 2, 'barracks'],
  ]

  const city = cityOf(planet)
  if (city && city.level < TOP_LEVEL && planet.people >= KEEP_PEOPLE[city.level + 1] && have('barracks') > 0) {
    if (!obey(game, empire.id, { do: 'upgrade', planet: planet.id, id: city.id }, cues)) return
    // Saving for the citadel comes before anything that is only nice to have.
    if (city.level === 1 && have('home') > 2 && have('tower') > 0 && goods.wood < 400) return
  }
  for (const [missing, kind] of list) {
    if (!missing) continue
    const at = findSpot(game, planet, kind)
    if (!at) continue
    const no = obey(game, empire.id, { do: 'build', planet: planet.id, kind, x: at[0], y: at[1] }, cues)
    if (!no) {
      pave(game, empire, planet, kind, cues)
      return
    }
    if (no.startsWith('Not enough')) return
  }
  if (careful && level >= 2 && goods.stone > 200) fence(game, empire, planet, cues)
  grow(game, empire, planet, cues)
}

function grow(game: Game, empire: Empire, planet: Planet, cues: Cue[]): void {
  const wish: BuildingKind[] = ['home', 'farm', 'lumber', 'goldmine', 'quarry', 'mine', 'diner', 'mill', 'barracks', 'yard', 'tower', 'club', 'cannon']
  let least: Building | null = null
  for (const kind of wish) {
    for (const one of planet.buildings) {
      if (one.kind !== kind || upgradeRefusal(planet, one)) continue
      if (!least || one.level < least.level) least = one
    }
  }
  if (least) obey(game, empire.id, { do: 'upgrade', planet: planet.id, id: least.id }, cues)
}

/** A street from the newest building to the citadel, over the shortest free ground. */
function pave(game: Game, empire: Empire, planet: Planet, kind: BuildingKind, cues: Cue[]): void {
  if (kind === 'tower' || kind === 'cannon' || empire.goods.stone < 40) return
  const building = planet.buildings[planet.buildings.length - 1]
  if (gridOf(planet).joined.has(building.id)) return
  const cells = route(planet, building)
  if (cells) obey(game, empire.id, { do: 'lay', planet: planet.id, kind: 'street', cells }, cues)
}

function route(planet: Planet, from: Building): [number, number][] | null {
  const { at, joined } = gridOf(planet)
  const land = landOf(planet)
  const came = new Int32Array(SIDE * SIDE).fill(-1)
  const queue: number[] = []
  const size = from.kind === 'yard' ? 3 : 2
  for (let y = from.y; y < from.y + size; y += 1) {
    for (let x = from.x; x < from.x + size; x += 1) {
      came[cell(x, y)] = cell(x, y)
      queue.push(cell(x, y))
    }
  }
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head]
    const x = here % SIDE
    const y = (here - x) / SIDE
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!inside(x + dx, y + dy)) continue
      const next = cell(x + dx, y + dy)
      if (came[next] >= 0 || land[next] === VOID) continue
      const there = at[next] ? planet.buildings[at[next] - 1] : null
      if (there && there !== from) {
        if (!joined.has(there.id) || (there.kind !== 'street' && there.kind !== 'keep')) continue
        const cells: [number, number][] = []
        for (let back = here; came[back] !== back; back = came[back]) cells.push([back % SIDE, Math.floor(back / SIDE)])
        return cells.length > 0 && cells.length < 30 ? cells : null
      }
      came[next] = here
      queue.push(next)
    }
  }
  return null
}

const RING = 9

/** Madame Static's hobby. A square of wall round the city, with a gate in the middle of each side. */
function fence(game: Game, empire: Empire, planet: Planet, cues: Cue[]): void {
  const { at } = gridOf(planet)
  const walls: [number, number][] = []
  const gates: [number, number][] = []
  const see = (x: number, y: number, middle: boolean) => {
    if (at[cell(x, y)] || landOf(planet)[cell(x, y)] === VOID) return
    if (middle) gates.push([x, y])
    else walls.push([x, y])
  }
  for (let along = -RING; along <= RING; along += 1) {
    see(HALF + along, HALF - RING, along === 0)
    see(HALF + along, HALF + RING, along === 0)
    if (along > -RING && along < RING) {
      see(HALF - RING, HALF + along, along === 0)
      see(HALF + RING, HALF + along, along === 0)
    }
  }
  if (gates.length > 0) obey(game, empire.id, { do: 'lay', planet: planet.id, kind: 'gate', cells: gates }, cues)
  else if (walls.length > 0) obey(game, empire.id, { do: 'lay', planet: planet.id, kind: 'wall', cells: walls.slice(0, 5) }, cues)
}
