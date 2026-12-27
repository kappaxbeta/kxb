import { describe, expect, mock, test } from 'bun:test'
import { generateKeyPairSync, verify } from 'node:crypto'

// `server-only` throws outside a server bundle; the test is the server here.
mock.module('server-only', () => ({}))
const { jwsPayload, signJwt } = await import('./jwt')

/**
 * The detail this guards is the ES256 signature *format*. A JWS wants the raw
 * 64-byte `r || s`; Node signs EC as DER by default, which Apple rejects with
 * a bare 401 and no reason. A test that verifies with `ieee-p1363` - and sees
 * exactly 64 bytes - is the cheapest way to never debug that against Apple.
 */
describe('signJwt', () => {
  test('ES256 signs in the raw r||s form a JWS needs', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()

    const token = signJwt('ES256', pem, { kid: 'K1' }, { iss: 'me', aud: 'appstoreconnect-v1' })
    const [header, payload, signature] = token.split('.')
    const raw = Buffer.from(signature!, 'base64url')

    expect(raw.length).toBe(64)
    expect(
      verify('sha256', Buffer.from(`${header}.${payload}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, raw),
    ).toBe(true)
    expect(JSON.parse(Buffer.from(header!, 'base64url').toString())).toEqual({ alg: 'ES256', typ: 'JWT', kid: 'K1' })
    expect(jwsPayload<{ aud: string }>(token).aud).toBe('appstoreconnect-v1')
  })

  test('RS256 verifies with the public half', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()

    const token = signJwt('RS256', pem, {}, { scope: 'androidpublisher' })
    const [header, payload, signature] = token.split('.')

    expect(
      verify('sha256', Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature!, 'base64url')),
    ).toBe(true)
  })
})
