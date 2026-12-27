/** Spaces you have been asked into, and yes or no. */

import type { AnswerInvitation, InvitationsResponse } from '../contract'
import type { Request } from './core'

export interface InvitationsApi {
  /** Spaces you have been asked into, and yes or no. */
  invitations(): Promise<InvitationsResponse>
  answerInvitation(answer: AnswerInvitation): Promise<void>
}

export function invitationsApi(request: Request): InvitationsApi {
  return {
    invitations: () => request<InvitationsResponse>('/me/invitations'),
    answerInvitation: (answer) =>
      request<void>('/me/invitations', { method: 'POST', body: answer }),
  }
}
