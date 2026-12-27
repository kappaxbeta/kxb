import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))

test('a switch for pages that are not here stays off, whatever the database says', async () => {
  const { resolveFeatures } = await import('@/domain/flags/queries')
  const db = { rpc: async () => ({ data: { xo_universe: true, channels: true, lounge: true }, error: null }) }
  const features = await resolveFeatures(db as never, null)
  expect(features.xo_universe).toBe(false)
  expect(features.channels).toBe(false)
  expect(features.lounge).toBe(true)
})
