import type { Happening } from '../rules'
import { startSparks } from '../scene/sparks'

/**
 * Shakes and sparks: everything that moves because of a beat and means
 * nothing by itself. Finds who it happened to by `data-at`, so no component
 * has to hand its element to anybody.
 */
export function startStagecraft(root: HTMLElement, canvas: HTMLCanvasElement) {
  const sparks = startSparks(canvas)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const at = (who: string) => root.querySelector<HTMLElement>(`[data-at="${who}"]`)

  const middle = (el: HTMLElement) => {
    const mine = el.getBoundingClientRect()
    const all = root.getBoundingClientRect()
    return { x: mine.left - all.left + mine.width / 2, y: mine.top - all.top + mine.height / 2 }
  }
  const burst = (who: string, kind: Parameters<typeof sparks.burst>[2], count: number) => {
    const el = at(who)
    if (!el) return
    const { x, y } = middle(el)
    sparks.burst(x, y, kind, count)
  }
  const move = (who: string, frames: Keyframe[], duration: number) => {
    if (!calm.matches) at(who)?.animate(frames, { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  }
  const shake = (who: string, by: number) =>
    move(
      who,
      [0, -1, 0.8, -0.5, 0.25, 0].map((s) => ({ transform: `translateX(${s * by}px) rotate(${s * by * 0.12}deg)` })),
      340,
    )

  return {
    react(what: Happening) {
      switch (what.type) {
        case 'move':
          return move('them', [{ transform: 'none' }, { transform: 'translateY(16px) scale(1.09)' }, { transform: 'none' }], 460)
        case 'hit':
          if (what.stopped > 0) burst(what.who, 'guard', 8)
          if (what.n <= 0) return
          burst(what.who, 'hit', 8 + what.n)
          shake(what.who, 6 + Math.min(16, what.n * 0.7))
          return
        case 'zap':
          burst(what.who, 'zap', 14)
          return shake(what.who, 6)
        case 'crowd':
          return burst('you', 'gift', 22)
        case 'won':
          return burst('them', 'gift', 60)
        case 'lost':
          return burst('them', 'love', 34)
        case 'took':
          return burst('middle', 'gift', 40)
        case 'champion':
          return burst('middle', 'gift', 60)
      }
    },
    dispose: () => sparks.dispose(),
  }
}
