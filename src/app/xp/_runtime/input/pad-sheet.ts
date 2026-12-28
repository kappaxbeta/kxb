/**
 * What a gamepad does in a level, and in a sketch.
 *
 * The body's own actions go by the key they stand for, and a level's by their
 * `does`, which is also what a document's `pad` block and the backoffice call
 * them. `fire` is the only one of the body's without a key: a shot is a click
 * under a pointer lock, and a pad never needed the lock.
 */
import type { Action, Button, Sheet } from '@kxb/gamepad'
import type { XpDocument } from '@kxb/xp'
import { XP_EN, type XpDict } from '@/app/i18n/xp'
import { lookWith, padHands, walkWith } from '@/app/xp/_runtime/input/pad'

/**
 * Where a level's own keys go, in the order the level bound them.
 *
 * Five, which is `MAX_PLAYER_KEYS`. X first because it is where every game puts
 * "use the thing in front of me", and the shoulders last because they are the two
 * you can press without leaving the sticks.
 */
export const LEVEL_BUTTONS: readonly Button[] = ['x', 'b', 'y', 'rb', 'lb']

/** The ids of what every body can do. */
export const BODY = { jump: 'Space', sprint: 'ShiftLeft', dance: 'KeyG', view: 'KeyV', again: 'KeyR', fire: 'Trigger' } as const

/** How a level says a thing in the reader's language: see `../own-words`. */
type OwnWords = (text: string) => string
const asWritten: OwnWords = (text) => text

/** A binding, as `player.keys` carries it. */
type Binding = { key: string; does: string }

/**
 * One button per action rather than per key, for `thumbKeys`' reason: a second
 * key for the same action is an alternative on a keyboard and a wasted button here.
 */
export function boundActions(keys: readonly Binding[], own: OwnWords = asWritten): Action[] {
  const placed = new Map<string, Action>()
  for (const { key, does } of keys) {
    const says = does.trim()
    const on = LEVEL_BUTTONS[placed.size]
    if (!on) break
    if (says && !placed.has(says)) placed.set(says, { says: own(says), on, key, id: says })
  }
  return [...placed.values()]
}

/** A level is played whenever nothing in front of it wants an answer. */
const clear = (): boolean => document.querySelector('[role="dialog"][aria-modal]') === null

type Level = Pick<XpDocument, 'id' | 'name'> & { player?: { keys?: readonly Binding[]; weapon?: unknown } }

/**
 * `over` is a level whose match has finished: Start is the next round there,
 * because "press Start" is what an end screen has always meant.
 */
export function levelSheet(xp: Level, over = false, words: XpDict['controls'] = XP_EN.controls, own: OwnWords = asWritten): Sheet {
  return {
    game: xp.id,
    title: own(xp.name),
    playing: clear,
    sticks: { move: { says: words.move, takes: walkWith }, look: { says: words.look, takes: lookWith } },
    arrows: 'arrows',
    frame: (pad) => void (padHands.single = pad.single),
    actions: [
      { says: words.doubleJump, on: 'a', key: BODY.jump },
      ...boundActions(xp.player?.keys ?? [], own),
      ...(xp.player?.weapon === undefined ? [] : [{ says: words.fire, on: 'rt', id: BODY.fire, does: (down: boolean) => void (padHands.fire = down) } satisfies Action]),
      { says: words.sprint, on: 'lt', key: BODY.sprint },
      { says: words.dance, on: 'rs', key: BODY.dance },
      { says: `${words.firstPerson} / ${words.thirdPerson}`, on: 'ls', key: BODY.view },
      ...(over ? [{ says: words.again, on: 'start', key: BODY.again } satisfies Action] : []),
    ],
  }
}

/** A sketch hears keys and, if it asked for one, a stick. If it did not, the stick is its arrow keys. */
export function sketchSheet(xp: Level & Pick<XpDocument, 'sketch'>, push: (x: number, y: number) => void = () => {}, words: XpDict['controls'] = XP_EN.controls, own: OwnWords = asWritten): Sheet {
  return {
    game: xp.id,
    title: own(xp.name),
    playing: clear,
    sticks: { move: { says: words.move, takes: push, ...(xp.sketch?.stick ? {} : { keys: 'arrows' as const }) } },
    arrows: 'arrows',
    actions: [
      // The space bar, unless the sketch has given it a job and a name.
      ...((xp.player?.keys ?? []).some((one) => one.key === 'Space') ? [] : [{ says: 'Space', on: 'a', key: 'Space' } satisfies Action]),
      ...boundActions(xp.player?.keys ?? [], own),
      { says: 'Enter', on: 'start', key: 'Enter' },
    ],
  }
}
