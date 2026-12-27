'use client'

import { useMemo, useState, useTransition } from 'react'
import { BUTTONS, idOf, moveTo, nameOf, PANEL_BUTTON, settle, startsOn, type Action, type Button, type House, type Moved } from '@kxb/gamepad'
import { ErrorNote } from '@/app/components/error-note'
import { ArcadePicture } from '@/app/components/gamepad/arcade-picture'
import { PadPicture } from '@/app/components/gamepad/picture'
import '@/app/components/gamepad/pad.css'
import type { PadGame } from '@/app/ovaloffice/gamepad/games'
import { saveLayout } from '@/app/ovaloffice/gamepad/layout-actions'

/**
 * One game's buttons, or with `all` what every game's buttons turn into.
 *
 * It moves them the way the player's own list does: put something where something
 * else is and the two trade, so nothing can end up without a button.
 */
const NOBODY: ReadonlySet<Button> = new Set()
const FREE = BUTTONS.filter((button) => button !== PANEL_BUTTON)
/** By place, in the words of the three kinds of thing somebody may be holding. */
const inFull = (button: Button) => `${nameOf(button, 'xbox')} · ${nameOf(button, 'playstation')} · ${nameOf(button, 'joystick')}`

export function LayoutForm({ game, title, actions: listed, asked, house, canWrite }: Pick<PadGame, 'game' | 'title' | 'actions' | 'asked'> & { house: House; canWrite: boolean }) {
  const everyGame = game === 'all'
  const saved = everyGame ? house.general : (house.games[game] ?? {})
  const [moved, setMoved] = useState<Moved>(saved)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, startTransition] = useTransition()
  const [pointed, setPointed] = useState<Button | null>(null)

  const actions = useMemo<Action[]>(() => listed.map((action) => ({ ...action })), [listed])
  // Where they are before this page has a say: the game, the general map, the document.
  const starts = useMemo(() => startsOn({ game, actions }, { general: everyGame ? {} : house.general, games: {} }, asked), [game, actions, everyGame, house.general, asked])
  const at = settle(actions, moved, starts)
  const used = new Set([...at.values()].filter((button) => button !== null))
  const lit = pointed ? new Set([pointed]) : NOBODY
  const dirty = JSON.stringify(Object.entries(moved).sort()) !== JSON.stringify(Object.entries(saved).sort())

  const put = (next: Moved) => {
    setDone(false)
    setError(null)
    setMoved(next)
  }
  const save = () =>
    startTransition(async () => {
      const result = await saveLayout(game, moved)
      if (result.ok) setDone(true)
      else setError(result.error)
    })

  return (
    <form
      // Not `action`: React empties a form after one, and the selects would show the old buttons again.
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
      className="grid content-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]"
    >
      <div>
        <h2 className="text-base font-medium">{title}</h2>
        <p className="mt-1 max-w-prose text-sm text-neutral-400">
          {everyGame
            ? 'When a game asks for the button on the left, it gets the one on the right. Menus always use the first two buttons.'
            : 'Names are given as on an Xbox pad, a PlayStation pad and an arcade stick.'}
        </p>
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs text-neutral-500">
            <tr>
              <th scope="col" className="pb-2 font-normal">{everyGame ? 'A game asks for' : 'Action'}</th>
              <th scope="col" className="pb-2 font-normal">Button</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((action) => {
              const id = idOf(action)
              const says = everyGame ? inFull(action.on) : action.says
              const button = at.get(action) ?? null
              return (
                <tr key={id} className="border-t border-neutral-900" onPointerEnter={() => setPointed(button)} onPointerLeave={() => setPointed(null)}>
                  <th scope="row" className="py-1.5 pr-4 text-left font-normal">{says}</th>
                  <td className="py-1.5">
                    <select
                      aria-label={`Button for ${says}`}
                      value={button ?? ''}
                      disabled={!canWrite}
                      onFocus={() => setPointed(button)}
                      onChange={(event) => {
                        put(moveTo(actions, moved, action, event.target.value as Button, starts))
                        setPointed(event.target.value as Button)
                      }}
                      className={`w-full max-w-56 rounded border bg-neutral-900 px-2 py-1.5 text-sm ${button !== starts.get(id) ? 'border-amber-400/70 text-amber-200' : 'border-neutral-800'}`}
                    >
                      {FREE.map((one) => (
                        <option key={one} value={one}>
                          {inFull(one)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {canWrite && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending || !dirty} className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm hover:bg-neutral-800 disabled:opacity-50">
              {pending ? 'Saving…' : 'Save'}
            </button>
            <button type="button" disabled={pending || Object.keys(moved).length === 0} onClick={() => put({})} className="rounded-lg px-3 py-1.5 text-sm text-neutral-400 hover:text-neutral-100 disabled:opacity-50">
              Put them back
            </button>
            {done && !dirty && <span role="status" className="text-sm text-neutral-400">Saved. Players have it within a minute.</span>}
          </div>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
      <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <ArcadePicture kind="joystick" lit={lit} used={used} />
        <PadPicture kind="xbox" lit={lit} used={used} />
      </div>
    </form>
  )
}
