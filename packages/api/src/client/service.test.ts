import { describe, expect, test } from 'bun:test'
import { discoverService, reachableFrom, readService, serviceCandidates } from './service'
import { ApiError } from './core'

/**
 * What "type an address" is allowed to mean.
 *
 * Everything here is a decision made *before* there is a session, which is what
 * makes it worth testing on its own: a wrong guess about the scheme, or a page
 * mistaken for a service, is a person staring at a spinner with nothing on the
 * screen to tell them what went wrong.
 */

const service = {
  name: 'kxb.team',
  url: 'https://kxb.team',
  version: 'v1',
  auth: { supabaseUrl: 'https://db.kxb.team', supabaseAnonKey: 'anon' },
}

function stub(handler: (url: string) => Response | Promise<Response>) {
  const calls: string[] = []

  const fetch = (async (input: string | URL | Request) => {
    const url = String(input)
    calls.push(url)
    return handler(url)
  }) as unknown as typeof globalThis.fetch

  return { fetch, calls }
}

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const refused = () => {
  throw new TypeError('Network request failed')
}

describe('reading what somebody typed', () => {
  test('a public name is https, and only https', () => {
    // The asymmetry is the security decision in the file: falling back to http
    // because a handshake failed is exactly the case where it failing matters.
    expect(serviceCandidates('kxb.team')).toEqual(['https://kxb.team'])
  })

  test('a laptop on the LAN is http first, https second', () => {
    expect(serviceCandidates('192.168.1.10:3000')).toEqual([
      'http://192.168.1.10:3000',
      'https://192.168.1.10:3000',
    ])
  })

  test('a scheme somebody typed is a scheme somebody meant', () => {
    expect(serviceCandidates('http://kxb.team')).toEqual(['http://kxb.team'])
  })

  test('a trailing slash is not a different service', () => {
    expect(serviceCandidates('kxb.team/')).toEqual(['https://kxb.team'])
  })

  test('nothing typed is nothing to try', () => {
    expect(serviceCandidates('   ')).toEqual([])
  })
})

describe('an auth server that says it is on loopback', () => {
  test('is moved onto the host that answered', () => {
    // The failure this prevents is the ugliest in the app: the phone believes
    // `127.0.0.1:54321`, asks *itself* for a token, and supabase-js reports
    // `Network request failed` several screens from anything about addresses.
    const moved = reachableFrom('http://192.168.1.10:3000', {
      ...service,
      auth: { supabaseUrl: 'http://127.0.0.1:54321', supabaseAnonKey: 'anon' },
    })

    expect(moved.auth.supabaseUrl).toBe('http://192.168.1.10:54321')
  })

  test('a real host is believed exactly as written', () => {
    // A fact about the deployment, not an artefact of who is asking.
    expect(reachableFrom('https://kxb.team', service).auth.supabaseUrl).toBe('https://db.kxb.team')
  })

  test('nothing moves for a phone that is already on the machine', () => {
    const auth = { supabaseUrl: 'http://localhost:54321', supabaseAnonKey: 'anon' }
    const same = reachableFrom('http://localhost:3000', { ...service, auth })

    expect(same.auth.supabaseUrl).toBe('http://localhost:54321')
  })
})

describe('asking an address what it is', () => {
  test('the URL that answered is the one returned, not the canonical one', async () => {
    // The whole of development depends on this. The laptop answers on its LAN
    // address and calls itself 127.0.0.1; keeping the canonical URL would make
    // the app unreachable on every desk it is built on.
    const { fetch } = stub(() =>
      ok({ service: { ...service, url: 'http://127.0.0.1:3000', name: '127.0.0.1:3000' } }),
    )

    const found = await discoverService('192.168.1.10:3000', { fetch })

    expect(found.url).toBe('http://192.168.1.10:3000')
    expect(found.service.url).toBe('http://127.0.0.1:3000')
    // And the auth server it named came back reachable, not as it was written.
    expect(found.service.auth.supabaseUrl).toBe('https://db.kxb.team')
  })

  test('http is tried before https on a private address', async () => {
    const { fetch, calls } = stub((url) =>
      url.startsWith('http://') ? ok({ service }) : refused(),
    )

    await discoverService('10.0.0.4:3000', { fetch })

    expect(calls[0]).toBe('http://10.0.0.4:3000/api/m/v1/service')
  })

  test('a host that is not a kxb says so, rather than timing out', async () => {
    const { fetch } = stub(() => new Response('<!doctype html>', { status: 404 }))

    const failure = await discoverService('example.com', { fetch }).catch((error) => error)

    expect(failure).toBeInstanceOf(ApiError)
    expect((failure as ApiError).message).toContain('not a kxb service')
  })

  test('a 200 that is not the document is not a service either', async () => {
    // A captive portal, a parked domain and a proxy all answer 200 with prose.
    const { fetch } = stub(() => ok({ hello: 'world' }))

    const failure = await readService('https://example.com', { fetch }).catch((error) => error)

    expect(failure).toBeInstanceOf(ApiError)
    expect((failure as ApiError).message).toContain('not a kxb service')
  })

  test('a server that answered and refused is not retried over another scheme', async () => {
    const { fetch, calls } = stub(
      () => new Response(JSON.stringify({ error: { code: 'blocked', message: 'No.' } }), { status: 403 }),
    )

    const failure = await discoverService('192.168.1.10:3000', { fetch }).catch((error) => error)

    expect(calls).toHaveLength(1)
    expect((failure as ApiError).message).toBe('No.')
  })

  test('nothing reachable is one sentence, whatever the platform called it', async () => {
    const { fetch } = stub(refused)

    const failure = await discoverService('kxb.team', { fetch }).catch((error) => error)

    expect((failure as ApiError).status).toBe(0)
    expect((failure as ApiError).message).toBe('Could not reach that address.')
  })
})
