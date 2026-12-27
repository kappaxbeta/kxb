import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { usePad, type Action, type Sheet } from '@kxb/gamepad'
import { deskPadDict, type DeskPadDict } from '@/app/i18n/desk-pad'
import { useLocale } from '@/app/i18n/locale-context'
import { DRAG_RATE } from '@/app/world/_sim/rig'
import type { LookDelta, MoveInput } from '@/app/world/lounge/_hud/touch-controls'

/**
 * A gamepad for the café and the house: the third pair of hands, beside
 * ./desk-controls and the thumbs in `lounge/_hud/touch-controls`.
 *
 * The sticks write where a thumb writes, so they walk and look as gently as they
 * are pushed. The buttons press the keys these two rooms already answer to. Only
 * the first button cannot: a mouse click means two things here, and there is no
 * key for the one that puts furniture down.
 */

/** Radians a second with the second stick all the way over. */
const TURN = 2.6

/** Which button does what, also for the list in the backoffice. */
export const deskActions = (place: 'cafe' | 'home', words: DeskPadDict): Action[] => [
    { says: words.act, on: 'a', id: 'act' },
    { says: words.mode, on: 'y', key: 'Tab' },
    { says: words.turn, on: 'x', key: 'KeyR' },
    { says: words.sell, on: 'b', key: 'KeyX' },
    { says: words.next, on: 'rb', key: 'BracketRight' },
    { says: words.before, on: 'lb', key: 'BracketLeft' },
    { says: words.move, on: 'rt', key: 'KeyG' },
    { says: words.run, on: 'lt', key: 'ShiftLeft' },
    ...(place === 'cafe'
      ? ([{ says: words.buyFloor, on: 'ls', key: 'KeyT' }, { says: words.openClose, on: 'rs', key: 'KeyO' }] as const)
      : ([{ says: words.emotes, on: 'rs', key: 'KeyZ' }] as const)),
  ]

export function useDeskPad({
  place,
  ready,
  editing,
  moveRef,
  lookRef,
  onStart,
  onPlace,
  onAct,
}: {
  place: 'cafe' | 'home'
  /** Hands are on the room, and not on a menu over it. */
  ready: boolean
  editing: boolean
  moveRef: RefObject<MoveInput>
  lookRef: RefObject<LookDelta>
  onStart: () => void
  onPlace: () => void
  onAct: () => void
}): void {
  const words = deskPadDict(useLocale())
  // The sheet stays the same one while what its button means changes with every render.
  const now = useRef({ editing, onStart, onPlace, onAct })
  useEffect(() => {
    now.current = { editing, onStart, onPlace, onAct }
  })

  // Read when a button is pressed and when a stick is pushed, never while drawing.
  const [press, start, walk, look] = useMemo(
    () => [
      (down: boolean) => {
        if (down) (now.current.editing ? now.current.onPlace : now.current.onAct)()
      },
      () => now.current.onStart(),
      (x: number, y: number) => {
        moveRef.current.strafe = x
        moveRef.current.forward = -y
      },
      (x: number, y: number, dt: number) => {
        // Slow in the middle, where a chair is being aimed at.
        const by = (Math.hypot(x, y) * TURN * dt) / DRAG_RATE
        lookRef.current.dx += x * by
        lookRef.current.dy += y * by * 0.7
      },
    ],
    [moveRef, lookRef],
  )

  const sheet = useMemo<Sheet>(
    () => ({
      game: place === 'cafe' ? 'dream-restaurant' : 'peepz-world',
      title: place === 'cafe' ? words.cafe : words.home,
      sticks: { move: { says: words.walk, takes: walk }, look: { says: words.look, takes: look } },
      // The arrow keys turn the camera, which is all the looking a joystick has.
      arrows: 'arrows',
      // The room waits for somebody to touch it, and a pad cannot touch.
      frame: (pad) => {
        if (pad.down.size > 0 || pad.move.x || pad.move.y || pad.look.x || pad.look.y) start()
      },
      actions: deskActions(place, words).map((action) => (action.id === 'act' ? { ...action, does: press } : action)),
    }),
    [place, words, press, start, walk, look],
  )
  usePad(sheet, ready)
}
