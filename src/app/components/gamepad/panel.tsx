'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { bindingsOf, driver, forget, rebind, type Action, type Button, type Sheet, type Showing } from '@kxb/gamepad'
import type { GamepadDict } from '@/app/i18n/gamepad'
import { ArcadePicture } from './arcade-picture'
import { keepLook, keptLook, LookSwitch, type Look } from './look'
import { PadPicture } from './picture'
import { ActionRows, MenuRows, StickRows } from './rows'

/**
 * What every control in this game does, and where it is.
 *
 * It answers from both ends: choose something in the list and it lights up on
 * the pad, press something on the pad and it lights up in the list.
 *
 * A native dialog, so that it lies over whatever the game has done with its
 * layers, and nothing behind it can be pressed.
 */
const NOBODY: ReadonlySet<Button> = new Set()

export function ControlsPanel({ sheet, showing, t }: { sheet: Sheet; showing: Showing; t: GamepadDict }) {
  const { kind, plugged, down } = showing
  const dialog = useRef<HTMLDialogElement>(null)
  const [waiting, setWaiting] = useState<Action | null>(null)
  const [pointed, setPointed] = useState<Button | null>(null)
  const single = kind === 'joystick'
  const [chosen, setChosen] = useState<Look | null>(keptLook)
  // A stick with numbers is never a controller. With nothing plugged in it is an arcade.
  const look: Look = single ? 'arcade' : (chosen ?? (plugged ? 'controller' : 'arcade'))
  const Picture = look === 'arcade' ? ArcadePicture : PadPicture

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    driver.hold(element)
    // The game listens on the window, and what is pressed in here is not for it.
    const keep = (event: Event) => event.stopPropagation()
    element.addEventListener('keydown', keep)
    element.addEventListener('keyup', keep)
    return () => {
      element.removeEventListener('keydown', keep)
      element.removeEventListener('keyup', keep)
      driver.hold(null)
      element.close()
    }
  }, [])

  const pick = useCallback(
    (action: Action) => {
      setWaiting(action)
      driver.capture((button) => {
        setWaiting(null)
        if (!button) return
        rebind(sheet, action, button)
        driver.changed()
      })
    },
    [sheet],
  )
  const reset = () => {
    forget(sheet)
    driver.changed()
  }
  const lit = useMemo(() => (down.size > 0 ? down : pointed ? new Set([pointed]) : NOBODY), [down, pointed])
  const used = new Set([...bindingsOf(sheet).values()].filter((button) => button !== null))

  return (
    <dialog
      ref={dialog}
      className="pad-panel"
      aria-labelledby="pad-panel-title"
      onCancel={(event) => {
        event.preventDefault()
        driver.close()
      }}
      // Only the backdrop is the dialog itself: everything drawn is inside something.
      onClick={(event) => event.target === event.currentTarget && driver.close()}
    >
      <div className="pad-sheet">
        <header>
          <div>
            <h2 id="pad-panel-title">{t.controls}</h2>
            <p>{sheet.title}</p>
          </div>
          <button type="button" className="pad-close" data-pad-first onClick={driver.close}>
            {t.close}
          </button>
        </header>
        <p className="pad-how" role="status">
          {plugged ? (
            <>
              <strong>{t.kinds[kind]}.</strong> {single ? t.howOnStick : t.how}
            </>
          ) : (
            t.plugIn
          )}
        </p>
        <div className="pad-body">
          <div className="pad-drawing">
            <Picture kind={kind} lit={lit} used={used} />
            {!single && (
              <LookSwitch
                look={look}
                t={t}
                onLook={(next) => {
                  keepLook(next)
                  setChosen(next)
                }}
              />
            )}
          </div>
          <table>
            <thead>
              <tr>
                <th scope="col">{t.does}</th>
                <th scope="col">{t.keyboard}</th>
                <th scope="col">{t.gamepad}</th>
              </tr>
            </thead>
            <tbody>
              <StickRows sheet={sheet} kind={kind} single={single} t={t} />
              <ActionRows sheet={sheet} kind={kind} plugged={plugged} lit={lit} waiting={waiting} t={t} onPick={pick} onPoint={setPointed} />
            </tbody>
            <tbody>
              <tr className="pad-section">
                <th scope="rowgroup" colSpan={3}>
                  {t.menus}
                </th>
              </tr>
              <MenuRows sheet={sheet} kind={kind} single={single} t={t} />
            </tbody>
          </table>
        </div>
        {plugged && sheet.actions.length > 0 && (
          <footer>
            <button type="button" onClick={reset}>
              {t.reset}
            </button>
          </footer>
        )}
      </div>
    </dialog>
  )
}
