import { angler, HABITS, type Angler } from '../src/demo'
import { newGame, pityOf, tick } from '../src/game'
import { quota } from '../src/night'
import { seeded } from '../src/random'
import { seaFor } from '../src/sea'

/**
 * Fishes whole games without a screen and prints how they went.
 *
 * `bun packages/pity-fishing/scripts/tune.ts [hand] [games]` - name a hand to
 * run only that one, so the hands can be run side by side.
 */
const [only, games] = process.argv.slice(2)
const GAMES = Number(games) || 16
const FRAME = 1 / 30
const mid = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)]

const hands: Record<string, (seed: number) => Angler> = {
  ...Object.fromEntries(Object.entries(HABITS).map(([name, habits]) => [name, (seed: number) => angler(habits, seeded(seed))])),
  // Nobody's idea of fishing: always down but for a blink, and a coin toss five times a second.
  leaner: () => {
    let t = 0
    return (_, dt) => (t += dt) % 1.2 > 0.1
  },
  masher: seed => {
    const rng = seeded(seed)
    let t = 0
    let down = false
    return (_, dt) => {
      if ((t += dt) > 0.2) {
        t = 0
        down = rng() < 0.5
      }
      return down
    }
  },
}

const rows: Record<string, string | number>[] = []
for (const [shape, sea] of [['desk', seaFor(1280, 720)], ['phone', seaFor(390, 844)]] as const) {
  for (const [name, make] of Object.entries(hands)) {
    if (only && only !== name) continue
    const got = { score: [] as number[], night: [] as number[], minutes: [] as number[] }
    const count = { landed: 0, snap: 0, slip: 0, short: 0, gift: 0, endless: 0 }
    const firstNight: number[] = []
    for (let seed = 1; seed <= GAMES; seed++) {
      const g = newGame(seed * 7919, sea)
      const hand = make(seed)
      let t = 0
      let first = true
      while (g.phase !== 'over' && t < 1800) {
        for (const e of tick(g, FRAME, hand(g, FRAME))) {
          if (e.type === 'landed') count[e.gift ? 'gift' : 'landed']++
          if (e.type === 'snap' || e.type === 'slip' || e.type === 'short') count[e.type]++
          if (first && (e.type === 'cleared' || e.type === 'short')) {
            firstNight.push(g.score)
            first = false
          }
        }
        t += FRAME
      }
      if (g.phase !== 'over') count.endless++
      got.score.push(g.score)
      got.night.push(g.night)
      got.minutes.push(t / 60)
      pityOf(g)
    }
    const per = (n: number) => +(n / GAMES).toFixed(1)
    rows.push({
      hand: `${shape} ${name}`, score: mid(got.score), night: mid(got.night), best: Math.max(...got.night), minutes: +mid(got.minutes).toFixed(1),
      'night 1': mid(firstNight) ?? '-', landed: per(count.landed), snap: per(count.snap), slip: per(count.slip), short: per(count.short), gift: per(count.gift), endless: count.endless,
    })
  }
}
console.table(rows)
console.log('quota', Array.from({ length: 12 }, (_, i) => quota(i + 1)).join(' '))
