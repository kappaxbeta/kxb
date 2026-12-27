/**
 * Many nights with the computer on both sides, for balance.
 *
 *   bun packages/pity-tower/scripts/nights.ts [nights] [builder] [sender]
 *
 * Without a pairing it plays all nine, one process each and a few at a time.
 */
import { begin, CALM, HOUR, LEVELS, secondsOf, step, TOWER_KINDS, type Level } from '../src/sim'

const nights = Number(process.argv[2] ?? 60)
const [builder, sender] = process.argv.slice(3) as Level[]

function play(seed: number, builds: Level, sends: Level) {
  const game = begin({ seed, level: 'fair', builder: null, sender: null })
  game.chairs[0].level = builds
  game.chairs[1].level = sends
  while (game.winner === null) step(game)
  return game
}

function report(builds: Level, sends: Level): string {
  const all = Array.from({ length: nights }, (_, index) => play(index * 7919 + 13, builds, sends))
  const held = all.filter((one) => one.winner === 0)
  const mean = (list: number[]) => (list.length ? (list.reduce((sum, one) => sum + one, 0) / list.length).toFixed(1) : '-')
  const kinds = TOWER_KINDS.map((kind) => `${kind} ${mean(all.map((one) => one.towers.filter((tower) => tower.kind === kind).length))}`).join(' ')
  return `builder ${builds} v sender ${sends}: held ${((held.length / nights) * 100).toFixed(0)}% · lights left ${mean(held.map((one) => one.lights))} · lost at ${mean(all.filter((one) => one.winner === 1).map((one) => (secondsOf(one) - CALM) / HOUR))} AM · sent ${mean(all.map((one) => one.tally.sent))} · ${kinds}`
}

if (builder && sender) console.log(report(builder, sender))
else {
  const pairs = LEVELS.flatMap((builds) => LEVELS.map((sends) => [builds, sends]))
  const lines: string[] = []
  const lane = async () => {
    for (let pair = pairs.shift(); pair; pair = pairs.shift()) {
      const child = Bun.spawn(['bun', import.meta.path, String(nights), ...pair], { stdout: 'pipe' })
      lines.push((await new Response(child.stdout).text()).trim())
    }
  }
  await Promise.all([lane(), lane(), lane(), lane()])
  console.log(lines.sort().join('\n'))
}
