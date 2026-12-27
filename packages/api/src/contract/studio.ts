import { z } from 'zod'

/**
 * The studio, as far as a phone can honestly carry it - what this space has
 * made, one scene read as a script, and the renders it is waiting on.
 *
 * A `ShotSpec` is tens of kilobytes of camera keys, light rigs and material
 * overrides - a document built for a Chromium worker to render, not for a
 * phone to hold in memory or draw. So a listing is names and counts, the same
 * split `src/domain/scenes/queries.ts` makes for the web's own gallery: enough
 * to fill a grid and let somebody pick one. And one scene, opened, travels as
 * its *facts and its script* - runtime, cast, dimensions, and every line
 * anybody says, in order - because those are the two things a phone can
 * genuinely render: a summary card, and a table of who says what and when.
 * The shot itself stays server-side and gets rendered there too.
 */

export interface StudioSceneSummary {
  id: string
  name: string
  blurb: string | null
  /** Runtime, in seconds. */
  seconds: number
  castSize: number
  visibility: 'private' | 'public'
  /** 'platform' scenes are kxb's own; 'space' scenes were made here. */
  origin: 'platform' | 'space'
  createdAt: string
  updatedAt: string
}

export interface StudioScenesResponse {
  scenes: StudioSceneSummary[]
}

/** One spoken line, for reading a scene as a script. */
export interface SceneLine {
  /** Seconds into the scene. */
  at: number
  /** Who says it - the actor's name as the document names them. */
  speaker: string
  text: string
}

export interface StudioSceneView extends StudioSceneSummary {
  width: number
  height: number
  fps: number
  /** The actors, by name, in document order. */
  cast: string[]
  /** Everything said, in the order it is said. */
  lines: SceneLine[]
}

export interface StudioSceneResponse {
  scene: StudioSceneView
}

/** The four states, in the only order they occur. */
export type RenderState = 'pending' | 'running' | 'done' | 'failed'

export interface RenderView {
  id: string
  status: RenderState
  /** Terminal - this row will not move again on its own. */
  settled: boolean
  attempts: number
  width: number
  height: number
  /** The scene it was cut from, when it was cut from one. */
  sceneId: string | null
  /** Why it failed, when it did. Written for a person. */
  error: string | null
  /**
   * The finished picture. A public, unsigned storage URL that never expires -
   * cache it as hard as you like. Null until the job is done.
   */
  url: string | null
  createdAt: string
  finishedAt: string | null
}

export interface RendersResponse {
  renders: RenderView[]
}

export interface RenderResponse {
  render: RenderView
}

/**
 * A phone asking to render a scene it already sees in the studio.
 *
 * Only a scene id, never a document: the document is already a row, and a
 * client that posted its own copy could post a different one and have it
 * recorded against that scene's id - the same reason `requestSceneRender` in
 * `src/domain/renders/actions.ts` never takes a document either. Width and
 * height fall back to the shot's own on the server, which is what a phone
 * with no opinion about pixels wants.
 */
export const newSceneRenderSchema = z.object({
  sceneId: z.string().uuid(),
  /** Seconds into the scene to photograph. Clamped to the scene's own length. */
  at: z.number().min(0).optional(),
  width: z.number().int().min(16).max(2048).optional(),
  height: z.number().int().min(16).max(2048).optional(),
})

export type NewSceneRender = z.infer<typeof newSceneRenderSchema>

/**
 * One scene as a document, for a client that means to *edit* it.
 *
 * ---------------------------------------------------------------------------
 * Why this exists beside `StudioSceneResponse`
 * ---------------------------------------------------------------------------
 * The response above is deliberately the reader's view - facts and a script -
 * and it stays that way, because a list screen that pulled tens of kilobytes
 * per row to print a name would be paying a renderer's price for a card. This
 * is the other question, asked once, by somebody who has opened one scene and
 * intends to move a peep in it. Two shapes rather than one fat one, so the
 * cheap read stays cheap.
 *
 * ---------------------------------------------------------------------------
 * Why the document is `unknown`
 * ---------------------------------------------------------------------------
 * Because this package may not import the model. `ShotSpec` lives in
 * `src/domain/studio/shot.ts` and drags the avatar, block and pose catalogues
 * in behind it - and the rule this whole package is built on is that nothing
 * in here imports from `src/`. Restating a nine-hundred-line document format
 * as a wire type would be worse than either: two definitions of one shape,
 * drifting, with the compiler unable to tell you which is right.
 *
 * So the document travels opaque, exactly as a page's editor tree does in
 * `./pages.ts` - and for the same reason spelled out there. The server is the
 * only thing that parses it: `parseShot` on the way out (so a document that
 * outlived a pack removal is repaired before it travels) and again on the way
 * in (so a phone's edit is checked by the same parser the web's is). A client
 * that guesses at the shape is guessing at *its* copy of the rules, which is
 * the one thing an installed app must never hold.
 */
export interface SceneDocumentResponse {
  scene: StudioSceneSummary
  /** A `ShotSpec`. Opaque here; parsed on both ends of the wire by the server. */
  document: unknown
  /**
   * Every block model this scene names, and where its file is.
   *
   * Resolved by the server rather than composed on the phone, which is the same
   * rule `WorldView.models` follows and for the same reason: the path shape is
   * the web app's business, and a native build that had learned to spell
   * `/xo/blocks/<id>.gltf` would keep spelling it after the day that changed.
   * Only what this scene actually references - a floor of one model does not
   * make the phone stock a palette.
   */
  models: Record<string, string>
  /** Every avatar in the cast, and the file it is drawn from. */
  bodies: Record<string, string>
  /**
   * The clip files every body borrows, if any.
   *
   * A peep carries its own animations, so this is usually empty - it is here
   * because the day a scene stands a dressed XP body on the stage, that body
   * has no clips of its own and the rig's are the ones that make it breathe.
   * An empty array is the honest answer, never an absent field: a client that
   * learned "this is always empty" is a client that breaks on the first scene
   * where it is not.
   */
  clipFiles: string[]
  /**
   * Props that are not palette blocks - the thingiverse and XP catalogues the
   * studio's prop picker reaches - and how to stand each one up.
   *
   * A palette block is drawn at half size with its centre half a cell under
   * its top face. A catalogue model is not: it has its own scale, and a `lift`
   * from its floor, both from `drawingOf` in `src/domain/thingiverse/models.ts`.
   * Drawn the palette's way it is the wrong size in the wrong place - or, with
   * the palette's path, not drawn at all. Keyed by model id; its file is in
   * `models` like any other. Absent from an older server, which is the same as
   * a scene with no such props.
   */
  drawings?: Record<string, { scale: number; lift: number }>
  /**
   * Bodies that are skins (`pack/Name`) rather than animals, and what they
   * need: a size that puts them on a peep's grid, and the names of the four
   * studio clips (idle, walk, run, dance) inside `clipFiles`, which a skin
   * borrows because it carries no clips of its own.
   */
  rigs?: Record<string, { scale: number; clips: Record<string, string> }>
  /**
   * The built world the scene stands in, as blocks, or null.
   *
   * A scene can name a published world as its backdrop instead of copying it
   * in. The web fetches that world and draws it as palette blocks, capped and
   * centred the way `blocksFromWorld` caps them; this is the same list, done
   * on the server so the phone does not have to know what a world is. Their
   * files are in `models`. Never picked or moved - the set is scenery.
   */
  set?: { name: string; blocks: { model: string; x: number; top: number; z: number; rotation: number }[] } | null
}

/**
 * Saving an edited scene back.
 *
 * `baseVersion` is the `updatedAt` the client opened - a stamp rather than a
 * counter, because that is what `published_scenes` already keeps and inventing
 * a version column for one caller would be a migration in service of a phone.
 * A newer stamp on the server refuses the save rather than overwriting work
 * somebody did in a browser while the phone had the scene open.
 *
 * The document is `unknown` for the reason above, and is *not* trusted: the
 * route parses it, and what is stored is what the parser returned, never the
 * bytes that arrived.
 */
export const saveSceneSchema = z.object({
  baseVersion: z.string().min(1),
  document: z.unknown(),
  name: z.string().trim().min(1).max(80).optional(),
})

export type SaveScene = z.infer<typeof saveSceneSchema>

export interface SaveSceneResponse {
  /** The new `updatedAt`, to carry into the next save. */
  version: string
}
