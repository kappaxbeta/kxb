/**
 * Between two steps of the war: ten a second is right for the rules and far too
 * few to look at. Everybody drawn slides after where they really are, and turns
 * to face the way they are going.
 */
export type Slid = { x: number; y: number; turn: number; hp: number; hit: number; seen: number }

export class Glide {
  private all = new Map<number, Slid>()
  private frame = 0

  begin(): void {
    this.frame += 1
  }

  /** `pull` is how hard it is drawn to the real spot: about the inverse of the seconds it lags. */
  at(id: number, x: number, y: number, hp: number, dt: number, pull = 9): Slid {
    let one = this.all.get(id)
    if (!one) this.all.set(id, (one = { x, y, turn: 0, hp, hit: 0, seen: 0 }))
    const dx = x - one.x
    const dy = y - one.y
    const far = Math.hypot(dx, dy)
    if (far > 6) {
      one.x = x
      one.y = y
    } else {
      const k = 1 - Math.exp(-dt * pull)
      one.x += dx * k
      one.y += dy * k
      if (far > 0.05) {
        const want = Math.atan2(dx, dy)
        const off = Math.atan2(Math.sin(want - one.turn), Math.cos(want - one.turn))
        one.turn += off * (1 - Math.exp(-dt * 10))
      }
    }
    if (hp < one.hp - 0.01) one.hit = 1
    one.hit = Math.max(0, one.hit - dt * 4)
    one.hp = hp
    one.seen = this.frame
    return one
  }

  face(id: number, x: number, y: number): void {
    const one = this.all.get(id)
    if (one) one.turn = Math.atan2(x - one.x, y - one.y)
  }

  /** Forgets whoever was not asked about since `begin`. */
  end(): void {
    for (const [id, one] of this.all) if (one.seen !== this.frame) this.all.delete(id)
  }
}
