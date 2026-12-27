import type { Button } from './buttons'

/** One step for a push, and then steps for as long as it is held. */
export class Steps {
  private way: Button | null = null
  private next = 0

  take(ways: ReadonlySet<Button>, now: number): Button | null {
    const way = [...ways][0] ?? null
    if (way !== this.way) {
      this.way = way
      this.next = now + 360
      return way
    }
    if (!way || now < this.next) return null
    this.next = now + 120
    return way
  }
}
