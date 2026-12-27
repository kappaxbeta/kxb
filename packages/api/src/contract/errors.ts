/**
 * The five ways a request can be turned away.
 *
 * A phone branches on these; the message beside them is written for a human and
 * may be rewritten at any time.
 */

/**
 * The five ways a request can be turned away, as codes rather than prose.
 *
 * A phone branches on these; the message beside them is for a human and may be
 * rewritten at any time. Kept small on purpose: an app that switches on twenty
 * codes has twenty branches nobody has tested, and the interesting distinction
 * is only ever "sign in again", "this is not yours", "you cannot write that",
 * and "try again".
 */
export const API_ERRORS = {
  /** No token, or a token the auth server does not recognise. Sign in again. */
  unauthorized: 'unauthorized',
  /** No such space, or one this account has no standing in. The two are one answer. */
  notFound: 'not_found',
  /** A guest link that has run out. Different from `notFound` because it has a story. */
  visitEnded: 'visit_ended',
  /** The request was understood and refused - chat is off, a guest cannot post. */
  blocked: 'blocked',
  /** The body did not parse. A bug in the app, not something a person did. */
  invalid: 'invalid',
  /**
   * A member kept out of this space for a while by a moderator or an admin.
   * Comes with `timeout` on the body: when it ends, and the reason given.
   */
  timedOut: 'timed_out',
} as const

export type ApiErrorCode = (typeof API_ERRORS)[keyof typeof API_ERRORS]

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode
    message: string
    /** With `timed_out` only. */
    timeout?: { until: string; reason: string | null }
  }
}
