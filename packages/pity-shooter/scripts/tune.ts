import { openSession, play, tick } from '../src/net'
import { islandCode, seeded } from '../src/world'
import { SKILL_NAMES } from '../src/bots'

/** Plays bots against bots and prints how it went. `bun packages/pity-shooter/scripts/tune.ts` */
const rows: Record<string, string | number>[] = []
for (const skill of SKILL_NAMES) {
  const by: Record<string, { kills: number; shots: number; hits: number; took: number; idle: number; n: number; low: number }> = {}
  for (let seed = 1; seed <= 16; seed += 1) {
    const session = openSession({ seed: seed * 7919, random: seeded(seed), settings: { seats: 6, skill, time: 999, target: 999 } })
    play(session)
    const land = session.match.island.land
    const sum = (by[land] ??= { kills: 0, shots: 0, hits: 0, took: 0, idle: 0, n: 0, low: 99 })
    let frames = 0
    let idle = 0
    for (let t = 0; t < 45; t += 1 / 30) {
      for (const cue of tick(session, 1 / 30)) if (cue.type === 'took') sum.took += 1
      for (const one of session.match.fighters.values()) {
        if (!one.isBot || !one.alive) continue
        frames += 1
        if (Math.hypot(one.body.vx, one.body.vz) < 0.8) idle += 1
      }
    }
    let kills = 0
    for (const one of session.match.fighters.values()) {
      kills += one.score
      sum.shots += one.tally.shots
      sum.hits += one.tally.hits
    }
    if (kills < 5) console.log('quiet', islandCode(seed * 7919), land, skill, kills)
    sum.kills += kills
    sum.low = Math.min(sum.low, kills)
    sum.idle += idle / frames
    sum.n += 1
  }
  for (const [land, sum] of Object.entries(by))
    rows.push({
      skill, land, n: sum.n,
      'kills/min': +(sum.kills / sum.n / 0.75).toFixed(1), fewest: sum.low,
      'hit%': Math.round((sum.hits / sum.shots) * 100),
      'shots/min': Math.round(sum.shots / sum.n / 0.75),
      'took/min': +(sum.took / sum.n / 0.75).toFixed(1),
      'idle%': Math.round((sum.idle / sum.n) * 100),
    })
}
console.table(rows)
