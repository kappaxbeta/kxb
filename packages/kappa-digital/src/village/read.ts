import { keepable, MOST_CARDS, type Duels } from './duel'
import { TRACKS } from './club'
import { COLOURS } from './colours'
import { isItem } from './items'
import { ROOFTOPS, STAGES, WALLS } from './home'
import { PLANTS } from './plants'
import { FINISHES, isInk, isShape, SHAPE_COLOURS } from './shape-kinds'
import { KEEPS, LONGEST, PAPERS, WRAPS } from './post'
import { settle } from './shapes'
import { MOST, type Item, type Kind, type Letter, type Plant, type Sent, type Shape, type Thing, type Village, type Who } from './state'
import { THINGS } from './things'

/**
 * A village out of a file nobody can vouch for: an older one, or one that was
 * only half written. What makes sense is kept and the rest is left out, because
 * one bad chair must not cost somebody their garden.
 */
type Loose = Record<string, unknown>
const loose = (value: unknown): Loose => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Loose) : {})
const list = (value: unknown): Loose[] => (Array.isArray(value) ? value.map(loose) : [])
const number = (value: unknown, low: number, high: number, other: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : other
const whole = (value: unknown, low: number, high: number, other: number) => Math.round(number(value, low, high, other))
const FAR = 32

const WHO = ['dragon', 'turtle', 'butterfly', 'cowgirl'] as const

function readDuels(raw: unknown): Duels {
  const said = loose(raw)
  const won: Duels['won'] = {}
  for (const who of WHO) {
    const often = whole(loose(said.won)[who], 0, 9999, 0)
    if (often > 0) won[who] = often
  }
  return { cards: (Array.isArray(said.cards) ? said.cards : []).filter((one): one is string => typeof one === 'string' && keepable(one)).slice(-MOST_CARDS), won, lost: whole(said.lost, 0, 9999, 0) }
}

export function readVillage(raw: unknown): Village | null {
  const file = loose(raw)
  if (file.v !== 1 || typeof file.seed !== 'number') return null
  const me = loose(file.me)
  const kind = (['dragon', 'turtle', 'butterfly'] as const).find((one) => one === me.kind) ?? ('dragon' as Kind)
  const place = (value: unknown): 'out' | 'home' => (value === 'home' ? 'home' : 'out')
  let next = 1
  // Two pieces with one number would be picked up together.
  const seen = new Set<number>()
  const id = (value: unknown): number => {
    let one = whole(value, 1, 1e9, next)
    while (seen.has(one)) one = next + seen.size
    seen.add(one)
    next = Math.max(next, one + 1)
    return one
  }

  const plants = list(file.plants).flatMap((one): Plant[] =>
    typeof one.kind === 'string' && Object.hasOwn(PLANTS, one.kind)
      ? [{ id: id(one.id), kind: one.kind, x: whole(one.x, -FAR, FAR, 0), z: whole(one.z, -FAR, FAR, 0), at: number(one.at, 0, Date.now(), 0), picked: number(one.picked, 0, Date.now(), 0) }]
      : [],
  )
  const things = list(file.things).flatMap((one): Thing[] =>
    typeof one.kind === 'string' && Object.hasOwn(THINGS, one.kind)
      ? [{ id: id(one.id), kind: one.kind, place: place(one.place), x: number(one.x, -FAR, FAR, 0), y: number(one.y, 0, 40, 0), z: number(one.z, -FAR, FAR, 0), turn: whole(one.turn, 0, 3, 0) }]
      : [],
  )
  const shapes = list(file.shapes).flatMap((one): Shape[] =>
    isShape(one.shape)
      ? [settle({
          id: id(one.id), shape: one.shape, place: place(one.place), x: number(one.x, -FAR, FAR, 0), y: number(one.y, 0, 40, 0), z: number(one.z, -FAR, FAR, 0),
          w: number(one.w, 0, 20, 1), h: number(one.h, 0, 20, 1), d: number(one.d, 0, 20, 1), turn: whole(one.turn, 0, 23, 0), lay: one.lay === true,
          colour: whole(one.colour, 0, SHAPE_COLOURS.length - 1, 0), finish: FINISHES.find((finish) => finish === one.finish) ?? 'neon', ...(isInk(one.tint) ? { tint: one.tint } : {}),
          ...(whole(one.group, 0, 1e9, 0) > 0 ? { group: whole(one.group, 0, 1e9, 0) } : {}),
        })]
      : [],
  )
  const pockets: Village['pockets'] = {}
  for (const [item, count] of Object.entries(loose(file.pockets))) if (isItem(item) && whole(count, 0, 999, 0) > 0) pockets[item as Item] = whole(count, 0, 999, 0)
  const granted: Village['granted'] = {}
  for (const who of ['dragon', 'turtle', 'butterfly', 'cowgirl'] as Who[]) granted[who] = whole(loose(file.granted)[who], 0, 1e6, 0)

  const someone = (value: unknown): Who | undefined => WHO.find((one) => one === value)
  const gift = (value: unknown): { gift?: Item } => (isItem(value) ? { gift: value } : {})
  const mail = list(file.mail).flatMap((one): Letter[] => {
    const from = someone(one.from)
    return from && typeof one.text === 'string'
      ? [{ id: id(one.id), from, text: one.text.slice(0, 1200), paper: whole(one.paper, 0, PAPERS.length - 1, 0), wrap: whole(one.wrap, 0, WRAPS.length - 1, 0), at: number(one.at, 0, Date.now(), 0), read: one.read === true, ...gift(one.gift) }]
      : []
  })
  const soon = Date.now() + 600_000
  const sent = list(file.sent).flatMap((one): Sent[] => {
    const to = someone(one.to)
    return to && typeof one.text === 'string' ? [{ to, text: one.text.slice(0, LONGEST), ...gift(one.gift), due: number(one.due, 0, soon, 0), ...(one.hand === true ? { hand: true as const } : {}) }] : []
  })
  const fond: Village['fond'] = {}
  const shelf: Village['shelf'] = {}
  for (const who of WHO) {
    const much = whole(loose(file.fond)[who], 0, 99, 0)
    if (much > 0) fond[who] = much
    const kind = loose(file.shelf)[who]
    if (typeof kind === 'string' && Object.hasOwn(THINGS, kind)) shelf[who] = kind
  }

  const at = loose(file.at)
  const home = at.place === 'home'
  const mine = loose(file.home)
  const stage = whole(mine.stage, 0, STAGES.length - 1, 0)
  const room = STAGES[stage]
  return {
    v: 1, seed: whole(file.seed, 1, 0xffffffff, 1),
    me: { kind, colour: COLOURS[kind].find((one) => one.id === me.colour)?.id ?? COLOURS[kind][0].id },
    // Nobody wakes up in a neighbour's house: its owner may have moved with the player's kind.
    at: { place: home ? 'home' : 'out', x: number(at.x, home ? -room.w : -FAR, home ? room.w : FAR, 0), y: number(at.y, 0, 40, 0), z: number(at.z, home ? -room.d : -FAR, home ? room.d : FAR, home ? 0 : 6), face: number(at.face, -7, 7, 0) },
    bits: whole(file.bits, 0, 1e9, 0), pockets, plants: plants.slice(0, MOST.plants), things: things.slice(0, MOST.things), shapes: shapes.slice(0, MOST.shapes),
    next: Math.max(next, whole(file.next, 1, 1e9, 1)), granted, mail: mail.slice(-KEEPS), sent: sent.slice(0, 4), fond, shelf, news: number(file.news, 0, soon, soon), peak: whole(file.peak, 1, 5, 1), home: { stage, paid: whole(mine.paid, 0, Math.max(0, (STAGES[stage + 1]?.cost ?? 1) - 1), 0), wall: whole(mine.wall, 0, WALLS.length - 1, 0), roof: whole(mine.roof, 0, ROOFTOPS.length - 1, 0) }, club: { on: loose(file.club).on === true, track: whole(loose(file.club).track, 0, TRACKS.length - 1, 0) }, duel: readDuels(file.duel), room: whole(file.room, 0, 3, 0),
  }
}
