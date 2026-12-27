import { afterEach, describe, expect, mock, test } from 'bun:test'
import { generateKeyPairSync } from 'node:crypto'

mock.module('server-only', () => ({}))

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
process.env.APPLE_IAP_KEY_ID = 'TESTKEY123'
process.env.APPLE_IAP_ISSUER_ID = '00000000-0000-0000-0000-000000000000'
process.env.APPLE_IAP_PRIVATE_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()

const { checkAppleTransaction } = await import('./apple')

/**
 * Which host answers a TestFlight purchase, and what the phone is told when
 * the hosts disagree. The case that matters is production refusing the key
 * (401 before the app is live) - it must neither stop the sandbox from being
 * asked nor turn into a refusal, because a refusal makes the phone finish the
 * transaction and a real purchase would be lost.
 */

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

function answer(production: number, sandbox: number | 'transaction') {
  const signed = (payload: object) =>
    `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input)
    const status = url.includes('sandbox') ? sandbox : production
    if (status === 'transaction') {
      return new Response(
        JSON.stringify({
          signedTransactionInfo: signed({
            transactionId: '42',
            bundleId: 'team.kxb.app',
            productId: 'bucks_1',
            type: 'Consumable',
          }),
        }),
        { status: 200 },
      )
    }
    return new Response('', { status })
  }) as typeof fetch
}

describe('checkAppleTransaction', () => {
  test('a sandbox purchase is found when production refuses the key', async () => {
    answer(401, 'transaction')
    const result = await checkAppleTransaction('42')
    expect(result.ok).toBe(true)
  })

  test('production refusing and sandbox not knowing it is "try again", not a refusal', async () => {
    answer(401, 404)
    const result = await checkAppleTransaction('42')
    expect(result).toMatchObject({ ok: false, reason: 'unavailable' })
  })

  test('both stores saying "not here" is a refusal', async () => {
    answer(404, 404)
    const result = await checkAppleTransaction('42')
    expect(result).toMatchObject({ ok: false, reason: 'refused' })
  })
})
