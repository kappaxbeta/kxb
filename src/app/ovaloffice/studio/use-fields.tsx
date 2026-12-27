'use client'

import type { BlueprintChoice } from '@/app/ovaloffice/studio/scene-stage'
import type { Action } from '@/domain/studio/action'
import type { BlockSpec } from '@/domain/studio/scene'
import { seatClip } from '@/domain/thingiverse/blueprint'

type UseAction = Extract<Action, { kind: 'use' }>

/**
 * A use beat's own fields: which thing, which seat, and what will happen.
 *
 * Its own file because it is its own vocabulary - a beat that points into the
 * Props list rather than at a place - and `ActionFields` is already a switch
 * over eleven others. The rules it describes live in `@/domain/studio/use`;
 * this only says them out loud, so the author is not left pressing play to
 * find out whether the fox will sit or just stand there.
 *
 * Only props that are things are offered, labelled the way the Props panel
 * and the transcript number them, because a hay bale has nothing to use.
 */
export function UseFields({
  action,
  props,
  blueprints,
  onChange,
}: {
  action: UseAction
  props: readonly BlockSpec[]
  blueprints: readonly BlueprintChoice[]
  onChange: (fields: Partial<UseAction>) => void
}) {
  const nameOf = (block: BlockSpec) =>
    blueprints.find((one) => one.id === block.blueprint)?.name ?? 'a thing not on this shelf'

  const usable = props
    .map((block, index) => ({ block, index }))
    .filter(({ block }) => block.blueprint)

  const target = props[action.prop]
  const choice = target?.blueprint
    ? blueprints.find((one) => one.id === target.blueprint)
    : undefined
  const seats = choice?.spec.use?.seats ?? []

  return (
    <>
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        Uses
        <select
          value={target?.blueprint ? action.prop : ''}
          onChange={(event) => onChange({ prop: Number(event.target.value), seat: 0 })}
          className="rounded-lg border border-border bg-secondary px-2 py-1 text-sm text-foreground"
        >
          {!target?.blueprint && <option value="">Pick a thing</option>}
          {usable.map(({ block, index }) => (
            <option key={index} value={index}>
              Prop {index + 1} — {nameOf(block)}
            </option>
          ))}
        </select>
      </label>

      {seats.length > 1 && (
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          In seat
          <select
            value={Math.min(action.seat, seats.length - 1)}
            onChange={(event) => onChange({ seat: Number(event.target.value) })}
            className="rounded-lg border border-border bg-secondary px-2 py-1 text-sm text-foreground"
          >
            {seats.map((seat, index) => (
              <option key={index} value={index}>
                {seat.socket ? `${index + 1} · ${seat.socket}` : `Seat ${index + 1}`}
              </option>
            ))}
          </select>
        </label>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {whatHappens(target, choice, action.seat)}
      </p>
    </>
  )
}

/**
 * The beat, in a sentence.
 *
 * Three answers, matching the three cases `seatedFor` and `propsInUse` draw: a
 * thing with a seat puts them in it, a thing without is pressed where they
 * stand, and a thing this space cannot see does nothing to the body.
 */
function whatHappens(
  target: BlockSpec | undefined,
  choice: BlueprintChoice | undefined,
  seat: number,
): string {
  if (!target?.blueprint) return 'That prop is not a thing off the shelf, so there is nothing to use.'
  if (!choice) return 'That thing is not on this shelf any more, so nobody can get into it.'

  const deeds = (choice.spec.actions ?? []).filter((one) => one.when !== 'always')
  const acts =
    deeds.length > 0
      ? ` While they do, it will ${[...new Set(deeds.map((one) => one.deed))].join(' and ')}.`
      : ''

  const use = choice.spec.use
  if (!use || use.seats.length === 0) {
    return `It has no seat, so they use it where they stand — walk them up to it first.${acts}`
  }
  const hold = seatClip(use, seat)
  const how =
    hold === 'sit' || hold === 'chair'
      ? 'sit down in it, stay, and get up at the end'
      : hold
        ? `get in and play “${hold}”`
        : 'get in and stand'
  return `They ${how}; an animal has no seat clips and stands in it.${acts}`
}
