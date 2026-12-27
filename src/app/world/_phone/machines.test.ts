import { describe, expect, test } from 'bun:test'
import { createMachines, type PhoneThing } from '@/app/world/_phone/machines'

const me = { x: 0.5, y: 1.7, z: 0.5 }
const far = { x: 40, y: 1.7, z: 40 }

const lamp: PhoneThing = {
  id: 'lamp',
  x: 0,
  y: 0,
  z: 1,
  live: {
    states: {
      start: 'off',
      states: [
        { name: 'off', changes: [{ when: 'use', to: 'on' }] },
        { name: 'on', changes: [{ when: 'use', to: 'off' }] },
      ],
    },
  },
}

describe('a phone alone', () => {
  test('a pressed thing changes state', () => {
    const machines = createMachines('phone')
    machines.set([lamp], false)
    machines.step(0.016, far, [])
    expect(machines.doing('lamp')?.state).toBe('off')

    expect(machines.works('lamp')).toBe(true)
    expect(machines.use('lamp')).toEqual({ i: 'lamp', c: 'phone', used: true })
    machines.step(0.016, far, [])
    expect(machines.doing('lamp')?.state).toBe('on')
  })

  test("and so does one another phone pressed", () => {
    const machines = createMachines('phone')
    machines.set([lamp], false)
    machines.claimed({ i: 'lamp', c: 'other', used: true })
    machines.step(0.016, far, [])
    expect(machines.doing('lamp')?.state).toBe('on')
  })
})

test('with a desktop here the phone waits for its word', () => {
  const machines = createMachines('phone')
  machines.set([lamp], false)
  machines.room(['desktop'])
  machines.use('lamp')
  machines.step(0.016, far, [])
  expect(machines.doing('lamp')?.state).toBeUndefined()

  machines.hear({ d: 'desktop', things: [{ i: 'lamp', s: 'on', t: 0 }] })
  machines.step(0.016, far, [])
  expect(machines.doing('lamp')?.state).toBe('on')
})

test('actions answer to where you stand', () => {
  const coin: PhoneThing = {
    id: 'coin',
    x: 0,
    y: 0,
    z: 0,
    live: { actions: [{ when: 'always', deed: 'spin' }, { when: 'touch', deed: 'vanish' }] },
  }
  const machines = createMachines('phone')
  machines.set([coin], false)
  machines.step(0.016, far, [])
  expect(machines.doing('coin')).toMatchObject({ spin: true, hidden: false })
  machines.step(0.016, me, [])
  expect(machines.doing('coin')?.hidden).toBe(true)
})

test('a crate only breaks where people fight', () => {
  const crate: PhoneThing = {
    id: 'crate',
    x: 0,
    y: 0,
    z: 1,
    live: { fight: { health: { max: 20, hurtBy: ['dash'] } } },
  }
  const machines = createMachines('phone')
  machines.set([crate], false)
  expect(machines.dash(me, { ...me, z: 3 }, {})).toEqual([])
  machines.set([crate], true)
  const struck = {}
  expect(machines.dash(me, { ...me, z: 3 }, struck)).toHaveLength(1)
  expect(machines.dash(me, { ...me, z: 3 }, struck)).toEqual([])
})
