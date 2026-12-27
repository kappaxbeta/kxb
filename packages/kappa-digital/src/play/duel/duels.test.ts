import { afterEach, describe, expect, it } from 'bun:test'
import { memoryHost, memoryNetwork } from '@kxb/xp/host'
import { faceOf } from '@kxb/pity-deck/cards'
import { canPlay } from '@kxb/pity-deck/rules'
import { Gate, type Doings, type DuelWord } from '../../net'
import { readDuel } from '../../net/duel-wire'
import { begin, foeOf, keepCard, MOST_CARDS, readVillage, tally, type Village } from '../../village'
import type { Desktop } from '../desk'
import type { Office } from '../office'
import { Duels } from './duels'

const breath = () => new Promise((done) => setTimeout(done, 3))
const gates: Gate[] = []
afterEach(() => gates.splice(0).forEach((gate) => gate.shut()))

function person(network: ReturnType<typeof memoryNetwork>, id: string) {
  const village: Village = begin(7, 'dragon', '', 1000)
  let now = { bout: null, dare: null } as unknown as Desktop
  const heard: string[] = []
  const office = { sound: { play: () => {} }, village: () => village, read: () => now, show: (part: Partial<Desktop> = {}) => void (now = { ...now, ...part }), changed: () => {}, say: (text: string) => heard.push(text), empty: () => {}, burst: () => {} } as unknown as Office
  const doings = { village: () => village, changed: () => {}, club: () => {}, boom: () => {}, came: () => {}, left: () => {}, over: () => {}, duel: (word: DuelWord) => duels.heard(word) } satisfies Doings
  const gate = new Gate(memoryHost({ player: { id, name: id.toUpperCase() }, network }), doings)
  gates.push(gate)
  const duels = new Duels(office, {
    mine: () => village, theatre: () => null, guests: () => gate.guests, send: (word) => gate.duel(word), enter: () => ({ place: 'out', ring: { x: 0, y: 0, z: 0 } }), leave: () => {}, rocket: () => {}, keep: () => {},
  })
  return { village, gate, duels, heard, read: () => now }
}
type Player = ReturnType<typeof person>
const run = async (all: Player[], times: number) => {
  for (let index = 0; index < times; index += 1) for (const one of all) one.duels.update(0.5)
  await breath()
}
/** Plays whatever goes, and ends the turn. */
function turn({ duels, read }: Player): void {
  const { bout } = read()
  if (!bout || bout.busy || bout.result) return
  const card = bout.run.fight.hand.find((one) => canPlay(bout.run, one.uid))
  if (card) duels.playCard(card.uid)
  else duels.end()
}
async function meeting() {
  const network = memoryNetwork()
  const [ann, bob] = [person(network, 'ann'), person(network, 'bob')]
  await bob.gate.visit(await ann.gate.invite())
  for (const one of [ann, bob]) one.gate.update(1, { kind: 'dragon', colour: '', place: 'out', x: 1, y: 0, z: 2, face: 0, pose: 'idle', dance: 0 })
  await breath()
  return [ann, bob] as const
}

describe('a card fight with a neighbour', () => {
  it('ends, pays, and leaves a card behind', async () => {
    const [ann] = [person(memoryNetwork(), 'ann')]
    const before = ann.village.bits
    ann.duels.fight('turtle')
    expect(ann.read().bout?.name).toBe('Modem')
    for (let index = 0; index < 900 && !ann.read().bout?.result; index += 1) {
      turn(ann)
      ann.duels.update(0.5)
    }
    const { result } = ann.read().bout!
    expect(result?.offer).toHaveLength(3)
    expect(ann.village.bits - before).toBe(result!.won ? 40 : 0)
    expect((ann.village.duel.won.turtle ?? 0) + ann.village.duel.lost).toBe(1)
    ann.duels.choose(result!.offer[1])
    expect(ann.village.duel.cards).toEqual([result!.offer[1]])
    expect(ann.read().bout).toBeNull()
  })
  it('gives better cards for losing than for winning, and lying down is losing', () => {
    const ann = person(memoryNetwork(), 'ann')
    ann.duels.fight('butterfly')
    ann.duels.giveUp()
    for (let index = 0; index < 12; index += 1) ann.duels.update(0.5)
    expect(ann.read().bout?.result?.won).toBe(false)
    expect(ann.village.duel.lost).toBe(1)
    // Nobody gets the good pity for falling over on the first turn.
    for (const id of ann.read().bout!.result!.offer) expect(faceOf(id).kind).toBe('sorry')
    expect(foeOf('turtle', 4).health).toBeGreaterThan(foeOf('turtle', 0).health)
  })
  it('keeps a deck that is small, sound, and survives being saved', () => {
    const village = begin(1, 'dragon', '', 0)
    for (const bad of ['poke', 'rose', 'flyer', 'nonsense']) keepCard(village, bad)
    expect(village.duel.cards).toEqual([])
    keepCard(village, 'guilt-trip')
    for (let index = 0; index < 30; index += 1) keepCard(village, 'elbow')
    expect(village.duel.cards).toHaveLength(MOST_CARDS)
    expect(village.duel.cards).toContain('guilt-trip')
    expect(tally(village, 'dragon', true)).toBe(40)
    expect(tally(village, 'dragon', true)).toBe(50)
    expect(readVillage(JSON.parse(JSON.stringify(village)))!.duel).toEqual(village.duel)
    expect(readVillage({ ...JSON.parse(JSON.stringify(village)), duel: { cards: ['poke', 7, 'elbow'], won: { dragon: -3 }, lost: 'x' } })!.duel).toEqual({ cards: ['elbow'], won: {}, lost: 0 })
  })
})

describe('a card fight between two players', () => {
  it('is asked for, played out on both screens, and won by exactly one of them', async () => {
    const [ann, bob] = await meeting()
    ann.duels.dare('bob')
    await breath()
    expect(bob.read().dare).toMatchObject({ id: 'ann', name: 'ANN', ours: false })
    bob.duels.answer(true)
    await breath()
    expect([ann.read().bout?.theirs, bob.read().bout?.theirs]).toEqual([true, false])
    for (let index = 0; index < 1500 && !(ann.read().bout?.result && bob.read().bout?.result); index += 1) {
      turn(ann)
      turn(bob)
      await run([ann, bob], 3)
    }
    const results = [ann.read().bout!.result!, bob.read().bout!.result!]
    expect(results.filter((one) => one.won)).toHaveLength(1)
    for (const one of results) expect(one.offer).toHaveLength(3)
    // Two whole games, played to the end: a busy machine needs longer than the usual five seconds.
  }, 30_000)
  it('can be turned down, given up, and walked out of', async () => {
    const [ann, bob] = await meeting()
    ann.duels.dare('bob')
    await breath()
    bob.duels.answer(false)
    await breath()
    expect(ann.read().dare).toBeNull()
    expect(ann.heard.at(-1)).toContain('would rather not')

    ann.duels.dare('bob')
    await breath()
    bob.duels.answer(true)
    await breath()
    ann.duels.giveUp()
    await breath()
    await run([ann, bob], 12)
    expect([ann.read().bout?.result?.won, bob.read().bout?.result?.won]).toEqual([false, true])
    for (const one of [ann, bob]) one.duels.choose(null)

    bob.duels.dare('ann')
    await breath()
    ann.duels.answer(true)
    await breath()
    for (let index = 0; index < 60; index += 1) bob.duels.update(0.5)
    expect(bob.read().bout).toBeNull()
    expect(bob.heard.at(-1)).toContain('wandered off')
  })
  it('believes nothing that is not a fight', () => {
    const side = { hp: 5, max: 45, guard: 0, hype: 0, static: 0, guilt: 0 }
    const good = { from: 'a', to: 'b', match: 3, does: 'stand', stand: { round: 1, me: side, them: side }, card: 'elbow', count: 1 }
    expect(readDuel(good)).toMatchObject({ card: 'elbow' })
    expect(readDuel({ ...good, card: 'atom bomb' })).toMatchObject({ card: null })
    for (const bad of [null, {}, { ...good, match: 'x' }, { ...good, does: 'win' }, { ...good, stand: { round: 1, me: side } }, { ...good, stand: { round: 1, me: { ...side, hp: 1e9 }, them: side } }]) expect(readDuel(bad)).toBeNull()
  })
})
