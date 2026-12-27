import { describe, expect, test } from 'bun:test'
import { begin, changed, DEPTH, redone, TOGETHER_MS, undone } from '@/app/components/undo-stacks'

const later = (n: number) => n * (TOGETHER_MS + 1)

describe('a way back', () => {
  test('back and forward again', () => {
    const two = changed(changed(begin('a'), 'b', later(1)), 'c', later(2))
    expect(undone(two).present).toBe('b')
    expect(undone(undone(two)).present).toBe('a')
    expect(redone(undone(undone(two))).present).toBe('b')
  })

  test('a drag is one step, however many changes it made', () => {
    let stacks = changed(begin(0), 1, later(1))
    for (let i = 2; i < 40; i += 1) stacks = changed(stacks, i, later(1) + i * 10)
    expect(undone(stacks).present).toBe(0)
  })

  test('changing something after going back forgets the way forward', () => {
    const back = undone(changed(begin('a'), 'b', later(1)))
    expect(changed(back, 'c', later(2)).future).toEqual([])
  })

  test('nothing to undo is nothing done, and the same value is not a step', () => {
    const start = begin('a')
    expect(undone(start)).toBe(start)
    expect(redone(start)).toBe(start)
    expect(changed(start, 'a', later(1))).toBe(start)
  })

  test('it only goes so far back', () => {
    let stacks = begin(-1)
    for (let i = 0; i < DEPTH + 20; i += 1) stacks = changed(stacks, i, later(i + 1))
    expect(stacks.past).toHaveLength(DEPTH)
  })
})
