/**
 * The homestead - the purse, and the two-and-a-half places it pays for.
 *
 * Every number on this wire is a *derived* answer - ambience, comfort, what
 * the cafe can actually cook - computed on the server from the rules packages,
 * never the inputs those rules run on. An installed app is a build from March
 * (see the contract barrel's note on why the version is in the path), and a
 * rule it re-derived for itself from raw inventory would be wrong for as long
 * as that phone lives: the day ambience's formula changes, every native build
 * still running the old one silently disagrees with the web tab next to it.
 * So the server runs the rules once and hands over the answer; a phone that
 * cannot recompute `worth` also cannot get it wrong.
 *
 * What is deliberately absent: the lunch rush. Customers queueing, what is
 * sitting on a station, and the clock ticking toward close all live only in
 * the browser tab simulating that café - they are a live simulation, not a
 * fact worth a round trip, and nothing server-side could answer them from
 * anyway. The server holds the room and the till - the shape of what has been
 * bought and how much it is worth - so that is what this wire carries.
 */

export type HomesteadDoor = 'open' | 'knock' | 'closed'

export interface HomesteadPurse {
  coins: number
  /** Customers served, all time. */
  served: number
  /** Coins earned, all time - spending does not shrink it. */
  earned: number
  /** Whether visitors walk in, knock, or find it shut. */
  door: HomesteadDoor
}

export interface CafeReport {
  /** Floor bought, counted in tiles. */
  tiles: number
  seats: number
  /** The station kinds owned, so a phone can say what the kitchen has. */
  stations: string[]
  /** What this cafe can actually cook, priced as the till charges it. */
  menu: { name: string; price: number }[]
  ambience: number
  /** Pieces of furniture standing in it. */
  props: number
}

export interface HomeReport {
  comfort: number
  /** What the whole place would fetch, sold back. */
  worth: number
  props: number
  /** The themed rooms in it, by theme name. */
  rooms: string[]
}

export interface NeighbourSummary {
  name: string
  door: HomesteadDoor
  served: number
}

export interface HomesteadResponse {
  /**
   * False until the first visit from a browser founds it. Everything below is
   * zeros and empty rooms then - reading must never found one, because a purse
   * that springs into being when somebody glances at it is a write dressed as
   * a read.
   */
  founded: boolean
  purse: HomesteadPurse
  cafe: CafeReport
  home: HomeReport
  /** The garden shares the house's shape - comfort, worth, and what stands in it. */
  garden: HomeReport
  /** Everybody else here with a homestead of their own. */
  neighbours: NeighbourSummary[]
}
