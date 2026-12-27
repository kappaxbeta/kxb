/**
 * The vocabulary the rest of the contract shares: where the API is, and the
 * four unions that appear in more than one shape.
 *
 * `Role` and `Tier` are copies of unions the app already has - `TenantRoleName`
 * in `src/lib/supabase/types.ts` and `Tier` in `src/domain/billing/tiers.ts` -
 * and the copy is the point: importing either would tie a phone's bundle to a
 * file that imports the database types. They are four words each, and the
 * routes that emit them are typed against both sides, so a divergence is a
 * compile error in the app rather than a surprise on a handset.
 */

/**
 * What the app and a phone agree on.
 *
 * ---------------------------------------------------------------------------
 * Why a package rather than a folder in the app
 * ---------------------------------------------------------------------------
 * Two programs have to hold the same beliefs about these shapes, and only one
 * of them is the Next.js app. The other is a React Native bundle built by
 * Metro, which cannot import `@/domain/...`, cannot see `server-only` files,
 * and must never be handed a type that drags a Supabase query builder into a
 * phone. So the contract lives where both can reach it and neither can pollute
 * it: no `server-only`, no React, no Supabase, no `next/*`.
 *
 * The rule that keeps this honest: **nothing in here may import from `src/`.**
 * The shapes below are deliberately *wire* shapes rather than re-exported
 * domain views. They look almost identical to `RoomView`, `TenantSummary` and
 * `ChatMessageView` today, and the day one of those grows a column the phone
 * has no business seeing, they stop looking identical and the route is the one
 * place that has to say so.
 *
 * ---------------------------------------------------------------------------
 * Why the version is in the path
 * ---------------------------------------------------------------------------
 * A web page and its API ship together - the bundle that calls an endpoint is
 * the bundle that was built beside it, and a deploy replaces both at once (see
 * the deploy-skew note: the app forces a reload precisely so that can never be
 * false). An installed app is the opposite. Somebody is running the build they
 * downloaded in March, on a plane, and there is no reload that fixes them.
 *
 * `/api/m/v1` is therefore a promise with a number on it: v1 keeps answering v1
 * shapes for as long as v1 apps exist, and a change that would break one is a
 * v2 rather than an edit. Additive fields are not a break - the client ignores
 * what it does not know - so this is a version bump for removals and meaning
 * changes only.
 */
export const API_VERSION = 'v1'

/** Every path under here, and nothing that is not the app's own API. */
export const API_BASE = `/api/m/${API_VERSION}` as const

/**
 * Copies of four unions the app already has, and the copy is the point.
 *
 * `TenantRoleName` lives in `src/lib/supabase/types.ts` and `Tier` in
 * `src/domain/billing/tiers.ts`, and importing either here would tie a phone's
 * bundle to a file that imports the database types. They are stable, they are
 * four words each, and the routes that emit them are typed against both sides,
 * so a divergence is a compile error in the app rather than a surprise on a
 * handset.
 */
export const ROLES = ['owner', 'admin', 'member', 'guest'] as const

export type Role = (typeof ROLES)[number]

export const TIERS = ['free', 'xo', 'xp'] as const

export type Tier = (typeof TIERS)[number]

export const ROOM_VISIBILITIES = ['open', 'private'] as const

export type RoomVisibility = (typeof ROOM_VISIBILITIES)[number]

export const ROOM_MODES = ['creative', 'battle'] as const

export type RoomMode = (typeof ROOM_MODES)[number]
