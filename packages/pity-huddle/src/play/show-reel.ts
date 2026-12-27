import { roomAt, solve, tilt, type Dir, type Room } from '../rules'
import type { Stage } from '../scene'

/**
 * What goes on behind the cover: the game, playing itself. Rooms from numbers
 * nobody is going to get to, so that nothing is given away.
 */
const FROM = 7_000_000
const PAUSE = 1050
const ADMIRE = 2600

export class ShowReel {
  private timer = 0
  private nth = 0

  constructor(private stage: Stage) {}

  start(): void {
    this.stop()
    let room: Room = roomAt(FROM + this.nth)
    // Something with a crowd in it, that is over in half a minute.
    for (let look = 0; look < 12 && (room.start.length < 4 || room.par > 9); look++) room = roomAt(FROM + ++this.nth)
    this.nth += 1
    const way = solve(room)?.way ?? []
    this.stage.set(room, room.start, true)
    this.timer = window.setTimeout(() => this.step(room, room.start, way), PAUSE * 1.6)
  }
  stop(): void {
    window.clearTimeout(this.timer)
  }

  private step(room: Room, crowd: readonly number[], [dir, ...rest]: Dir[]): void {
    const after = dir === undefined ? null : tilt(room, crowd, dir)
    if (!after) {
      this.stage.cheer()
      this.timer = window.setTimeout(() => this.start(), ADMIRE)
      return
    }
    const long = this.stage.slide(after, dir)
    this.timer = window.setTimeout(() => {
      this.stage.settle(after.crowd)
      this.timer = window.setTimeout(() => this.step(room, after.crowd, rest), PAUSE)
    }, long * 1000)
  }
}
