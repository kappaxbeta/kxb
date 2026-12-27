/** Who the phone is signed in as, and changing your own handle and password. */

import type { MeEdit, MeEditResponse, MeResponse } from '../contract'
import type { Request } from './core'

export interface MeApi {
  me(): Promise<MeResponse>
  /**
   * The handle (`{ username }`) or the password (`{ password, currentPassword }`).
   * A taken handle is refused with the free one near it in the sentence.
   */
  editMe(edit: MeEdit): Promise<MeEditResponse>
}

export function meApi(request: Request): MeApi {
  return {
    me: () => request<MeResponse>('/me'),
    editMe: (edit) => request<MeEditResponse>('/me', { method: 'PATCH', body: edit }),
  }
}
