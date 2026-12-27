/** A world, walkable: its blocks, its door, and the body to stand in it. */

import { z } from 'zod'
import type { WorldGoal } from './goals'

/**
 * One cell of a world. The same flat shape `listLoungeBlocks` hands the web's
 * renderer, and deliberately no more: no meshing, no grouping, no geometry.
 * The reader builds whatever it needs, which is what lets two renderers - a
 * React Three Fiber scene and a WebView with plain three.js in it - read the
 * same world without the server knowing either of them exists.
 */
export interface WorldBlock {
  x: number
  y: number
  z: number
  /** Palette id, e.g. `dirt_with_grass`. A key into `WorldView.models`. */
  model: string
}

/**
 * The body the phone walks this world in, resolved on the server.
 *
 * `kind` is the fork every renderer of these packs has to take, and it is
 * answered here because answering it on a phone means teaching the phone
 * `isSkinLook` - the slash-means-skin rule - which is exactly the kind of
 * belief an installed build holds forever after it stops being true:
 *
 *   - a `peep` carries its own clips (`idle`, `walk`, `run`, `dance`) inside
 *     the file and stands on y=0 at authored size;
 *   - a `skin` is a skinned mesh with **no clips of its own** - they live in
 *     the shared rig files listed in `clipFiles` - and is authored a head
 *     taller than the animals, so the renderer shrinks it to stand among them.
 *
 * The player's own body is a `peep` today, always: this app's world player is
 * the xo lounge, the peep is the lounge's own body, and the XP body belongs to
 * the levels this app says plainly it cannot run. The fork stays on the wire
 * anyway, because the sparring dummy below *is* a skin - a client that had
 * learned "kind is always peep" would stop drawing the yard the day it met one.
 *
 * `clipFiles` is empty for a peep. Paths, like every file in this contract:
 * absolute from the app's origin, never full URLs.
 */
export interface WorldBodyView {
  /** The catalogue id: `fox`, or `dummy/Dummy` for a guest. */
  look: string
  /** The `.glb`. Only ever an argument to a renderer. */
  file: string
  kind: 'peep' | 'skin'
  clipFiles: string[]
}

/**
 * Where people come in, or null for the middle - which is what every world
 * did before doors existed and what most of them go on doing. `y` is the
 * *cell height the door was set at*, a preference and never a rule: the
 * renderer still lands the body on a real surface in that column, so a door
 * whose block has since been dug out does not leave anybody floating where
 * it was.
 */
export interface WorldSpawnPoint {
  x: number
  z: number
  y: number | null
}

export interface WorldView {
  /** The world id: the tenant's own id for the lounge, the room's id for a room. */
  id: string
  /** Every block, flat. Order carries no meaning. */
  blocks: WorldBlock[]
  /**
   * Model id → file path, for exactly the models `blocks` uses - plus `hold`,
   * which may not be among them yet and has to be drawable the moment it is
   * placed.
   *
   * Resolved on the server so a phone never learns where the palette lives -
   * the same reason `LookOption` sends both of a body's URLs. A model missing
   * from this map (a palette id retired after the block was placed) is the
   * renderer's to degrade gracefully, exactly as the web does.
   */
  models: Record<string, string>
  spawn: WorldSpawnPoint | null
  /**
   * The marks a game is played around - goals, a start and a finish - so the
   * phone can draw them and its picker can list them. Optional on the wire:
   * a server older than the phone's goal tools sends none.
   */
  goals?: WorldGoal[]
  body: WorldBodyView
  /**
   * Building or sparring, resolved for *this* world: the tenant's column for
   * the lounge, the room's own for a room. The mode picks which controls a
   * phone draws - break and place in creative, the dash in battle - exactly
   * the two gates the web's touch layer keeps.
   */
  mode: 'creative' | 'battle'
  /**
   * May this caller lay and break blocks here right now?
   *
   * The server's answer, never re-derived: it folds together the mode above,
   * the space's write gates (archived, billing) and who is asking (a guest
   * reads, a guest does not build). The endpoint checks all of it again on
   * every edit - this flag only decides whether the buttons exist.
   */
  canBuild: boolean
  /** What this player starts holding: the palette id a press of *place* lays. */
  hold: string
  /**
   * The sparring dummy, in battle mode: the body the yard stands up for you to
   * hit. Null in creative mode and everywhere else - a dummy in a building
   * room would be furniture that bleeds. Resolved server-side like every other
   * file in this contract: the phone never learns where the packs live.
   */
  sparring: { file: string; clipFiles: string[] } | null
  /**
   * Which model ids burn, from the palette's own `isBurning`. Sent always, not
   * only in battle: it is a fact about the palette, not about this room, and a
   * dummy shoved into lava needs it exactly where a walking player already
   * gets its damage from the same set.
   */
  burning: string[]
  /**
   * Which model ids can be sat on - the couch blocks (`seat-blocks.ts` on the
   * web). Each one standing in this world is also in `things`, with its `use`
   * resolved and no pieces, since the block is already drawn; so this list is
   * only for noticing that an edit made or broke one, and asking again.
   * Optional: a server older than couch blocks sends none.
   */
  seats?: string[]
  /**
   * May this caller flip the mode of this world?
   *
   * Owners and admins, with the space's write gates already asked - the same
   * pair every switch on the tenant stream answers to. Resolved here so the
   * control is a fact rather than a guess a phone makes from a role it half
   * understands; the endpoint asks the decider again on every flip, which is
   * the check that counts. False on a battlefield, which has no mode to flip:
   * it is a place fights happen, and its builder lives elsewhere.
   */
  canSwitchMode: boolean
  /**
   * May this person wipe the world and lay a ground from `grounds` in it - the
   * web builder's "Start a world". Owner or admin, and not while the world is
   * in battle mode. Optional, with `grounds`, so an app reads an older
   * server's world unchanged.
   */
  canLay?: boolean
  /**
   * The catalogue to lay from: the grass flats, the club, the pitch and the
   * rest. Sent to whoever runs the space even when `canLay` is false (battle
   * mode), so the app can say why it cannot lay instead of hiding the list.
   */
  grounds?: { id: string; name: string; blurb: string }[]
  /**
   * This space's own saved worlds, to load in place of this one - the web
   * builder's "load a world". Sent with `grounds`; empty for a space without
   * battles.
   */
  arenas?: { worldId: string; name: string }[]
  /** Whether the community's worlds can be searched and loaded here (`GET .../grounds?q=`). */
  community?: boolean
  /**
   * The conversation this world opens onto, or null when there is none to
   * open - chat off for the whole space, or a battlefield, which has no
   * conversation of its own.
   *
   * `roomId` says which one: null for the lounge (every message there already
   * carries a null `roomId` on the wire, the same convention `api.chat` and
   * `api.say` use), the room's own id otherwise. Carried as an object rather
   * than a bare boolean so the rail's Chat tab never has to re-derive which
   * conversation a world's own id opens - it is handed the answer.
   */
  chat: { roomId: string | null } | null
  /**
   * What is standing in this world, read-only - the rail's Things strip.
   *
   * Null when the feature is off or this space's tier does not include it,
   * exactly as `things: null` on the phone's other endpoints means. A list
   * that happens to be empty is a fact about the world; null is a fact about
   * whether the question may be asked at all.
   */
  things: WorldThing[] | null
  /**
   * May this person summon off the shelf in here (`summonThing`): the feature
   * is on, they may write, and the world is in creative mode. Optional: a
   * server that cannot summon for a phone sends nothing, and the app then
   * offers no shelf rather than one whose every button fails.
   */
  canSummon?: boolean
  /**
   * The page kit: the web's own pen, spells and thing machines as one script a
   * phone's world page can load (unkown.t `src/app/world/_phone`), as a path on
   * this service. The same code rather than a second copy of it. Optional: an
   * older server has none, and the page then draws no pen and no working things.
   */
  kit?: string
  /**
   * May this person's written words reach the room (`mayCast`). When they may
   * not, the pen still works and everything it throws stays on their screen.
   */
  canCast?: boolean
}

/**
 * One thing standing in a world: its name and who put it there (the rail's
 * strip), and - from a server new enough to say - where it stands and what to
 * draw, so the phone can show it rather than only list it.
 *
 * `pieces` are already resolved: each one's model file, its offset inside the
 * thing, its quarter turns and its final scale, with every pack correction
 * (lift, drawn scale) applied on the server - the phone draws them as given,
 * inside a group at the cell's centre turned `facing` quarters and scaled
 * `scale`. The web's `thingTransform` and `pieceTransform`, done once.
 */
export interface WorldThing {
  name: string
  by: string | null
  id?: string
  x?: number
  y?: number
  z?: number
  facing?: number
  scale?: number
  pieces?: WorldPiece[]
  /**
   * What makes it *do* something - its actions, timeline, motion and machine,
   * as the web's blueprint spells them. Opaque here on purpose: the kit
   * (`WorldView.kit`) is the one reader, and it is the web's own code. Absent
   * for plain furniture.
   */
  live?: unknown
  /** The first of `pieces`, per machine state that wears another model. */
  looks?: Record<string, WorldPiece>
  /**
   * How to sit on it, when it is a thing you can be *in* - a couch, a bench, a
   * chair. Absent for everything else, including anything that drives: a kart
   * needs the live machinery a phone does not run.
   *
   * The seats are already in the world's frame (the web's `seatOf`: turned,
   * scaled, at the cell's centre), and each `y` is where the *feet* go - the
   * phone pins the body there and draws nothing it has to work out. `clip` is
   * what that seat plays while sat in (`seatClip`, the seat's own or the
   * thing's); `enter` and `leave` play once on the way in and out. Names, not
   * files: `sit`, `chair` and their `-down`/`-up` are the rig's built-in
   * seats, and anything else is a clip a space animated, which a phone body
   * cannot play and stands idle through.
   *
   * `facing` is which way somebody in that seat faces, as a unit heading
   * across the floor (`x` = sin, `z` = cos of the yaw, front along +z) - the
   * web's `seatHeading`, so a couch sits you facing out of it rather than into
   * the backrest you walked up to. Optional: a server older than it sends
   * none, and the phone then keeps the heading the body sat down with.
   */
  use?: {
    enter: string | null
    leave: string | null
    seats: {
      x: number
      y: number
      z: number
      clip: string | null
      facing?: { x: number; z: number }
    }[]
    /** Extra animations while sitting in it, each a button. See the web's `UseInput`. */
    inputs?: { label: string; clip: string }[]
  }
}

/** One model of a thing, resolved for drawing. */
export interface WorldPiece {
  file: string
  at: [number, number, number]
  turn: number
  scale: number
}

/**
 * Replace this world - `POST` on the world itself. Everything that was built
 * there goes. One of: a catalogue ground (`WorldView.grounds`), one of this
 * space's saved worlds (`WorldView.arenas`), or a world from the community
 * (by its catalogue id, from `GET .../grounds?q=`).
 */
export const layWorldSchema = z.union([
  z.object({ ground: z.string().trim().min(1).max(40) }),
  z.object({ arena: z.string().uuid() }),
  z.object({ community: z.string().uuid() }),
])
export type LayWorld = z.infer<typeof layWorldSchema>

export interface WorldResponse {
  world: WorldView
}

/**
 * Laying and breaking, batched.
 *
 * The same two arrays the web's flush sends, under the same cap (256 - one
 * chunk's worth, `MAX_BLOCKS_PER_EDIT`). Lenient on purpose, like every wire
 * schema here: this stops a megabyte of string leaving the handset, and the
 * command schema on the server is what actually decides - coordinates out of
 * the world's bounds and models off the palette are its refusals to make.
 */
export const worldEditSchema = z.object({
  place: z
    .array(
      z.object({
        x: z.number().int(),
        y: z.number().int(),
        z: z.number().int(),
        model: z.string().min(1).max(64),
      }),
    )
    .max(256)
    .default([]),
  remove: z
    .array(z.object({ x: z.number().int(), y: z.number().int(), z: z.number().int() }))
    .max(256)
    .default([]),
})

export type WorldEdit = z.infer<typeof worldEditSchema>

export interface WorldEditResponse {
  /** How many events the edit produced. Zero is a no-op, not a failure. */
  applied: number
}

/**
 * Flipping a world between building and sparring.
 *
 * Two words and no world id in the body - the world is in the path, the way
 * it is for the blocks endpoint beside it. Which stream the flip lands on is
 * the server's business and deliberately not the phone's: the lounge's mode
 * is a column on the tenant and a room's is its own, and a client that knew
 * that would be a client holding a belief about our tables.
 */
export const worldModeSchema = z.object({
  mode: z.enum(['creative', 'battle']),
})

export type WorldMode = z.infer<typeof worldModeSchema>['mode']
