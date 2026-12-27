import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { uuidv5 } from '@/lib/uuid'

/**
 * uuidv5 had no test, and it is the one function every derived stream id goes
 * through: a regression here moves the billing, bank, xoin, radio, magazine,
 * homestead, agents, lounge-chunk and template-world streams all at once, and
 * nothing would fail - each new id is a perfectly good UUID with no events
 * under it yet.
 */

// The reference vector RFC 4122 implementations agree on: the DNS namespace
// and "www.example.com". Python's uuid.uuid5 and Postgres' uuid_generate_v5
// both give this value.
const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'

describe('uuidv5', () => {
  it('matches the RFC 4122 reference output', () => {
    expect(uuidv5('www.example.com', DNS_NAMESPACE)).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2')
  })

  it('stamps version 5 and the RFC variant', () => {
    const id = uuidv5('anything', DNS_NAMESPACE)
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('reads the namespace case-insensitively', () => {
    expect(uuidv5('www.example.com', DNS_NAMESPACE.toUpperCase())).toBe(
      uuidv5('www.example.com', DNS_NAMESPACE),
    )
  })

  // Before the guard every one of these hashed *something*: Buffer.from(hex)
  // stops at the first non-hex character, so a typo shortened the namespace
  // and quietly produced a different stream id.
  it.each([
    ['a typo inside the hex', '4a6f2b91-5c38-4d17-9e0a-7b3c62d8f4el'],
    ['one character short', '4a6f2b91-5c38-4d17-9e0a-7b3c62d8f4e'],
    ['one character long', '4a6f2b91-5c38-4d17-9e0a-7b3c62d8f4e10'],
    ['no hyphens', '4a6f2b915c384d179e0a7b3c62d8f4e1'],
    ['surrounding whitespace', ' 4a6f2b91-5c38-4d17-9e0a-7b3c62d8f4e1'],
    ['braces', '{4a6f2b91-5c38-4d17-9e0a-7b3c62d8f4e1}'],
    ['an empty string', ''],
    ['a name instead of a namespace', 'billing'],
  ])('refuses a namespace with %s', (_, namespace) => {
    expect(() => uuidv5('kxb', namespace)).toThrow(/namespace must be a UUID/)
  })

  it('names the bad namespace in the error', () => {
    expect(() => uuidv5('kxb', 'billing')).toThrow('"billing"')
  })
})

/**
 * Every namespace the domain already uses, and the id it derived for "kxb"
 * before the guard existed. The guard must not move a single one of them:
 * these streams hold real events in production.
 */
const PINNED: Record<string, string> = {
  AGENTS_NAMESPACE: '101333cf-8ba1-5c99-b86a-3145aacd2844',
  BANK_NAMESPACE: '115281c8-943e-5a10-853d-e1183b158706',
  TEMPLATE_WORLD_NAMESPACE: '6a6502a1-7cc8-53a7-9a68-659d2ce6201a',
  SUBSCRIPTION_NAMESPACE: '6f7fdc17-5e4e-52a5-ad69-8a14a7b8be30',
  HOMESTEAD_NAMESPACE: '8ef03933-cebc-5c09-8598-37b2a11c8fde',
  LOUNGE_CHUNK_NAMESPACE: 'ec4c1874-f199-53d6-91f8-1f2c45754bf2',
  MAGAZINE_NAMESPACE: '23fa7aff-c93a-5a26-b165-9e20ba92eec2',
  RADIO_NAMESPACE: 'a4a701f3-b81c-5ac4-8adc-717bebd5bca9',
  XOIN_NAMESPACE: 'b709f08c-1c1e-515d-951a-37b37976f57e',
}

/**
 * The constants are read out of the source rather than imported: the modules
 * that hold them pull in server-only code, and reading them also catches a
 * namespace added next month without anybody remembering this file - it fails
 * the shape test here instead of on its first call.
 */
function domainNamespaces(): Array<[name: string, value: string, file: string]> {
  const root = join(import.meta.dir, '..', 'domain')
  const found: Array<[string, string, string]> = []
  for (const entry of readdirSync(root, { recursive: true })) {
    const file = String(entry)
    if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue
    const source = readFileSync(join(root, file), 'utf8')
    for (const m of source.matchAll(/const (\w*NAMESPACE) = '([^']*)'/g)) {
      found.push([m[1], m[2], file])
    }
  }
  return found
}

describe('the domain namespaces', () => {
  const namespaces = domainNamespaces()

  it('are all found', () => {
    expect(namespaces.map(([name]) => name).sort()).toEqual(expect.arrayContaining(Object.keys(PINNED).sort()))
  })

  it.each(namespaces)('%s is a well-formed namespace (%s, in %s)', (_, value) => {
    expect(() => uuidv5('kxb', value)).not.toThrow()
  })

  it.each(Object.entries(PINNED))('%s still derives the id it always has', (name, id) => {
    const entry = namespaces.find(([n]) => n === name)
    expect(entry).toBeDefined()
    expect(uuidv5('kxb', entry![1])).toBe(id)
  })
})
