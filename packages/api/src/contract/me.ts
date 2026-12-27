/** Who the phone is signed in as, and changing your own handle and password. */

import { z } from 'zod'

export interface MeView {
  id: string
  /** Null for a guest session, which has no address and never gets one. */
  email: string | null
  /**
   * The handle, which is almost never null.
   *
   * The signup trigger derives one from the address, so an account has a name
   * from its first millisecond - which is why `chosenName` below is a separate
   * field rather than something a client could infer from this being empty.
   * Null only for an account whose profile row has not been written yet.
   */
  username: string | null
  /**
   * Has this person ever said "yes, call me that"?
   *
   * The `chosen_at` stamp, resolved on the server. A derived handle and a
   * chosen one are indistinguishable by looking at them - that was the whole
   * point of the stamp - so a phone that tried to guess would nag somebody
   * about a name they had picked a year ago.
   */
  chosenName: boolean
  /** What to draw them as: `username`, or the app's own fallback. Never null. */
  displayName: string
  /** A guest on a link. They may read; they may not write. */
  isAnonymous: boolean
  /** Which language their app should open in, when they have said. */
  locale: string | null
  /**
   * Has this address been proven - a link we mailed it came back?
   *
   * The web's `emailVerified`, resolved on the server: true for Google and
   * Apple accounts (the provider vouched for the address), for guests (no
   * address to prove) and for anybody who opened a confirmation link. The app
   * asks a password account to confirm before letting it in while this is
   * false. Optional only so a phone talking to an older server reads a
   * missing field as "nothing to ask".
   */
  verified?: boolean
}

export interface MeResponse {
  me: MeView
}

/**
 * Change something about yourself - `PATCH /api/m/v1/me`. One field at a time
 * in practice: the handle, the password, or the language.
 *
 * `currentPassword` is needed when the account already has a password, and
 * the server decides that from the account, not from anything sent here. A
 * Google account sets its first password without one.
 */
export const meEditSchema = z.union([
  z.object({ username: z.string().trim().min(1).max(64) }),
  z.object({
    password: z.string().min(1).max(200),
    currentPassword: z.string().max(200).optional(),
  }),
  /**
   * The language the account reads kxb in - the web's `profile_locales`, so a
   * switch on the phone is the switch on kxb.team too, and the other way round.
   * The web's three; a phone that speaks fewer reads the rest in English.
   */
  z.object({ locale: z.enum(['en', 'de', 'bg']) }),
])
export type MeEdit = z.infer<typeof meEditSchema>

export interface MeEditResponse {
  /** The handle as saved, after the server's own normalising. */
  username?: string
  /** The language as saved. */
  locale?: 'en' | 'de' | 'bg'
}
