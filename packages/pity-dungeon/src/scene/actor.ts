import type { BeastKind, Habit, Spot } from '../rules'
import { X, Z } from './place'

/**
 * Somebody on the floor, as drawn: always a little behind where the rules have
 * already put them, and with a body that hops, lunges, flinches and goes out.
 */
export type Actor = {
  id: number
  kind: BeastKind | 'you' | 'ghost'
  habit?: Habit
  x: number
  z: number
  from: { x: number; z: number }
  to: { x: number; z: number }
  /** 0 to 1 along the way there. */
  along: number
  pace: number
  turn: number
  face: number
  lunge: { x: number; z: number; left: number }
  hit: number
  /** Seconds since it was knocked out, or -1. */
  gone: number
  born: number
  /** For a ghost: how ready it is, eased. */
  ready: number
  /** For a ghost: how far it has moved over for somebody on its tile. */
  aside: number
}

export const HOP = 0.13

export function newActor(id: number, kind: Actor['kind'], at: Spot, habit?: Habit): Actor {
  const spot = { x: X(at.x), z: Z(at.y) }
  return { id, kind, habit, ...spot, from: { ...spot }, to: { ...spot }, along: 1, pace: HOP, turn: 0, face: 0, lunge: { x: 0, z: 0, left: 0 }, hit: 0, gone: -1, born: 0, ready: 0, aside: 0 }
}

export function sendTo(actor: Actor, at: Spot, pace = HOP): void {
  const to = { x: X(at.x), z: Z(at.y) }
  if (to.x === actor.to.x && to.z === actor.to.z) return
  actor.from = { x: actor.x, z: actor.z }
  actor.to = to
  actor.along = 0
  actor.pace = pace
  look(actor, to)
}

export function lungeAt(actor: Actor, at: Spot): void {
  const [x, z] = [X(at.x) - actor.to.x, Z(at.y) - actor.to.z]
  const far = Math.hypot(x, z) || 1
  actor.lunge = { x: x / far, z: z / far, left: 1 }
  look(actor, { x: X(at.x), z: Z(at.y) })
}

function look(actor: Actor, to: { x: number; z: number }): void {
  const [x, z] = [to.x - actor.to.x || to.x - actor.from.x, to.z - actor.to.z || to.z - actor.from.z]
  if (x || z) actor.face = Math.atan2(x, z)
}

export function moveOn(actor: Actor, dt: number): void {
  actor.along = Math.min(1, actor.along + dt / actor.pace)
  const share = 1 - (1 - actor.along) ** 2
  actor.x = actor.from.x + (actor.to.x - actor.from.x) * share
  actor.z = actor.from.z + (actor.to.z - actor.from.z) * share
  actor.lunge.left = Math.max(0, actor.lunge.left - dt / 0.16)
  actor.hit = Math.max(0, actor.hit - dt * 5)
  actor.born = Math.min(1, actor.born + dt * 5)
  if (actor.gone >= 0) actor.gone += dt
  const off = Math.atan2(Math.sin(actor.face - actor.turn), Math.cos(actor.face - actor.turn))
  actor.turn += off * (1 - Math.exp(-dt * 18))
}

/** How far out of its place a lunge has it. */
export const leanOf = ({ lunge }: Actor): number => Math.sin(lunge.left * Math.PI) * 0.42
export const hopOf = ({ along }: Actor): number => Math.sin(Math.min(1, along) * Math.PI) * 0.16
