import type { Price } from './goods'

/**
 * Who fights: on the ground and above it.
 *
 * On the ground a trooper shoots, a blade runs in, a sniper outranges both and
 * a walker takes walls apart. In orbit it goes in a circle: frigates burn
 * fighters, fighters swarm cruisers, cruisers break frigates. A dropship is a
 * barn door with ten seats in it, and it is how a planet is taken. A miner has a
 * drill, not a gun, and works the asteroids in ./rocks.
 */
export type Force = {
  name: string
  does: string
  price: Price
  secs: number
  hp: number
  damage: number
  /** Seconds between shots. */
  every: number
  range: number
  speed: number
  /** Places it takes up in the empire's muster. */
  weight: number
  keep?: number
}

export const TROOPS = {
  trooper: { name: 'Trooper', does: 'Cheap, and there are always more.', price: { gold: 18, wood: 10 }, secs: 4, hp: 42, damage: 6, every: 0.8, range: 3.2, speed: 1.7, weight: 1 },
  blade: { name: 'Blade', does: 'Fast, armoured, and has to get close.', price: { gold: 26, metal: 14 }, secs: 5, hp: 98, damage: 14, every: 0.9, range: 1.1, speed: 2.2, weight: 1 },
  sniper: { name: 'Sniper', does: 'Very far, very slowly, very thin.', price: { gold: 36, wood: 20, metal: 8 }, secs: 7, hp: 30, damage: 22, every: 1.9, range: 7, speed: 1.4, weight: 1 },
  walker: { name: 'Walker', does: 'Takes buildings apart. Needs a level 2 citadel.', price: { gold: 90, stone: 40, metal: 70 }, secs: 14, hp: 340, damage: 44, every: 2.2, range: 4.6, speed: 1, weight: 3, keep: 2 },
} as const satisfies Record<string, Force>
export type TroopKind = keyof typeof TROOPS
export const TROOP_KINDS = Object.keys(TROOPS) as TroopKind[]
/** How much of a hit a building feels. */
export const AGAINST_WALLS: Record<TroopKind, number> = { trooper: 0.6, blade: 0.9, sniper: 0.2, walker: 3 }

export const SHIPS = {
  fighter: { name: 'Fighter', does: 'Swarms cruisers.', price: { gold: 25, wood: 20, metal: 30 }, secs: 7, hp: 62, damage: 6, every: 0.5, range: 5, speed: 7, weight: 1 },
  frigate: { name: 'Frigate', does: 'Burns fighters.', price: { gold: 60, wood: 60, metal: 70 }, secs: 14, hp: 250, damage: 20, every: 1.1, range: 8, speed: 3.6, weight: 2 },
  cruiser: { name: 'Cruiser', does: 'Breaks frigates. Needs a level 3 citadel.', price: { gold: 170, stone: 80, metal: 220 }, secs: 30, hp: 820, damage: 72, every: 2.3, range: 12, speed: 2.2, weight: 5, keep: 3 },
  dropship: { name: 'Dropship', does: 'Carries ten troops to somebody else’s planet.', price: { gold: 35, wood: 70, metal: 45 }, secs: 12, hp: 230, damage: 4, every: 1, range: 4, speed: 3.6, weight: 2 },
  miner: { name: 'Miner', does: 'Drills asteroids and hauls what is in them home, over and over.', price: { gold: 40, wood: 40, metal: 30 }, secs: 10, hp: 170, damage: 2, every: 1, range: 4, speed: 3.4, weight: 1 },
} as const satisfies Record<string, Force>
export type ShipKind = keyof typeof SHIPS
export const SHIP_KINDS = Object.keys(SHIPS) as ShipKind[]
export const SEATS = 10

const CIRCLE: Partial<Record<`${ShipKind}>${ShipKind}`, number>> = {
  'fighter>cruiser': 1.8,
  'fighter>frigate': 0.7,
  'frigate>fighter': 1.7,
  'frigate>cruiser': 0.7,
  'cruiser>frigate': 1.5,
  'cruiser>fighter': 0.35,
}
export const matchup = (from: ShipKind, to: ShipKind): number => CIRCLE[`${from}>${to}`] ?? 1

export type ForceKind = TroopKind | ShipKind
export const isShip = (kind: ForceKind): kind is ShipKind => kind in SHIPS
export const isForce = (kind: unknown): kind is ForceKind => typeof kind === 'string' && (Object.hasOwn(SHIPS, kind) || Object.hasOwn(TROOPS, kind))
export const forceOf = (kind: ForceKind): Force => (isShip(kind) ? SHIPS[kind] : TROOPS[kind])

/** One number for how much of a fight something is, for lords and for the odds shown to you. */
export function mightOf(kind: ForceKind, hp?: number): number {
  const force = forceOf(kind)
  return Math.sqrt(((hp ?? force.hp) * force.damage) / force.every) / 10
}
