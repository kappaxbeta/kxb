import { expect, test } from 'bun:test'
import { WORLD_REPORT_REASONS as OFFERED } from '@kxb/api'
import { WORLD_REPORT_REASONS } from '@/domain/worlds/reports'

test('the phone offers the reasons the server knows', () => {
  expect(OFFERED.map(({ id, label }) => ({ id, label }))).toEqual(
    WORLD_REPORT_REASONS.map(({ id, label }) => ({ id, label })) as never,
  )
})
