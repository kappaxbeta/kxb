/** Who can be sent. They are called guests, because they have been invited. */
export type GuestKind = 'skater' | 'mannequin' | 'dolphin' | 'sax' | 'limo' | 'manager'

export type GuestRule = {
  name: string
  does: string
  /** In hype. */
  cost: number
  hp: number
  /** Cells a second. */
  pace: number
  /** Lights it puts out when it gets there. */
  bite: number
  /** Coins the builder gets for it. */
  worth: number
  /** Taken off every hit that does not pierce. */
  armour: number
  flies?: boolean
  /** Hit points a second, to everybody close. */
  heals?: number
  /** Not in the mood before this hour of the night. */
  from: number
  /** How much of a slowdown or a rewind it feels. */
  feels: number
}

export const GUESTS: Record<GuestKind, GuestRule> = {
  skater: { name: 'SKATER', does: 'Fast and fragile.', cost: 9, hp: 34, pace: 2.4, bite: 1, worth: 3, armour: 0, from: 0, feels: 1 },
  mannequin: { name: 'MANNEQUIN', does: 'Just keeps walking.', cost: 14, hp: 115, pace: 1.15, bite: 1, worth: 5, armour: 0, from: 0, feels: 1 },
  dolphin: { name: 'DOLPHIN', does: 'Flies straight over the road.', cost: 26, hp: 58, pace: 1, bite: 1, worth: 8, armour: 0, flies: true, from: 1, feels: 1 },
  sax: { name: 'SAXOPHONE', does: 'Heals everybody near it.', cost: 32, hp: 190, pace: 1.1, bite: 1, worth: 11, armour: 0, heals: 13, from: 1, feels: 1 },
  limo: { name: 'LIMO', does: 'Armoured. Shrugs off small hits.', cost: 48, hp: 580, pace: 0.85, bite: 3, worth: 16, armour: 7, from: 2, feels: 1 },
  manager: { name: 'MANAGER', does: 'Enormous. Wants to speak to you.', cost: 150, hp: 3000, pace: 0.6, bite: 8, worth: 50, armour: 4, from: 3, feels: 0.5 },
}
export const GUEST_KINDS = Object.keys(GUESTS) as GuestKind[]
export const HEAL_REACH = 1.7
