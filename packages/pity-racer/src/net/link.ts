import type { XpSocket } from '@kxb/xp/host'

/**
 * Who is in the room, and which one of them is running it.
 *
 * The same election Pity Shooter holds, with no messages in it: the owner is
 * the lowest id among everybody awake and settled, and each client works that
 * out alone from who it has heard lately. When the owner closes the laptop the
 * next one notices the silence and carries on.
 *
 * `settled` is for somebody who has just walked in. They may well have the
 * lowest id, and know nothing; owning the room at once they would announce an
 * empty lobby over a race on its last lap. So a client listens for a moment
 * first, and again whenever its tab has been asleep.
 */

const SILENT = 2.6
const SETTLE = 1.1
/** A frame this long is not a slow frame, it is a tab that was in the background. */
const ASLEEP = 1.5

type Peer = {
  heardAt: number
  settled: boolean
  name: string
  /** Whether they are driving their own car, or have left it to whoever owns the room. */
  driving: boolean
}

export type Link = {
  me: string
  socket: XpSocket
  /** This client's own clock, running from when it joined. */
  clock: number
  settledAt: number
  peers: Map<string, Peer>
  stateAt: number
  raceAt: number
  askAt: number
}

export const newLink = (me: string, socket: XpSocket): Link => ({
  me,
  socket,
  clock: 0,
  settledAt: SETTLE,
  peers: new Map(),
  stateAt: 0,
  raceAt: 0,
  askAt: 0,
})

export function wind(link: Link, elapsed: number): void {
  link.clock += elapsed
  if (elapsed > ASLEEP) link.settledAt = link.clock + SETTLE
}

export const settled = (link: Link): boolean => link.clock >= link.settledAt

const awake = (link: Link, peer: Peer | undefined): peer is Peer => peer !== undefined && link.clock - peer.heardAt < SILENT

export const isDriving = (link: Link, id: string): boolean => {
  const peer = link.peers.get(id)
  return awake(link, peer) && peer.driving
}

export function ownerOf(link: Link): string | null {
  let lowest = settled(link) ? link.me : null
  for (const [id, peer] of link.peers) {
    if (peer.settled && awake(link, peer) && (lowest === null || id < lowest)) lowest = id
  }
  return lowest
}

export const othersHere = (link: Link): { id: string; name: string }[] =>
  [...link.peers].filter(([, peer]) => awake(link, peer)).map(([id, peer]) => ({ id, name: peer.name }))
