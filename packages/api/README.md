# @kxb/api

The wire between the app and a phone. A contract and a client, and no server
code at all.

Two programs have to hold the same beliefs about these shapes, and only one of
them is the Next.js app — the other is a React Native bundle that cannot import
`@/domain/...`, cannot see a `server-only` file, and must never be handed a type
that drags a Supabase query builder onto a handset. So the shapes live here,
where both can reach them and neither can pollute them.

**The rule that keeps this honest: nothing in here imports from `src/`.** The
views are deliberately *wire* shapes rather than re-exported domain views. They
look almost identical to `RoomView`, `TenantSummary` and `ChatMessageView`
today; the day one of those grows a column a phone has no business seeing, they
stop looking identical and the route is the one place that has to say so.

## What is in it

- `src/contract.ts` — the paths, the response shapes, the request schemas, and
  the five refusal codes. No behaviour.
- `src/client.ts` — `createApiClient({ baseUrl, token })`, one typed method per
  endpoint, and `ApiError` carrying the code an app branches on.

## The two decisions worth knowing

**The token is a function, not a string.** A Supabase access token lives about
an hour and is rotated underneath you. A client built with today's string is
correct until the first refresh and then quietly 401s for the rest of the
session — which an app reports as "you were signed out" on a phone that is
signed in. So every request asks; the Supabase client answers from memory and
only goes to the network when the token is genuinely stale.

**Errors throw here, where the domain returns them.** A Server Action returns
`{ ok: false }` because its caller is a form that has to draw the sentence. A
screen calling this is inside a hook whose whole job is already loading, error
and retry, so a throw lands where that machinery is looking.

## The version in the path

`/api/m/v1`. A web page and its API ship together and a deploy replaces both at
once. An installed app is the opposite: somebody is running the build they
downloaded in March, on a plane, and there is no reload that fixes them. So v1
keeps answering v1 shapes for as long as v1 apps exist. Adding a field is not a
break — clients ignore what they do not know — so the number moves for removals
and meaning changes only.

## What it covers

| Path | What it is |
| --- | --- |
| `GET /service` | What this installation is, and which auth server stands behind it. The one route with no token — see below. |
| `GET /me` | Who the phone is signed in as. |
| `GET /me/looks`, `POST /me/looks` | Your two bodies, and putting one on. |
| `GET/POST /spaces` | Every space this account belongs to. And starting one. |
| `GET /spaces/:slug` | One space, with its gates already resolved. |
| `GET/POST /spaces/:slug/rooms` | The places in it, with live head counts. And opening one. |
| `GET /spaces/:slug/rooms/:roomSlug` | One room: how full, what kind, is the door shut. |
| `GET /spaces/:slug/members` | The roster. Members only. |
| `GET/POST /spaces/:slug/chat` | One conversation, read and written. |
| `GET/POST /spaces/:slug/tasks` | The list, and adding to it. |
| `PATCH/DELETE /spaces/:slug/tasks/:id` | Renaming, ticking, removing. |
| `GET /spaces/:slug/pages` | Titles, without the documents. |
| `GET /spaces/:slug/pages/:id` | One page, as the editor stored it. |
| `GET /spaces/:slug/standings` | Streaks: yours, and the space's. |

Every write goes through the same command, decider and projection the web app
uses. The gates - membership, guests, billing, tiers, flags - are resolved once,
in `resolveTenant`, for both front doors.

## `/service`, and why it has no lock on it

Every other route starts with `requireBearerUser`. That one cannot: the phone is
holding an address somebody typed - `kxb.team` - and a token can only be got
from an auth server whose URL is in the document it is asking for. Requiring the
token would be requiring the answer in order to ask the question.

What it discloses is what every visitor's browser already downloads: both
Supabase values are `NEXT_PUBLIC_`, inlined into the app's JavaScript and
readable with view-source. The anon key is an API key rather than a credential -
everything it reaches, it reaches through a policy.

`discoverService()` in `client/service.ts` is the other half: it turns what
somebody typed into a base URL (https only for a public name; http first for a
LAN address, because that is what a development server is), keeps **the address
that answered** rather than the canonical one the server names, and tells a host
that is not a kxb apart from a host that is not there.

`reachableFrom` in the same file is the other half of that trap: a development
server names its Supabase `http://127.0.0.1:54321` because on the laptop it is,
and a phone believing it asks *itself* for a token and reports `Network request
failed` from deep inside supabase-js. A loopback auth server reached from
somewhere that is not loopback is moved onto the host that answered - same
scheme, same port. A server naming a real host is believed exactly as written. It is deliberately not a
method on `ApiClient`: it is what runs *before* there is a client to put a
method on.

## Who implements it

`src/app/api/m/v1/**` in the app, over `src/lib/mobile/auth.ts`, which turns a
bearer token into the same `TenantContext` a cookie produces. Every rule those
routes apply — membership, guests, billing, tiers, flags, and the chat gates —
is the app's own, reached through `resolveTenant` and `src/domain/chat/say.ts`.
There is no second copy of any of it under `/api/m`.

## Tests

`bun test packages/api` — the client's own decisions: the token is asked for per
request, a refusal becomes an `ApiError` with its code, HTML from a proxy is
still a readable failure, and the lounge is an absent parameter rather than the
string `"null"`.
