import { describe, expect, test } from 'bun:test'
import { API_ERRORS } from './contract'
import { ApiError, createApiClient } from './client'

/**
 * What the phone believes about the wire.
 *
 * The routes are tested by being the same functions the web app calls - the
 * gates live in `src/domain`, and this package deliberately contains no rules.
 * What is worth testing here is the handful of decisions the *client* makes,
 * every one of which is a bug that would otherwise surface on a handset:
 *
 *   - the token is asked for per request rather than captured once
 *   - a refusal becomes an `ApiError` carrying the code the app branches on
 *   - a proxy answering HTML does not become `undefined` on a screen
 *   - the lounge is an absent parameter rather than the string "null"
 */

function stub(handler: (url: string, init: RequestInit) => Response) {
  const calls: { url: string; init: RequestInit }[] = []

  const fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init: init ?? {} })
    return handler(url, init ?? {})
  }) as unknown as typeof globalThis.fetch

  return { fetch, calls }
}

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

describe('the token', () => {
  test('is asked for on every request, not captured once', async () => {
    let issued = 0
    const { fetch, calls } = stub(() => ok({ spaces: [] }))

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => `token-${++issued}`,
    })

    await client.spaces()
    await client.spaces()

    expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer token-1' })
    // The second call carries the rotated one. A client that cached the string
    // would send `token-1` twice and start 401ing an hour into a session.
    expect(calls[1]?.init.headers).toMatchObject({ Authorization: 'Bearer token-2' })
  })

  test('no token means no request at all', async () => {
    const { fetch, calls } = stub(() => ok({ spaces: [] }))

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => null,
    })

    await expect(client.spaces()).rejects.toThrow(ApiError)
    expect(calls).toHaveLength(0)
  })
})

describe('refusals', () => {
  test('carry the code the app branches on', async () => {
    const { fetch } = stub(
      () =>
        new Response(
          JSON.stringify({ error: { code: API_ERRORS.blocked, message: 'Chat is off in this space' } }),
          { status: 403, headers: { 'content-type': 'application/json' } },
        ),
    )

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => 'token',
    })

    const failure = await client.chat('acme').catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(ApiError)
    expect((failure as ApiError).code).toBe(API_ERRORS.blocked)
    expect((failure as ApiError).status).toBe(403)
    // The sentence the domain wrote, shown as written.
    expect((failure as ApiError).message).toBe('Chat is off in this space')
    expect((failure as ApiError).needsSignIn).toBe(false)
  })

  test('a 401 is the one branch worth branching on', async () => {
    const { fetch } = stub(
      () =>
        new Response(
          JSON.stringify({ error: { code: API_ERRORS.unauthorized, message: 'gone' } }),
          { status: 401 },
        ),
    )

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => 'stale',
    })

    const failure = (await client.me().catch((error: unknown) => error)) as ApiError
    expect(failure.needsSignIn).toBe(true)
  })

  test('HTML from something in front of the API is still a readable failure', async () => {
    // A captive portal, a proxy, or a deploy in progress. Reading `code` off
    // this would produce undefined and a screen that says nothing at all.
    const { fetch } = stub(() => new Response('<html>502</html>', { status: 502 }))

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => 'token',
    })

    const failure = (await client.spaces().catch((error: unknown) => error)) as ApiError
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure.status).toBe(502)
    expect(failure.message).toContain('502')
  })
})

describe('the lounge', () => {
  test('is an absent parameter, never the string "null"', async () => {
    const { fetch, calls } = stub(() => ok({ messages: [] }))

    const client = createApiClient({
      baseUrl: 'https://kxb.team/',
      fetch,
      token: async () => 'token',
    })

    await client.chat('acme', null)
    await client.chat('acme', '7f1f1c2a-0000-4000-8000-000000000000')

    expect(calls[0]?.url).toBe('https://kxb.team/api/m/v1/spaces/acme/chat')
    expect(calls[1]?.url).toBe(
      'https://kxb.team/api/m/v1/spaces/acme/chat?roomId=7f1f1c2a-0000-4000-8000-000000000000',
    )
  })

  test('a room id in a slug cannot smuggle a path', async () => {
    const { fetch, calls } = stub(() => ok({ members: [] }))

    const client = createApiClient({
      baseUrl: 'https://kxb.team',
      fetch,
      token: async () => 'token',
    })

    await client.members('../../ovaloffice')

    expect(calls[0]?.url).toBe(
      'https://kxb.team/api/m/v1/spaces/..%2F..%2Fovaloffice/members',
    )
  })
})
