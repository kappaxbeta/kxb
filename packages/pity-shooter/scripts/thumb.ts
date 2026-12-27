import { mine, openSession, play, tick } from '../src/net'
import { newHands, settleHands, steer, steerWith } from '../src/play/hands'
import { newStage } from '../src/scene/stage'
import { SKILL_NAMES } from '../src/bots'
import { findWay, seeded } from '../src/world'

/**
 * Plays matches with one simulated thumb and prints how it did beside the bots.
 *
 * The thumb is a person, not a bot: it only pushes the stick, sees the stick's
 * effect a quarter of a second late, and never touches a button. It walks
 * toward whoever is nearest, as somebody watching the radar does.
 *
 *   bun packages/pity-shooter/scripts/thumb.ts
 */
const LATE = 0.25
const rows = SKILL_NAMES.map((skill) => {
  let kills = 0
  let deaths = 0
  let bots = 0
  const matches = 14
  for (let seed = 1; seed <= matches; seed += 1) {
    const session = openSession({ seed: seed * 7919, random: seeded(seed), settings: { seats: 6, skill, time: 999, target: 999 } })
    const stage = { ...newStage(session), eyes: true }
    const hands = { ...newHands(), touch: true }
    play(session)
    let next = 0
    const queue: { at: number; x: number; y: number }[] = []
    for (let t = 0; t < 60; t += 1 / 30) {
      const you = mine(session)!
      if (t >= next && you.alive) {
        next = t + 0.12
        const near = [...session.match.fighters.values()]
          .filter((one) => one !== you && one.alive)
          .sort((a, b) => Math.hypot(a.body.x - you.body.x, a.body.z - you.body.z) - Math.hypot(b.body.x - you.body.x, b.body.z - you.body.z))[0]
        if (near) {
          const far = Math.hypot(near.body.x - you.body.x, near.body.z - you.body.z)
          const way = far > 12 ? findWay(session.match.island.nav, you.body, near.body) : []
          const goal = way[Math.min(3, way.length - 1)] ?? near.body
          const off = Math.atan2(you.body.x - goal.x, you.body.z - goal.z) - hands.yaw
          const turn = Math.atan2(Math.sin(off), Math.cos(off))
          queue.push({ at: t + LATE, x: Math.max(-1, Math.min(1, -turn * 0.9)), y: Math.abs(turn) > 1.4 ? 0 : far > 7 ? -1 : -0.2 })
        }
      }
      while (queue.length > 0 && queue[0].at <= t) {
        const { x, y } = queue.shift()!
        steerWith(hands, x, y)
      }
      steer(stage, hands, 1 / 30)
      stage.cues = tick(session, 1 / 30)
      settleHands(stage, hands)
    }
    for (const one of session.match.fighters.values()) {
      if (one.isBot) bots += one.score / 5
      else {
        kills += one.score
        deaths += one.deaths
      }
    }
  }
  return {
    skill,
    'thumb kills/min': +(kills / matches).toFixed(1),
    'thumb deaths/min': +(deaths / matches).toFixed(1),
    'a bot kills/min': +(bots / matches).toFixed(1),
  }
})
console.table(rows)
