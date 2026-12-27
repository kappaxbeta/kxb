/** Your spaces, one of them, and starting a new one. */

import type { NewSpace, SpaceResponse, SpacesResponse } from '../contract'
import type { Request } from './core'

export interface SpacesApi {
  spaces(): Promise<SpacesResponse>
  /** Start one. Answers with its slug, which is how everything else names it. */
  makeSpace(space: NewSpace): Promise<{ slug: string }>
  space(slug: string): Promise<SpaceResponse>
  /**
   * Walk out of one. Refused for the last owner, who has to hand it over or
   * archive it first - the same rule the web's Leave button meets.
   */
  leaveSpace(slug: string): Promise<void>
  /**
   * Put one away: out of everybody's list, read-only, kept. Owners only. There
   * is no deleting a space - this is the domain's answer to that.
   */
  archiveSpace(slug: string): Promise<void>
}

export function spacesApi(request: Request): SpacesApi {
  return {
    spaces: () => request<SpacesResponse>('/spaces'),
    makeSpace: (space) => request<{ slug: string }>('/spaces', { method: 'POST', body: space }),
    space: (slug) => request<SpaceResponse>(`/spaces/${encodeURIComponent(slug)}`),
    leaveSpace: (slug) =>
      request<void>(`/spaces/${encodeURIComponent(slug)}/leave`, { method: 'POST' }),
    archiveSpace: (slug) =>
      request<void>(`/spaces/${encodeURIComponent(slug)}/archive`, { method: 'POST' }),
  }
}
