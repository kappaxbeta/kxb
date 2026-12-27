/**
 * How far one kind of player gets, with their ghosts and without.
 * `bun packages/pity-dungeon/scripts/tries.ts <clumsy> <deep> [evenings]`
 * One kind to a process, so several can be asked at once.
 */
import { evening, type Hand } from '../src/rules/bot'
import { LAST_ROOM } from '../src/rules'

const [clumsy = 0.2, deep = 1, evenings = 16] = process.argv.slice(2).map(Number)
const TRIES = 14
const dice = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296)
const mean = (list: number[]) => (list.length ? (list.reduce((a, b) => a + b, 0) / list.length).toFixed(1) : '-')

for (const keep of [true, false]) {
  const rooms = Array.from({ length: TRIES }, () => [] as number[])
  const by: Record<string, number> = {}
  const outs: number[] = []
  const turns: number[] = []
  for (let one = 0; one < evenings; one++) {
    const hand: Hand = { clumsy, deep, random: dice(one * 31 + 7) }
    const runs = evening(one * 104729 + 1, hand, TRIES, keep)
    runs.forEach((run, index) => {
      rooms[index].push(run.stage.at === 'out' ? LAST_ROOM + 1 : run.room)
      turns.push(run.turn)
      if (run.stage.at === 'dead') by[run.stage.by] = (by[run.stage.by] ?? 0) + 1
    })
    if (runs.at(-1)?.stage.at === 'out') outs.push(runs.length)
  }
  console.log(`clumsy ${clumsy} deep ${deep} ${keep ? 'ghosts' : 'alone '} | by try ${rooms.map(mean).join(' ')} | out ${outs.length}/${evenings}, on try ${mean(outs)} | ${mean(turns)} turns | ${JSON.stringify(by)}`)
}
