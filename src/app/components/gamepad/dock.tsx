'use client'

import { usePathname } from 'next/navigation'
import { driver, useShowing } from '@kxb/gamepad'
import { usePageLocale } from '@/app/i18n/locale-context'
import { gamepadDict } from '@/app/i18n/gamepad'
import { PadIcon } from './pad-icon'
import { ControlsPanel } from './panel'
import { useHouse } from './use-house'
import './pad.css'

/**
 * The way to a game's controls, in every game.
 *
 * It is in the root layout because the games are not all in one place: a page
 * of their own, a room, a battle, the shop front. Whichever has the pad is the
 * one it speaks for, and with no game on the page it draws nothing.
 */
export function ControlsDock() {
  const showing = useShowing()
  const t = gamepadDict(usePageLocale(usePathname()))
  const { sheet } = showing
  useHouse(sheet !== null)
  if (!sheet) return null
  return (
    <>
      <button
        type="button"
        className="pad-tab"
        data-plugged={showing.plugged || undefined}
        // Not for the ring to land on: it has a button of its own on the pad.
        data-pad-skip
        aria-label={t.controls}
        title={t.controls}
        aria-haspopup="dialog"
        // It never takes the focus, or Space would open it again in the middle of a jump.
        onPointerDown={(event) => event.preventDefault()}
        onClick={driver.open}
      >
        <PadIcon />
      </button>
      {showing.open && <ControlsPanel key={sheet.game} sheet={sheet} showing={showing} t={t} />}
    </>
  )
}
