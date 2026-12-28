import { mine, othersHere, settled, type Session } from '../net'
import { spoken } from '@kxb/tongue'
import { called, t } from '../german'
import {
  ARSENAL,
  giftFor,
  ranked,
  secondsLeft,
  TIMED,
  type Phase,
  type Settings,
  type TimedKind,
  type WeaponKind,
} from '../rules'
import { tintOf } from '../scene'

/**
 * The match as the screens need it: a small plain copy, taken a dozen times a
 * second, so React compares numbers and never holds the live match.
 */

export type Row = { id: string; name: string; tint: string; score: number; deaths: number; own: boolean; bot: boolean }

export type View = {
  phase: Phase
  code: string
  island: string
  land: string
  settings: Settings
  /** Whole seconds left. */
  left: number
  alive: boolean
  /** Whole seconds until you are back, while you are not. */
  back: number
  health: number
  shield: number
  pity: number
  gift: string | null
  holding: WeaponKind
  special: WeaponKind | null
  ammo: number
  /** Each timed booster that is running, and seconds left to a tenth. */
  boosts: { kind: TimedKind; left: number }[]
  rows: Row[]
  winner: string | null
  owner: boolean
  settled: boolean
  /** Everybody else in the room, on the island or still on the cover. */
  others: string[]
  zoomed: boolean
}

export function readView(session: Session, zoom = 0): View {
  const { match, link } = session
  const you = mine(session)
  return {
    phase: match.phase,
    code: match.island.code,
    island: match.island.name,
    land: match.island.land,
    settings: match.settings,
    left: Math.max(0, Math.ceil(match.endsAt - match.now)),
    alive: you?.alive ?? false,
    back: you && !you.alive ? Math.max(1, Math.ceil(you.backAt - match.now)) : 0,
    health: Math.max(0, Math.ceil(you?.health ?? 0)),
    shield: Math.ceil(you?.shield ?? 0),
    pity: you?.pity ?? 0,
    gift: you && !you.alive ? (giftFor(you.pity)?.words ?? null) : null,
    holding: you?.holding ?? 'blaster',
    special: you?.special ?? null,
    ammo: you?.ammo ?? 0,
    boosts: you
      ? TIMED.flatMap((kind) => {
          const left = Math.round(secondsLeft(you, kind, match.now) * 10) / 10
          return left > 0 ? [{ kind, left }] : []
        })
      : [],
    rows: ranked(match).map((fighter) => {
      const own = session.playing && fighter.id === session.me.id
      return {
        id: fighter.id,
        name: own ? t('YOU') : called(fighter.name.toUpperCase(), fighter.isBot),
        tint: tintOf(fighter.id, own),
        score: fighter.score,
        deaths: fighter.deaths,
        own,
        bot: fighter.isBot,
      }
    }),
    winner: match.winner,
    owner: match.owner,
    settled: link ? settled(link) : true,
    others: link ? othersHere(link).map((other) => called(other.name || 'SOMEONE')) : [],
    zoomed: zoom > 0.5,
  }
}

export const same = (a: View, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

/** A decimal, with the comma German has there. */
export const comma = (decimal: string): string => (spoken() === 'de' ? decimal.replace('.', ',') : decimal)

export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const shotsOf = (view: Pick<View, 'holding' | 'ammo'>): string =>
  ARSENAL[view.holding].ammo === Infinity ? '∞' : String(view.ammo)
