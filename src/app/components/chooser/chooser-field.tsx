'use client'

import { type ReactNode, useState } from 'react'

/**
 * What is chosen now, and the way to choose something else.
 *
 * The closed half of a chooser: a labelled button with the picture on it. The
 * value is a hidden input when it has a `name`, so it goes where a `<select>`
 * went and the form around it does not change.
 */
export function ChooserField({
  label,
  name,
  value,
  picture,
  mark,
  title,
  empty,
  onClear,
  children,
}: {
  label: string
  name?: string
  value: string | null
  picture: string | null
  mark?: ReactNode
  /** What the value is called. */
  title: string | null
  /** What there is instead, until something is picked. */
  empty: string
  onClear: () => void
  /** The open chooser, given the way to shut it. */
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${label}: ${title ?? empty}. Choose`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-border bg-background p-2 text-left text-sm transition-colors hover:border-foreground/40"
        >
          <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element -- a thumbnail already at the size it is drawn, or a data URL
              <img src={picture} alt="" className="h-full w-full object-contain" />
            ) : (
              mark
            )}
          </span>
          <span className={`min-w-0 flex-1 truncate ${title ? '' : 'text-muted-foreground'}`}>
            {title ?? empty}
          </span>
          <span className="shrink-0 pr-1 text-xs text-muted-foreground">
            {value ? 'Change' : 'Choose'}
          </span>
        </button>
        {value ? (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        ) : null}
      </div>
      {open ? children(() => setOpen(false)) : null}
    </div>
  )
}
