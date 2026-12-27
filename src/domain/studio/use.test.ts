import { describe, expect, test } from 'bun:test'
import { type Action, parseAction } from '@/domain/studio/action'
import { DEFAULT_ACTOR, DEFAULT_SHOT, sceneAt, type ShotSpec } from '@/domain/studio/shot'
import { FALLBACK_MODEL, propFromBlueprint } from '@/domain/studio/thing-prop'
import { afterRemoving, nearestUsable, seatInShot, thingFloor } from '@/domain/studio/use'
import { type BlueprintSpec, freshSpec, freshUse } from '@/domain/thingiverse/blueprint'
import { parseScene } from '@/domain/studio/scene'

/**
 * Using a thing in a shot, checked without a GPU - the studio's playback is
 * never watched anywhere a test runner can see, so this is where "the fox sat
 * on the bench rather than beside it" gets checked.
 */

const BENCH = 'bench-1111-4111-8111-111111111111'

const bench: BlueprintSpec = {
  ...freshSpec('crate'),
  scale: 2,
  use: { ...freshUse(), loop: 'sit', seats: [{ x: 0.5, y: 0.4, z: 0 }, { x: -0.5, y: 0.4, z: 0 }] },
  actions: [{ when: 'use', deed: 'spin' }],
}

const things = { [BENCH]: bench }

function shot(actions: Action[], avatar = 'adventurers/Knight'): ShotSpec {
  return {
    ...DEFAULT_SHOT,
    duration: 12,
    blocks: [
      { ...propFromBlueprint(BENCH, bench, { x: 3, z: 1 }), tracks: {} },
      { ...propFromBlueprint(BENCH, bench, { x: -3, z: 1 }), tracks: {} },
    ],
    cast: [{ ...DEFAULT_ACTOR, avatar, x: 0, z: 0, actions }],
    camera: [DEFAULT_SHOT.camera[0]],
  }
}

const use = (prop = 0, seat = 0): Action => ({ kind: 'use', t: 2, duration: 6, prop, seat })

describe('a use beat', () => {
  test('puts the actor in the seat, scaled and on the floor', () => {
    const peep = sceneAt(shot([use()]), 5, things).peeps[0]
    expect(peep.x).toBeCloseTo(3 + 0.5 * 2)
    expect(peep.z).toBeCloseTo(1)
    expect(peep.y).toBeCloseTo(thingFloor(1) + 0.4 * 2)
    expect(peep.clip).toBe('sit')
  })

  test('turns the seat with the thing', () => {
    const turned = shot([use()])
    turned.blocks[0] = { ...turned.blocks[0], rotation: 90 }
    const peep = sceneAt(turned, 5, things).peeps[0]
    // A quarter turn about up takes the seat's +x to -z, as three.js does.
    expect(peep.x).toBeCloseTo(3)
    expect(peep.z).toBeCloseTo(1 - 1)
    expect(peep.rotation).toBe(90)
  })

  test('takes the seat it names', () => {
    const peep = sceneAt(shot([use(0, 1)]), 5, things).peeps[0]
    expect(peep.x).toBeCloseTo(3 - 1)
  })

  test('sits down at the start and gets up at the end', () => {
    const s = shot([use()])
    expect(sceneAt(s, 2.3, things).peeps[0].clip).toBe('sit-down')
    expect(sceneAt(s, 7.7, things).peeps[0].clip).toBe('sit-up')
    expect(sceneAt(s, 9, things).peeps[0].clip).toBe('idle')
  })

  test('an animal goes to the seat and stands in its idle', () => {
    const peep = sceneAt(shot([use()], 'fox'), 5, things).peeps[0]
    expect(peep.x).toBeCloseTo(4)
    expect(peep.clip).toBe('idle')
  })

  test('triggers the thing it uses, and only for the beat', () => {
    const s = shot([use()])
    expect(sceneAt(s, 1, things).blocks[0].triggered).toBeUndefined()
    expect(sceneAt(s, 5, things).blocks[0].triggered).toBe(true)
    expect(sceneAt(s, 5, things).blocks[1].triggered).toBeUndefined()
    expect(sceneAt(s, 9, things).blocks[0].triggered).toBeUndefined()
  })

  test('without the shelf, the deeds still run and the body stays put', () => {
    const s = shot([use()])
    const scene = sceneAt(s, 5)
    expect(scene.blocks[0].triggered).toBe(true)
    expect(scene.peeps[0].x).toBe(0)
  })

  test('a thing with no seats is pressed where they stand', () => {
    const button = { ...bench, use: null }
    const scene = sceneAt(shot([use()]), 5, { [BENCH]: button })
    expect(scene.peeps[0].x).toBe(0)
    expect(scene.blocks[0].triggered).toBe(true)
  })

  test('survives the link', () => {
    expect(parseAction(use(1, 1))).toEqual(use(1, 1))
    expect(parseAction({ kind: 'use', t: 1, duration: 2, prop: 999, seat: -3 })).toEqual({
      kind: 'use',
      t: 1,
      duration: 2,
      prop: 119,
      seat: 0,
    })
  })
})

describe('seatInShot', () => {
  test('is null for a thing with no use block', () => {
    expect(seatInShot({ x: 0, top: 1, z: 0, rotation: 0, scale: 1 }, { ...bench, use: null }, 0)).toBeNull()
  })
})

describe('aiming and re-aiming', () => {
  test('a fresh beat aims at the nearest thing, skipping plain props', () => {
    const props = [
      { x: 0, z: 0 },
      { x: 5, z: 0, blueprint: BENCH },
      { x: -2, z: 0, blueprint: BENCH },
    ]
    expect(nearestUsable(props, { x: 0, z: 0 })).toBe(2)
    expect(nearestUsable([{ x: 0, z: 0 }], { x: 0, z: 0 })).toBeNull()
  })

  test('removing a prop moves later beats down and drops its own', () => {
    expect(afterRemoving(3, 1)).toBe(2)
    expect(afterRemoving(0, 1)).toBe(0)
    expect(afterRemoving(1, 1)).toBeNull()
  })
})

describe('a prop off the shelf', () => {
  test('keeps a model the scene parser knows, so the link holds it', () => {
    const prop = propFromBlueprint(BENCH, { model: 'crate' }, { x: 1, z: 2 })
    expect(parseScene({ blocks: [prop] }).blocks).toHaveLength(1)
  })

  test('falls back to a crate for a level-pack model the parser would drop', () => {
    const prop = propFromBlueprint(BENCH, { model: 'xp:proto/Gun_Rifle' }, { x: 1, z: 2 })
    expect(prop.model).toBe(FALLBACK_MODEL)
    expect(prop.blueprint).toBe(BENCH)
  })
})
