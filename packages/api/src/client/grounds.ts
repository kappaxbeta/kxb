/** Making a world of the space's own - see `../contract/grounds.ts`. */

import type { CommunityWorldsResponse, NewWorld, NewWorldResponse } from '../contract'
import type { Request } from './core'

export interface GroundsApi {
  makeWorld(slug: string, world: NewWorld): Promise<NewWorldResponse>
  /** The community's worlds, most used first; `q` narrows by name. */
  communityWorlds(slug: string, q?: string): Promise<CommunityWorldsResponse>
}

export function groundsApi(request: Request): GroundsApi {
  return {
    communityWorlds: (slug, q) =>
      request<CommunityWorldsResponse>(`/spaces/${encodeURIComponent(slug)}/grounds`, { query: { q } }),
    makeWorld: (slug, world) =>
      request<NewWorldResponse>(`/spaces/${encodeURIComponent(slug)}/grounds`, {
        method: 'POST',
        body: world,
      }),
  }
}
