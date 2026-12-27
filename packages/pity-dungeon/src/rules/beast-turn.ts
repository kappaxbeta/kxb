import { BEASTS, type BeastKind } from './beasts'
import { hurtBeast, hurtYou } from './blows'
import { same, type Spot } from './grid'
import type { Happening } from './happenings'
import { planFor } from './plans'
import { pick } from './random'
import { beastAt, isFree, type Beast, type Run } from './state'

/**
 * The beasts' go. Everybody does what they said, all of it, and only then does
 * anybody make a new plan: so what is lit up on the floor is the whole truth.
 *
 * A strike does not ask whose side you are on. Getting two of them to do each
 * other in is not a trick, it is most of the skill.
 */
export function beastTurn(run: Run, out: Happening[]): Beast | null {
  let culprit: Beast | null = null
  let hurt = false
  for (const beast of [...run.beasts]) {
    if (!run.beasts.includes(beast)) continue
    if (beast.stun > 0) continue
    const { plan } = beast
    if (plan.do === 'step' && isFree(run, plan.to)) {
      moveTo(beast, plan.to)
      out.push({ type: 'step', who: beast.id, to: plan.to })
    }
    if (plan.do === 'call') call(run, beast, plan.spots, out)
    if (plan.do !== 'strike') continue

    out.push({ type: 'strike', who: beast.id, kind: beast.kind, tiles: plan.tiles, dash: plan.dash })
    for (const other of [...run.beasts]) if (other !== beast && plan.tiles.some((spot) => same(spot, other))) hurtBeast(run, other, 1, out)
    if (!hurt && plan.tiles.some((spot) => same(spot, run.you))) {
      hurt = true
      culprit = beast
      hurtYou(run, beast, out)
    }
    if (plan.dash) land(run, beast, plan.tiles)
    // It was only ever going to do that once.
    if (beast.kind === 'popup' && run.beasts.includes(beast)) hurtBeast(run, beast, beast.hp, out)
    if (run.you.hp <= 0) return culprit
  }
  for (const beast of run.beasts) nextPlan(run, beast)
  return culprit
}

function nextPlan(run: Run, beast: Beast): void {
  if (beast.stun > 0) {
    beast.stun -= 1
    // Lost its place: whatever it was up to, it starts again.
    if (beast.stun > 0) return
    beast.plan = { do: 'rest' }
    return
  }
  const { plan } = beast
  if (plan.do === 'fuse') {
    beast.plan = plan.left > 1 ? { ...plan, left: plan.left - 1 } : { do: 'strike', tiles: plan.tiles }
    return
  }
  // A dolphin that has crossed the room lies there for a bit.
  if (plan.do === 'strike' && plan.dash) {
    beast.plan = { do: 'rest' }
    return
  }
  beast.plan = planFor(run, beast)
}

/** All the way along, or as far as there is room to lie down. */
function land(run: Run, beast: Beast, tiles: Spot[]): void {
  if (!run.beasts.includes(beast)) return
  const to = [...tiles].reverse().find((spot) => isFree(run, spot))
  if (to) moveTo(beast, to)
}

function call(run: Run, beast: Beast, spots: Spot[], out: Happening[]): void {
  const ids: number[] = []
  for (const spot of spots) {
    if (!isFree(run, spot)) continue
    const one = newBeast(run, pick<BeastKind>(run, ['cube', 'cursor', 'popup']), spot)
    run.beasts.push(one)
    ids.push(one.id)
  }
  if (ids.length > 0) out.push({ type: 'call', who: beast.id, ids })
}

export function newBeast(run: Run, kind: BeastKind, at: Spot): Beast {
  run.ids += 1
  return { id: run.ids, kind, x: at.x, y: at.y, hp: BEASTS[kind].hp, plan: { do: 'rest' }, stun: 0, marked: false, beat: 0 }
}

/** Knocked off its feet, and its plan with it. False if there was something behind it. */
export function shove(run: Run, beast: Beast, to: Spot, out: Happening[]): boolean {
  beast.plan = { do: 'rest' }
  if (beastAt(run, to) || !isFree(run, to)) return false
  moveTo(beast, to)
  out.push({ type: 'shoved', who: beast.id, to })
  return true
}

const moveTo = (who: Spot, to: Spot) => {
  who.x = to.x
  who.y = to.y
}
