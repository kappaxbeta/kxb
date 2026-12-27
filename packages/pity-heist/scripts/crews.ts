import { at, FAR, fieldTo, downhill, growNight, sees, type Night, type Spot } from '../src/night'
import { begin, carried, enter, ENOUGH, move, newHeist, paceOf, reachOf, step, won, type Body, type Cue, type Heist, type Thief } from '../src/rules'

/**
 * Crews of two that are neither clever nor quick, on many nights: is the game
 * winnable by people? One of them reacts a third of a second late, walks the
 * shortest way, waits when there is light ahead and backs off when there is
 * light on them. `bun packages/pity-heist/scripts/crews.ts [nights]`.
 */
const NIGHTS = Number(process.argv[2] ?? 200)
const DT = 1 / 30
const REACT = 0.33

type Mind = { goal: Spot; wish: Spot; thinkAt: number; back: Spot[] }

function lit(heist: Heist, night: Night, spot: Spot, spare: number): boolean {
  const shut = (door: number) => !heist.doors[door].open
  return heist.guards.some((guard) => guard.mind === 'round' && sees(night.plan, guard, reachOf(heist.alert) + spare, spot.x, spot.y, shut))
}

function think(heist: Heist, night: Night, me: Thief, mind: Mind, lead: Thief | null): void {
  const here = { x: Math.round(me.x), y: Math.round(me.y) }
  const target = lead && Math.hypot(lead.x - me.x, lead.y - me.y) < 1.2 ? here : mind.goal
  const field = fieldTo(night.plan, { x: Math.round(target.x), y: Math.round(target.y) })
  if (field[at(here.x, here.y)] === FAR) return
  const next = downhill(field, here, { x: 0, y: 0 })
  const after = downhill(field, next, { x: next.x - here.x, y: next.y - here.y })
  let to = next
  if (me.meter > 0.05 || lit(heist, night, here, 0.4)) to = mind.back.pop() ?? next
  else if (lit(heist, night, next, 0.8) || lit(heist, night, after, 0.8)) to = here
  else if (next !== here) mind.back = [...mind.back.slice(-12), here]
  mind.wish = { x: to.x - me.x, y: to.y - me.y }
}

const tally = { won: 0, caught: 0, seconds: 0, bank: 0, endings: {} as Record<string, number> }
for (let seed = 1; seed <= NIGHTS; seed += 1) {
  const heist = newHeist(seed * 7919)
  const cues: Cue[] = []
  enter(heist, 'a', 'A')
  enter(heist, 'b', 'B')
  begin(heist, seed * 7919, cues)
  const night = growNight(heist.seed)
  const door = { x: night.plan.mat.x + 1, y: night.plan.mat.y }
  const minds = new Map(heist.thieves.map((one, index) => [one.id, { goal: door, wish: { x: 0, y: 0 }, thinkAt: index * 0.1, back: [] } as Mind]))
  while (heist.phase === 'night') {
    const hands = heist.thieves.find((one) => one.jobs.includes('hands'))!
    const keys = heist.thieves.find((one) => one !== hands)!
    const home = fieldTo(night.plan, door)
    const loose = heist.bags.filter((bag) => !bag.out).sort((one, other) => home[at(Math.round(one.x), Math.round(one.y))] - home[at(Math.round(other.x), Math.round(other.y))])[0]
    const goal = carried(heist, hands.id) >= 0 || heist.bank >= night.need || heist.alarm >= 0 || !loose ? door : { x: Math.round(loose.x), y: Math.round(loose.y) }
    for (const one of [keys, hands]) {
      const mind = minds.get(one.id)!
      mind.goal = goal
      if (one.held >= 0) mind.back = []
      else if (heist.clock >= mind.thinkAt) {
        mind.thinkAt = heist.clock + REACT
        // Hands stays behind whoever has the keys, except on the last few steps to something.
        const follow = one === hands && keys.held < 0 && goal !== door && Math.hypot(goal.x - one.x, goal.y - one.y) > 5 && Math.hypot(keys.x - one.x, keys.y - one.y) < 8
        think(heist, night, one, mind, follow ? keys : null)
      }
      const long = Math.hypot(mind.wish.x, mind.wish.y)
      if (one.held < 0 && long > 0.08) {
        const body: Body = one
        move(body, night, heist, { x: mind.wish.x / long, y: mind.wish.y / long }, paceOf(heist, one.id), DT)
        if (Math.hypot(mind.wish.x, mind.wish.y) < 0.12) mind.wish = { x: 0, y: 0 }
      }
    }
    step(heist, DT, cues)
  }
  tally.won += won(heist) ? 1 : 0
  tally.caught += heist.biscuits
  tally.seconds += heist.clock
  tally.bank += heist.bank
  tally.endings[heist.ending] = (tally.endings[heist.ending] ?? 0) + 1
}
const each = (value: number) => (value / NIGHTS).toFixed(1)
console.log(`${NIGHTS} nights: won ${((tally.won / NIGHTS) * 100).toFixed(0)}%, ${each(tally.caught)} biscuits (${ENOUGH} is the alarm), ${each(tally.bank)} loot, ${each(tally.seconds)} s`, tally.endings)
