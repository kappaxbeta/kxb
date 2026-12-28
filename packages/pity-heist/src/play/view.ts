import { called } from '../german'
import { codeOf, LOOT, type LootKind } from '../night'
import { mine, nightOf, poseOf, type Session } from '../net'
import { carried, LEAST, onMat, PICK, won, type Ending, type Job } from '../rules'

/** A small still copy of the night for React, taken ten times a second and only handed on when it differs. */
export type Person = { id: string; name: string; jobs: Job[]; me: boolean; held: boolean; biscuits: number; hauled: number; x: number; y: number }
export type View = {
  phase: 'lobby' | 'night' | 'done'
  seed: number
  serial: number
  code: string
  people: Person[]
  /** Null for a fifth person, who can only watch. */
  jobs: Job[] | null
  carrying: LootKind | null
  held: boolean
  lock: number
  clock: string
  /** The last half minute of a night has a clock of its own. */
  alarm: number
  alert: number
  bank: number
  need: number
  leaving: boolean
  enough: boolean
  bags: { kind: LootKind; out: boolean; x: number; y: number }[]
  open: boolean[]
  ending: Ending | ''
  won: boolean
  everybodyOut: boolean
  biscuits: number
}

const near = (value: number): number => Math.round(value * 2) / 2

export function readView(session: Session): View {
  const { heist } = session
  const night = nightOf(session)
  const me = mine(session)
  const has = me ? carried(heist, me.id) : -1
  const left = Math.ceil(heist.left)
  return {
    phase: heist.phase,
    seed: heist.seed,
    serial: heist.serial,
    code: codeOf(heist.seed),
    people: heist.thieves.map((one) => {
      const { x, y } = poseOf(session, one)
      return { id: one.id, name: called(one.name), jobs: one.jobs, me: one === me, held: one.held >= 0, biscuits: one.biscuits, hauled: one.hauled, x: near(x), y: near(y) }
    }),
    jobs: me?.jobs ?? null,
    carrying: has >= 0 ? night.loot[has].kind : null,
    held: (me?.held ?? -1) >= 0,
    lock: Math.round((Math.max(0, ...heist.doors.map((door) => (door.open ? 0 : door.work))) / PICK) * 10) / 10,
    clock: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`,
    alarm: heist.alarm < 0 ? -1 : Math.ceil(heist.alarm),
    alert: heist.alert,
    bank: heist.bank,
    need: night.need,
    leaving: heist.leaving > 0,
    enough: heist.thieves.length >= LEAST,
    bags: heist.bags.map((bag, index) => ({ kind: night.loot[index].kind, out: bag.out, x: near(bag.x), y: near(bag.y) })),
    open: heist.doors.map((door) => door.open),
    ending: heist.ending,
    won: won(heist),
    everybodyOut: heist.thieves.every((one) => onMat(night, one)),
    biscuits: heist.biscuits,
  }
}

export const same = (one: View, other: View): boolean => JSON.stringify(one) === JSON.stringify(other)
export const worthOf = (kind: LootKind): number => LOOT[kind].worth
