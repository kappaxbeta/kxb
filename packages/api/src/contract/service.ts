/**
 * The one thing a phone can ask a server before it knows anything about it.
 *
 * ---------------------------------------------------------------------------
 * Why this exists
 * ---------------------------------------------------------------------------
 * Every other shape in this contract is asked for with a token. This one cannot
 * be, and the reason is the whole point of the endpoint: the app is holding an
 * address somebody typed - `kxb.team` - and has no way to get a token until it
 * knows *which auth server* to ask for one. The Supabase URL and the anon key
 * were build-time constants in the app bundle, which meant one download could
 * only ever talk to one installation. This turns them into an answer the
 * installation gives about itself.
 *
 * So the order is: address -> this document -> a Supabase client -> a session ->
 * every other endpoint in the contract.
 *
 * ---------------------------------------------------------------------------
 * Why it is safe to serve to nobody in particular
 * ---------------------------------------------------------------------------
 * Both auth values are `NEXT_PUBLIC_*`, which is to say they are already
 * inlined into the JavaScript every visitor's browser downloads. The anon key
 * is an API key rather than a credential - every row it can reach is reachable
 * only through a policy - and there is no service role anywhere near this. A
 * document that repeated a secret would be a leak; this one repeats what
 * `view-source` already shows.
 */

/** Where the discovery document lives, relative to `API_BASE`. */
export const SERVICE_PATH = '/service' as const

export interface ServiceView {
  /**
   * What to call this installation on a screen. The canonical host, so the
   * person who typed `kxb.team/` sees `kxb.team`.
   */
  name: string
  /**
   * Where the installation believes it lives, which is **not** necessarily
   * where the phone reached it.
   *
   * Display only, and the distinction matters more than it looks: in
   * development the app is reached on a laptop's LAN address while this value
   * is `http://127.0.0.1:3000`, and an app that "corrected" itself to the
   * canonical URL would immediately stop being able to reach anything. The
   * address that answered is the address to keep talking to.
   */
  url: string
  /** Which version of this contract the server speaks. `v1` today. */
  version: string
  /**
   * The auth server behind this installation, and the key to knock with.
   *
   * Two different deployments have two different projects here - that is
   * exactly what makes them two different services rather than two names for
   * one - so the app namespaces its stored session by this URL and can hold a
   * signed-in session on several installations at once.
   */
  auth: {
    supabaseUrl: string
    supabaseAnonKey: string
  }
}

export interface ServiceResponse {
  service: ServiceView
}
