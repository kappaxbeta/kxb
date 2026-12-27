'use client'

import { useState, useTransition } from 'react'
import { BUTTONS, type Button } from '@kxb/gamepad'
import { PLAIN, type Wiring } from '@kxb/gamepad/wiring'
import { ErrorNote } from '@/app/components/error-note'
import { removeWiring, saveWiring, type WiringResult } from './actions'
import { BUTTON_NAMES } from './button-names'
import { BUTTON, FIELD } from './style'
import type { RawPad } from './use-raw-pads'

type Stick = 'x' | 'y'
/** What the next thing pressed or pushed is for, and what was already down when that was asked. */
type Waiting = { button: Button; before: readonly number[] } | { stick: Stick; before: readonly number[] }

const STICKS: readonly { stick: Stick; flip: 'flipX' | 'flipY'; says: string; push: string }[] = [
  { stick: 'x', flip: 'flipX', says: 'Left and right', push: 'Push it right…' },
  { stick: 'y', flip: 'flipY', says: 'Up and down', push: 'Pull it down…' },
]
const PUSHED = 0.6

/** The device this card is about, or the first one a browser does not know. */
const padFor = (pads: readonly RawPad[], match: string): RawPad | undefined =>
  (match && pads.find((pad) => pad.id.toLowerCase().includes(match.toLowerCase()))) || (pads.find((pad) => !pad.known) ?? pads[0])

export function DeviceCard({
  id, map, saved, pads, canWrite, everybody = false, onDrop,
}: {
  id: string
  map: Wiring
  saved: boolean
  pads: readonly RawPad[]
  canWrite: boolean
  /** For every joystick with no card of its own, and so without a name to match. */
  everybody?: boolean
  onDrop?: () => void
}) {
  const [draft, setDraft] = useState(map)
  const [waiting, setWaiting] = useState<Waiting | null>(null)
  const [busy, start] = useTransition()
  const [said, setSaid] = useState<WiringResult | null>(null)
  const save = (what: () => Promise<WiringResult>, then?: () => void) =>
    start(async () => {
      const result = await what()
      setSaid(result)
      if (result.ok) then?.()
    })
  const pad = padFor(pads, draft.match)

  const change = (next: Wiring) => {
    setDraft(next)
    setSaid(null)
  }
  const wire = (button: Button, number: number | undefined) => {
    const buttons = { ...draft.buttons }
    const from = buttons[button]
    const other = BUTTONS.find((one) => one !== button && number !== undefined && buttons[one] === number)
    // Trading, as everywhere else here: what a wire is taken from gets the other one.
    for (const [one, to] of [[other, from], [button, number]] as const) {
      if (one && to === undefined) delete buttons[one]
      else if (one) buttons[one] = to
    }
    change({ ...draft, buttons })
  }

  // Heard during render, which is where the pads arrive: see react.dev, "adjusting state when a prop changes".
  if (waiting && pad) {
    if ('button' in waiting) {
      const pressed = pad.down.find((one) => !waiting.before.includes(one))
      if (pressed !== undefined) {
        setWaiting(null)
        wire(waiting.button, pressed)
      } else if (waiting.before.some((one) => !pad.down.includes(one))) setWaiting({ ...waiting, before: waiting.before.filter((one) => pad.down.includes(one)) })
    } else {
      // Not one that was already over there: a throttle rests at the end of its travel.
      const pushed = pad.axes.findIndex((value, at) => Math.abs(value) > PUSHED && Math.abs(waiting.before[at] ?? 0) < PUSHED)
      if (pushed >= 0) {
        const { stick, flip } = STICKS.find((one) => one.stick === waiting.stick)!
        setWaiting(null)
        change({ ...draft, stick: { ...draft.stick, [stick]: pushed, [flip]: pad.axes[pushed] < 0 } })
      }
    }
  }

  const isDown = (button: Button) => draft.buttons[button] !== undefined && pad?.down.includes(draft.buttons[button])

  return (
    <article className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
      <div className="flex flex-wrap items-end gap-3">
        {everybody ? (
          <div>
            <h3 className="font-medium">Any joystick</h3>
            <p className="text-xs text-neutral-400">
              Every joystick the browser does not know, unless it has its own card. {saved ? 'Changed from the default.' : 'This is the default.'}
            </p>
          </div>
        ) : (
          <>
            <label className="space-y-1 text-xs text-neutral-400">
              <span className="block">What you call it</span>
              <input className={FIELD} value={draft.name} maxLength={60} disabled={!canWrite} onChange={(event) => change({ ...draft, name: event.target.value })} />
            </label>
            <label className="space-y-1 text-xs text-neutral-400">
              <span className="block">Part of the name the browser shows</span>
              <input className={FIELD} value={draft.match} maxLength={120} disabled={!canWrite} onChange={(event) => change({ ...draft, match: event.target.value })} />
            </label>
            {canWrite && pads[0] && (
              <button type="button" className={BUTTON} onClick={() => change({ ...draft, match: pads[0].id.slice(0, 120), name: draft.name || pads[0].id.slice(0, 60) })}>
                Use the one that is plugged in
              </button>
            )}
          </>
        )}
      </div>

      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {STICKS.map(({ stick, flip, says, push }) => (
          <li key={stick} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-40 flex-1">Stick: {says.toLowerCase()}</span>
            <label className="flex items-center gap-1 text-xs text-neutral-400">
              <input type="checkbox" checked={draft.stick[flip]} disabled={!canWrite} onChange={(event) => change({ ...draft, stick: { ...draft.stick, [flip]: event.target.checked } })} />
              Reversed
            </label>
            <Wire label={`Axis for ${says.toLowerCase()}`} value={draft.stick[stick]} canWrite={canWrite} onChange={(number) => number !== undefined && change({ ...draft, stick: { ...draft.stick, [stick]: number } })} />
            {canWrite && <Listen what={says} on={waiting !== null && 'stick' in waiting && waiting.stick === stick} says={push} able={pad !== undefined} onClick={(on) => setWaiting(on ? { stick, before: pad?.axes ?? [] } : null)} />}
          </li>
        ))}
        {BUTTONS.map((button) => (
          <li key={button} className={`flex items-center gap-2 text-sm ${isDown(button) ? 'text-emerald-400' : ''}`}>
            <span className="min-w-0 flex-1">{BUTTON_NAMES[button]}</span>
            <Wire label={`Number for ${BUTTON_NAMES[button]}`} value={draft.buttons[button]} canWrite={canWrite} onChange={(number) => wire(button, number)} />
            {canWrite && <Listen what={BUTTON_NAMES[button]} on={waiting !== null && 'button' in waiting && waiting.button === button} says="Press it…" able={pad !== undefined} onClick={(on) => setWaiting(on ? { button, before: pad?.down ?? [] } : null)} />}
          </li>
        ))}
      </ul>
      <p className="text-xs text-neutral-400">Numbers count from 0, as the browser does. A button left empty is one the joystick does not have.</p>

      {canWrite && (
        <div className="flex flex-wrap items-center gap-2 border-t border-neutral-800 pt-3">
          <button
            type="button"
            className={BUTTON}
            disabled={busy || (!everybody && (!draft.name.trim() || !draft.match.trim()))}
            onClick={() => save(() => saveWiring(id, everybody ? { ...draft, name: PLAIN.name, match: '' } : draft))}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          {(saved || onDrop) && (
            <button type="button" className={BUTTON} disabled={busy} onClick={() => (saved ? save(() => removeWiring(id), () => everybody && setDraft(PLAIN)) : onDrop?.())}>
              {everybody ? 'Back to the default' : 'Remove'}
            </button>
          )}
          {said?.ok && <span role="status" className="text-sm text-neutral-400">Saved. Players have it within a minute.</span>}
        </div>
      )}
      {said?.ok === false && <ErrorNote>{said.error}</ErrorNote>}
    </article>
  )
}

function Wire({ label, value, canWrite, onChange }: { label: string; value: number | undefined; canWrite: boolean; onChange: (number: number | undefined) => void }) {
  return (
    <input
      type="number"
      min={0}
      max={63}
      aria-label={label}
      className={`${FIELD} w-16 font-mono`}
      value={value ?? ''}
      disabled={!canWrite}
      onChange={(event) => onChange(event.target.value === '' ? undefined : Math.min(63, Math.max(0, Math.trunc(Number(event.target.value)))))}
    />
  )
}

function Listen({ what, on, says, able, onClick }: { what: string; on: boolean; says: string; able: boolean; onClick: (on: boolean) => void }) {
  return (
    <button type="button" className={`${BUTTON} w-28`} disabled={!able} aria-pressed={on} aria-label={on ? says : `Set ${what}`} onClick={() => onClick(!on)}>
      {on ? says : 'Set'}
    </button>
  )
}
