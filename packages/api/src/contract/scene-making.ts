import { z } from 'zod'
import type { StudioSceneSummary } from './studio'

/**
 * Making, naming and throwing away a scene - the studio's catalogue verbs, as
 * the web's own studio has them.
 *
 * ---------------------------------------------------------------------------
 * Why this is not in `./studio.ts`
 * ---------------------------------------------------------------------------
 * That file is about one scene's *contents*: the reader's facts and script, the
 * document an editor holds, and the renders cut from it. This one is about the
 * row around a document - which scenes exist, what they are called, who can
 * see them - and it changes when the web's chooser does, not when the shot
 * format does.
 *
 * ---------------------------------------------------------------------------
 * A new scene is never a document from the phone
 * ---------------------------------------------------------------------------
 * The web starts a scene three ways: empty, from one of the worked examples in
 * `src/domain/studio/templates.ts`, or as a copy of a saved one. All three are
 * a *source* the server already holds, so that is all a phone names - a
 * template id, or a scene id. The server builds the document, runs it through
 * `parseShot` like every other write, and hands back the new row's id; the
 * phone then opens it exactly as it opens any scene. A client that posted a
 * document here would be a second way to write a shot, and the one place in
 * the studio where the parser's word was not final.
 */

/**
 * One worked example, as a card.
 *
 * Names and counts only - the shot stays on the server until somebody starts
 * from it, the same split the scene list keeps.
 */
export interface StudioTemplate {
  id: string
  name: string
  /** The one thing it is for, in a sentence. */
  teaches: string
  seconds: number
  castSize: number
}

export interface StudioTemplatesResponse {
  templates: StudioTemplate[]
}

/** The two knobs a scene's row has, beside its name. */
export const sceneVisibilitySchema = z.enum(['private', 'public'])
export type SceneVisibility = z.infer<typeof sceneVisibilitySchema>

/**
 * The web's limits, restated rather than imported - this package may not
 * reach into `src/`. `detailsSchema` in `src/domain/scenes/actions.ts` is the
 * other copy, and the two say the same numbers in the same order.
 */
const sceneName = z
  .string()
  .trim()
  .min(1, 'Give the scene a name')
  .max(60, 'Keep the name under 60 characters')
const sceneBlurb = z.string().trim().max(280, 'Keep the description under 280 characters')

/**
 * Starting a scene.
 *
 * `from` is one of three sources and never more than one - a union rather than
 * three optional fields, so "a template *and* a copy" is not a request anybody
 * can make. A copy of a platform scene is allowed, and is how a space learns
 * from kxb's own: it becomes this space's row, with `forkedFrom` pointing back.
 */
export const newSceneSchema = z.object({
  name: sceneName,
  blurb: sceneBlurb.optional(),
  visibility: sceneVisibilitySchema.optional(),
  from: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('blank') }),
    z.object({ kind: z.literal('template'), id: z.string().min(1).max(60) }),
    z.object({ kind: z.literal('copy'), sceneId: z.string().uuid() }),
  ]),
})

export type NewScene = z.infer<typeof newSceneSchema>

export interface NewSceneResponse {
  scene: StudioSceneSummary
}

/**
 * Renaming, describing, sharing.
 *
 * Every field optional, so a phone that only flipped visibility sends only
 * that. `baseVersion` is the same stamp the document save carries, for the
 * same reason - a rename from a phone must not undo a rename made in a browser
 * a minute earlier - and the answer is the new stamp, which the document save
 * needs next.
 */
export const sceneDetailsSchema = z.object({
  baseVersion: z.string().min(1),
  name: sceneName.optional(),
  /** An empty string clears it. */
  blurb: sceneBlurb.optional(),
  visibility: sceneVisibilitySchema.optional(),
})

export type SceneDetailsEdit = z.infer<typeof sceneDetailsSchema>

export interface SceneDetailsResponse {
  scene: StudioSceneSummary
}
