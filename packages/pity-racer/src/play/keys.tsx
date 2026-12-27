'use client'

import { useEffect } from 'react'
import { actionOf, dropAll, type Hands } from './hands'

/** The keyboard, while racing. Draws nothing. */
export function Keys({ hands, onPause, onMute }: { hands: Hands; onPause: () => void; onMute: () => void }) {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey) return
      if (event.code === 'Escape' || event.code === 'KeyP') return onPause()
      if (event.code === 'KeyM' && !event.repeat) return onMute()
      const action = actionOf(event.code)
      if (!action) return
      // Space scrolls and Enter presses whatever had focus last; neither while driving.
      event.preventDefault()
      hands.held.add(action)
    }
    const up = (event: KeyboardEvent) => {
      const action = actionOf(event.code)
      if (action) hands.held.delete(action)
    }
    // A key let go of in another window is never heard about.
    const lost = () => dropAll(hands)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', lost)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', lost)
      dropAll(hands)
    }
  }, [hands, onPause, onMute])
  return null
}
