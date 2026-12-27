import { ASIDE_BUTTON, bindingsOf, capOf, fourOf, idOf, nameOf, PANEL_BUTTON, type Action, type Button, type Kind, type Sheet } from '@kxb/gamepad'
import type { GamepadDict } from '@/app/i18n/gamepad'

/** The list: what a thing does, the key it is on, and the button. */

const Cap = ({ children }: { children: string }) => <kbd className="pad-key">{children}</kbd>
/** Written out: a joystick's 4 is a number on it, and so is a keyboard's. */
const Knob = ({ children }: { children: string }) => <span className="pad-knob">{children}</span>

export function ActionRows({
  sheet, kind, plugged, lit, waiting, t, onPick, onPoint,
}: {
  sheet: Sheet
  kind: Kind
  plugged: boolean
  lit: ReadonlySet<Button>
  /** The one the next button is for. */
  waiting: Action | null
  t: GamepadDict
  onPick: (action: Action) => void
  onPoint: (button: Button | null) => void
}) {
  return [...bindingsOf(sheet)].map(([action, button]) => {
    const name = button ? nameOf(button, kind) : t.taken
    return (
      <tr key={idOf(action)} data-lit={(button && lit.has(button)) || undefined} onPointerEnter={() => onPoint(button)} onPointerLeave={() => onPoint(null)}>
        <th scope="row">{action.says}</th>
        <td>{action.key && <Cap>{capOf(action.key)}</Cap>}</td>
        <td>
          {plugged ? (
            <button
              type="button"
              className="pad-knob"
              data-waiting={waiting === action || undefined}
              aria-label={waiting === action ? t.press : `${t.change.replace('{does}', action.says)} (${name})`}
              onClick={() => onPick(action)}
              onFocus={() => onPoint(button)}
              onBlur={() => onPoint(null)}
            >
              {waiting === action ? t.press : name}
            </button>
          ) : (
            <Knob>{name}</Knob>
          )}
        </td>
      </tr>
    )
  })
}

/** What the sticks do. Not for moving: a stick is not a button. */
export function StickRows({ sheet, kind, single, t }: { sheet: Sheet; kind: Kind; single: boolean; t: GamepadDict }) {
  const { move, look } = sheet.sticks ?? {}
  const rows = [
    move && { says: move.says, keys: move.keys ?? move.whole, on: single ? t.stick : t.leftStick },
    look && !single && { says: look.says, keys: look.keys, on: t.rightStick },
  ]
  const [up, down, left, right] = (['up', 'down', 'left', 'right'] as const).map((way) => nameOf(way, kind))
  return rows.map((row, at) => row && (
    <tr key={at}>
      <th scope="row">{row.says}</th>
      <td>{row.keys && fourOf(row.keys).filter(Boolean).map((code) => <Cap key={code}>{capOf(code)}</Cap>)}</td>
      <td>
        <Knob>{row.on}</Knob>
        {at === 0 && sheet.arrows !== false && <Knob>{left + up + down + right}</Knob>}
      </td>
    </tr>
  ))
}

/** The same in every game. */
export function MenuRows({ sheet, kind, single, t }: { sheet: Sheet; kind: Kind; single: boolean; t: GamepadDict }) {
  // Only a game with hands on it can have them taken off, and only if it leaves the button free.
  const aside = sheet.playing && ![...bindingsOf(sheet).values()].includes(ASIDE_BUTTON)
  const rows: [string, string[], string][] = [
    [t.choose, [], single ? t.stick : t.leftStick],
    [t.pressIt, ['Enter'], nameOf('a', kind)],
    [t.back, ['Escape'], nameOf('b', kind)],
    ...(aside ? [[t.onScreen, [], nameOf(ASIDE_BUTTON, kind)] satisfies [string, string[], string]] : []),
    [t.thisList, [], nameOf(PANEL_BUTTON, kind)],
  ]
  return rows.map(([says, keys, on]) => (
    <tr key={says}>
      <th scope="row">{says}</th>
      <td>{keys.map((code) => <Cap key={code}>{capOf(code)}</Cap>)}</td>
      <td>
        <Knob>{on}</Knob>
      </td>
    </tr>
  ))
}
