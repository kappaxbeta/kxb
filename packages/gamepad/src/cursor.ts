import type { Way } from './buttons'
import { press } from './press'
import type { Action, Pointing } from './sheet'

/** A cursor for a stick: slow for a nudge, across the board in a second when pushed. */
const FASTEST = 1150

export class Cursor {
  private dot: HTMLElement | null = null
  private at: Way | null = null

  move(pointing: Pointing, push: Way, dt: number): void {
    const box = pointing.over.getBoundingClientRect()
    const first = this.at === null
    this.at ??= { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const pace = FASTEST * Math.hypot(push.x, push.y) ** 1.2 * dt
    this.at.x = Math.min(box.right - 2, Math.max(box.left + 2, this.at.x + push.x * pace))
    this.at.y = Math.min(box.bottom - 2, Math.max(box.top + 2, this.at.y + push.y * pace))
    this.draw()
    if (first || push.x || push.y) pointing.moved?.(this.at.x, this.at.y)
  }

  press(pointing: Pointing, action: Action): void {
    if (!this.at) return
    const under = document.elementFromPoint(this.at.x, this.at.y)
    const button = under?.closest<HTMLElement>('button, a[href], input, select, [role=button]')
    if (!button) return pointing.pressed(this.at.x, this.at.y, action)
    if (!button.matches(':disabled')) press(button)
  }

  private draw(): void {
    if (!this.dot) {
      this.dot = document.createElement('div')
      this.dot.dataset.padCursor = ''
      this.dot.setAttribute('aria-hidden', 'true')
      Object.assign(this.dot.style, {
        position: 'fixed', left: '0', top: '0', width: '26px', height: '26px', margin: '-13px 0 0 -13px', zIndex: '2147483000', pointerEvents: 'none',
        borderRadius: '50%', border: '3px solid #ffe66d', boxShadow: '0 0 0 2px rgb(0 0 0 / 0.55), inset 0 0 0 2px rgb(0 0 0 / 0.35)',
      })
    }
    // Full screen shows one element and what is in it, and nothing else on the page.
    const home = document.fullscreenElement ?? document.body
    if (this.dot.parentElement !== home) home.append(this.dot)
    if (this.at) this.dot.style.transform = `translate(${this.at.x}px, ${this.at.y}px)`
  }

  /** Out of sight. Where it was is kept, because a menu in between should not lose your place. */
  hide(): void {
    this.dot?.remove()
  }

  forget(): void {
    this.hide()
    this.at = null
  }
}
