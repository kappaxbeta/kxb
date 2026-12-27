/** Ending your own account: what it would do, and doing it. */

import type { CloseAccountPreview } from '../contract'
import type { Request } from './core'

export interface AccountApi {
  /** Which of your spaces would be left, archived, or must be handed over first. */
  closePreview(): Promise<CloseAccountPreview>
  /**
   * Close the account. Not undoable; the server signs every session out, so
   * the app should drop its own session straight after.
   *
   * `archiveShared`: archive the spaces in the preview's `handOver` instead of
   * being refused for them. Only when the person ticked that, in those words.
   * `password`: required when the preview says `needsPassword`.
   */
  closeAccount(options?: { archiveShared?: boolean; password?: string }): Promise<void>
  /**
   * After a Google sign-in: may this account exist? A brand-new account the
   * registration gate refuses is removed, and this throws with the reason -
   * the app then drops the session it holds. Existing accounts always pass.
   */
  admit(): Promise<void>
  /** Mail the confirmation link to the account's address again. */
  sendVerification(): Promise<void>
}

export function accountApi(request: Request): AccountApi {
  return {
    closePreview: () => request<CloseAccountPreview>('/me/close'),
    closeAccount: (options) =>
      request<void>('/me/close', {
        method: 'POST',
        body: {
          close: true,
          ...(options?.archiveShared ? { archiveShared: true } : {}),
          ...(options?.password ? { password: options.password } : {}),
        },
      }),
    admit: () => request<void>('/me/admit', { method: 'POST' }),
    sendVerification: () => request<void>('/me/verify', { method: 'POST' }),
  }
}
