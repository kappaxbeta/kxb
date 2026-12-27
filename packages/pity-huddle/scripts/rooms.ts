/** What the rooms are like, by number: `bun scripts/rooms.ts [from] [to]`. For whoever turns the knobs in ../src/rules/grow. */
import { roomAt, solve, tilt, together, DIRS } from '../src/rules'

const [from = 1, to = 40] = process.argv.slice(2).map(Number)
const times: number[] = []
const pars: number[] = []
/** How often somebody tilting at random, with four times the tilts it takes, gets there. */
function luck(room: ReturnType<typeof roomAt>): number {
  let won = 0
  for (let go = 0; go < 100; go++) {
    let crowd: readonly number[] = room.start
    for (let turn = 0; turn < room.par * 4; turn++) {
      const after = tilt(room, crowd, DIRS[Math.floor(Math.random() * 4)])
      if (after && after.wet.length === 0) crowd = after.crowd
      if (!together(room, crowd)) continue
      won += 1
      break
    }
  }
  return won
}
for (let no = from; no <= to; no++) {
  const at = performance.now()
  const room = roomAt(no)
  times.push(performance.now() - at)
  pars.push(room.par)
  if (to - from > 100) continue
  const answer = solve(room)!
  const rows = Array.from({ length: room.high }, (_, y) => Array.from({ length: room.wide }, (_, x) => { const tile = y * room.wide + x; return room.walls.includes(tile) ? '#' : room.pools.includes(tile) ? '~' : room.start.includes(tile) ? (room.shy && room.start[0] === tile ? 'S' : 'o') : '.' }).join(''))
  console.log(String(no).padStart(3), `par ${room.par}`.padEnd(7), `ways ${answer.ways}`.padEnd(8), `seen ${answer.seen}`.padEnd(9), `luck ${luck(room)}%`.padEnd(10), `${times.at(-1)!.toFixed(0)}ms`.padEnd(7), rows.join(' '), answer.way.map((dir) => 'URDL'[dir]).join(''))
}
times.sort((a, b) => a - b)
console.log(`${times.length} rooms, ms: half under ${times[times.length >> 1].toFixed(0)}, slowest ${times.at(-1)!.toFixed(0)}; par ${Math.min(...pars)} to ${Math.max(...pars)}, mean ${(pars.reduce((a, b) => a + b) / pars.length).toFixed(1)}`)
