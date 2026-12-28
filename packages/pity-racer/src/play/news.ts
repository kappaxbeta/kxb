import type { Session } from '../net'
import { called, t } from '../german'
import { ITEMS, type Cue } from '../race'
import { clock } from './view'

/** The big words across the middle. One at a time; the newest wins. */
export type News = { text: string; small: string; colour: string; key: number } | null

let count = 0
const say = (text: string, colour: string, small = ''): News => ({ text, small, colour, key: (count += 1) })

export function report(was: News, session: Session, cues: readonly Cue[]): News {
  const { race, me } = session
  const name = (id: string) => called(race.cars.get(id)?.name ?? t('SOMEBODY'))
  let now = was
  for (const cue of cues) {
    if (cue.type === 'light') now = say(String(cue.left), ['#ff3d6e', '#ff3d6e', '#ff9a3d', '#ffd84a'][cue.left] ?? '#fff')
    else if (cue.type === 'go') now = say(t('GO!'), '#3dffb0')
    else if (cue.type === 'storm') now = cue.by === me.id ? say(t('STORM'), ITEMS.storm.colour, t('everybody else is crawling')) : say(t('STORM'), ITEMS.storm.colour, t('from {name}', { name: name(cue.by) }))
    else if (cue.type === 'hit' && cue.who === me.id) {
      now = cue.blocked ? say(t('BLOCKED'), ITEMS.shield.colour) : say(t('OUCH'), '#ff3d6e', cue.by === me.id ? t('your own fault') : t('by {name}', { name: name(cue.by) }))
    } else if (cue.type === 'hit' && cue.by === me.id) now = say(t('GOT ONE'), '#3dffb0', name(cue.who))
    else if (cue.type === 'boost' && cue.who === me.id && cue.why === 'start') now = say(t('PERFECT START'), '#ffd84a')
    else if (cue.type === 'boost' && cue.who === me.id && cue.why === 'tow') now = say(t('SLIPSTREAM'), '#4df3ff')
    else if (cue.type === 'lap' && cue.who === me.id) {
      now = say(cue.lap === race.settings.laps ? t('FINAL LAP') : t('LAP {n}', { n: cue.lap }), '#ffffff', cue.best && cue.lap > 2 ? t('{time} · best so far', { time: clock(cue.time) }) : clock(cue.time))
    } else if (cue.type === 'finish' && cue.who === me.id) now = say(t('FINISH'), '#ffd84a', clock(cue.time))
  }
  return now
}
