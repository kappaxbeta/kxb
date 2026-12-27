/**
 * Asking an address what it is, before anything is signed in.
 *
 * This is the one call in the client that does not go through `createRequest`,
 * and every difference is deliberate: no token (there is nowhere to get one
 * yet), no `ApiClient` (there is no client until this answers), and a short
 * timeout, because a person is watching a spinner they started by typing a
 * name.
 *
 * ---------------------------------------------------------------------------
 * What "the address" means
 * ---------------------------------------------------------------------------
 * Somebody types `kxb.team`. They do not type a scheme, they may type a
 * trailing slash, and on a laptop they type `192.168.1.10:3000`. So the input
 * is normalised into an ordered list of things to try, and the first one that
 * answers a discovery document is the base URL the app keeps - not the URL the
 * server says it lives at. See `ServiceView.url` for why those two must not be
 * confused.
 *
 * The order is not symmetric, and the asymmetry is the security decision in
 * this file: a public name is tried over **https only**. Falling back to http
 * for `kxb.team` because the TLS handshake failed is precisely the situation
 * where the handshake failing is the point. A loopback or private address is
 * tried over http first, because that is what a development server is, and
 * asking somebody to type `http://` in front of their laptop's IP is how this
 * feature would get a reputation for not working.
 */

import {
  API_BASE,
  SERVICE_PATH,
  type ApiErrorBody,
  type ServiceResponse,
  type ServiceView,
} from '../contract'
import { ApiError } from './core'

export interface DiscoverOptions {
  /** Swappable for tests. Defaults to the global. */
  fetch?: typeof fetch
  /** Shorter than a normal request: somebody is watching this one. */
  timeoutMs?: number
}

export interface DiscoveredService {
  /** The base URL that actually answered. This is what the app stores. */
  url: string
  service: ServiceResponse['service']
}

/** Just loopback: the addresses that mean "this device", whoever is asking. */
function isLoopback(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return host === 'localhost' || host === '127.0.0.1' || host === '::1'
}

/**
 * The loopback trap, one level deeper than the one `ServiceView.url` warns about.
 *
 * A development server knows its Supabase is at `http://127.0.0.1:54321`,
 * because on the laptop it is. It says so in its discovery document, the phone
 * believes it, and every auth call then goes to *the phone's own* port 54321 -
 * which fails as `Network request failed` from inside supabase-js, several
 * screens away from anything that mentions an address.
 *
 * So a loopback auth server, reached from somewhere that is not loopback, is
 * rewritten onto the host that answered: same scheme, same port, the address
 * the device can actually route to. It is a guess, and it is the only guess
 * available - but it is the *right* one whenever the two are the same machine,
 * which is what `127.0.0.1` in a served document means.
 *
 * Deliberately narrow. A server that names a real host is believed exactly as
 * written, because that host is a fact about the deployment rather than an
 * artefact of who is asking; and a phone that reached the app over loopback is
 * on the machine already, so nothing needs moving.
 */
export function reachableFrom(baseUrl: string, view: ServiceView): ServiceView {
  const base = parse(baseUrl)
  const auth = parse(view.auth.supabaseUrl)

  if (!base || !auth) return view
  if (!isLoopback(auth.hostname) || isLoopback(base.hostname)) return view

  auth.hostname = base.hostname

  return { ...view, auth: { ...view.auth, supabaseUrl: auth.origin } }
}

/** Loopback, the three private ranges, and the names a LAN hands out. */
function isLocal(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.localhost')) return true
  if (host === '127.0.0.1' || host === '::1' || host === '[::1]') return true
  if (/^10\./.test(host) || /^192\.168\./.test(host)) return true
  return /^172\.(1[6-9]|2\d|3[01])\./.test(host)
}

/**
 * What to try, in order, for whatever somebody typed.
 *
 * Exported because the connect screen shows the first candidate under the field
 * as "we will try this", and a person who typed something ambiguous deserves to
 * see how it was read before they wait for a timeout to tell them.
 */
export function serviceCandidates(input: string): string[] {
  const typed = input.trim().replace(/\/+$/, '')
  if (!typed) return []

  const withScheme = /^https?:\/\//i.test(typed)
  const candidates = withScheme ? [typed] : [`https://${typed}`, `http://${typed}`]

  const parsed = parse(candidates[0]!)
  if (!parsed) return []

  // A scheme somebody typed is a scheme somebody meant. Only a bare address
  // gets an opinion applied to it.
  if (withScheme) return [parsed.origin + parsed.pathname.replace(/\/+$/, '')]

  return isLocal(parsed.hostname)
    ? [`http://${typed}`, `https://${typed}`]
    : [`https://${typed}`]
}

function parse(url: string): URL | null {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

/**
 * Ask one exact base URL for its discovery document.
 *
 * Separate from the loop below so a caller that already knows the URL - the app
 * on every cold start, checking the service it stored is still there and still
 * pointing at the same auth server - does not re-run the guessing.
 */
export async function readService(
  baseUrl: string,
  options: DiscoverOptions = {},
): Promise<ServiceResponse['service']> {
  const doFetch = options.fetch ?? globalThis.fetch
  const base = baseUrl.replace(/\/+$/, '')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8_000)

  let response: Response
  try {
    response = await doFetch(`${base}${API_BASE}${SERVICE_PATH}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    throw new ApiError(
      'invalid',
      0,
      aborted ? 'That address did not answer in time.' : 'Could not reach that address.',
    )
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
      /**
       * The 404 is the interesting one and it is worth saying plainly. Any
       * host on the internet can answer this path, and almost all of them
       * answer it with a page - so "reachable" and "is a kxb" are two
       * different findings, and a person who typed the wrong name should be
       * told which of the two they got.
       */
      body?.error?.message ??
        (response.status === 404
          ? 'That address answered, but it is not a kxb service.'
          : `That address answered with an error (${response.status}).`),
    )
  }

  const service = (parsed as ServiceResponse | null)?.service
  if (!service?.auth?.supabaseUrl || !service.auth.supabaseAnonKey) {
    throw new ApiError('invalid', response.status, 'That address answered, but it is not a kxb service.')
  }

  // The document as *this device* can use it. See `reachableFrom`.
  return reachableFrom(base, service)
}

/**
 * Whatever somebody typed, resolved to a service - or a sentence saying why not.
 */
export async function discoverService(
  address: string,
  options: DiscoverOptions = {},
): Promise<DiscoveredService> {
  const candidates = serviceCandidates(address)
  if (candidates.length === 0) {
    throw new ApiError('invalid', 0, 'That does not look like an address.')
  }

  let last: unknown = null

  for (const url of candidates) {
    try {
      return { url, service: await readService(url, options) }
    } catch (error) {
      /**
       * A transport failure means "try the next scheme"; anything the server
       * actually said means the address was found and refused, and trying the
       * same host over a different scheme would only replace a true answer with
       * a confusing one.
       */
      last = error
      if (error instanceof ApiError && error.status !== 0) throw error
    }
  }

  throw last instanceof Error ? last : new ApiError('invalid', 0, 'Could not reach that address.')
}
