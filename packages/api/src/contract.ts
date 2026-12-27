/**
 * What the app and a phone agree on — one file per subject, re-exported here.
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
 * The shapes are deliberately *wire* shapes rather than re-exported domain
 * views. They look almost identical to `RoomView`, `TenantSummary` and
 * `ChatMessageView` today, and the day one of those grows a column the phone
 * has no business seeing, they stop looking identical and the route is the one
 * place that has to say so.
 *
 * ---------------------------------------------------------------------------
 * Why it is thirteen files and not one
 * ---------------------------------------------------------------------------
 * It was one, and it was fine until two people were writing in it at once. Two
 * sessions adding a screen each is two sets of hands appending to the same
 * three hundred lines, and the merge is not the problem - the *reading* is: a
 * file that grows a section per feature stops having a shape you can hold in
 * your head, and nobody deletes from it because nobody is sure what is still
 * used.
 *
 * One subject per file, named after the thing rather than after the layer, and
 * this barrel so that every consumer still writes `from '@kxb/api'` and never
 * has to know which file a shape lives in. Adding a subject means adding a file
 * and one line here, which is a change two people can make at the same time.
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

export * from './contract/common'
export * from './contract/errors'

/**
 * The one document a server serves to nobody in particular: what it is, and
 * which auth server stands behind it. Read before anything is signed in, which
 * is how an app that shipped in March can be pointed at a service that did not
 * exist then.
 */
export * from './contract/service'

export * from './contract/me'
export * from './contract/account'
export * from './contract/looks'
export * from './contract/bucks'
export * from './contract/moderation'
export * from './contract/invitations'

export * from './contract/spaces'
export * from './contract/members'
export * from './contract/rooms'
export * from './contract/chat'
export * from './contract/worlds'
export * from './contract/homestead'
export * from './contract/things'
export * from './contract/browse'
export * from './contract/arcade'

export * from './contract/tasks'
export * from './contract/pages'
export * from './contract/board'
export * from './contract/bodies'
export * from './contract/palette'
export * from './contract/goals'
export * from './contract/standings'
export * from './contract/studio'
export * from './contract/scene-making'
export * from './contract/playback'
export * from './contract/actions'
export * from './contract/web-studio'
export * from './contract/join'
export * from './contract/battles'
export * from './contract/grounds'
export * from './contract/visitors'
export * from './contract/xps'
