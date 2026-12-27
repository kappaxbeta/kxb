import { same, type Spot } from './grid'
import type { Happening } from './happenings'
import { has, type Beast, type Run } from './state'

/** Somebody gets hurt. Every way of it comes through here, so everything that hangs on it is in one place. */
const CARD_EVERY = 6

export function hurtBeast(run: Run, beast: Beast, n: number, out: Happening[]): void {
  const much = beast.marked ? n * 2 : n
  beast.marked = false
  beast.hp -= much
  out.push({ type: 'hurt', who: beast.id, n: much, at: { x: beast.x, y: beast.y } })
  if (beast.hp > 0) return
  run.beasts = run.beasts.filter((one) => one !== beast)
  run.knocked += 1
  out.push({ type: 'gone', who: beast.id, kind: beast.kind, at: { x: beast.x, y: beast.y } })
  if (has(run, 'card') && run.knocked % CARD_EVERY === 0) heal(run, 1, out)
}

export function heal(run: Run, n: number, out: Happening[], by?: number): void {
  const much = Math.min(n, run.you.max - run.you.hp)
  if (much <= 0) return
  run.you.hp += much
  out.push({ type: 'heart', n: much, by })
}

/** One heart, never two: however many of them agree about you, a turn costs what a turn costs. */
export function hurtYou(run: Run, from: Beast, out: Happening[]): void {
  const { you } = run
  if (you.wrap) {
    you.wrap = false
    out.push({ type: 'saved', by: 'wrap' })
    return
  }
  const helper = run.ghosts.find((ghost) => ghost.habit === 'standin' && ghost.rest === 0 && near(ghost, you))
  if (helper) {
    helper.rest = -1
    out.push({ type: 'saved', by: -helper.no })
    return
  }
  you.hp -= 1
  out.push({ type: 'hurt', who: 0, n: 1, at: { x: you.x, y: you.y } })
  if (has(run, 'shades') && run.beasts.includes(from)) hurtBeast(run, from, 1, out)
}

const near = (a: Spot, b: Spot) => same(a, b) || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1
