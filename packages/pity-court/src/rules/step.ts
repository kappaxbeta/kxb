import { hasPlayed, LEAST, playing, present, type Court, type Person, type Phase, type Trial } from './court'
import { canVote } from './say'
import { close, nextCase, readingTime, readOut, TIMES } from './session'

/**
 * The clock, and the only place a phase ends.
 *
 * Every phase ends when its time is up or when everybody is done, whichever is
 * first. "Up" is a little after zero: a phone hands in whatever is on its page
 * as the last second goes, and that has to be let through the door.
 */
export const GRACE = 1.4
/** So the last one to hand in sees it land before the page turns. */
const BREATH = 0.9

export function step(court: Court, dt: number): void {
  const { phase } = court
  if (!court.trial || phase === 'lobby' || phase === 'done') return
  court.left -= dt
  court.quiet = everybodyDone(court) ? court.quiet + dt : 0
  const over = court.quiet >= BREATH || court.left <= (phase === 'writing' || phase === 'voting' ? -GRACE : 0)
  if (!over) return
  court.quiet = 0
  END[phase](court, court.trial)
}

/** Anybody may still change their mind while this is about to be true; then the clock simply goes on. */
function everybodyDone(court: Court): boolean {
  const trial = court.trial!
  if (court.phase === 'writing') return writers(court).every((one) => said(trial, one.id))
  if (court.phase === 'voting') return playing(court).every((one) => trial.votes.some((vote) => vote.by === one.id) || !canVote(court, one.id))
  return court.phase === 'verdict' && present(court).length >= LEAST && present(court).every((one) => trial.seen.includes(one.id))
}

const said = (trial: Trial, id: string): boolean => trial.excuses.some((one) => one.by === id)
const writers = (court: Court): Person[] => playing(court).filter((one) => !court.trial!.late || hasPlayed(court.trial!, one.id, 'note'))

const END: Record<Exclude<Phase, 'lobby' | 'done'>, (court: Court, trial: Trial) => void> = {
  charge: (court) => turn(court, 'writing', TIMES.writing),
  writing(court, trial) {
    const waiting = playing(court).some((one) => hasPlayed(trial, one.id, 'note') && !said(trial, one.id))
    if (trial.late || !waiting) return readOut(court)
    trial.late = true
    court.left = TIMES.note
  },
  reading(court, trial) {
    trial.shown += 1
    if (trial.shown < trial.excuses.length) court.left = readingTime(trial.excuses[trial.shown].text)
    // There is nothing to choose between when there is only one.
    else if (trial.excuses.length > 1 && playing(court).some((one) => canVote(court, one.id))) turn(court, 'voting', TIMES.voting)
    else close(court)
  },
  voting: (court) => close(court),
  verdict(court) {
    // With too few in the room it waits here, with the last verdict to look at.
    if (present(court).length >= LEAST) nextCase(court)
    else court.left = 0
  },
}

const turn = (court: Court, phase: Phase, left: number): void => void Object.assign(court, { phase, left })

/** Closes the session early, for when the others are not coming back. */
export function adjourn(court: Court): boolean {
  if (court.phase !== 'verdict' || present(court).length >= LEAST) return false
  turn(court, 'done', 0)
  return true
}
