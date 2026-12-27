import { describe, expect, test } from 'bun:test'
import { BUTTONS, idOf, PANEL_BUTTON } from '@kxb/gamepad'
import { MAX_PLAYER_KEYS, PAD_PLACES } from '@kxb/xp'
import { NO_PAD, padHands, walkWith } from '@/app/xp/_runtime/input/pad'
import { LEVEL_BUTTONS, levelSheet, sketchSheet } from '@/app/xp/_runtime/input/pad-sheet'

const bind = (key: string, does: string) => ({ key, does })
const level = (keys = [bind('KeyE', 'open'), bind('KeyQ', 'dash')], weapon?: string) => ({ id: 'one', name: 'One', player: { keys, weapon } })
const on = (sheet: ReturnType<typeof levelSheet>) => Object.fromEntries(sheet.actions.map((action) => [idOf(action), action.on]))

describe('a level on a pad', () => {
  test('every key a level may bind has a button', () => {
    expect(LEVEL_BUTTONS.length).toBe(MAX_PLAYER_KEYS)
  })
  test('its keys go in the order it bound them', () => {
    expect(on(levelSheet(level()))).toMatchObject({ open: 'x', dash: 'b', Space: 'a' })
  })
  test('two keys for one action are one button', () => {
    expect(on(levelSheet(level([bind('KeyE', 'open'), bind('KeyF', 'open'), bind('KeyQ', 'dash')])))).toMatchObject({ open: 'x', dash: 'b' })
  })
  test('no two things start on one button, armed, over and with every key bound', () => {
    const full = level('EQFTC'.split('').map((key) => bind(`Key${key}`, `do ${key}`)), 'blaster')
    for (const sheet of [levelSheet(full), levelSheet(full, true), sketchSheet(full)]) {
      const buttons = sheet.actions.map((action) => action.on)
      expect(new Set(buttons).size).toBe(buttons.length)
      expect(buttons).not.toContain(PANEL_BUTTON)
    }
  })
  test('the trigger is there only for who is armed, and Start is the next round only once this one is over', () => {
    expect(on(levelSheet(level()))).not.toHaveProperty('Trigger')
    expect(on(levelSheet(level([], 'blaster')))).toHaveProperty('Trigger', 'rt')
    expect(on(levelSheet(level()))).not.toHaveProperty('KeyR')
    expect(on(levelSheet(level(), true))).toHaveProperty('KeyR', 'start')
  })
  test('a document may name every button but the one that opens the list', () => {
    expect(new Set<string>(PAD_PLACES)).toEqual(new Set(BUTTONS.filter((button) => button !== PANEL_BUTTON)))
  })
})

describe('the stick', () => {
  test('is a walk and never a run, and lets go to nothing', () => {
    walkWith(0, -1)
    expect(padHands.push).toEqual({ inputX: 0, inputZ: 1, sprint: false })
    walkWith(0, 0)
    expect(padHands.push).toEqual(NO_PAD.push)
  })
})
