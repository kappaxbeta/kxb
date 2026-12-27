import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * A 'use server' file may not re-export.
 *
 * Next's server-action transform registers every export of a 'use server' module
 * as an action. A declared type (`export type X = ...`) is stripped before that
 * and is fine; a *re-export* (`export type { X }`, `export { x } from`, `export *`)
 * is not - the transform keeps the name, the TypeScript pass erases the binding
 * it pointed at, and the module throws `X is not defined` the moment it loads.
 * That took the battle and lounge pages down in production with
 * `GoalResult is not defined`, and nothing in typecheck, lint or dev mode says a
 * word about it: only the production build does.
 */

const ROOT = join(import.meta.dir, '..')

function* sources(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* sources(path)
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) yield path
  }
}

const REEXPORT = /^\s*export\s+(type\s+)?(\{[^}]*\}|\*)(\s+from\b|\s*;?\s*$)/m

describe("'use server' modules", () => {
  test('re-export nothing', () => {
    const offenders: string[] = []
    for (const path of sources(ROOT)) {
      const text = readFileSync(path, 'utf8')
      if (!/^\s*['"]use server['"]/.test(text)) continue
      if (REEXPORT.test(text)) offenders.push(path.slice(ROOT.length + 1))
    }
    expect(offenders).toEqual([])
  })
})
