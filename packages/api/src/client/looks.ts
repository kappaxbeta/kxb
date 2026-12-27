/** Your two bodies, and putting one on. */

import type { LooksResponse, WearBody } from '../contract'
import type { Request } from './core'

export interface LooksApi {
  /** Your two bodies, and the way to change them. */
  looks(): Promise<LooksResponse>
  wear(body: WearBody): Promise<void>
}

export function looksApi(request: Request): LooksApi {
  return {
    looks: () => request<LooksResponse>('/me/looks'),
    wear: (body) => request<void>('/me/looks', { method: 'POST', body }),
  }
}
