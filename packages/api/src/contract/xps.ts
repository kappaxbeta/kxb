import { z } from 'zod'

/**
 * The levels a space can play, as far as a phone can carry them.
 *
 * An XP is two different promises depending on its engine. A *sketch* is a p5
 * project: a handful of JavaScript files and an entry point, meant to run
 * inside a canvas a WebView already knows how to host - the whole project
 * travels over the wire and there is nothing else to fetch, the same way
 * the phone app vendors three.js and p5 under `public/xp/vendor` rather
 * than reaching for a CDN. A *world* level is the opposite: it leans on the
 * XP runtime, the lounge's physics, and a full browser, none of which exist
 * on a phone. So the wire says which kind a level is, and only ever hands
 * over documents for the kind this app can honour - a `sketch: false` row is
 * a level the phone can list and point at, never one it can open.
 */

export interface XpSummary {
  /** The reference a room pins and a player opens - 'sidestep', or 'p-<uuid>-v3'. */
  ref: string
  name: string
  blurb: string | null
  /** A p5 sketch - the one kind this phone can run. */
  sketch: boolean
  draft: boolean
  source: 'builtin' | 'space' | 'store'
}

export interface XpsResponse {
  xps: XpSummary[]
}

/** One named button a sketch asks a touch host to draw. */
export interface SketchKey {
  key: string
  does: string
}

/**
 * A sketch, opened to run - the document a WebView can actually execute.
 *
 * `entry` is evaluated last, after every file in `files`, so a sketch can
 * split helpers across files the way `xp-sketch-cartridge` describes and
 * still rely on them existing by the time its own top level runs. `needs` and
 * `capabilities` are the same vocabulary the XP runtime uses elsewhere - what
 * the cartridge asks a host for, and what it declares it can do - carried
 * over unchanged so a host that already understands one understands both;
 * the phone runs the sketch only when it can honour every entry in `needs`.
 */
export interface SketchXpView {
  ref: string
  name: string
  engine: 'p5'
  /** Evaluated last, after every other file, so helpers exist by then. */
  entry: string
  /** Path -> source. The whole project; there is nothing else to fetch. */
  files: Record<string, string>
  /** Does the document ask a touch host for a thumbstick. */
  stick: boolean
  timelineSeconds: number | null
  /** Named buttons the host must draw. */
  keys: SketchKey[]
  /** What the cartridge asks of a host. The phone runs it only when it can honour every one. */
  needs: string[]
  capabilities: string[]
}

export interface SketchXpResponse {
  xp: SketchXpView
}

/**
 * A space project's sketch half, opened for editing at a version.
 *
 * Distinct from `SketchXpView`: that shape is a *player's* view of a level
 * that might be built-in, a space's own, or bought from the store, while this
 * one is an *author's* view of a project this space owns and can save back to
 * - hence a `version` to argue over and no `ref`, `keys` or `needs`, which are
 * facts about a published level rather than about a document being edited.
 */
export interface SketchProject {
  xpId: string
  name: string
  version: number
  entry: string
  files: Record<string, string>
  stick: boolean
}

export interface SketchProjectResponse {
  project: SketchProject
}

/**
 * Saving a sketch project.
 *
 * Lenient the way `newSpaceSchema` in `contract/spaces.ts` is lenient: this
 * exists so a phone can refuse an empty entry or a missing file map before it
 * spends a round trip, not to police how large a sketch may get. Sizes and
 * file-name shapes are the server parser's decision, made against a document
 * it can see whole - a phone re-deriving those limits is how a client comes
 * to believe a save will succeed that the server was always going to refuse.
 *
 * `baseVersion` is the version this edit started from; a save against a
 * `version` newer than that on the server is refused rather than silently
 * overwriting somebody else's edit, the same optimistic-concurrency shape a
 * `roundStartedAt` comparison elsewhere in this package relies on.
 */
export const saveSketchSchema = z.object({
  /** The version this edit was made on top of. A newer one on the server refuses the save. */
  baseVersion: z.number().int().min(1),
  entry: z.string().min(1),
  files: z.record(z.string(), z.string()),
  stick: z.boolean().optional(),
})

export type SaveSketch = z.infer<typeof saveSketchSchema>

export interface SaveSketchResponse {
  version: number
}
