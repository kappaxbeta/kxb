/**
 * Making an account from the phone, and ending one.
 *
 * The two ends of the same thing, so one file. Both have a web form that
 * already decides everything (`signUpWithPassword`, `closeMyAccount`); these
 * are the shapes the phone speaks to the same decisions with, never a second
 * copy of them.
 */

import { z } from 'zod'

/**
 * Sign-up, through the server rather than straight at the auth server.
 *
 * The app used to call `supabase.auth.signUp` itself, which created an account
 * past the registration gate: while sign-up is invitation-only the web refuses
 * a stranger before an account exists, and the phone did not ask. So the phone
 * now asks the same question the web form does, in the same order - the gate
 * first, then the account.
 *
 * The password rule is the web form's (`credentialsSchema`), copied rather than
 * imported because nothing in this package may import from `src/`.
 */
export const signUpSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
})

export type SignUp = z.infer<typeof signUpSchema>

export interface SignUpResponse {
  /**
   * The new session, when the service hands one out at once.
   *
   * Sign-up is auto-confirmed on kxb.team, so this is almost always present and
   * the app goes straight in with `auth.setSession`. Null where an
   * installation asks for a confirmation mail first - then `message` says so.
   */
  session: { accessToken: string; refreshToken: string } | null
  /** A sentence to show when there is no session yet. */
  message: string | null
}

/**
 * What closing would do to your spaces, before you say yes.
 *
 * The web's own sorting (`closeObstacles`): spaces you must hand over first,
 * spaces archived on the way out because nobody else is in them, and spaces
 * simply left. A non-empty `handOver` means the close will be refused.
 */
export interface CloseAccountPreview {
  handOver: { slug: string; name: string }[]
  archiving: { slug: string; name: string }[]
  leaving: { slug: string; name: string }[]
  /**
   * This session signed in with a password, so the close must carry it. False
   * for Google, Apple and mail-link sessions, which have none to type - they
   * confirm with the alert alone. Absent from an older server, which asks for
   * none.
   */
  needsPassword?: boolean
}

/**
 * The yes.
 *
 * A literal `true` rather than an empty body, so a stray POST from a bug in the
 * app cannot end an account: the screen that sends this is the one that asked.
 * The typed confirmation word is the web form's way of asking; the phone asks
 * its own way and sends only the answer.
 */
export const closeAccountSchema = z.object({
  close: z.literal(true),
  /**
   * Archive the spaces in `handOver` instead of being refused for them - the
   * people still in them lose the space. Only ever sent because the person
   * ticked a box saying exactly that; an older app never sends it.
   */
  archiveShared: z.literal(true).optional(),
  /**
   * The account's password, when the preview said `needsPassword`. Checked
   * against the auth server before anything is closed; a close without it, or
   * with the wrong one, is refused (403 `blocked`) and changes nothing.
   */
  password: z.string().min(1).max(256).optional(),
})

export type CloseAccount = z.infer<typeof closeAccountSchema>
