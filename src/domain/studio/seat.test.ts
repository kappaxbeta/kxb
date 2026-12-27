import { describe, expect, test } from 'bun:test'
import { type Action, ACTION_KINDS, canDo, parseAction } from '@/domain/studio/action'
import { RIGGED_CLIPS } from '@/domain/studio/rig'
import { decodeScene, DEFAULT_PEEP, DEFAULT_SCENE, encodeScene } from '@/domain/studio/scene'
import { SEAT_CLIP_LENGTH, SEAT_CLIPS, seatedAt, standIn } from '@/domain/studio/seat'
import { DEFAULT_ACTOR, DEFAULT_SHOT, sceneAt, type ShotSpec } from '@/domain/studio/shot'

/**
 * Sitting, checked without a GPU - for the reason the shot tests give: the
 * studio's playback is never watched anywhere a test runner can see.
 */

function one(avatar: string, actions: Action[]): ShotSpec {
  return {
    ...DEFAULT_SHOT,
    duration: 12,
    cast: [{ ...DEFAULT_ACTOR, avatar, x: 0, z: 0, actions }],
    camera: [DEFAULT_SHOT.camera[0]],
  }
}

const only = (shot: ShotSpec, t: number) => sceneAt(shot, t).peeps[0]

const sit = (chair = false): Action => ({ kind: 'sit', t: 2, duration: 6, chair })

describe('a sit beat', () => {
  test('goes down, holds, and gets up on an XP body', () => {
    const shot = one('adventurers/Knight', [sit()])
    expect(only(shot, 1.9).clip).toBe('idle')
    expect(only(shot, 2.5).clip).toBe('sit-down')
    expect(only(shot, 5).clip).toBe('sit')
    expect(only(shot, 7.5).clip).toBe('sit-up')
    expect(only(shot, 8.1).clip).toBe('idle')
  })

  test('sits on a chair when it says so', () => {
    const shot = one('adventurers/Knight', [sit(true)])
    expect(only(shot, 2.4).clip).toBe('chair-down')
    expect(only(shot, 5).clip).toBe('chair')
    expect(only(shot, 7.6).clip).toBe('chair-up')
  })

  test('does nothing on an animal, whose pack has no seat', () => {
    const shot = one('fox', [sit()])
    expect(only(shot, 5).clip).toBe('idle')
  })

  test('wins over a dance running at the same time', () => {
    const shot = one('adventurers/Knight', [sit(), { kind: 'dance', t: 0, duration: 10 }])
    expect(only(shot, 5).clip).toBe('sit')
  })
})

describe('where in a seat clip the body is', () => {
  test('the transitions start at their own beginning and stop short of the loop', () => {
    const beat = { t: 0, duration: 6, chair: false }
    expect(seatedAt(beat, 0)).toEqual({ clip: 'sit-down', time: 0 })
    const last = seatedAt(beat, 5.9999)
    expect(last.clip).toBe('sit-up')
    expect(last.time).toBeLessThan(SEAT_CLIP_LENGTH['sit-up'])
  })

  test('the hold starts at zero once the body is down', () => {
    const beat = { t: 0, duration: 6, chair: false }
    expect(seatedAt(beat, SEAT_CLIP_LENGTH['sit-down'])).toEqual({ clip: 'sit', time: 0 })
  })

  test('a beat too short for both halves still lands seated and ends standing', () => {
    const beat = { t: 0, duration: 1, chair: false }
    // Halfway: the end of the shortened going-down.
    const middle = seatedAt(beat, 0.4999)
    expect(middle.clip).toBe('sit-down')
    expect(middle.time).toBeCloseTo(SEAT_CLIP_LENGTH['sit-down'], 2)
    const end = seatedAt(beat, 0.9999)
    expect(end.clip).toBe('sit-up')
    expect(end.time).toBeLessThan(SEAT_CLIP_LENGTH['sit-up'])
  })
})

describe('the vocabulary', () => {
  test('every seat clip names a clip in the rig pack', () => {
    for (const clip of SEAT_CLIPS) expect(RIGGED_CLIPS[clip]).toMatch(/^Sit_/)
  })

  test('an animal stands in its idle for every seat', () => {
    for (const clip of SEAT_CLIPS) expect(standIn(clip)).toBe('idle')
    expect(standIn('run')).toBe('run')
  })

  test('only an XP body is offered the verb', () => {
    expect(canDo('sit', false)).toBe(false)
    expect(canDo('sit', true)).toBe(true)
    expect(ACTION_KINDS.filter((kind) => !canDo(kind, false))).toEqual(['sit'])
  })

  test('a sit beat and a seated still survive the round trip', () => {
    expect(parseAction({ kind: 'sit', t: 1, duration: 3, chair: true })).toEqual({
      kind: 'sit',
      t: 1,
      duration: 3,
      chair: true,
    })
    const scene = {
      ...DEFAULT_SCENE,
      peeps: [{ ...DEFAULT_PEEP, avatar: 'adventurers/Knight', clip: 'chair' as const }],
    }
    expect(decodeScene(encodeScene(scene)).peeps[0].clip).toBe('chair')
  })
})
