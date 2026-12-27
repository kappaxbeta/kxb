import { botId, botName, newBrain, think } from '../src/bots'
import { begin, drainCues, newRace, ranked, step, tidy } from '../src/race'
import { growCourse, seeded } from '../src/track'

/** Races of nothing but bots, to see how they go. `bun packages/pity-racer/scripts/laps.ts 6` */
const many = Number(process.argv[2] ?? 6)
for (let index = 0; index < many; index += 1) {
  const seed = 1000 + index * 7919
  const race = newRace(growCourse(seed), tidy({}), seeded(seed))
  begin(race, Array.from({ length: 6 }, (_, bot) => ({ id: botId(bot), name: botName(botId(bot)), bot: true })))
  const brains = new Map([...race.cars.keys()].map((id) => [id, newBrain(race.random)]))
  const count: Record<string, number> = {}
  while (race.phase !== 'over' && race.time < 600) {
    for (const car of race.cars.values()) think(race, car, brains.get(car.id)!)
    step(race, 1 / 60)
    for (const cue of drainCues(race)) {
      const key = cue.type === 'boost' ? `boost:${cue.why}` : cue.type
      count[key] = (count[key] ?? 0) + 1
    }
  }
  const order = ranked(race)
  console.log(
    race.course.name.padEnd(20),
    `${Math.round(race.course.road.length)}m ${race.course.loops} loops`,
    order.map((car) => car.finished?.toFixed(1) ?? 'dnf').join(' '),
    `lap ${order[0].bestLap?.toFixed(1)}`,
    JSON.stringify(count),
  )
}
