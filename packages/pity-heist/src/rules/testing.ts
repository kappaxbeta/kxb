import { at, FAR, fieldTo, growNight, downhill, type Spot } from '../night'
import { begin, enter, newHeist, type Cue, type Heist, type Thief } from './heist'
import { step } from './step'

/** For tests: a night with people in it, and ways to put them somewhere. */
export function heistOf(many: number, seed = 5): { heist: Heist; cues: Cue[]; run: (seconds: number, each?: () => void) => void } {
  const heist = newHeist(seed)
  const cues: Cue[] = []
  for (let index = 0; index < many; index += 1) enter(heist, `t${index}`, `T${index}`)
  begin(heist, seed, cues)
  return {
    heist,
    cues,
    run(seconds, each) {
      for (let t = 0; t < seconds; t += 1 / 30) {
        each?.()
        step(heist, 1 / 30, cues)
      }
    },
  }
}

export const who = (heist: Heist, job: string): Thief => heist.thieves.find((one) => (one.jobs as string[]).includes(job))!
export const put = (thief: Thief, spot: Spot): void => void Object.assign(thief, { x: spot.x, y: spot.y })

/** Nobody is about: the guards are sent to stand in a far corner and look at the wall. */
export function quiet(heist: Heist): void {
  for (const guard of heist.guards) Object.assign(guard, { x: 1, y: 1, fx: -1, fy: 0, wait: 1e9 })
}

export function pathTo(heist: Heist, from: Spot, to: Spot): Spot[] {
  const { plan } = growNight(heist.seed)
  const field = fieldTo(plan, to)
  const path: Spot[] = []
  let here = { x: Math.round(from.x), y: Math.round(from.y) }
  while (field[at(here.x, here.y)] > 0 && field[at(here.x, here.y)] < FAR) {
    here = downhill(field, here, { x: 0, y: 0 })
    path.push(here)
  }
  return path
}
