import type { Button } from './buttons'
import { press, slide } from './press'

/**
 * The ring: which button on the screen a press would press.
 *
 * It goes round whatever could be clicked right now. What is covered by a card
 * cannot, and is found out the way a mouse would find out - by asking the page
 * what is at that spot. It is real focus too, so a screen reader follows along.
 */
const PRESSABLE = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=radio], [role=tab], [role=switch], [role=option]'
const RING = '3px solid #ffe66d'

type Box = { x: number; y: number; w: number; h: number }
const boxOf = (element: Element): Box => {
  const { x, y, width, height } = element.getBoundingClientRect()
  return { x, y, w: width, h: height }
}

function inView(box: Box): boolean {
  const [x, y] = [box.x + box.w / 2, box.y + box.h / 2]
  return x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight
}

/** `off` is for what cannot be pressed yet, and is there all the same. */
function reachable(element: HTMLElement, off = false): boolean {
  if (element.tabIndex < 0 || element.matches('[data-pad-skip]') || (!off && element.matches(':disabled, [aria-disabled=true]')) || element.closest('[inert], [aria-hidden=true]')) return false
  const box = boxOf(element)
  if (box.w < 4 || box.h < 4 || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
  // Scrolled away is not covered. It is brought into view when the ring gets there.
  if (!inView(box)) return true
  const top = document.elementFromPoint(box.x + box.w / 2, box.y + box.h / 2)
  return top !== null && (element.contains(top) || top.contains(element) || (element as HTMLInputElement).labels?.[0]?.contains(top) === true)
}

const all = (within: ParentNode): HTMLElement[] => [...within.querySelectorAll<HTMLElement>(PRESSABLE)].filter((one) => reachable(one))

/**
 * How far it is to something, that way. Null if it is not that way at all.
 * Off to the side counts for more than further on, or a row of buttons would be left by its corner.
 */
export function distance(from: Box, to: Box, way: Button): number | null {
  const gap = (a: number, aw: number, b: number, bw: number) => Math.max(0, Math.max(a, b) - Math.min(a + aw, b + bw))
  const [dx, dy] = [to.x + to.w / 2 - (from.x + from.w / 2), to.y + to.h / 2 - (from.y + from.h / 2)]
  const flat = way === 'left' || way === 'right'
  const ahead = way === 'left' ? -dx : way === 'right' ? dx : way === 'up' ? -dy : dy
  if (ahead < 3) return null
  const aside = flat ? gap(from.y, from.h, to.y, to.h) : gap(from.x, from.w, to.x, to.w)
  const on = flat ? gap(from.x, from.w, to.x, to.w) : gap(from.y, from.h, to.y, to.h)
  // Beside it and a hair lower is beside it. The other way gets there.
  if (aside > ahead * 3) return null
  return on + aside * 3 + Math.abs(flat ? dy : dx) * 0.12 + ahead * 0.02
}

export class Ring {
  private at: HTMLElement | null = null
  private was = { outline: '', offset: '' }
  private checked = 0
  /** Put down for want of anything better: what the screen starts on was not ready, or had something over it. */
  private meanwhile = false

  get element(): HTMLElement | null {
    return this.at
  }

  /** Keeps it on something that is there. Cheap most of the time: what can be reached only changes with the screen. */
  keep(within: HTMLElement | null, now: number): void {
    if (now < this.checked && this.at?.isConnected !== false) return
    this.checked = now + 180
    if (this.meanwhile) {
      const ready = all(within ?? document).find((one) => one.matches('[data-pad-first]'))
      if (ready) return this.go(ready)
    }
    if (this.at?.isConnected && reachable(this.at) && (!within || within.contains(this.at) || this.at.closest('[role=dialog]'))) return
    this.start(this.first(within))
  }

  /**
   * Whatever the screen is asking: what says so, or has the focus already, or
   * else the biggest button. If what says so cannot be pressed yet - a game still
   * loading, a card still in the air - nothing is, for as long as that takes: a
   * thumb that goes on pressing should not end up pressing something else.
   */
  private first(within: HTMLElement | null, wait = true): HTMLElement | null {
    // The way out of a game is never where anybody starts.
    const here = all(within ?? document).filter((one) => !one.matches('[data-pad-last]'))
    const said = here.find((one) => one.matches('[data-pad-first]')) ?? here.find((one) => one === document.activeElement)
    if (said) return said
    if (wait && [...(within ?? document).querySelectorAll<HTMLElement>('[data-pad-first]')].some((one) => reachable(one, true))) return null
    const size = (one: HTMLElement) => Math.min(one.offsetWidth * one.offsetHeight, 60_000)
    return here.filter((one) => one.matches('button, a')).reduce<HTMLElement | null>((best, one) => (!best || size(one) > size(best) * 1.15 ? one : best), null) ?? here[0] ?? null
  }

  private start(element: HTMLElement | null): void {
    this.go(element)
    this.meanwhile = element?.matches('[data-pad-first]') === false
  }

  move(way: Button, within: HTMLElement | null): void {
    if (!this.at) return this.start(this.first(within, false))
    // From here on it is where somebody put it.
    this.meanwhile = false
    if ((way === 'left' || way === 'right') && slide(this.at, way === 'right' ? 1 : -1)) return
    const from = boxOf(this.at)
    let best: { one: HTMLElement; far: number } | null = null
    for (const one of all(within ?? document)) {
      if (one === this.at) continue
      const far = distance(from, boxOf(one), way)
      if (far !== null && (!best || far < best.far)) best = { one, far }
    }
    if (best) this.go(best.one)
  }

  press(): void {
    if (!this.at) return
    const one = this.at
    press(one)
    // It may have opened, closed or replaced anything.
    this.checked = 0
  }

  go(element: HTMLElement | null): void {
    this.meanwhile = false
    if (element === this.at) return
    this.drop()
    if (!element) return
    this.at = element
    this.was = { outline: element.style.outline, offset: element.style.outlineOffset }
    element.style.outline = RING
    element.style.outlineOffset = '3px'
    element.focus({ preventScroll: true })
    if (!inView(boxOf(element))) element.scrollIntoView({ block: 'center', inline: 'center' })
  }

  drop(): void {
    if (!this.at) return
    this.at.style.outline = this.was.outline
    this.at.style.outlineOffset = this.was.offset
    if (document.activeElement === this.at) this.at.blur()
    this.at = null
  }
}
