import { COMPUTERS, type Game, type Side } from '../sim'
import { here, type Session } from './session'
import type { Sit } from './wire'

/**
 * Who sits where. The computer takes a chair the moment nobody is in it, and
 * gives it up to whoever walks in next. Said out loud like any other deed,
 * because an empty chair thinks and a taken one does not.
 */
export function seatEverybody(session: Session, game: Game): void {
  const people = new Map([[session.me.id, session.me.name], ...here(session).map(([id, { name }]) => [id, name] as [string, string])])
  const change = (side: Side, person: string | null, name: string) => {
    const deed: Sit = { do: 'sit', side, person, name }
    sit(game, deed)
    session.deeds.push([game.tick, -1, deed])
  }
  game.chairs.forEach((chair, side) => {
    if (chair.person !== null && !people.has(chair.person)) change(side as Side, null, COMPUTERS[side as Side])
  })
  const standing = [...people].filter(([id]) => !game.chairs.some((one) => one.person === id)).sort(([a], [b]) => (a < b ? -1 : 1))
  game.chairs.forEach((chair, side) => {
    if (chair.person !== null) return
    const next = standing.shift()
    if (next) change(side as Side, next[0], next[1])
  })
}

export function sit(game: Game, { side, person, name }: Sit): void {
  const chair = game.chairs[side]
  if (!chair) return
  chair.person = typeof person === 'string' ? person : null
  chair.name = String(name).slice(0, 24)
  // Straight to work, rather than owing every thought it would have had.
  chair.thinks = game.tick + 10
}
