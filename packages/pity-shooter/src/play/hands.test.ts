import { describe, expect, test } from 'bun:test'
import { mine, openSession, play, tick } from '../net'
import { newStage } from '../scene/stage'
import { bodyAt } from '../rules'
import { growIsland, heightAt, seeded } from '../world'
import { newHands, settleHands, steer, steerWith, turn } from './hands'
import { lowAhead } from './hop'

/** You and one bot on open ground, twelve metres apart, the bot made to stand still. */
function range(touch: boolean) {
  const session = openSession({
    seed: 91650,
    random: seeded(4),
    settings: { seats: 2, skill: 'soft', time: 600, target: 99 },
  })
  const stage = { ...newStage(session), eyes: true }
  const hands = { ...newHands(), touch }
  play(session)
  stage.cues = tick(session, 1 / 60)
  settleHands(stage, hands)
  const you = mine(session)!
  const arrivedAt = hands.yaw
  const target = [...session.match.fighters.values()].find((one) => one !== you)!
  session.match.island = { ...session.match.island, covers: [] }
  target.kind = 'remote'
  target.safeUntil = 0
  const at = { x: you.body.x * 0.7, z: you.body.z * 0.7 }
  Object.assign(target.body, { ...at, y: heightAt(session.match.island.ground, at.x, at.z), vx: 0, vz: 0 })
  const bearing = Math.atan2(you.body.x - at.x, you.body.z - at.z)
  // The hill between you is not flat, so neither is the line to them.
  hands.pitch = Math.atan2(target.body.y + 1.1 - (you.body.y + 1.62), Math.hypot(at.x - you.body.x, at.z - you.body.z))
  const run = (seconds: number) => {
    let hits = 0
    for (let t = 0; t < seconds; t += 1 / 60) {
      steer(stage, hands, 1 / 60)
      stage.cues = tick(session, 1 / 60)
      settleHands(stage, hands)
      hits += stage.cues.filter((cue) => cue.type === 'hurt' && cue.by === you.id && cue.to === target.id).length
    }
    return hits
  }
  return { hands, you, bearing, arrivedAt, run }
}

describe('hands', () => {
  test('arrive looking inland, at whoever is standing there', () => {
    const { arrivedAt, bearing } = range(false)
    expect(Math.abs(arrivedAt - bearing)).toBeLessThan(0.01)
  })

  test('a mouse on somebody, with the button down, hits them', () => {
    const { hands, run } = range(false)
    hands.fire = true
    expect(run(1)).toBeGreaterThan(3)
  })

  test('a mouse that is off misses, and gets no help', () => {
    const { hands, run } = range(false)
    turn(hands, 60, 0)
    hands.fire = true
    expect(run(1)).toBe(0)
  })

  test('a thumb that is nearly on somebody is helped onto them and fires by itself', () => {
    const { hands, run } = range(true)
    turn(hands, 60, 0)
    expect(run(2)).toBeGreaterThan(3)
  })

  test('a thumb looking the other way is left alone', () => {
    const { hands, you, run } = range(true)
    hands.yaw += 2
    const { yaw } = hands
    expect(run(1)).toBe(0)
    expect(hands.yaw).toBe(yaw)
    expect(you.tally.shots).toBe(0)
  })
})

describe('one thumb', () => {
  test('up walks the way you are looking, sideways turns, and an unsteady thumb still walks straight', () => {
    const { hands, you, run } = range(true)
    hands.yaw += 2
    const facing = hands.yaw
    steerWith(hands, 0.15, -1)
    const from = { x: you.body.x, z: you.body.z }
    run(0.6)
    expect(hands.yaw).toBeCloseTo(facing, 5)
    const went = Math.atan2(from.x - you.body.x, from.z - you.body.z)
    expect(Math.abs(Math.atan2(Math.sin(went - facing), Math.cos(went - facing)))).toBeLessThan(0.25)

    steerWith(hands, 1, 0)
    run(0.5)
    // Right is yaw going down, as it is for the mouse.
    expect(hands.yaw).toBeLessThan(facing - 1)
    expect(hands.yaw).toBeGreaterThan(facing - 2)
  })

  test('only has to face somebody: up, down and the trigger are looked after', () => {
    const { hands, run } = range(true)
    hands.yaw += 0.3
    hands.pitch = 0.8
    expect(run(2)).toBeGreaterThan(3)
  })

  test('can steer away from somebody it was settled on', () => {
    const { hands, bearing, run } = range(true)
    run(0.5)
    steerWith(hands, 1, 0)
    run(1)
    expect(Math.abs(hands.yaw - bearing)).toBeGreaterThan(1)
  })

  test('comes back to level with nobody to look at', () => {
    const { hands, run } = range(true)
    hands.yaw += 2
    hands.pitch = 0.9
    run(2)
    expect(Math.abs(hands.pitch)).toBeLessThan(0.05)
  })

  test('hops what a jump clears, and not a cliff', () => {
    const island = growIsland(91650)
    const [spot] = island.spawns
    const body = bodyAt(spot.x, spot.y, spot.z)
    const block = (h: number) => ({
      ...island,
      covers: [{ kind: 'drum' as const, x: spot.x, z: spot.z - 2, y: spot.y - 1, r: 1.2, h: h + 1, turn: 0 }],
    })
    expect(lowAhead(block(1.2), body, 0)).toBe(true)
    expect(lowAhead(block(4), body, 0)).toBe(false)
    expect(lowAhead(block(1.2), { ...body, grounded: false }, 0)).toBe(false)
  })
})
