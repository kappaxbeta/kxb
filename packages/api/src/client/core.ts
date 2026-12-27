/**
 * The one piece of machinery every call goes through: a request, with the token
 * question and the failure shapes answered once.
 *
 * Split out from the methods for the reason the contract is split: the methods
 * grow a group per feature and two people add groups at the same time, while
 * this file changes about twice a year. Keeping them together meant every new
 * screen touched the file that decides how *every* request behaves.
 *
 * ---------------------------------------------------------------------------
 * Why the token is a function
 * ---------------------------------------------------------------------------
 * A Supabase access token lives about an hour, and the client holding it
 * refreshes it in the background whenever it feels like it. A client
 * constructed with a *string* is therefore correct until the first refresh and
 * then quietly 401s for the rest of the session - which the app would report as
 * "you were signed out" on a phone that is signed in.
 *
 * So `token` is `() => Promise<string | null>` and the app hands it
 * `supabase.auth.getSession().then(s => s.data.session?.access_token ?? null)`.
 * Every request asks; the Supabase client answers from memory and only goes to
 * the network when the token is actually stale.
 *
 * ---------------------------------------------------------------------------
 * Why errors are thrown rather than returned
 * ---------------------------------------------------------------------------
 * The opposite of what the domain does, and for the opposite reason. A Server
 * Action returns `{ ok: false }` because its caller is a form that has to draw
 * the sentence; a screen calling this is inside a query hook whose job is
 * already to have a loading state, an error state and a retry. Throwing puts
 * the failure where that machinery is looking - and `ApiError` carries the code
 * so the two branches worth branching on (`unauthorized` -> sign in again,
 * everything else -> show the message) are one `instanceof` away.
 */

import { API_BASE, API_ERRORS, type ApiErrorBody, type ApiErrorCode } from '../contract'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number
  /** With `timed_out`: when the timeout ends, and the reason given. */
  readonly timeout: { until: string; reason: string | null } | null

  constructor(
    code: ApiErrorCode,
    status: number,
    message: string,
    timeout: { until: string; reason: string | null } | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.timeout = timeout
  }

  /** Is this "sign in again", as opposed to anything a retry could fix? */
  get needsSignIn(): boolean {
    return this.code === API_ERRORS.unauthorized
  }
}

export interface ApiClientOptions {
  /**
   * Where the app lives - `https://kxb.team`, or a laptop's LAN address in
   * development. No trailing slash is required; one is tolerated.
   */
  baseUrl: string
  /** The current access token, asked for on every request. See above. */
  token: () => Promise<string | null>
  /**
   * How long to wait before giving up, in milliseconds.
   *
   * A phone on a train has no network error to report - the socket simply never
   * answers - and a fetch with no timeout is a spinner with no end. Fifteen
   * seconds is long enough for a cold server and short enough that somebody is
   * still holding the phone when it fails.
   */
  timeoutMs?: number
  /** Swappable for tests. Defaults to the global. */
  fetch?: typeof fetch
}

/**
 * What every method group is handed: one function that speaks the protocol.
 *
 * A group never sees the token, the base URL, the timeout or the error mapping
 * - it names a path and a body, which is the whole of what a group should know.
 */
export type Request = <T>(
  path: string,
  init?: {
    method?: string
    body?: unknown
    query?: Record<string, string | number | undefined | null>
  },
) => Promise<T>

export function createRequest(options: ApiClientOptions): Request {
  const base = options.baseUrl.replace(/\/+$/, '')
  const doFetch = options.fetch ?? globalThis.fetch
  const timeoutMs = options.timeoutMs ?? 15_000

  async function request<T>(
    path: string,
    init: { method?: string; body?: unknown; query?: Record<string, string | number | undefined | null> } = {},
  ): Promise<T> {
    const url = new URL(`${base}${API_BASE}${path}`)
    for (const [key, value] of Object.entries(init.query ?? {})) {
      // Undefined and null are both "did not ask", which for `roomId` is how
      // the lounge is spelled on a query string. See the note on `chatQuerySchema`.
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
    }

    const token = await options.token()

    /**
     * No token, no request.
     *
     * The server would answer 401 anyway; not sending is better because it
     * turns "signed out" into an immediate, offline-safe answer rather than a
     * round trip, and because it keeps a signed-out app from hammering the API
     * on every screen it mounts.
     */
    if (!token) {
      throw new ApiError(API_ERRORS.unauthorized, 401, 'Sign in to continue.')
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response: Response
    try {
      response = await doFetch(url.toString(), {
        method: init.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: controller.signal,
      })
    } catch (error) {
      /**
       * Every transport failure arrives here as one of a dozen platform-
       * specific shapes - `TypeError: Network request failed` on React Native,
       * an `AbortError` from the timeout above, a DNS failure in a simulator.
       * They are one thing to a person holding a phone, so they are one thing
       * here, with a 0 status that no server ever sends.
       */
      const aborted = error instanceof Error && error.name === 'AbortError'
      throw new ApiError(
        API_ERRORS.invalid,
        0,
        aborted ? 'That took too long. Try again.' : 'No connection.',
      )
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 204) return undefined as T

    const text = await response.text()
    let parsed: unknown = null
    try {
      parsed = text ? JSON.parse(text) : null
    } catch {
      parsed = null
    }

    if (!response.ok) {
      /**
       * A refusal from the API, or something in front of it.
       *
       * The second case is the one worth handling explicitly: a proxy, a
       * captive portal or a deploy in progress answers HTML, and reading a
       * `code` off it would produce `undefined` and a screen saying nothing.
       * An unparseable failure becomes the status it actually was.
       */
      const body = parsed as ApiErrorBody | null
      const code = body?.error?.code ?? API_ERRORS.invalid
      const message = body?.error?.message ?? `Request failed (${response.status}).`
      throw new ApiError(code, response.status, message, body?.error?.timeout ?? null)
    }

    return parsed as T
  }


  return request
}
