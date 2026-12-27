import { obey } from '../sim/commands'
import { look } from '../sim/fight'
import { GUESTS } from '../sim/guests'
import { at, HIGH, landOf, spotOn, WIDE, type Land } from '../sim/land'
import { far, roll } from '../sim/random'
import { GLITCH_REACH, type Cue, type Game } from '../sim/state'
import { reachOf, TOWER_KINDS, TOWERS, upgradeCost, type TowerKind } from '../sim/towers'

/**
 * The Janitor: the computer's builder.
 *
 * It looks at how much road a tower would see from every tile, and at what is
 * on the road now, and buys the best thing it can nearly afford. A mild one is
 * easily distracted; a grim one also spreads its towers out against a glitch.
 */
export function build(game: Game, cues: Cue[]): void {
  const { level } = game.chairs[0]
  if (game.tricks[0] <= 0 && danger(game) >= (level === 'grim' ? 3 : 4)) obey(game, 0, { do: 'rewind' }, cues)
  if (level === 'mild' && roll(game) < 0.35) return
  const wish = best(game)
  if (wish && game.coins >= wish.cost) obey(game, 0, wish.command, cues)
}

/** Lights that go out in the next few seconds if nobody does anything. */
const danger = (game: Game): number => look(game).reduce((sum, one) => sum + (one.left < GUESTS[one.guest.kind].pace * 2.6 ? GUESTS[one.guest.kind].bite : 0), 0)

type Wish = { cost: number; worth: number; command: Parameters<typeof obey>[2] }

function best(game: Game): Wish | null {
  const land = landOf(game.seed)
  const crowd = mood(game)
  const views = viewsOf(land)
  let top: Wish | null = null
  const offer = (wish: Wish) => {
    // Something a little out of reach is worth waiting for; something far out of reach is not.
    if (wish.cost > game.coins * 1.35 + 25) return
    if (!top || wish.worth > top.worth) top = wish
  }
  const cold = game.towers.filter((one) => one.kind === 'slush').length
  for (const tower of game.towers) {
    const cost = upgradeCost(tower.kind, tower.level)
    if (cost === null) continue
    const rule = TOWERS[tower.kind]
    const more = rule.slows ? 0.4 : rule.hurt[tower.level] / rule.hurt[tower.level - 1] - 1
    offer({ cost, worth: (value(tower.kind, views, at(tower.x, tower.y), crowd, tower.level) * more) / cost, command: { do: 'upgrade', id: tower.id } })
  }
  if (game.towers.length < 26) {
    for (let y = 0; y < HIGH; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const cell = at(x, y)
        if ((land.ground[cell] !== 'free' && land.ground[cell] !== 'glow') || game.towers.some((one) => one.x === x && one.y === y)) continue
        const company = game.towers.filter((one) => far(one.x, one.y, x, y) <= GLITCH_REACH)
        for (const kind of TOWER_KINDS) {
          let worth = value(kind, views, cell, crowd, 1) * (1 - Math.min(0.3, company.length * 0.05))
          if (kind === 'slush') worth *= company.filter((one) => one.kind !== 'slush').length > 1 && cold < 1 + game.towers.length / 5 ? 1 : 0.1
          offer({ cost: TOWERS[kind].cost, worth: worth / TOWERS[kind].cost, command: { do: 'build', kind, x, y } })
        }
      }
    }
  }
  return top
}

type Crowd = { air: number; thick: number; many: number }
/** What has been coming lately, as shares. Before anything has, a bit of everything. */
function mood(game: Game): Crowd {
  let [air, thick, all] = [0.5, 0.5, 4]
  for (const { kind } of game.guests) {
    all += 1
    if (GUESTS[kind].flies) air += 1.6
    if (GUESTS[kind].armour > 0) thick += 2.5
  }
  return { air: Math.min(1, air / all), thick: Math.min(1, thick / all), many: Math.min(1, game.guests.length / 14) }
}

function value(kind: TowerKind, views: Views, cell: number, { air, thick, many }: Crowd, level: number): number {
  const rule = TOWERS[kind]
  const view = views[kind]
  const seen = view.road[cell] * (1 - air) + (rule.air ? view.sky[cell] * air * 1.4 : 0)
  if (rule.slows) return seen * 60
  const hits = rule.round ? 1.9 + many * 2.4 : rule.jumps ? 1.7 + many * rule.jumps[level - 1] * 0.6 : 1
  const through = rule.pierce ? 0.9 + thick * 0.9 : 1 - thick * 0.35
  // Seeing three times the road is not three times as good when it still only shoots at one of them.
  const use = rule.round ? seen : Math.min(seen, 3 + (seen - 3) * 0.6)
  return (use * rule.hurt[level - 1] * hits * through) / rule.every
}

/** How much road, and how much sky, each kind sees from each tile. The land never changes, so this is worked out once. */
type Views = Record<TowerKind, { road: number[]; sky: number[] }>
const known = new WeakMap<Land, Views>()
function viewsOf(land: Land): Views {
  const have = known.get(land)
  if (have) return have
  const road: [number, number, number][] = []
  land.roads.forEach(({ cells }, gate) =>
    cells.forEach(([x, y], index) => {
      // Where both roads are one, it counts for both.
      road.push([x, y, index >= land.shared[gate] ? 0.62 : 0.5])
    }),
  )
  const sky: [number, number, number][] = []
  for (const gate of [0, 1] as const) for (let share = 0; share <= 16; share += 1) sky.push([...spotOn(land, gate, share, true), 0.5])
  const sum = (points: [number, number, number][], x: number, y: number, reach: number) => points.reduce((total, [px, py, much]) => total + (far(px, py, x, y) <= reach ? much : 0), 0)
  const views = Object.fromEntries(
    TOWER_KINDS.map((kind) => {
      const cells = land.ground.map((ground, index) => [index % WIDE, Math.floor(index / WIDE), reachOf(kind, 1, ground === 'glow')] as const)
      return [kind, { road: cells.map(([x, y, reach]) => sum(road, x, y, reach)), sky: cells.map(([x, y, reach]) => sum(sky, x, y, reach)) }]
    }),
  ) as Views
  known.set(land, views)
  return views
}
