'use client'

import { useEffect, useState, type RefObject } from 'react'

/**
 * Whether the shot editor's viewport has docked into the corner - phones only.
 *
 * On a phone the viewport is pinned at the top while you work - until you
 * scroll on into the panel, where a pinned picture sits on top of the very
 * fields you scrolled down to reach (a 9:16 shot at 45dvh covers the middle of
 * every form). So once the panel's top comes up under the picture, this says
 * "docked" and the editor turns the picture into a small window in the top
 * corner; scroll back up and it returns to its place. See the viewport in
 * `./shot-editor`.
 *
 * Measured on scroll rather than with an IntersectionObserver because the
 * question is a comparison of two boxes (has the panel's top come up under the
 * picture's bottom?), and the page that scrolls is not always the window - the
 * workspace shell scrolls a container of its own - so the listener is a
 * capturing one on the document, which hears every scroll. A little slack each
 * way stops it flickering at the boundary.
 */
export function useDockedViewport(
  viewport: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
): boolean {
  const [docked, setDocked] = useState(false)

  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 767px)')
    let frame = 0

    const measure = () => {
      frame = 0
      const box = viewport.current
      const aside = panel.current
      if (!box || !aside || !narrow.matches) {
        setDocked(false)
        return
      }
      const under = aside.getBoundingClientRect().top
      const tall = box.getBoundingClientRect().height
      setDocked((was) => (was ? under < tall + 48 : under < tall - 16))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    document.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    narrow.addEventListener('change', schedule)
    schedule()

    return () => {
      if (frame) cancelAnimationFrame(frame)
      document.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      narrow.removeEventListener('change', schedule)
    }
  }, [viewport, panel])

  return docked
}
