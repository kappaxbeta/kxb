import type { GamepadDict } from '@/app/i18n/gamepad'

/**
 * Which of the two is drawn: an arcade stick or a controller.
 *
 * What is plugged in decides until somebody says otherwise. They may have to: a
 * good many arcade sticks tell the browser that they are an Xbox pad.
 */
export type Look = 'arcade' | 'controller'
const KEY = 'kxb.gamepad-look'

export function keptLook(): Look | null {
  try {
    const kept = window.localStorage.getItem(KEY)
    return kept === 'arcade' || kept === 'controller' ? kept : null
  } catch {
    return null
  }
}
export function keepLook(look: Look): void {
  try {
    window.localStorage.setItem(KEY, look)
  } catch {
    // It still holds for as long as the panel is up.
  }
}

export function LookSwitch({ look, t, onLook }: { look: Look; t: GamepadDict; onLook: (look: Look) => void }) {
  return (
    <div className="pad-looks" role="group" aria-label={t.drawnAs}>
      {(['arcade', 'controller'] as const).map((one) => (
        <button key={one} type="button" aria-pressed={look === one} onClick={() => onLook(one)}>
          {t.looks[one]}
        </button>
      ))}
    </div>
  )
}
