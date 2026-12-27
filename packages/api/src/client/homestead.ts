/** The homestead: the purse, the cafe, and the house and garden it bought. */

import type { HomesteadResponse } from '../contract'
import type { Request } from './core'

export interface HomesteadApi {
  homestead(slug: string): Promise<HomesteadResponse>
}

export function homesteadApi(request: Request): HomesteadApi {
  return {
    homestead: (slug) =>
      request<HomesteadResponse>(`/spaces/${encodeURIComponent(slug)}/homestead`),
  }
}
