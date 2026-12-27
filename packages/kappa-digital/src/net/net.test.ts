import { afterEach, describe, expect, it } from 'bun:test'
import { memoryHost, memoryNetwork } from '@kxb/xp/host'
import { begin, readVillage, type Village } from '../village'
import { Gate, type Doings } from './gate'
import { newCode, readCode, spaced } from './invite'
import { readBoom, readClub, readHere, readSay } from './wire'

const settle = () => new Promise((done) => setTimeout(done, 5))
const here = { kind: 'dragon', colour: '', place: 'out', x: 1, y: 0, z: 2, face: 0, pose: 'dance', dance: 1 } as const
const gates: Gate[] = []
afterEach(() => gates.splice(0).forEach((gate) => gate.shut()))

function party() {
  const network = memoryNetwork()
  const person = (id: string, village: Village) => {
    const heard: string[] = []
    const doings: Doings = {
      village: () => village, changed: (text) => heard.push(`changed ${readVillage(JSON.parse(text))?.things.length}`), club: ({ on, track }) => heard.push(`club ${on} ${track}`),
      boom: ({ place, seed }) => heard.push(`boom ${place} ${seed}`), duel: (word) => heard.push(`duel ${word.does}`), came: (name) => heard.push(`came ${name}`), left: (name) => heard.push(`left ${name}`), over: () => heard.push('over'),
    }
    const gate = new Gate(memoryHost({ player: { id, name: id.toUpperCase() }, network }), doings)
    gates.push(gate)
    return { gate, heard, village }
  }
  return { person }
}

describe('an invitation', () => {
  it('is ten letters, in whatever form it is pasted', () => {
    const code = newCode()
    expect(readCode(code)).toBe(code)
    expect(readCode(` ${spaced(code).toLowerCase()} `)).toBe(code)
    expect(readCode(`https://example.test/x?visit=${spaced(code)}&y=1`)).toBe(code)
    for (const bad of ['', 'ABC', 'https://example.test/', `${code}A`, '0000000000']) expect(readCode(bad)).toBeNull()
    expect(newCode()).not.toBe(code)
  })
})

describe('a visit', () => {
  it('shows the village, and none of its letters, pockets or money', async () => {
    const { person } = party()
    const ann = person('ann', begin(7, 'turtle', 'Mint', 1000))
    const bob = person('bob', begin(8, 'dragon', '', 1000))
    ann.village.mail.push({ id: 900, from: 'dragon', text: 'Private!', paper: 0, wrap: 0, at: 0, read: false })
    const village = readVillage(JSON.parse(await bob.gate.visit(await ann.gate.invite())))!
    expect(village.seed).toBe(7)
    expect(village.me).toEqual({ kind: 'turtle', colour: 'Mint' })
    expect(village.things).toHaveLength(ann.village.things.length)
    expect(village).toMatchObject({ mail: [], pockets: {}, bits: 0 })
    expect(bob.gate.visiting).toBe(true)
    expect(ann.gate.visiting).toBe(false)
  })
  it('lets both see each other move, and hear about the switch and about what has changed', async () => {
    const { person } = party()
    const ann = person('ann', begin(7, 'turtle', '', 1000))
    const bob = person('bob', begin(8, 'dragon', '', 1000))
    await bob.gate.visit(await ann.gate.invite())
    for (const one of [ann, bob]) one.gate.update(1, here)
    await settle()
    for (const one of [ann, bob]) one.gate.update(1, { ...here, x: 1.5 })
    await settle()
    expect(ann.gate.guests.get('bob')).toMatchObject({ name: 'BOB', x: 1.5, pose: 'dance', dance: 1 })
    expect(bob.gate.guests.get('ann')).toMatchObject({ name: 'ANN' })
    expect(ann.heard).toContain('came BOB')
    bob.gate.club({ on: true, track: 2 })
    bob.gate.say(0)
    const rocket = { id: 1, place: 'club', x: 1, y: 0, z: 1, at: 0, seed: 42 } as const
    // Two in one breath are one.
    bob.gate.boom(rocket)
    bob.gate.boom(rocket)
    await settle()
    expect(ann.heard).toContain('club true 2')
    expect(ann.heard.filter((one) => one === 'boom club 42')).toHaveLength(1)
    expect(ann.gate.guests.get('bob')?.says?.text).toBe('HELLO!')
    ann.village.things.pop()
    ann.gate.touch()
    ann.gate.update(1, here)
    await settle()
    expect(bob.heard).toContain(`changed ${ann.village.things.length}`)
    bob.gate.shut()
    await settle()
    expect(ann.heard).toContain('left BOB')
  })
  it('is over when whoever lives there has gone', async () => {
    const { person } = party()
    const ann = person('ann', begin(7, 'turtle', '', 1000))
    const bob = person('bob', begin(8, 'dragon', '', 1000))
    await bob.gate.visit(await ann.gate.invite())
    ann.gate.shut()
    await settle()
    for (let second = 0; second < 7; second += 1) bob.gate.update(1, here)
    expect(bob.heard).toContain('over')
  })
  it('needs somebody to be', async () => {
    const gate = new Gate(undefined, {} as Doings)
    await expect(gate.invite()).rejects.toThrow('Sign in')
  })
})

it('believes nothing that makes no sense', () => {
  const good = { ...here, from: 'x', name: ' A  name \n that is much too long to be drawn ' }
  expect(readHere(good)?.name).toBe('A name that is much ')
  for (const bad of [null, 3, {}, { ...good, x: Number.NaN }, { ...good, x: 1e9 }, { ...good, place: 'bank' }, { ...good, kind: 'constructor' }, { ...good, pose: 'fly' }, { ...good, from: '' }]) expect(readHere(bad)).toBeNull()
  for (const word of [-1, 99, 1.5, '1']) expect(readSay({ from: 'x', word })).toBeNull()
  for (const bad of [{ place: 'bank' }, { seed: 1e9 }, { x: '1' }]) expect(readBoom({ from: 'x', place: 'out', x: 1, y: 0, z: 1, seed: 3, ...bad }, 0)).toBeNull()
  expect(readClub({ from: 'x', on: 'yes', track: 0 })).toBeNull()
})
