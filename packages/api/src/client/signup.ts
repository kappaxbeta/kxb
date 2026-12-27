/**
 * Making an account, before anybody is signed in.
 *
 * Like `discoverService`, this is not a method on `ApiClient`: the client
 * needs a token for every call, and the whole point of this one is that there
 * is no token yet. So it is a function of the service's address and the
 * person's details, and it speaks the error shape every other call does.
 *
 * It goes through the server rather than straight to the auth server for one
 * reason: the registration gate. See `signUpSchema`.
 */

import { API_BASE, type ApiErrorBody, type SignUp, type SignUpResponse } from '../contract'
import { ApiError } from './core'

export async function signUpAt(
  baseUrl: string,
  details: SignUp,
  options: { fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<SignUpResponse> {
  const base = baseUrl.replace(/\/+$/, '')
  const doFetch = options.fetch ?? globalThis.fetch

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000)

  let response: Response
  try {
    response = await doFetch(`${base}${API_BASE}/signup`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
      signal: controller.signal,
    })
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    throw new ApiError('invalid', 0, aborted ? 'That took too long. Try again.' : 'No connection.')
  } finally {
    clearTimeout(timer)
  }

  const text = await response.text()
  let parsed: unknown = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = null
  }

  if (!response.ok) {
    const body = parsed as ApiErrorBody | null
    throw new ApiError(
      body?.error?.code ?? 'invalid',
      response.status,
      body?.error?.message ?? `Sign-up failed (${response.status}).`,
    )
  }

  return parsed as SignUpResponse
}
