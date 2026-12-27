'use client'

import { Redo2, Undo2 } from 'lucide-react'
import type { History } from '@/app/components/editor/history'

/**
 * Back and forward, as two buttons a thumb can find.
 *
 * Keyboard shortcuts are for a keyboard. On a phone a stray tap moves somebody
 * across the stage or changes a world, and these are the only way back.
 */
export function UndoButtons({
  history,
  labels = { undo: 'Undo', redo: 'Redo' },
  onPicture = false,
  className = '',
}: {
  history: History
  labels?: { undo: string; redo: string }
  /** Drawn over a viewport, where it needs a ground of its own to be seen on. */
  onPicture?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex shrink-0 items-center ${
        onPicture ? 'pointer-events-auto rounded-lg border border-white/20 bg-black/50 backdrop-blur-sm' : ''
      } ${className}`}
    >
      {(
        [
          ['undo', history.undo, history.canUndo, Undo2],
          ['redo', history.redo, history.canRedo, Redo2],
        ] as const
      ).map(([which, act, can, Icon]) => (
        <button
          key={which}
          type="button"
          onClick={act}
          disabled={!can}
          title={labels[which]}
          aria-label={labels[which]}
          className={`grid size-8 place-items-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30 ${
            onPicture
              ? 'text-white/85 hover:bg-white/10 hover:text-white'
              : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
          }`}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  )
}
