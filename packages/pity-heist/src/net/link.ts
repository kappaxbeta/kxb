import type { XpSocket } from '@kxb/xp/host'
import type { HereWord } from './wire'

/**
 * Who is in the room, and which one of them is running the night.
 *
 * Pity Shooter's election: the lowest id among everybody who is awake and
 * settled, worked out by each client alone from who it has heard. There is no
 * message to lose and nobody to wait for.
 *
 * `settled` is stricter here. Somebody who walks into a night in progress may
 * have the lowest id and know nothing, and a lobby announced over a heist is
 * a heist gone. So where there is somebody to hear it from, a client also has
 * to have *heard* the night before it may run it.
 */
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
  /** Has been told how the night stands, since it last woke up. */
  told: boolean
  peers: Map<string, Peer>
  hereAt: number
  nightAt: number
  /** What the last word about me, and about a heist at rest, came down to. */
  said: string
  stands: string
}

export const newLink = (me: string, socket: XpSocket): Link => ({
  me, socket, clock: 0, settledAt: SETTLE, told: false, peers: new Map(), hereAt: 0, nightAt: 0, said: '', stands: '',
})

export function wind(link: Link, elapsed: number): void {
  link.clock += elapsed
  if (elapsed <= ASLEEP) return
  link.settledAt = link.clock + SETTLE
  link.told = false
  // It was us who heard nothing, not they who said nothing.
  for (const peer of link.peers.values()) peer.heardAt = link.clock
}

const awake = (link: Link, peer: Peer): boolean => link.clock - peer.heardAt < SILENT
export const isAwake = (link: Link, id: string): boolean => {
  const peer = link.peers.get(id)
  return peer !== undefined && awake(link, peer)
}

export const settled = (link: Link): boolean =>
  link.clock >= link.settledAt && (link.told || ![...link.peers.values()].some((peer) => peer.settled && awake(link, peer)))

export function heardFrom(link: Link, word: HereWord): void {
  link.peers.set(word.from, { heardAt: link.clock, settled: word.settled, name: word.name })
}

/** Whoever runs the night, or null while nobody has been here long enough to. */
export function ownerOf(link: Link): string | null {
  let lowest = settled(link) ? link.me : null
  for (const [id, peer] of link.peers) if (peer.settled && awake(link, peer) && (lowest === null || id < lowest)) lowest = id
  return lowest
}

export const others = (link: Link): { id: string; name: string }[] =>
  [...link.peers].filter(([, peer]) => awake(link, peer)).map(([id, peer]) => ({ id, name: peer.name }))
