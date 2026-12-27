import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isConcurrencyCode } from '@/es/errors'

/**
 * How a lost race gets from the database to `executeCommand`.
 *
 * The code append_events() raises has to be one PostgREST passes on. 40001 is
 * not: it retries that one for ever and the caller never hears back, which is a
 * hung request here and a looping transaction on the server.
 */
const MIGRATIONS = join(import.meta.dir, '..', '..', 'supabase', 'migrations')

describe('the code append_events raises', () => {
  const definitions = readdirSync(MIGRATIONS)
    .sort()
    .map((file) => readFileSync(join(MIGRATIONS, file), 'utf8'))
    .flatMap((sql) => sql.match(/create or replace function public\.append_events\([\s\S]*?\n\$\$;/g) ?? [])

  const current = definitions.at(-1) ?? ''
  const conflict = current.match(/concurrency conflict[\s\S]*?errcode = '(\w+)'/)?.[1]

  test('is one the application reads as a lost race', () => {
    expect(isConcurrencyCode(conflict)).toBe(true)
  })

  test('is not the one PostgREST retries for ever', () => {
    expect(current).not.toContain("'40001'")
  })
})
