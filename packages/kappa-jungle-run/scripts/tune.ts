import { seeded, type SlabKind } from '../src/course'
import { CAREFUL, newHands, newRun, runner, step, type Habits } from '../src/run'

/**
 * Runs whole runs without a screen and prints how far they got.
 *
 *   bun packages/kappa-jungle-run/scripts/tune.ts [runs] [furthest] [who]
 *
 * Name somebody to run only them, so that they can be run side by side.
 *
 * "falls per 100" is by figure: one that ends far more runs than its neighbours is unfair, whatever it felt like to write.
 */
const RUNS = Number(process.argv[2]) || 60
const FAR = Number(process.argv[3]) || 4000
const people: Record<string, Habits> = {
  careful: CAREFUL,
  good: { slip: 0.06, blind: 0.01, stray: 0.5 },
  decent: { slip: 0.1, blind: 0.04, stray: 0.8 },
  beginner: { slip: 0.14, blind: 0.12, stray: 1.1 },
}
const only = process.argv[4]
for (const [name, habits] of Object.entries(people)) {
  if (only && only !== name) continue
  const far: number[] = []
  const secs: number[] = []
  const orbs: number[] = []
  const falls: Record<string, number> = {}
  const seen: Record<string, number> = {}
  let rescues = 0
  const kinds = new Set<SlabKind>()
  for (let seed = 1; seed <= RUNS; seed += 1) {
    const run = newRun(seed)
    const hands = newHands()
    const drive = runner(habits, seeded(seed * 77))
    run.phase = 'going'
    while (run.phase === 'going' && run.s < FAR && run.t < 900) {
      drive(run, hands)
      step(run, hands)
      if (run.ground) kinds.add(run.ground.kind)
      for (const cue of run.cues.splice(0)) {
        if (cue.type === 'rescue') rescues += 1
        if (cue.type === 'rescue' || cue.type === 'over') {
          const at = run.course.laid.findLast((one) => one.s <= run.s + 1)?.name ?? 'start'
          falls[at] = (falls[at] ?? 0) + 1
          if (process.env.SHOW) console.log(name, seed, at, run.s.toFixed(1), run.x.toFixed(1), run.y.toFixed(1), cue.type)
        }
      }
    }
    for (const one of run.course.laid) if (one.s < run.s) seen[one.name] = (seen[one.name] ?? 0) + 1
    far.push(run.s)
    secs.push(run.t)
    orbs.push(run.found)
  }
  const mid = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  console.log(`${name.padEnd(9)} far ${mid(far).toFixed(0)} m (best ${Math.max(...far).toFixed(0)}, worst ${Math.min(...far).toFixed(0)}) · ${mid(secs).toFixed(0)} s · ${mid(orbs)} balls · ${(rescues / RUNS).toFixed(1)} catches`)
  console.log('  falls per 100 of each:', Object.entries(seen).map(([k, n]) => `${k} ${(((falls[k] ?? 0) / n) * 100).toFixed(1)}`).join(', '))
}
