import { useEffect, type RefObject } from 'react'

/**
 * Keeps the game above the keyboard.
 *
 * A phone's keyboard does not make the page smaller, it lies on top of it, and
 * iOS then scrolls the page underneath to show the field. The visual viewport
 * knows what is really left to see: `--above` and `--below` are what is hidden
 * of this box at either end, and `data-typing` lets a screen drop everything
 * that is not the page being written on.
 */
export function useKeyboard(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const seen = window.visualViewport
    const box = root.current
    if (!seen || !box) return
    const measure = () => {
      const { top, bottom } = box.getBoundingClientRect()
      // Pinched in is also a small viewport, and has nothing to do with a keyboard.
      const zoomed = seen.scale > 1.05
      const above = zoomed ? 0 : Math.max(0, seen.offsetTop - top)
      const below = zoomed ? 0 : Math.max(0, bottom - seen.offsetTop - seen.height)
      box.style.setProperty('--above', `${Math.round(above)}px`)
      box.style.setProperty('--below', `${Math.round(below)}px`)
      box.toggleAttribute('data-typing', above + below > 120)
    }
    measure()
    seen.addEventListener('resize', measure)
    seen.addEventListener('scroll', measure)
    return () => {
      seen.removeEventListener('resize', measure)
      seen.removeEventListener('scroll', measure)
    }
  }, [root])
}
