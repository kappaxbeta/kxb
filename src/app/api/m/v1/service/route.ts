import { NextResponse } from 'next/server'
import { API_VERSION, type ServiceResponse } from '@kxb/api'
import { env } from '@/lib/env'

/**
 * What this installation is, for an app that has only been told an address.
 *
 * ---------------------------------------------------------------------------
 * The one door with no lock on it
 * ---------------------------------------------------------------------------
 * Every other route under `/api/m` starts with `requireBearerUser`. This one
 * cannot, and the reason is the whole point of it: the phone is holding
 * `kxb.team` and nothing else, and a token can only be got from an auth server
 * whose address is in this document. Requiring the token would be requiring the
 * answer in order to ask the question.
 *
 * What it discloses is what every visitor's browser already downloads: the two
 * `NEXT_PUBLIC_` Supabase values are inlined into the app's JavaScript bundle
 * and readable with view-source. The anon key is an API key, not a credential -
 * every row it reaches, it reaches through a policy - and the service role key
 * is not in this file, this route, or any other thing served to a client.
 *
 * ---------------------------------------------------------------------------
 * `url` is not where you reached us
 * ---------------------------------------------------------------------------
 * It is where we believe we live, which in development is `127.0.0.1:3000`
 * while the phone is talking to a laptop's LAN address. The app keeps the
 * address that answered and shows this one; an app that "corrected" itself to
 * the canonical URL would work in production and be unusable on every desk.
 *
 * ---------------------------------------------------------------------------
 * Not gated on `mobile_api`
 * ---------------------------------------------------------------------------
 * That flag is a fact about a *space* - it is asked in `requireBearerTenant`,
 * after a tenant is resolved, so that a refusal cannot be used to enumerate
 * which spaces have the app switched on. There is no tenant here and there
 * cannot be one, so this says only that a kxb answers at this address. Whether
 * any particular space will open is the door's answer, and it carries its own
 * sentence.
 */
export async function GET() {
  const canonical = env.appUrl()

  let name = canonical
  try {
    name = new URL(canonical).host
  } catch {
    // A malformed NEXT_PUBLIC_APP_URL is a deployment mistake, not a reason to
    // fail the one call that tells an app what went wrong.
  }

  const body: ServiceResponse = {
    service: {
      name,
      url: canonical,
      version: API_VERSION,
      auth: {
        supabaseUrl: env.supabaseUrl(),
        supabaseAnonKey: env.supabaseAnonKey(),
      },
    },
  }

  return NextResponse.json(body, {
    /**
     * Cacheable, briefly, and by anything.
     *
     * Unlike every other answer under `/api/m`, this one is scoped to nobody:
     * it is the same document for every caller, so a CDN or a phone holding it
     * for a minute is a saved round trip rather than one person's data in
     * somebody else's cache. Short, because moving auth projects is exactly the
     * sort of change that must not need an hour to take effect.
     */
    headers: { 'cache-control': 'public, max-age=60' },
  })
}
