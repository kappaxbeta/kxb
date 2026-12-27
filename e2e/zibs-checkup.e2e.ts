/**
 * Zib's Checkup, played by two real players in two real browsers.
 *
 * The sketch is a canvas inside an opaque-origin iframe, so there is no DOM
 * to read - but Playwright's frames cross the opaque origin, and the sketch
 * is p5 global mode, so its own functions are on the frame's `window`. The
 * spec asks the sketch where Zib's channels are *right now* (Zib breathes,
 * so the answer moves), drives a real mouse along them, and reads the shared
 * table back out of both players' frames.
 *
 * What it proves, in the order a game would:
 *   solo - one doctor: an organ out scores and the tweezers stay; a wall
 *          costs five seconds on the clock and the organ stays in;
 *   1. two doctors get one seat each, agree about it, and play a duel,
 *   2. an organ carried along its channel comes out, scores, and passes the turn,
 *   3. the watcher sees the other doctor's tweezers holding the organ,
 *   4. an organ dragged into a wall buzzes, scores nothing, and passes the turn.
 *
 *   E2E_BASE=http://localhost:3000 npx playwright test e2e/zibs-checkup.e2e.ts
 */
import { expect, test, type Frame } from '@playwright/test'
import { freshRoom, openPlayer, type Player } from './players'

const BASE = process.env.E2E_BASE ?? 'http://localhost:3000'
const XP = 'zibs-checkup'

/** The organs by their index in PARTS - the order is the wire format. */
const JELLY = 0
const HEART = 3

interface Table {
  mode: string
  turnAt: number
  pen: number
  t0: number
  parts: string
  seats: [string, string]
  who: number
  score: [number, number]
  over: string
  move: string
}

/** The frame the sketch runs in, once it has drawn a few frames. */
async function sketchOf(player: Player): Promise<Frame> {
  let found: Frame | null = null
  await expect
    .poll(
      async () => {
        for (const frame of player.page.frames()) {
          const ready = await frame
            .evaluate(() => typeof (window as never as { readTable?: unknown }).readTable === 'function' && (window as never as { frameCount: number }).frameCount > 5)
            .catch(() => false)
          if (ready) { found = frame; return true }
        }
        return false
      },
      { timeout: 180_000 },
    )
    .toBe(true)
  return found!
}

/* The sketch's own globals, spelled loosely: this is test code reaching into
 * somebody else's window, and typing all of p5 for it would be the larger
 * part of the file. */
type Sketch = Record<string, (...args: never[]) => never> & Record<string, never>

const tableOf = (frame: Frame) =>
  frame.evaluate(() => {
    const w = window as unknown as { readTable: () => Table }
    return w.readTable()
  }) as Promise<Table>

const meOf = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { xp: { me: { id: string } } }).xp.me.id)

/** A point on Zib, in Zib units, as a mouse position on the page - breath included. */
async function pagePoint(player: Player, frame: Frame, x: number, y: number) {
  const box = await (await frame.frameElement()).boundingBox()
  const at = await frame.evaluate(
    ([ux, uy]) => {
      const w = window as unknown as Sketch & {
        breathAt: (s: number) => number
        fromRest: (x: number, y: number, b: number) => { x: number; y: number }
        zx: (u: number) => number
        zy: (v: number) => number
        millis: () => number
      }
      const p = w.fromRest(ux, uy, w.breathAt(w.millis() / 1000))
      return { x: w.zx(p.x), y: w.zy(p.y) }
    },
    [x, y] as const,
  )
  return { x: box!.x + at.x, y: box!.y + at.y }
}

const pathOf = (frame: Frame, part: number) =>
  frame.evaluate(
    (index) => (window as unknown as { PARTS: { path: number[][] }[] }).PARTS[index].path,
    part,
  )

/** Pick an organ up from its bed. */
async function grab(player: Player, frame: Frame, part: number) {
  const path = await pathOf(frame, part)
  const bed = await pagePoint(player, frame, path[0][0], path[0][1])
  await player.page.mouse.move(bed.x, bed.y)
  await player.page.mouse.down()
  await expect
    .poll(() => frame.evaluate(() => (window as unknown as { grip: { part: number } | null }).grip?.part ?? -1))
    .toBe(part)
}

/** Carry it along its channel, a little at a time, asking where the walls are now. */
async function carry(player: Player, frame: Frame, part: number) {
  const path = await pathOf(frame, part)
  for (let n = 0; n < path.length - 1; n += 1) {
    const [ax, ay] = path[n]
    const [bx, by] = path[n + 1]
    for (let s = 1; s <= 8; s += 1) {
      const f = s / 8
      const at = await pagePoint(player, frame, ax + (bx - ax) * f, ay + (by - ay) * f)
      await player.page.mouse.move(at.x, at.y)
    }
  }
  await player.page.mouse.up()
}

test.describe.configure({ mode: 'serial' })

test.describe('one doctor against the clock', () => {
  let player: Player
  let frame: Frame

  test.beforeAll(async () => {
    player = await openPlayer('solo', BASE, freshRoom(), XP, { chrome: true })
    frame = await sketchOf(player)
  })

  test.afterAll(async () => {
    await player.context.close()
    await player.browser.close()
  })

  test('an organ out scores, starts the clock, and the tweezers stay with you', async () => {
    await expect.poll(async () => (await tableOf(frame)).mode).toBe('1')
    await grab(player, frame, HEART)
    await carry(player, frame, HEART)
    await expect.poll(async () => (await tableOf(frame)).parts.charAt(HEART)).toBe('0')
    const after = await tableOf(frame)
    expect(after.score[0]).toBe(50)
    expect(after.who).toBe(0)
    expect(after.t0).toBeGreaterThan(0)
  })

  test('a wall costs five seconds, and the organ stays in', async () => {
    await grab(player, frame, JELLY)
    const path = await pathOf(frame, JELLY)
    for (let s = 1; s <= 10; s += 1) {
      const at = await pagePoint(player, frame, path[0][0], path[0][1] + s)
      await player.page.mouse.move(at.x, at.y)
    }
    await player.page.mouse.up()
    await expect.poll(async () => (await tableOf(frame)).pen).toBe(5000)
    const after = await tableOf(frame)
    expect(after.parts.charAt(JELLY)).toBe('.')
    expect(after.who).toBe(0)
    expect(player.problems.filter((one) => !/favicon|404/.test(one))).toEqual([])
  })
})

test.describe("two doctors and Zib", () => {
  let players: Player[] = []
  let frames: Frame[] = []
  let room = ''

  test.beforeAll(async () => {
    room = freshRoom()
    players.push(await openPlayer('one', BASE, room, XP, { chrome: true }))
    players.push(await openPlayer('two', BASE, room, XP, { chrome: true }))
    frames = [await sketchOf(players[0]), await sketchOf(players[1])]
  })

  test.afterAll(async () => {
    for (const player of players) await player.context.close()
    for (const player of players) await player.browser.close()
    players = []
  })

  /** How long the current turn has run, on the keeper's own clock. */
  async function keeperElapsed() {
    for (const frame of frames) {
      const ms = await frame.evaluate(() => {
        const w = window as unknown as { game: { mine: boolean }; readTable: () => { turnAt: number } }
        return w.game.mine ? Date.now() - w.readTable().turnAt : -1
      })
      if (ms >= 0) return ms
    }
    return 0
  }

  /** The player whose turn it is, and the other one, from the table they share. */
  async function turn() {
    // The duel runs a turn clock, and the turn may have started while the
    // second browser was still loading. Never start a carry on a turn with
    // less than half its time left: wait for it to pass, then read again.
    const elapsed = await keeperElapsed()
    if (elapsed > 8_000) {
      await players[0].page.waitForTimeout(Math.max(0, 20_000 - elapsed) + 1_000)
    }
    const table = await tableOf(frames[0])
    const ids = await Promise.all(frames.map(meOf))
    const active = ids.indexOf(table.seats[table.who])
    expect(active).toBeGreaterThanOrEqual(0)
    return { table, active, other: 1 - active }
  }

  test('each doctor gets a chair, and both agree who sits where', async () => {
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all(frames.map(tableOf))
        const ids = await Promise.all(frames.map(meOf))
        return (
          a.mode === '2' &&
          b.mode === '2' &&
          a.seats.join('|') === b.seats.join('|') &&
          ids.every((id) => a.seats.includes(id))
        )
      })
      .toBe(true)
  })

  test('an organ carried along its channel comes out, scores, and passes the tweezers', async () => {
    const { table, active } = await turn()
    const seat = table.who
    await grab(players[active], frames[active], HEART)
    await carry(players[active], frames[active], HEART)
    for (const frame of frames) {
      await expect.poll(async () => (await tableOf(frame)).parts.charAt(HEART)).toBe(String(seat))
      const after = await tableOf(frame)
      expect(after.score[seat]).toBe(table.score[seat] + 50)
      expect(after.who).toBe(1 - seat)
    }
  })

  test("the watcher sees the other doctor's tweezers holding the organ", async () => {
    const { active, other } = await turn()
    await grab(players[active], frames[active], JELLY)
    // A step into the channel, so the avatar has moved and been sent.
    const path = await pathOf(frames[active], JELLY)
    const step = await pagePoint(players[active], frames[active], path[0][0] - 2, path[0][1] - 1)
    await players[active].page.mouse.move(step.x, step.y)
    await expect
      .poll(() =>
        frames[other].evaluate(() => {
          const xp = (window as unknown as {
            xp: { players: { you: boolean; avatar: { data?: { h?: number } } }[] }
          }).xp
          const them = xp.players.find((one) => !one.you)
          return them?.avatar.data?.h ?? -1
        }),
      )
      .toBe(JELLY)
  })

  test('touching a wall buzzes: no points, the organ stays in, the tweezers pass', async () => {
    const { table, active } = await turn()
    const seat = table.who
    // Straight down from the jelly's bed is the middle eye - and a wall long before it.
    const path = await pathOf(frames[active], JELLY)
    for (let s = 1; s <= 10; s += 1) {
      const at = await pagePoint(players[active], frames[active], path[0][0], path[0][1] + s)
      await players[active].page.mouse.move(at.x, at.y)
    }
    await players[active].page.mouse.up()
    for (const frame of frames) {
      await expect.poll(async () => (await tableOf(frame)).move.split(':')[1]).toBe('b')
      const after = await tableOf(frame)
      expect(after.parts.charAt(JELLY)).toBe('.')
      expect(after.score).toEqual(table.score)
      expect(after.who).toBe(1 - seat)
    }
  })

  test('nothing went wrong in either browser', async () => {
    for (const player of players) {
      expect(player.problems.filter((one) => !/favicon|404/.test(one))).toEqual([])
    }
  })
})
