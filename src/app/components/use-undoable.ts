'use client'

import { type SetStateAction, useCallback, useEffect, useState } from 'react'
import type { History } from '@/app/components/editor/history'
import { begin, changed, redone, type Stacks, undone } from '@/app/components/undo-stacks'

/**
 * `useState`, with a way back.
 *
 * A drop-in: `set` takes a value or an updater exactly as React's does, so a
 * component that already threads `setShot` everywhere changes one line.
 */
export function useUndoable<T>(
  initial: T,
): [T, (next: SetStateAction<T>) => void, History & { restart: (value: T) => void }] {
  const [stacks, setStacks] = useState<Stacks<T>>(() => begin(initial))

  const set = useCallback((next: SetStateAction<T>) => {
    setStacks((now) =>
      changed(
        now,
        typeof next === 'function' ? (next as (before: T) => T)(now.present) : next,
        Date.now(),
      ),
    )
  }, [])

  const undo = useCallback(() => setStacks(undone), [])
  const redo = useCallback(() => setStacks(redone), [])

  /**
   * A new starting point, with nothing behind it.
   *
   * For what the page picks up on arriving - a draft kept across a reload - which
   * is where somebody already was, not something they did. As a step, the first
   * undo would throw the draft away.
   */
  const restart = useCallback((value: T) => {
    setStacks(begin(value))
  }, [])

  return [
    stacks.present,
    set,
    {
      undo,
      redo,
      restart,
      canUndo: stacks.past.length > 0,
      canRedo: stacks.future.length > 0,
    },
  ]
}

/**
 * Cmd or Ctrl and Z, and with Shift to go forward - unless somebody is typing,
 * where the field's own undo is the one they mean.
 */
export function useUndoKeys({ undo, redo }: History) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])
}
