import 'server-only'
import { createPrivateKey, sign } from 'node:crypto'

/**
 * A signed JWT, for talking to a store's server API.
 *
 * Both stores want one and neither wants anything exotic: Apple an ES256
 * token signed with the In-App Purchase key, Google an RS256 assertion signed
 * with a service account's key and traded for an access token. Thirty lines of
 * `node:crypto` rather than a JWT library, because this is the only place the
 * app *signs* a token and a dependency for it would be the larger surface.
 *
 * ES256 is the one detail worth stating: a JWS wants the raw `r || s` pair,
 * and Node's default for an EC signature is DER. `ieee-p1363` is the raw form.
 */
export function signJwt(
  alg: 'ES256' | 'RS256',
  privateKeyPem: string,
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
): string {
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url')
  const input = `${encode({ alg, typ: 'JWT', ...header })}.${encode(payload)}`
  const key = createPrivateKey(privateKeyPem)
  const signature = sign(
    'sha256',
    Buffer.from(input),
    alg === 'ES256' ? { key, dsaEncoding: 'ieee-p1363' } : key,
  )
  return `${input}.${signature.toString('base64url')}`
}

/**
 * The payload of a JWS, read without checking its signature.
 *
 * Only ever used on a JWS that arrived over TLS from the store's own API in
 * answer to our own authenticated request - the transport is the proof there.
 * A JWS the *phone* sent is never read with this; the phone sends an id and
 * the server asks the store.
 */
export function jwsPayload<T>(jws: string): T {
  const [, payload] = jws.split('.')
  return JSON.parse(Buffer.from(payload ?? '', 'base64url').toString('utf8')) as T
}
