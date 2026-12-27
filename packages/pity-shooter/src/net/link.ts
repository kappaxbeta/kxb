import type { XpSocket } from '@kxb/xp/host'
import type { StateWord } from './wire'

/**
 * Who is in the room, and which one of them is running it.
 *
 * ---------------------------------------------------------------------------
 * An election with no messages in it
 * ---------------------------------------------------------------------------
 * The owner is the lowest id among everybody who is awake and settled. Each
 * client works it out alone from who it has heard lately, so there is nothing
 * to lose and nobody to wait for: when the owner closes their laptop, the next
 * one notices the silence and simply carries on.
 *
 * `settled` is the part that took thinking about. Somebody who has just walked
 * in may well have the lowest id, and knows nothing: if they owned the room at
 * once they would announce an empty lobby over a match in its last minute. So
 * a client listens for a moment before it may own anything - and does the same
 * again whenever it wakes up, because a tab in the background stops ticking
 * and comes back to a match that went on without it.
 */

/** Seconds of silence before somebody stops counting. Many packets, so a hiccup is not a departure. */
const SILENT = 2.6
const SETTLE = 1.1
/** A frame this long is not a slow frame, it is a tab that was asleep. */
const ASLEEP = 1.5

type Peer = { heardAt: number; settled: boolean; name: string }

export type Link = {
  me: string
  socket: XpSocket
  /** This client's own clock, running from when it joined. */
  clock: number
  settledAt: number
  peers: Map<string, Peer>
  stateAt: number
  matchAt: number
  askAt: number
  /** How many more times to say our tallies after the whistle, and when next. */
  tellTallies: number
  tallyAt: number
}

export const newLink = (me: string, socket: XpSocket): Link => ({
  me,
  socket,
  clock: 0,
  settledAt: SETTLE,
  peers: new Map(),
  stateAt: 0,
  matchAt: 0,
  askAt: 0,
  tellTallies: 0,
  tallyAt: 0,
})

export function wind(link: Link, elapsed: number): void {
  link.clock += elapsed
  if (elapsed > ASLEEP) link.settledAt = link.clock + SETTLE
}

export const settled = (link: Link): boolean => link.clock >= link.settledAt

export function heardFrom(link: Link, word: StateWord): void {
  link.peers.set(word.from, { heardAt: link.clock, settled: word.settled, name: word.name })
}

const awake = (link: Link, peer: Peer): boolean => link.clock - peer.heardAt < SILENT

export const isAwake = (link: Link, id: string): boolean => {
  const peer = link.peers.get(id)
  return peer !== undefined && awake(link, peer)
}

/** The one running the room, or null while nobody has been here long enough to. */
export function ownerOf(link: Link): string | null {
  let lowest = settled(link) ? link.me : null
  for (const [id, peer] of link.peers) {
    if (peer.settled && awake(link, peer) && (lowest === null || id < lowest)) lowest = id
  }
  return lowest
}

/** Everybody else who is here, reading the cover or not. */
export const othersHere = (link: Link): { id: string; name: string }[] =>
  [...link.peers].filter(([, peer]) => awake(link, peer)).map(([id, peer]) => ({ id, name: peer.name }))
