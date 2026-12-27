import type { StandKind, Vec } from '../world'
import type { WeaponKind } from './weapons'

/**
 * Everything that happens, as something to be told about.
 *
 * The match pushes these and never looks at them again. The scene turns them
 * into light, the sound into noise, the HUD into words - and the wire sends
 * the ones that `here` is true for, meaning they were decided on this client
 * and nobody else knows yet. A cue that came *off* the wire has it false, and
 * that one bit is what stops two clients telling each other the same news
 * forever.
 */

export type Impact = Vec & { on: 'land' | 'body' | 'sky' }

export type Cue = { here: boolean } & (
  | { type: 'shot'; by: string; weapon: WeaponKind; from: Vec; ends: Impact[]; strong: boolean }
  | { type: 'lob'; by: string; from: Vec; speed: Vec; strong: boolean }
  | { type: 'blast'; by: string; at: Vec; strong: boolean }
  /** Somebody this client does not own was hit by somebody it does. Theirs to apply. */
  | { type: 'claim'; to: string; by: string; amount: number; head: boolean; weapon: WeaponKind }
  | { type: 'hurt'; to: string; by: string; amount: number; head: boolean; shielded: boolean }
  | { type: 'died'; who: string; by: string; weapon: WeaponKind; head: boolean; nth: number }
  | { type: 'arrived'; who: string; gift: string | null; pity: number }
  | { type: 'took'; who: string; stand: number; kind: StandKind }
  | { type: 'returned'; stand: number }
  | { type: 'step'; who: string; what: 'jump' | 'land' | 'pad' }
  | { type: 'empty'; who: string }
  | { type: 'started' }
  | { type: 'over'; winner: string | null }
)
