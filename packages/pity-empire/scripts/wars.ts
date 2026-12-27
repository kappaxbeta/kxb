/**
 * Whole wars, played by the computer in every chair, to see how long they last
 * and who wins them. `bun packages/pity-empire/scripts/wars.ts [count] [level]`
 */
import { begin, HZ, planetsOf, step, type Level } from '../src/sim'

const count = Number(process.argv[2] ?? 6)
const level = (process.argv[3] ?? 'fair') as Level
for (let seed = 1; seed <= count; seed += 1) {
  const game = begin({ seed: seed * 7919, mode: 'solo', level, lords: 1 + (seed % 3) })
  game.empires[0].away = true
  const firsts: string[] = []
  const began = performance.now()
  while (game.winner === null && game.tick < 60 * 60 * HZ) {
    for (const cue of step(game)) {
      const minute = (game.tick / HZ / 60).toFixed(1)
      if (cue.type === 'taken') firsts.push(`${minute}m ${cue.by}<${cue.from}`)
      if (cue.type === 'repelled') firsts.push(`${minute}m held:${cue.owner}`)
    }
  }
  const took = performance.now() - began
  console.log(
    `seed ${seed * 7919} ${game.empires.length} empires: winner ${game.winner} at ${(game.tick / HZ / 60).toFixed(1)}m`,
    `| planets ${game.empires.map((one) => planetsOf(game, one.id).length)}`,
    `| people ${game.empires.map((one) => Math.round(planetsOf(game, one.id).reduce((sum, planet) => sum + planet.people, 0)))}`,
    `| ${(JSON.stringify(game).length / 1024).toFixed(0)}KB | ${(took / (game.tick / HZ)).toFixed(2)}ms per second`,
  )
  console.log('   ', firsts.slice(0, 14).join('  '))
}
