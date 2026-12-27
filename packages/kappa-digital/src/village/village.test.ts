import { describe, expect, it } from 'bun:test'
import { existsSync } from 'node:fs'
import {
  aim, allSeats, arrive, barsOf, begin, BOOTH, buy, clubGuests, COLOURS, combine, copyAll, CRITTERS, deliver, dig, doorstep, doorway, form, formAll, give, granted, grant, groundAt, growth, have, HONOUR, HOUSES, inkOf, invest, isShape, KEEPS, KIOSK, lift, loves, MAILBOX,
  live, modelOf, moveIn, neighbours, partsOf, parcels, pick, placeOf, plant, plantAt, post, present, put, readVillage, restOn, ripe, roomOf, ROOMS, scrapAll, sell, SHAPE_COLOURS, SHAPE_KINDS, shapeNear, shapeSolid, solidsIn, STAGES, SWITCH,
  STEP, takeApart, takeOut, tear, thingAt, THINGS, thingsIn, tilesOf, tune, unread, unscrapAll, unwrap, walk, wishOf, dice, type Body, type Kind, type Shape, type Village, type Writer,
} from './index'

const NOW = 1_800_000_000_000
const fresh = (kind: Kind = 'dragon'): Village => begin(4242, kind, '', NOW)
const body = (x: number, z: number, y = 0): Body => ({ x, y, z, face: 0, rise: 0, aloft: false })
/** An empty bit of grass, for whatever a test wants to do there. */
function lawn(village: Village): { x: number; z: number } {
  for (let x = -18; x < 18; x += 1)
    for (let z = -2; z < 9; z += 1) {
      const open = [0, 1, 2].every((i) => [0, 1, 2].every((j) => groundAt(village.seed, x + i, z + j) === 'grass' && !plantAt(village, x + i, z + j) && !HOUSES.some((h) => Math.abs(h.x - x - i) < 4 && Math.abs(h.z - z - j) < 5)))
      if (open) return { x, z }
    }
  throw new Error('No lawn')
}
const stroll = (village: Village, who: Body, goX: number, goZ: number, seconds: number, place: 'out' | 'home' = 'out', jump = false) => {
  const solids = solidsIn(village, place)
  let news = null
  for (let step = 0; step < seconds * 60; step += 1) news = walk(village, place, solids, who, goX, goZ, 1 / 60, jump && step === 0) ?? news
  return news
}

describe('the garden', () => {
  it('grows a flower from a seed, and lets it be picked again and again', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    expect(plant(village, 'tulip', x, z, NOW)).toBe(true)
    expect(have(village, 'seed:tulip')).toBe(2)
    expect(plant(village, 'tulip', x, z, NOW)).toBe(false)
    const tulip = plantAt(village, x, z)!
    expect(growth(tulip, NOW + 30_000)).toBeCloseTo(0.5)
    expect(pick(village, tulip, NOW + 30_000)).toBe(0)
    expect(pick(village, tulip, NOW + 61_000)).toBe(1)
    expect(ripe(tulip, NOW + 62_000)).toBe(false)
    expect(pick(village, tulip, NOW + 61_000 + 46_000)).toBe(1)
    expect(have(village, 'flower:tulip')).toBe(2)
    dig(village, tulip)
    expect(have(village, 'seed:tulip')).toBe(3)
  })

  it('gives three fruit from a grown tree, which the vendor buys', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    expect(plant(village, 'peach', x + 1, z + 1, NOW)).toBe(true)
    give(village, 'seed:peach')
    expect(plant(village, 'peach', x + 2, z + 1, NOW)).toBe(false)
    expect(pick(village, plantAt(village, x + 1, z + 1)!, NOW + 181_000)).toBe(3)
    const before = village.bits
    expect(sell(village, 'fruit:peach', 99)).toBeGreaterThan(0)
    expect(village.bits).toBeGreaterThan(before)
    expect(have(village, 'fruit:peach')).toBe(0)
  })

  it('does not grow in the sea, on a street or in a house', () => {
    const village = fresh()
    expect(plant(village, 'tulip', 0, 40, NOW)).toBe(false)
    expect(plant(village, 'tulip', 0, 8, NOW)).toBe(false)
    expect(plant(village, 'tulip', HOUSES[0].x, HOUSES[0].z, NOW)).toBe(false)
  })
})

describe('furnishing', () => {
  it('puts a thing down in front of somebody, and takes it up again', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    const at = aim('chair', 1, { x, z, face: 0 })
    const chair = put(village, 'out', solidsIn(village, 'out'), 'chair', 1, at.x, at.z, 0)!
    expect(chair).toMatchObject({ x, z: z + 1, y: 0, turn: 1 })
    expect(have(village, 'thing:chair')).toBe(0)
    give(village, 'thing:chair')
    expect(put(village, 'out', solidsIn(village, 'out'), 'chair', 0, at.x, at.z, 0)).toBeNull()
    expect(thingAt(village.things, x, z + 1, 0)).toBe(chair)
    expect(lift(village, chair)).toBe(true)
    expect(have(village, 'thing:chair')).toBe(2)
  })

  it('stands a table on a rug and a chair on a platform, but nothing in the sea', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    for (const kind of ['rug', 'table', 'chair', 'lamp']) give(village, `thing:${kind}` as 'thing:rug', 2)
    expect(put(village, 'out', [], 'rug', 0, x + 0.5, z + 0.5, 0)).not.toBeNull()
    expect(put(village, 'out', [], 'table', 0, x, z, 0)).not.toBeNull()
    expect(put(village, 'out', [], 'rug', 0, x + 0.5, z + 0.5, 0)).toBeNull()
    const deck = takeOut(village, 'platform', 'out', x + 2, z + 1, [], 0)!
    form(deck, { stretch: 'w', by: -8 })
    const chair = put(village, 'out', solidsIn(village, 'out'), 'chair', 0, x + 2, z + 1, 0)
    expect(chair?.y).toBe(0.25)
    expect(put(village, 'out', solidsIn(village, 'out'), 'lamp', 0, 0, 40, 0)).toBeNull()
  })

  it('furnishes the player\'s own room and nobody else\'s', () => {
    const village = fresh()
    give(village, 'thing:lamp', 2)
    expect(put(village, 'home', solidsIn(village, 'home'), 'lamp', 0, 3, 1, 0)?.place).toBe('home')
    expect(put(village, 'at:turtle', [], 'lamp', 0, 2, 3, 0)).toBeNull()
  })

  it('has a price and a name on everything, and sells only what has been unlocked', () => {
    const village = fresh()
    village.bits = 1000
    expect(buy(village, 'thing:orb')).toBe(false)
    expect(buy(village, 'thing:couch')).toBe(true)
    expect(village.bits).toBe(1000 - THINGS.couch.price)
  })
})

describe('resting', () => {
  it('seats two on a couch, a third nowhere, and turns with the couch', () => {
    const village = fresh()
    const couch = village.things.find((one) => one.kind === 'couch')!
    const first = restOn(couch, couch, [])!
    const second = restOn(couch, couch, [first])!
    expect(first.pose).toBe('sit')
    expect(second.x).not.toBe(first.x)
    expect(restOn(couch, couch, [first, second])).toBeUndefined()
    couch.turn = 1
    const [turned] = allSeats(village, 'out').filter((one) => one.on!.id === couch.id)
    expect(turned.face).toBeCloseTo(Math.PI / 2)
    expect(turned.z).not.toBeCloseTo(couch.z)
  })
  it('has a bed to lie on at home from the first day', () => {
    expect(allSeats(fresh(), 'home').some((one) => one.pose === 'lie')).toBe(true)
  })
})

describe('houses', () => {
  for (const house of HOUSES)
    it(`lets somebody into house ${house.slot} and out again`, () => {
      const village = fresh('turtle')
      const visitor = body(doorstep(house).x, doorstep(house).z)
      stroll(village, visitor, 0, -3, 1)
      const to = doorway(village, 'out', visitor, -1)!
      expect(to).toBe(placeOf(house, 'turtle'))
      Object.assign(visitor, arrive(village, 'out', to))
      const solids = solidsIn(village, to)
      for (let step = 0; step < 90; step += 1) walk(village, to, solids, visitor, 0, 3, 1 / 60)
      expect(doorway(village, to, visitor, 1)).toBe('out')
    })
  it('has a club under the square, with a switch and a booth that can be walked up to', () => {
    const village = fresh()
    const guest = body(KIOSK.x, KIOSK.z + 3)
    stroll(village, guest, 0, -3, 1)
    expect(doorway(village, 'out', guest, -1)).toBe('club')
    Object.assign(guest, arrive(village, 'out', 'club'))
    const solids = solidsIn(village, 'club')
    const go = (x: number, z: number) => {
      for (let step = 0; step < 240; step += 1) walk(village, 'club', solids, guest, Math.sign(x - guest.x) * Math.min(3, Math.abs(x - guest.x) * 9), Math.sign(z - guest.z) * Math.min(3, Math.abs(z - guest.z) * 9), 1 / 60)
    }
    go(SWITCH.x, SWITCH.z + 0.8)
    expect(Math.hypot(guest.x - SWITCH.x, guest.z - SWITCH.z)).toBeLessThan(1.2)
    go(SWITCH.x, 0)
    go(BOOTH.x, BOOTH.z + 1)
    expect(guest.z).toBeLessThan(BOOTH.z + 1.6)
    expect(clubGuests(village)).toHaveLength(3)
    expect(arrive(village, 'club', 'out')).toMatchObject({ x: KIOSK.x, face: 0 })
  })

  it('gives every neighbour a room whose furniture fits inside it', () => {
    for (const [who, things] of Object.entries(ROOMS)) {
      const taken = new Set<string>()
      for (const one of things)
        for (const [x, z] of tilesOf(one)) {
          expect(Math.abs(x) <= 5 && Math.abs(z) <= 4, `${who} ${one.kind}`).toBe(true)
          const tile = `${THINGS[one.kind].h > 0}:${x}:${z}`
          expect(taken.has(tile), `${who} ${one.kind} ${tile}`).toBe(false)
          taken.add(tile)
        }
    }
    expect(neighbours('butterfly')).toEqual(['dragon', 'turtle', 'cowgirl'])
  })
})

describe('shapes', () => {
  it('come in any colour, alone or as a whole sculpture, and stay that way when saved', () => {
    const village = fresh()
    village.bits = 500
    const one = takeOut(village, 'cube', 'out', 0, 10, [], 0)!
    const two = takeOut(village, 'cube', 'out', 1, 10, [], 0)!
    const plain = inkOf(two)
    formAll([one], one, { tint: '#123abc' })
    expect([inkOf(one), inkOf(two)]).toEqual(['#123abc', plain])
    for (const bad of ['red', '#12', '#12345g', 'url(x)']) form(one, { tint: bad })
    expect(inkOf(one)).toBe('#123abc')
    expect(combine(village, one)).toBe(2)
    formAll(partsOf(village, one), one, { tint: '#00ff88' })
    expect(readVillage(JSON.parse(JSON.stringify(village)))!.shapes.filter((one) => one.group === village.shapes.at(-1)!.group).map(inkOf)).toEqual(['#00ff88', '#00ff88'])
    formAll(partsOf(village, one), one, { colour: 3 })
    expect([one, two].map(inkOf)).toEqual([SHAPE_COLOURS[3], SHAPE_COLOURS[3]])
  })
  const alone = (part: Partial<Shape>): Shape => ({ id: 1, shape: 'cube', place: 'out', x: 0, y: 0, z: 0, w: 2, h: 2, d: 2, turn: 0, lay: false, colour: 0, finish: 'neon', ...part })
  const top = (part: Partial<Shape>, x: number, z: number) => shapeSolid(alone(part)).spans(x, z)

  it('are solid exactly where they are drawn', () => {
    expect(top({}, 0.9, 0.9)).toEqual([[0, 2]])
    expect(top({}, 1.1, 0)).toEqual([])
    expect(top({ turn: 3 }, 1.3, 0)).toEqual([[0, 2]])
    expect(top({ shape: 'ball', y: 1 }, 0, 0)).toEqual([[1, 3]])
    expect(top({ shape: 'cone' }, 0.5, 0)).toEqual([[0, 1]])
    // The high end of a ramp is at the back, and turned half round it is at the front.
    expect(top({ shape: 'ramp' }, 0, -0.9)[0][1]).toBeCloseTo(1.9)
    expect(top({ shape: 'ramp', turn: 12 }, 0, 0.9)[0][1]).toBeCloseTo(1.9)
    expect(top({ shape: 'ring' }, 0, 0)).toHaveLength(2)
    expect(top({ shape: 'arch' }, 0, 0)[0][0]).toBeGreaterThan(1)
  })
  it('can be laid on their backs, where height and depth change places', () => {
    expect(top({ shape: 'pillar', h: 4, d: 1, w: 1, lay: true }, 0, 1.9)[0][1]).toBeCloseTo(1)
    expect(top({ shape: 'ring', d: 0.5, lay: true }, 0, 0)).toEqual([])
    expect(top({ shape: 'cone', h: 4, lay: true }, 0, 1.5)[0][1]).toBeGreaterThan(top({ shape: 'cone', h: 4, lay: true }, 0, -1.5)[0][1])
  })

  it('are formed: moved, stretched, sized, turned, coloured, copied and scrapped', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    const count = village.shapes.length
    for (const kind of SHAPE_KINDS) expect(isShape(kind)).toBe(true)
    const ball = takeOut(village, 'ball', 'out', x, z, [], 0)!
    form(ball, { stretch: 'h', by: 4 })
    expect(ball).toMatchObject({ w: 1, h: 2, d: 1 })
    form(ball, { size: 2 })
    expect(ball.h / ball.w).toBeCloseTo(2, 0)
    form(ball, { turn: -1 })
    expect(ball.turn).toBe(23)
    form(ball, { move: [0, -9, 0] })
    expect(ball.y).toBe(0)
    form(ball, { colour: -1 })
    form(ball, { finish: true })
    expect(copyAll(village, ball)!.y).toBe(ball.h)
    expect(shapeNear(village, 'out', { x, z: z - 1, face: 0 })).toBeDefined()
    scrapAll(village, ball)
    expect(village.shapes).toHaveLength(count + 1)
  })

  it('carry somebody: up a ramp, onto a deck, and down off the end', () => {
    const village = fresh()
    village.shapes = [alone({ id: 90, shape: 'ramp', x: 0, z: 9, w: 2, h: 1, d: 3 }), alone({ id: 91, shape: 'platform', x: 0, z: 6, w: 2, h: 1, d: 3 })]
    const climber = body(0, 11.5)
    stroll(village, climber, 0, -3, 1.6)
    expect(climber.y).toBeCloseTo(1)
    expect(climber.z).toBeLessThan(7)
    stroll(village, climber, 0, -3, 1.4)
    expect(climber).toMatchObject({ y: 0, aloft: false })
  })
  it('can be reached with a second jump where one is not enough, and only one second jump', () => {
    const village = fresh()
    village.shapes = []
    const solids = solidsIn(village, 'out')
    const height = (jumps: number[]) => {
      const who = body(0, 9)
      let top = 0
      for (let step = 0; step < 260; step += 1) {
        walk(village, 'out', solids, who, 0, 0, 1 / 60, jumps.includes(step))
        top = Math.max(top, who.y)
      }
      expect(who).toMatchObject({ y: 0, aloft: false })
      return top
    }
    expect(height([0, 20])).toBeGreaterThan(height([0]) + 0.8)
    expect(height([0, 20, 40, 45])).toBeCloseTo(height([0, 20]))
    // And the ground gives it back.
    expect(height([0, 20, 100, 120])).toBeCloseTo(height([0, 20]))
  })
  it('stop a walker who meets the side, and let one through an arch', () => {
    const village = fresh()
    village.shapes = [alone({ x: 0, z: 8 })]
    const walker = body(0, 11)
    stroll(village, walker, 0, -3, 2)
    expect(walker.z).toBeGreaterThan(9)
    village.shapes = [alone({ shape: 'arch', w: 3, h: 3, d: 0.75, x: 0, z: 8 })]
    stroll(village, walker, 0, -3, 1.5)
    expect(walker.z).toBeLessThan(7.5)
  })
  it('make a bridge over the sea, which is otherwise wet', () => {
    const village = fresh()
    const edge = body(0, 25)
    stroll(village, edge, 0, 3, 1)
    expect(edge.z).toBeLessThan(25.6)
    expect(stroll(village, edge, 0, 3, 2, 'out', true)).toBe('splash')
    village.shapes = [alone({ shape: 'platform', w: 3, h: 0.25, d: 6, x: 0, z: 28 })]
    const dry = body(0, 25)
    stroll(village, dry, 0, 3, 1)
    expect(dry.z).toBeGreaterThan(27)
    expect(dry.y).toBe(0.25)
  })
  it('leave the middle sculpture of a new village climbable', () => {
    expect(STEP).toBeGreaterThan(0.25)
    const village = fresh()
    const walker = body(1.2, 3)
    stroll(village, walker, 0, -3, 0.7)
    expect(walker.y).toBe(0.25)
  })
})

describe('sculptures', () => {
  it('are bought by the piece, and scrap pays all of it back', () => {
    const village = fresh()
    const { x, z } = lawn(village)
    village.bits = 20
    const ring = takeOut(village, 'ring', 'out', x, z, [], 0)!
    expect(village.bits).toBe(6)
    expect(takeOut(village, 'ring', 'out', x, z, [], 0)).toBeNull()
    expect(copyAll(village, ring)).toBeNull()
    const parts = scrapAll(village, ring)
    expect(village.bits).toBe(20)
    expect(unscrapAll(village, parts)).toBe(true)
    expect(village.bits).toBe(6)
  })
  it('are combined from whatever touches, move and turn as one, and come apart again', () => {
    const village = fresh()
    Object.assign(village, { shapes: [], bits: 500 })
    const base = takeOut(village, 'platform', 'out', 10, 0, [], 0)!
    const ball = takeOut(village, 'ball', 'out', 11, 0, [], 0)!
    Object.assign(ball, { y: 0.25 })
    const cone = takeOut(village, 'cone', 'out', 11, 0, [], 0)!
    Object.assign(cone, { y: 1.25 })
    const other = takeOut(village, 'cube', 'out', 16, 0, [], 0)!
    // The cone only touches the ball, and joins once the ball has.
    expect(combine(village, base)).toBe(2)
    expect(combine(village, base)).toBe(3)
    expect(combine(village, base)).toBe(0)
    const parts = partsOf(village, cone)
    expect(parts).toHaveLength(3)
    expect(formAll(parts, base, { move: [1, 1, 0] })).toBe(true)
    expect(ball).toMatchObject({ x: 12, y: 1.25 })
    expect(formAll(parts, base, { move: [0, -2, 0] })).toBe(false)
    expect(base.y).toBe(1)
    formAll(parts, base, { turn: 1 })
    expect(ball).toMatchObject({ x: 11, z: -1, turn: 6 })
    for (let quarter = 0; quarter < 3; quarter += 1) formAll(parts, base, { turn: 1 })
    expect(ball).toMatchObject({ x: 12, z: 0, turn: 0 })
    const twin = copyAll(village, ball)!
    expect(partsOf(village, twin)).toHaveLength(3)
    expect(twin.y - ball.y).toBe(2.75)
    expect(partsOf(village, other)).toEqual([other])
    takeApart(village, base)
    expect(partsOf(village, base)).toEqual([base])
    expect(partsOf(village, twin)).toHaveLength(3)
  })
})

describe('building a house', () => {
  it('goes from a tent to a palace on what fruit brings in, and gets wider inside', () => {
    const village = fresh()
    expect(roomOf(village, 'home').w).toBe(STAGES[0].w)
    give(village, 'fruit:peach', 10)
    sell(village, 'fruit:peach', 10)
    const { bits } = village
    expect(invest(village, 100)).toEqual({ took: 100, built: false })
    expect(village.home).toMatchObject({ stage: 0, paid: 100 })
    expect(village.bits).toBe(bits - 100)
    village.bits = 1e6
    expect(invest(village, 1e6)).toEqual({ took: STAGES[1].cost - 100, built: true })
    expect(village.home).toMatchObject({ stage: 1, paid: 0 })
    while (village.home.stage < STAGES.length - 1) invest(village, 1e6)
    expect(invest(village, 1e6)).toEqual({ took: 0, built: false })
    expect(roomOf(village, 'home').w).toBeGreaterThan(9)
    // Neighbours do not move house because the player does.
    expect(roomOf(village, 'at:turtle').w).toBe(5.5)
  })
  it('lets somebody in and out at every stage, past what stood there before', () => {
    for (let stage = 0; stage < STAGES.length; stage += 1) {
      const village = fresh()
      village.home.stage = stage
      const walker = body(HOUSES[0].x, HOUSES[0].z + 4.2)
      stroll(village, walker, 0, -3, 0.6)
      expect(doorway(village, 'out', walker, -1)).toBe('home')
      const inside: Body = { ...walker, ...arrive(village, 'out', 'home') }
      stroll(village, inside, 0, 3, 1, 'home')
      expect(doorway(village, 'home', inside, 1)).toBe('out')
    }
  })
})

describe('the post', () => {
  const write: Writer = ({ why, text }) => `${why}: ${text}`
  it('starts with a hello and a present, once', () => {
    const village = fresh()
    expect(deliver(village, NOW + 1000, write)).toEqual([])
    const [hello] = deliver(village, NOW + 30_000, write)
    expect(hello).toMatchObject({ text: 'hello: ', gift: 'thing:lamp', read: false })
    expect(deliver(village, NOW + 31_000, write)).toEqual([])
    expect(unread(village)).toBe(1)
    expect(unwrap(village, hello.id)).toBe('thing:lamp')
    expect(unwrap(village, hello.id)).toBeNull()
    expect(have(village, 'thing:lamp')).toBe(1)
    expect(deliver(village, NOW + 3_600_000, write)[0].text).toBe('news: ')
  })
  it('answers a letter after a while, and a present with a present', () => {
    const village = fresh()
    village.news = Number.MAX_SAFE_INTEGER
    give(village, 'thing:telly')
    expect(post(village, 'turtle', '   ', undefined, NOW)).toBe(false)
    expect(post(village, 'dragon', 'To myself', undefined, NOW)).toBe(false)
    expect(post(village, 'turtle', ' Hello! ', 'thing:telly', NOW)).toBe(true)
    expect(have(village, 'thing:telly')).toBe(0)
    expect(post(village, 'turtle', 'And another', undefined, NOW)).toBe(false)
    expect(deliver(village, NOW + 20_000, write)).toEqual([])
    const [answer] = deliver(village, NOW + 120_000, write)
    expect(answer).toMatchObject({ from: 'turtle', text: 'answer: Hello!' })
    expect(parcels(village)).toEqual([answer])
    expect(post(village, 'turtle', 'And another', undefined, NOW)).toBe(true)
    // It stands in the turtle's house from now on, on a spot that was kept free.
    expect(loves('turtle', 'thing:telly')).toBe(true)
    expect(thingsIn(village, 'at:turtle').at(-1)).toMatchObject({ kind: 'telly', ...HONOUR })
    for (const who of ['turtle', 'dragon', 'butterfly', 'cowgirl'] as const) for (const [i, j] of tilesOf({ kind: 'bed', ...HONOUR, turn: 0 })) expect(thingAt(ROOMS[who], i, j, 0), who).toBeUndefined()
  })
  it('takes a present by hand, and never loses one', () => {
    const village = fresh()
    village.news = Number.MAX_SAFE_INTEGER
    give(village, 'flower:tulip')
    expect(present(village, 'butterfly', 'flower:tulip', NOW)).toBe(true)
    expect(present(village, 'butterfly', 'flower:tulip', NOW)).toBe(false)
    const [thanks] = deliver(village, NOW + 120_000, write)
    expect(thanks.text).toBe('thanks: ')
    const gift = thanks.gift!
    const before = have(village, gift)
    tear(village, thanks.id)
    expect(village.mail).toEqual([])
    expect(have(village, gift)).toBe(before + 1)
  })
  it('keeps a full mailbox to its size without throwing out anything unread', () => {
    const village = fresh()
    for (let n = 0; n < 60; n += 1) {
      village.news = Number.MAX_SAFE_INTEGER
      post(village, 'turtle', `Letter ${n}`, undefined, NOW)
      for (const letter of deliver(village, NOW + 200_000, write)) letter.read = n % 2 === 0
    }
    expect(village.mail.length).toBeLessThanOrEqual(KEEPS)
    expect(village.mail.filter((one) => !one.read).length).toBeGreaterThan(20)
  })
  it('has a mailbox somebody can stand in front of', () => {
    const village = fresh()
    const walker = body(MAILBOX.x, MAILBOX.z + 2)
    stroll(village, walker, 0, -3, 1)
    expect(walker.z).toBeGreaterThan(MAILBOX.z + 0.3)
    expect(walker.z).toBeLessThan(MAILBOX.z + 1.2)
  })
})

describe('neighbours', () => {
  it('wish for things that can be had, pay for them, and then want something else', () => {
    const village = fresh()
    village.peak = 3
    for (let turn = 0; turn < 30; turn += 1) {
      const wish = wishOf(village, 'turtle')
      if ('bring' in wish) give(village, wish.bring, wish.count)
      else if ('see' in wish) village.things.push({ id: village.next++, kind: wish.see, place: 'out', x: 0, y: 0, z: 0, turn: 0 })
      else for (let n = 0; n < wish.sculpture; n += 1, village.bits += 6) takeOut(village, 'cube', 'out', 0, 0, [], 0)
      expect(granted(village, wish)).toBe(true)
      const before = village.bits
      expect(grant(village, 'turtle')).toEqual(wish)
      expect(village.bits).toBe(before + wish.bits)
    }
    expect(village.granted.turtle).toBe(30)
  })
  it('wander about for ten minutes without ending up in the sea or in a wall', () => {
    const village = fresh()
    const people = moveIn(village)
    const roll = dice(9)
    const solids = solidsIn(village, 'out')
    const seen = { sat: false, far: 0 }
    for (let step = 0; step < 10 * 60 * 20; step += 1) {
      live(village, people, solids, { x: 0, z: 6, rest: null, place: 'home' }, 1 / 20, roll)
      for (const one of people) {
        if (one.rest) seen.sat = true
        seen.far = Math.max(seen.far, Math.hypot(one.x, one.z))
        expect(one.y).toBeGreaterThan(-0.5)
      }
    }
    expect(seen.sat).toBe(true)
    expect(seen.far).toBeGreaterThan(8)
  })
})

describe('signal', () => {
  it('goes up as the village fills, and never takes back what it unlocked', () => {
    const village = fresh()
    expect(tune(village, NOW)).toBeNull()
    for (let n = 0; n < 60; n += 1) village.things.push({ id: 1000 + n, kind: 'tile', place: 'out', x: n, y: 0, z: 0, turn: 0 })
    expect(tune(village, NOW)).toBe(village.peak)
    const { peak } = village
    village.things = []
    expect(tune(village, NOW)).toBeNull()
    expect(village.peak).toBe(peak)
    expect(barsOf(0)).toBe(1)
    expect(barsOf(9999)).toBe(5)
  })
})

describe('a saved village', () => {
  it('comes back the same', () => {
    const village = begin(77, 'butterfly', 'Mint', NOW - 9e12 / 9)
    village.plants.forEach((one) => Object.assign(one, { at: 1000, picked: 2000 }))
    village.granted = { dragon: 1, turtle: 0, butterfly: 0, cowgirl: 4 }
    Object.assign(village, { news: 1000, home: { stage: 2, paid: 70, wall: 3, roof: 1 }, club: { on: true, track: 2 }, fond: { turtle: 4 }, shelf: { turtle: 'telly' } })
    village.mail.push({ id: village.next++, from: 'turtle', text: 'Hello.\n\nModem', paper: 1, wrap: 2, at: 3000, read: false, gift: 'seed:rose' })
    village.sent.push({ to: 'cowgirl', text: 'Howdy', due: 4000 }, { to: 'turtle', text: '', gift: 'thing:telly', due: 5000, hand: true })
    expect(readVillage(JSON.parse(JSON.stringify(village)))).toEqual(village)
  })
  it('is refused when it is not one, and mended when it is only partly wrong', () => {
    for (const bad of [null, 3, 'x', [], {}, { v: 2, seed: 1 }]) expect(readVillage(bad)).toBeNull()
    const mended = readVillage({ v: 1, seed: 5, me: { kind: 'cat' }, things: [{ kind: 'constructor' }, { kind: 'chair', x: 'left' }], shapes: [{ shape: 'ball', w: 1e9 }], pockets: { 'fruit:tulip': 3, 'seed:tulip': -1 }, bits: Number.NaN })!
    expect(mended.me.kind).toBe('dragon')
    expect(mended.things).toHaveLength(1)
    expect(mended.shapes[0].w).toBe(10)
    expect(mended.pockets).toEqual({})
    expect(mended.bits).toBe(0)
    expect(mended).toMatchObject({ mail: [], sent: [], fond: {}, home: { stage: 0, paid: 0 } })
  })
})

it('has a model on the site for every critter in every colour', () => {
  for (const kind of Object.keys(CRITTERS) as Kind[]) for (const { id } of COLOURS[kind]) expect(existsSync(`public/xp/packs/${modelOf(kind, id)}.glb`), modelOf(kind, id)).toBe(true)
  expect(existsSync(`public/xp/packs/${modelOf('cowgirl')}.glb`)).toBe(true)
})
