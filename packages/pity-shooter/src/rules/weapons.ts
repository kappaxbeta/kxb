/**
 * The guns, as numbers.
 *
 * Everybody always has the blaster, and it never runs out: the worst thing
 * that can happen to you in this game is a bad gun, never no gun. The other
 * three are found lying about, hold a handful of shots, and each beats the
 * blaster at exactly one distance - the scatter up close, the rail across the
 * island, the lobber over the hill neither of the others can see past.
 */

export const SPECIALS = ['scatter', 'rail', 'lobber'] as const
export const WEAPONS = ['blaster', ...SPECIALS] as const
export type WeaponKind = (typeof WEAPONS)[number]

export type Weapon = {
  name: string
  /** Per pellet; for the lobber, at the very middle of the blast. */
  damage: number
  /** What a shot to the head multiplies that by. */
  head: number
  /** Seconds between shots. */
  wait: number
  pellets: number
  /** Radians a pellet may wander. */
  spread: number
  range: number
  /** Shots in one pickup. Infinity for the one you are born with. */
  ammo: number
  /** Whether holding the trigger keeps it firing. */
  auto: boolean
  /** Thrown rather than fired: metres a second, and how wide it goes off. */
  lob?: { speed: number; gravity: number; blast: number }
  /** How hard it kicks the hand and the camera, 0 to 1. */
  kick: number
}

export const ARSENAL: Record<WeaponKind, Weapon> = {
  blaster: {
    name: 'BLASTER',
    damage: 14,
    head: 1.7,
    wait: 0.15,
    pellets: 1,
    spread: 0.011,
    range: 95,
    ammo: Infinity,
    auto: true,
    kick: 0.18,
  },
  scatter: {
    name: 'SCATTER',
    damage: 10,
    head: 1.4,
    wait: 0.8,
    pellets: 10,
    spread: 0.075,
    range: 30,
    ammo: 9,
    auto: true,
    kick: 0.75,
  },
  rail: {
    name: 'RAIL',
    damage: 82,
    head: 1.6,
    wait: 1.25,
    pellets: 1,
    spread: 0,
    range: 150,
    ammo: 6,
    auto: false,
    kick: 1,
  },
  lobber: {
    name: 'LOBBER',
    damage: 95,
    head: 1,
    wait: 0.95,
    pellets: 1,
    spread: 0.01,
    range: 80,
    ammo: 7,
    auto: true,
    lob: { speed: 27, gravity: 15, blast: 5 },
    kick: 0.6,
  },
}

export const isWeapon = (kind: unknown): kind is WeaponKind =>
  typeof kind === 'string' && (WEAPONS as readonly string[]).includes(kind)
