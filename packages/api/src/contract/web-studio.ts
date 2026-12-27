import { z } from 'zod'

/**
 * The web studio, opened inside the app.
 *
 * ---------------------------------------------------------------------------
 * Why the phone shows the web's studio rather than its own
 * ---------------------------------------------------------------------------
 * The studio is a large editor - timeline, camera keys, light rigs, puppet
 * takes, poses - and the web's version of it already has a phone-width layout.
 * Rebuilding it natively means every feature twice and the phone always behind;
 * showing the real one in a WebView means the phone has whatever the studio has
 * the day it ships. The native screens are kept, shelved, in the app.
 *
 * ---------------------------------------------------------------------------
 * How a bearer token becomes a page that is signed in
 * ---------------------------------------------------------------------------
 * The app signs in with a bearer token; the web reads cookies. The WebView
 * loads a small page on the service's own address whose script POSTs to
 * `webStudioPath(slug)` with the token in the `Authorization` header - never in
 * the address, which is a token in a log, and never in a form body, which any
 * other site could post. (A WebView's own first request cannot carry headers
 * on Android, which is why it is a script and not the request itself.) Asked
 * with `Accept: application/json`, the answer is `WebStudioResponse`.
 *
 * The server checks the token exactly as every other route does, then opens a
 * *new* web session for the same person, sets its cookies on the answer, and
 * says where in the studio to go.
 *
 * A new session rather than the app's own, because sharing a refresh token
 * between two clients is how both get signed out: each refresh rotates it, the
 * other then presents a spent one, and the auth server treats a spent refresh
 * token as a stolen one.
 *
 * Only ever a page in this space, chosen by the server from `page` and the ids
 * beside it - the request names no address, so it cannot be turned into a
 * redirect to anywhere else.
 *
 * ---------------------------------------------------------------------------
 * Levels, the same way
 * ---------------------------------------------------------------------------
 * An XP is the web's runtime - physics, rules, scripts - and the app has none.
 * `match`, `room` and `play` open the pages that play one - a match fought in a
 * level, a room that is one, a level on your own - so nobody leaves the app to play and a new
 * level needs no new app.
 */
export const webStudioSchema = z.object({
  /**
   * Which page of the space to open: the studio (the default, so an app that
   * never sends this still gets what it asked for), the battle lobby, the café -
   * the restaurant you serve in, which is a WebGL scene the phone has no
   * native version of, and whose web page already has the thumbstick rig - one
   * match (`battleId`), one room (`room`), or one level played alone (`level`).
   * And the Thingiverse, the workbench where things, clips and sets are made:
   * offered only where `SpaceDetail.thingiversePage` says so.
   *
   * The studio opens without the XP editors, which want a keyboard and a wide
   * screen, and with a door to the space's Pages, where productions are written.
   */
  page: z.enum(['studio', 'battle', 'cafe', 'thingiverse', 'match', 'room', 'play']).optional(),
  /** For `match`: which one. */
  battleId: z.string().uuid().optional(),
  /** For `room`: the room's `slug`, as the rooms list gives it. */
  room: z.string().min(1).max(120).optional(),
  /** For `play`: the level, as `ArcadeLevel.ref`. */
  level: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).max(64).optional(),
  /**
   * For the battle lobby: the mode the summon wizard starts on - the app opens
   * on football. The web's own mode ids; anything else is refused here.
   */
  mode: z.enum(['ffa', 'team', 'one_vs_all', 'football', 'race']).optional(),
  /** Open this scene in the video editor; absent opens the studio's front page. */
  scene: z.string().uuid().optional(),
})

export type WebStudioRequest = z.infer<typeof webStudioSchema>

/** Where to go next, relative to the service's address. Cookies are already set. */
export interface WebStudioResponse {
  next: string
}

/** Where the WebView POSTs, relative to the API base (`/api/m/v1`). */
export function webStudioPath(slug: string): string {
  return `/spaces/${encodeURIComponent(slug)}/studio/web`
}

/**
 * Messages the web studio sends to the app when it runs inside one, for a file
 * it would otherwise download: the file in base64 pieces, then `kept`.
 *
 * Pieces because a video is megabytes, and one message that size is the kind a
 * WebView bridge chokes on. Each piece is a multiple of four characters so it
 * decodes on its own.
 */
export type StudioAppMessage =
  | { kind: 'studio-piece'; id: string; index: number; data: string }
  | { kind: 'studio-kept'; id: string; pieces: number; name: string; mime: string }
  /**
   * Text to hand on - a link, or a transcript the browser would download. The
   * app opens the phone's share sheet with it, which also has Copy: a WebView's
   * own clipboard can refuse without a word, and a text file has nowhere to go.
   */
  | { kind: 'studio-share'; text: string; name?: string }
