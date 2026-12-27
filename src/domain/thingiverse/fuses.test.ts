import { expect, test } from 'bun:test'
import { fusesIn } from '@/domain/thingiverse/fuses'
import { allStarters } from '@/domain/thingiverse/starters'

test('the rockets have a fuse, and nothing else does', () => {
  const things = allStarters().map(({ id, spec }) => ({ id, blueprint: { spec } }))
  expect(fusesIn([...things, { id: 'gone', blueprint: null }])).toEqual([
    'rocket',
    'rocket-blue',
    'rocket-green',
    'rocket-pink',
    'rocket-purple',
  ])
})
