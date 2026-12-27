import type { XpSocket } from '@kxb/xp/host'
import type { HereWord } from './wire'

/**
 * Who is in the room, and which one of them is running the court.
 *
 * Pity Heist's election: the lowest id among everybody who is awake and
 * settled, worked out by each client alone from who it has heard. No message
 * to lose, nobody to wait for. And as there, somebody who walks into a case in
 * progress has to have been told how it stands before they may run it.
 */
const SILENT = 2.6
const SETTLE = 1.1
/** A gap this long is not a slow timer, it is a phone that was in a pocket. */
const ASLEEP = 1.9
/**
 * How long somebody may be quiet before the court stops waiting for them. Much
 * longer than it takes to lose the job of running it: people answer a message
 * halfway through an excuse, and nobody should be skipped for that.
 */
const AWAY = 14

type Peer = { heardAt: number; settled: boolean; name: string }

export type Link = {
  me: string
  socket: XpSocket
  /** This client's own clock, running from when it joined. */
  clock: number
  settledAt: number
  /** Has been told how the court stands, since it last woke up. */
  told: boolean
  peers: Map<string, Peer>
  hereAt: number
  courtAt: number
  /** What the last word about me, and about the court, came down to. */
  said: string
  stands: string
}

export const newLink = (me: string, socket: XpSocket): Link => ({
  me, socket, clock: 0, settledAt: SETTLE, told: false, peers: new Map(), hereAt: 0, courtAt: 0, said: '', stands: '',
})

export function wind(link: Link, elapsed: number): void {
  link.clock += elapsed
  if (elapsed <= ASLEEP) return
  link.settledAt = link.clock + SETTLE
  link.told = false
  // It was us who heard nothing, not they who said nothing.
  for (const peer of link.peers.values()) peer.heardAt = link.clock
}

const heard = (link: Link, peer: Peer, within: number): boolean => link.clock - peer.heardAt < within
export const isAwake = (link: Link, id: string): boolean => {
  const peer = link.peers.get(id)
  return peer !== undefined && heard(link, peer, SILENT)
}

export const settled = (link: Link): boolean =>
  link.clock >= link.settledAt && (link.told || ![...link.peers.values()].some((peer) => peer.settled && heard(link, peer, SILENT)))

export function heardFrom(link: Link, word: HereWord): void {
  link.peers.set(word.from, { heardAt: link.clock, settled: word.settled, name: word.name })
}

/** Whoever runs the court, or null while nobody has been here long enough to. */
export function ownerOf(link: Link): string | null {
  let lowest = settled(link) ? link.me : null
  for (const [id, peer] of link.peers) if (peer.settled && heard(link, peer, SILENT) && (lowest === null || id < lowest)) lowest = id
  return lowest
}

export const others = (link: Link): { id: string; name: string }[] =>
  [...link.peers].filter(([, peer]) => heard(link, peer, AWAY)).map(([id, peer]) => ({ id, name: peer.name }))
