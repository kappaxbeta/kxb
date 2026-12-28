import { spoken } from '@kxb/tongue'
import { here, mySide, type Session } from '../net'
import {
  coinsPerSecond, dawnOf, GUEST_KINDS, HOUR, CALM, HZ, NIGHT, hypePerSecond, hypeRoom, refundOf, sendRefusal, secondsOf, TOWER_KINDS, TOWERS, upgradeCost, GUESTS, REWIND_EVERY, GLITCH_EVERY,
  type Game, type GuestKind, type Side, type Tally, type TowerKind,
} from '../sim'

/** The night as the screens need it: a small flat copy, taken a few times a second and compared before anything is redrawn. */
export type View = {
  side: Side | null
  clock: string
  dawn: number
  calm: number
  lights: number
  /** What I have to spend, what I can hold, and how fast it comes. */
  purse: number
  room: number
  rate: number
  trick: number
  trickEvery: number
  towers: { kind: TowerKind; cost: number; can: boolean }[]
  guests: { kind: GuestKind; cost: number; can: boolean; from: number | null }[]
  chosen: { id: number; kind: TowerKind; level: number; more: number | null; can: boolean; refund: number; fallen: number } | null
  names: [string, string]
  computers: [boolean, boolean]
  company: string[]
  paused: boolean
  speed: number
  seconds: number
  tally: Tally
  upgraded: boolean
  crowd: number
  winner: Side | null
  /** Over before the sun or the dark decided it: somebody handed it over. */
  gaveUp: boolean
}

/** A quarter of an hour at a time, the way a video recorder would if it had any sense. */
export function clockOf(game: Game): string {
  const minutes = Math.max(0, ((secondsOf(game) - CALM) / HOUR) * 60)
  const hour = Math.floor(minutes / 60)
  const past = String(Math.floor(minutes % 60)).padStart(2, '0')
  return spoken() === 'de' ? `${hour}:${past}` : `${hour === 0 ? 12 : hour}:${past} AM`
}

/** A decimal, with the comma German has there. */
export const comma = (decimal: string): string => (spoken() === 'de' ? decimal.replace('.', ',') : decimal)

export function readView(session: Session, chosen: number | null): View | null {
  const { game } = session
  if (!game) return null
  const side = mySide(session)
  const tower = game.towers.find((one) => one.id === chosen)
  const more = tower ? upgradeCost(tower.kind, tower.level) : null
  const purse = side === 1 ? game.hype : game.coins
  const hour = Math.max(0, Math.floor((secondsOf(game) - CALM) / HOUR))
  return {
    side,
    clock: clockOf(game),
    dawn: Math.round(dawnOf(game) * 200) / 200,
    calm: Math.max(0, Math.ceil(CALM - secondsOf(game))),
    lights: game.lights,
    purse: Math.floor(purse),
    room: side === 1 ? hypeRoom(game) : 0,
    rate: Math.round((side === 1 ? hypePerSecond(game) : coinsPerSecond(game)) * 10) / 10,
    trick: Math.ceil(game.tricks[side ?? 0]),
    trickEvery: side === 1 ? GLITCH_EVERY : REWIND_EVERY,
    towers: TOWER_KINDS.map((kind) => ({ kind, cost: TOWERS[kind].cost, can: game.coins >= TOWERS[kind].cost })),
    guests: GUEST_KINDS.map((kind) => ({ kind, cost: GUESTS[kind].cost, can: sendRefusal(game, kind) === null, from: GUESTS[kind].from > hour ? GUESTS[kind].from : null })),
    chosen: tower ? { id: tower.id, kind: tower.kind, level: tower.level, more, can: more !== null && game.coins >= more, refund: refundOf(tower.kind, tower.level), fallen: tower.fallen } : null,
    names: [game.chairs[0].name, game.chairs[1].name],
    computers: [game.chairs[0].person === null, game.chairs[1].person === null],
    company: here(session).map(([, one]) => one.name),
    paused: session.paused,
    speed: session.speed,
    seconds: Math.floor(secondsOf(game)),
    tally: { ...game.tally },
    upgraded: game.towers.some((one) => one.level > 1),
    crowd: game.guests.length,
    winner: game.winner,
    gaveUp: game.winner === 0 ? game.tick < NIGHT * HZ : game.winner === 1 && game.lights > 0,
  }
}
