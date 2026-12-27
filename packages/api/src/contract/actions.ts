/**
 * What a body in a scene can be told to do - the studio's verbs, described.
 *
 * ---------------------------------------------------------------------------
 * Why the phone is sent a description rather than the types
 * ---------------------------------------------------------------------------
 * An actor in a shot holds an ordered list of actions - move, turn, jump, kick,
 * hit, shake, dance, pose, talk, emote - defined in `src/domain/studio/action.ts`
 * with their payloads, their default lengths and the ranges the parser clamps
 * to. A phone that hard-coded that list would be a phone that never offers the
 * verb the studio learns next month, and that still offers the one it drops.
 *
 * So the server describes each verb: what it is called, whether its length is
 * the author's, the fields an inspector should draw and their ranges, and a
 * fresh action to start from. The phone draws a form from that, writes plain
 * values into the action object, and hands the shot back - where `parseShot`
 * has the last word on every number, as it does for the web.
 */

/** One thing an inspector draws for an action. `key` is the action's field. */
export type ActionField =
  | {
      type: 'number'
      key: string
      label: string
      min: number
      max: number
      /** How far a comfortable thumb-drag moves it, per pixel. */
      step: number
      unit?: string
    }
  /** An `x` and a `z` together - where to walk to. Drawn as a pad. */
  | { type: 'place'; label: string; min: number; max: number }
  | { type: 'text'; key: string; label: string; maxLength: number }
  | {
      type: 'toggle'
      key: string
      label: string
      /**
       * When the verb owns its length, the two lengths it takes - a double
       * jump hangs longer than a single, and that is the game's number.
       */
      lengths?: { off: number; on: number }
    }
  /** An index into the shared emote sheet (`EMOTE_SHEET`). */
  | { type: 'emote'; key: string; label: string }

export interface ActionKindView {
  kind: string
  label: string
  /** Whether the author sets the length, or the verb owns it. */
  resizable: boolean
  /** A sentence to show under the form, or null. */
  hint: string | null
  fields: ActionField[]
  /**
   * A new action of this kind at the start of the scene, as the web makes one.
   * Set `t`, and for `move` and `turn` the actor's own place and facing, and it
   * is ready to add.
   */
  template: Record<string, unknown> & { kind: string; t: number; duration: number }
}

export interface StudioActionsResponse {
  kinds: ActionKindView[]
  /** The longest any action, or any scene, may run, in seconds. */
  maxDuration: number
}
