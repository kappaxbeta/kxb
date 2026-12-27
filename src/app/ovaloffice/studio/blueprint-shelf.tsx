'use client'

import { Package } from 'lucide-react'
import { useState } from 'react'
import type { BlueprintChoice } from '@/app/ovaloffice/studio/scene-stage'
import { thumbnailFor } from '@/domain/thingiverse/models'

/**
 * The space's shelf, as a list you add props from.
 *
 * Every blueprint the space can see, with its picture and name, and a press
 * puts one in the scene as a prop that *is* that thing - parts, scale, deeds
 * and seats included (see `propFromBlueprint`). Before this the only way in was
 * to add a plain model and then convert it in the selected prop's panel, which
 * nobody would guess from a panel whose Add button offers models.
 *
 * Shared by the picture studio and the video studio, which add the prop
 * differently (a still has no tracks) but list the shelf the same way, so the
 * list is this file and the adding is the caller's `onAdd`.
 *
 * A search box past a dozen things, because a space with a full shelf has
 * 250 of them and a scrolling column of names is not a control. Nothing at all
 * when the shelf is empty - the backoffice is not a space and has none, and a
 * space without the thingiverse gets an empty list from its page.
 */
export function BlueprintShelf({
  blueprints,
  onAdd,
  disabled = false,
}: {
  blueprints: readonly BlueprintChoice[]
  onAdd: (choice: BlueprintChoice) => void
  /** The scene's prop cap is reached. */
  disabled?: boolean
}) {
  const [query, setQuery] = useState('')
  if (blueprints.length === 0) return null

  const needle = query.trim().toLowerCase()
  const shown = needle
    ? blueprints.filter((one) => one.name.toLowerCase().includes(needle))
    : blueprints

  return (
    <div className="mt-2 flex flex-col gap-1.5 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <Package className="size-3.5" aria-hidden />
        From the shelf
      </span>
      {blueprints.length > 12 && (
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a thing"
          className="rounded-lg border border-border bg-transparent px-2 py-1 text-sm text-foreground"
        />
      )}
      <ul className="grid max-h-56 grid-cols-2 gap-1 overflow-y-auto pr-0.5">
        {shown.map((one) => (
          <li key={one.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAdd(one)}
              title={`Add ${one.name}`}
              className="flex w-full items-center gap-1.5 rounded-lg border border-border bg-secondary px-1.5 py-1 text-left transition hover:border-accent/50 disabled:opacity-40 disabled:hover:border-border"
            >
              {/* Decorative, and hidden rather than broken when a model has no
                  picture yet - the name is what the button says. A plain <img>
                  for the reason `PickModel` gives. */}
              {thumbnailFor(one.spec.model) ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={thumbnailFor(one.spec.model)}
                  alt=""
                  className="size-7 shrink-0 rounded bg-background/60 object-contain"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden'
                  }}
                />
              ) : (
                // A model outside the thingiverse's packs has no picture at
                // all, and an empty `src` would re-request the page.
                <span aria-hidden className="size-7 shrink-0 rounded bg-background/60" />
              )}
              <span className="min-w-0 flex-1 truncate text-foreground">{one.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p>Nothing on the shelf is called that.</p>}
    </div>
  )
}
