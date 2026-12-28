import { t } from '../german'
import {
  affords, armed, bedsOn, crewsOn, feelings, flightOf, flowOf, forceOf, GOODS, gridOf, hpOf, HZ, jobsOf, jobsOn, lacking, landRefusal, loadOf, mightOf, musterLimit, musterOf, nameOf, outputOf, planetsOf, priceOf, roomFor, SEATS,
  shelvesOf, SHIP_KINDS, sortOf, STANCES, TAXES, taxFrom, TRAITS, trainRefusal, tripOf, TROOP_KINDS, upgradeRefusal, works,
  type Building, type BuildingKind, type ForceKind, type Game, type Good, type Planet, type Price, type Stance, type Tax,
} from '../sim'
import { company, mine, type Session } from '../net'
import { called } from './called'
import { goalFor } from './goals'
import { DRAWERS, type Ui } from './ui'

/**
 * The war as the screens see it: worked out five times a second into plain
 * values that never change afterwards. React compares and draws these; it never
 * holds the war itself, which changes under everybody's feet.
 */
export type View = ReturnType<typeof viewOf>
export type Cost = { good: Good; amount: number; short: boolean }[]

const costOf = (price: Price, has: Record<Good, number>): Cost =>
  GOODS.filter((good) => price[good]).map((good) => ({ good, amount: price[good]!, short: has[good] < price[good]! }))

/** The war refuses in English, whoever is reading. */
const said = (why: string | null): string | null => why && t.any(why)

const day = (game: Game): string => {
  const secs = Math.floor(game.tick / HZ)
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
}

export function viewOf(session: Session, ui: Ui) {
  const { game } = session
  const me = mine(session)
  const empire = game.empires[me]
  const planet = game.planets[ui.planet] ?? game.planets[0]
  const flow = flowOf(game, empire)
  const shelves = shelvesOf(game, me)
  const friends = company(session)
  return {
    ui,
    me,
    name: called(empire.name),
    alive: empire.alive,
    mode: game.mode,
    level: game.level,
    clock: day(game),
    speed: session.speed,
    paused: session.paused,
    online: session.socket !== null,
    settled: session.settled,
    friends: friends.map((one) => one.name),
    winner: game.winner === null ? null : { mine: game.winner === me, name: called(game.empires[game.winner].name) },
    spared: empire.sparedUntil > game.tick ? Math.ceil((empire.sparedUntil - game.tick) / HZ) : 0,
    goods: GOODS.map((good) => ({ good, has: Math.floor(empire.goods[good]), rate: Math.round(flow[good] * 60), room: roomFor(shelves, good), full: empire.goods[good] >= roomFor(shelves, good) - 1 })),
    muster: musterOf(game, me),
    limit: musterLimit(game, me),
    tax: empire.tax as Tax,
    taxes: TAXES.map((one, index) => ({ name: t.any(one.name), mood: one.mood, gold: Math.round(planetsOf(game, me).reduce((sum, one) => sum + taxFrom(one, index as Tax), 0) * 60) })),
    goal: goalFor(game, empire),
    empires: game.empires.map((one) => ({ id: one.id, name: called(one.name), lord: one.person ? null : one.lord, alive: one.alive, away: one.person && one.away, planets: planetsOf(game, one.id).length })),
    planets: game.planets.map((one) => planetLine(game, one, me)),
    fleets: game.fleets
      .filter((one) => one.owner === me || game.planets[one.to].owner === me)
      .map((one) => ({ id: one.id, mine: one.owner === me, by: called(game.empires[one.owner].name), to: game.planets[one.to].name, toId: one.to, secs: Math.ceil(one.left / HZ), ships: one.ships.length })),
    here: planetView(session, planet, ui, me),
    menu: buildMenu(planet, ui, empire.goods),
    building: buildingView(planet, planet.buildings.find((one) => one.id === ui.building), empire.goods, me),
    rock: rockView(game, ui, planet, me),
    fleet: fleetView(game, planet, ui, me),
  }
}

function planetLine(game: Game, planet: Planet, me: number) {
  return {
    id: planet.id,
    name: planet.name,
    trait: t.any(TRAITS[planet.trait].name),
    owner: planet.owner,
    ownerName: planet.owner < 0 ? t('Nobody’s') : called(game.empires[planet.owner].name),
    mine: planet.owner === me,
    x: planet.x,
    y: planet.y,
    ships: planet.ships.filter((one) => one.owner === me).length,
    trouble: planet.owner === me && (armed(planet, me) || planet.troops.some((one) => one.owner !== me)),
    present: planet.owner === me || planet.ships.some((one) => one.owner === me) || planet.troops.some((one) => one.owner === me),
  }
}

function planetView(session: Session, planet: Planet, ui: Ui, me: number) {
  const { game } = session
  const owner = planet.owner < 0 ? null : game.empires[planet.owner]
  const ours = planet.owner === me
  const crews = ours ? crewsOn(planet) : new Map<number, number>()
  const beds = bedsOn(planet)
  const jobs = jobsOn(planet)
  const ground = ui.tab === 'surface'
  const count = <K extends ForceKind>(kinds: readonly K[], list: readonly { id: number; kind: ForceKind; owner: number; stance: Stance; hp: number }[]) =>
    kinds
      .map((kind) => {
        const own = list.filter((one) => one.owner === me && one.kind === kind)
        return { kind, name: t.any(forceOf(kind).name), own: own.length, foes: list.filter((one) => one.owner !== me && one.kind === kind).length, chosen: own.filter((one) => ui.chosen.has(one.id)).length }
      })
      .filter((one) => one.own > 0 || one.foes > 0)
  const chosen = (ground ? planet.troops : planet.ships).filter((one) => one.owner === me && ui.chosen.has(one.id))
  const queue = <K extends ForceKind>(list: readonly K[]) => {
    const seen = new Map<K, number>()
    for (const kind of list) seen.set(kind, (seen.get(kind) ?? 0) + 1)
    return [...seen].map(([kind, amount]) => ({ kind, name: t.any(forceOf(kind).name), amount }))
  }
  const goods = game.empires[me].goods
  const recruits = (kinds: readonly ForceKind[]) =>
    kinds.map((kind) => {
      const force = forceOf(kind)
      return { kind, name: t.any(force.name), does: t.any(force.does), cost: costOf(force.price, goods), can: affords(goods, force.price), why: said(trainRefusal(planet, kind)), weight: force.weight }
    })
  return {
    id: planet.id,
    name: planet.name,
    trait: t.any(TRAITS[planet.trait].name),
    traitDoes: t.any(TRAITS[planet.trait].does),
    owner: planet.owner,
    ownerName: owner ? called(owner.name) : t('Nobody'),
    mine: ours,
    people: Math.floor(planet.people),
    beds,
    jobs,
    mood: Math.round(planet.mood),
    feelings: ours ? feelings(game.empires[me], planet, game.tick).map((one) => ({ ...one, why: t.any(one.why) })) : [],
    level: planet.buildings.find((one) => one.kind === 'keep')?.level ?? 0,
    crews: ours ? planet.buildings.filter((one) => jobsOf(one) > 0).map((one) => ({ id: one.id, name: t.any(nameOf(one.kind, one.level)), level: one.level, jobs: jobsOf(one), crew: Math.round((crews.get(one.id) ?? 0) * 10) / 10, staff: one.staff, busy: !works(one) })) : [],
    troops: count(TROOP_KINDS, planet.troops),
    ships: count(SHIP_KINDS, planet.ships),
    chosen: chosen.length,
    stance: STANCES.find((stance) => chosen.length > 0 && chosen.every((one) => one.stance === stance)) ?? null,
    drill: queue(planet.drill),
    drilled: planet.drill.length ? Math.min(1, planet.drilled / forceOf(planet.drill[0]).secs) : 0,
    dock: queue(planet.dock),
    docked: planet.dock.length ? Math.min(1, planet.docked / forceOf(planet.dock[0]).secs) : 0,
    recruits: recruits(TROOP_KINDS),
    yard: recruits(SHIP_KINDS),
    aboard: planet.ships.reduce((sum, one) => sum + (one.owner === me ? one.cargo.length : 0), 0),
    landWhy: said(landRefusal(planet, me)),
    ourShips: planet.ships.some((one) => one.owner === me),
    ourTroops: planet.troops.filter((one) => one.owner === me).length,
    enemies: planet.troops.filter((one) => one.owner !== me).length,
    enemyShips: planet.ships.filter((one) => one.owner !== me).length,
  }
}

function buildMenu(planet: Planet, ui: Ui, goods: Record<Good, number>) {
  const keep = planet.buildings.find((one) => one.kind === 'keep')?.level ?? 0
  return DRAWERS[ui.drawer].kinds.map((kind) => {
    const sort = sortOf(kind)
    const price = priceOf(kind)
    return { kind, name: t.any(sort.name), does: t.any(sort.does), cost: costOf(price, goods), can: affords(goods, price), why: sort.keep && keep < sort.keep ? t.any(`Needs a level ${sort.keep} citadel.`) : null, have: planet.buildings.filter((one) => one.kind === kind).length }
  })
}

const makesLine = (planet: Planet, building: Building, crew: number): string | null => {
  const sort = sortOf(building.kind)
  if (!sort.makes || !works(building)) return null
  const share = (outputOf(planet, building) * crew) / Math.max(1, jobsOf(building))
  const bonus = TRAITS[planet.trait].good
  const say = (list: Partial<Record<Good, number>>, by: (good: Good) => number) => GOODS.filter((good) => list[good]).map((good) => t('{n} {good}', { n: Math.round(list[good]! * share * by(good) * 60), good: t(good) }))
  const made = say(sort.makes, (good) => (good === bonus ? 1.5 : 1)).join(t(' and '))
  return sort.eats ? t('{made} a minute from {eaten}', { made, eaten: say(sort.eats, () => 1).join(t(' and ')) }) : t('{made} a minute', { made })
}

function buildingView(planet: Planet, one: Building | undefined, goods: Record<Good, number>, me: number) {
  if (!one) return null
  const sort = sortOf(one.kind)
  const crew = crewsOn(planet).get(one.id) ?? 0
  const price = priceOf(one.kind, one.level + 1)
  const why = upgradeRefusal(planet, one)
  const laid = one.kind === 'street' || one.kind === 'gate'
  return {
    id: one.id,
    kind: one.kind as BuildingKind,
    name: t.any(nameOf(one.kind, one.level)),
    does: t.any(sort.does),
    level: one.level,
    mine: planet.owner === me,
    hp: Math.ceil(one.hp),
    full: hpOf(one.kind, one.level),
    work: one.work > 0 ? Math.ceil(one.work) : 0,
    jobs: jobsOf(one),
    crew: Math.round(crew * 10) / 10,
    staff: one.staff,
    makes: makesLine(planet, one, crew),
    street: gridOf(planet).joined.has(one.id),
    streetMatters: Boolean(sort.jobs) || one.kind === 'home',
    next: laid || one.level >= 3 ? null : { name: t.any(nameOf(one.kind, one.level + 1)), cost: costOf(price, goods), why: said(why ?? (lacking(goods, price) ? `Not enough ${lacking(goods, price)}.` : null)) },
    raze: one.kind !== 'keep',
  }
}

function rockView(game: Game, ui: Ui, planet: Planet, me: number) {
  const rock = game.rocks.find((one) => one.id === ui.rock)
  if (!rock) return null
  // Miners leave from wherever there are some, nearest first.
  const homes = planetsOf(game, me)
    .map((one) => ({ id: one.id, name: one.name, secs: Math.ceil(tripOf(one, rock)), miners: one.ships.filter((ship) => ship.owner === me && ship.kind === 'miner').map((ship) => ship.id) }))
    .sort((a, b) => Number(b.miners.length > 0) - Number(a.miners.length > 0) || a.secs - b.secs)
  return {
    id: rock.id,
    good: rock.good,
    left: Math.round(rock.left),
    full: rock.full,
    from: homes[0] ?? null,
    digs: game.digs.filter((one) => one.rock === rock.id && one.owner === me).map((one) => ({ id: one.id, ships: one.ships.length, phase: one.phase, last: one.last, secs: Math.ceil(one.left / HZ) })),
  }
}

function fleetView(game: Game, planet: Planet, ui: Ui, me: number) {
  const own = planet.ships.filter((one) => one.owner === me)
  const target = ui.target === null ? null : (game.planets[ui.target] ?? null)
  return {
    seats: own.filter((one) => one.kind === 'dropship').reduce((sum, one) => sum + SEATS - loadOf(one), 0),
    targets: game.planets.filter((one) => one.id !== planet.id).map((one) => ({ id: one.id, name: one.name, owner: one.owner, ownerName: one.owner < 0 ? t('Nobody’s') : called(game.empires[one.owner].name), secs: Math.ceil(flightOf(planet, one)) })).sort((a, b) => a.secs - b.secs),
    target: target && {
      id: target.id,
      name: target.name,
      secs: Math.ceil(flightOf(planet, target)),
      might: Math.round(target.troops.reduce((sum, one) => (one.owner === me ? sum : sum + mightOf(one.kind, one.hp)), 0)),
      sky: target.ships.filter((one) => one.owner !== me).length,
      towers: target.buildings.filter((one) => one.kind === 'tower' || one.kind === 'cannon').length,
      mine: target.owner === me,
    },
    ourMight: Math.round(planet.troops.reduce((sum, one) => (one.owner === me ? sum + mightOf(one.kind, one.hp) : sum), 0)),
  }
}

