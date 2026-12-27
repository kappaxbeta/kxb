import { think } from '../minds'
import { look, shoot } from './fight'
import { coinsPerSecond, hypePerSecond, hypeRoom } from './income'
import { CALM, DT, HOURS, hourOf, NIGHT, secondsOf, type Cue, type Game, type Side } from './state'
import { walk } from './walk'

/** A tenth of a second. The same night always takes the same step. */
export function step(game: Game): Cue[] {
  const cues: Cue[] = []
  if (game.winner !== null) return cues
  const before = hourOf(game)
  game.tick += 1
  const hour = hourOf(game)
  if (hour !== before && hour < HOURS) cues.push({ type: 'hour', hour })
  game.coins += coinsPerSecond(game) * DT
  // Sympathy may overfill the room; only what is earned stops at the door.
  const room = hypeRoom(game)
  if (game.hype < room) game.hype = Math.min(room, game.hype + hypePerSecond(game) * DT)
  game.tricks[0] = Math.max(0, game.tricks[0] - DT)
  game.tricks[1] = Math.max(0, game.tricks[1] - DT)
  if (secondsOf(game) >= CALM) {
    walk(game, look(game), cues)
    if (game.lights <= 0) return end(game, 1, cues)
    game.guests = game.guests.filter((one) => one.hp > 0)
    shoot(game, look(game), cues)
    game.guests = game.guests.filter((one) => one.hp > 0)
  }
  if (secondsOf(game) >= NIGHT) return end(game, 0, cues)
  for (const side of [0, 1] as const) if (game.chairs[side].person === null) think(game, side, cues)
  return cues
}

function end(game: Game, winner: Side, cues: Cue[]): Cue[] {
  game.winner = winner
  game.guests = game.guests.filter((one) => one.hp > 0)
  cues.push({ type: 'over', winner })
  return cues
}
