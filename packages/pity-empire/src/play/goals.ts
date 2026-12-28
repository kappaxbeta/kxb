import { t, type Words } from '../german'
import { HZ, planetsOf, type Building, type BuildingKind, type Empire, type Game, type Planet } from '../sim'
import { gridOf } from '../sim'
import type { Drawer, Panel } from './ui'

/**
 * What to do next, worked out from the war as it stands.
 *
 * Not a tutorial with steps to remember: the first thing on this list that is
 * not true yet is the one that is shown, so a loaded save, a lost planet and a
 * player who already knows all this get the right line without anybody
 * keeping count.
 */
export type Goal = { say: string; why: string; panel?: Panel; drawer?: Drawer; tool?: BuildingKind }

export function goalFor(game: Game, empire: Empire): Goal | null {
  const planets = planetsOf(game, empire.id)
  const all = planets.flatMap((planet) => planet.buildings)
  const has = (kind: BuildingKind, count = 1) => all.filter((one) => one.kind === kind).length >= count
  const streets = planets.some((planet) => planet.buildings.some((one: Building) => one.kind !== 'keep' && one.kind !== 'street' && gridOf(planet).joined.has(one.id)))
  const level = Math.max(0, ...all.filter((one) => one.kind === 'keep').map((one) => one.level))
  const troops = planets.reduce((sum, planet: Planet) => sum + planet.troops.filter((one) => one.owner === empire.id).length, 0)
  const ships = planets.reduce((sum, planet) => sum + planet.ships.filter((one) => one.owner === empire.id && one.kind === 'dropship').length, 0)
  const build = (tool: BuildingKind, drawer: Drawer, say: Words, why: Words): Goal => ({ say: t(say), why: t(why), panel: 'build', drawer, tool })
  if (!has('home')) return build('home', 'home', 'Build homes', 'People work, and pay tax.')
  if (!has('lumber')) return build('lumber', 'dig', 'Build a lumber rig', 'Everything is made of wood until it is made of metal. Put it among the trees.')
  if (!has('farm')) return build('farm', 'food', 'Build a farm', 'The grain you started with will not last.')
  if (!has('quarry')) return build('quarry', 'dig', 'Build a quarry', 'It has to stand on the pale field.')
  if (!streets) return build('street', 'home', 'Join something to the citadel with a street', 'It works a quarter faster, and homes need one to grow. Drag to pave.')
  if (!has('home', 2)) return build('home', 'home', 'Build more homes', 'More hands.')
  if (!has('mine')) return build('mine', 'dig', 'Build a metal mine', 'On the turquoise seam. Ships are mostly metal.')
  if (!has('barracks')) return build('barracks', 'war', 'Build a barracks', 'The neighbours will not stay polite for ever.')
  if (troops < 6) return { say: t('Train a few troops'), why: t('Then select them and tell them to guard something.'), panel: 'army' }
  if (!has('mill') || !has('diner')) return build(has('mill') ? 'diner' : 'mill', 'food', has('mill') ? 'Build a restaurant' : 'Build a mill', 'Grain to flour to meals: four times the food, and people like eating out.')
  if (level < 2) return { say: t('Raise the citadel to level 2'), why: t('Needs 22 people here. Then everything else can grow too.'), panel: null }
  if (!has('yard')) return build('yard', 'war', 'Build a shipyard', 'There are planets up there, and rocks full of metal.')
  if (ships === 0 && planets.length === 1) return { say: t('Build a dropship and a miner'), why: t('One carries ten troops, the other brings asteroids home in pieces.'), panel: 'fleet' }
  if (planets.length === 1) return { say: t('Take a planet nobody owns'), why: t('Send ships and troops, then land them on whichever side has no towers.'), panel: 'fleet' }
  if (game.tick > 0 && game.tick < 60 * 60 * HZ && !has('goldmine')) return build('goldmine', 'dig', 'Build a gold mine', 'Or a few more taxpayers.')
  return null
}
