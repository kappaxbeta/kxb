/** The things standing in a world, and the shelf of blueprints. */

import type { PlaceThing, PlaceThingResponse, Summon, SummonResponse, ThingsResponse } from '../contract'
import type { Request } from './core'

export interface ThingsApi {
  things(slug: string): Promise<ThingsResponse>

  /**
   * Stand one in this world, in front of whoever asked. Refused as `blocked`
   * with the domain's own sentence - battle mode, a full room, no space near
   * you, not enough coins.
   */
  summonThing(slug: string, worldId: string, what: Summon): Promise<SummonResponse>

  /** Move, turn or resize one. Refused as `blocked` where building is. */
  placeThing(slug: string, worldId: string, id: string, what: PlaceThing): Promise<PlaceThingResponse>

  /** Take one away again. */
  dismissThing(slug: string, worldId: string, id: string): Promise<void>
}

export function thingsApi(request: Request): ThingsApi {
  const inWorld = (slug: string, worldId: string) =>
    `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}/things`
  return {
    things: (slug) => request<ThingsResponse>(`/spaces/${encodeURIComponent(slug)}/things`),
    summonThing: (slug, worldId, what) =>
      request<SummonResponse>(inWorld(slug, worldId), { method: 'POST', body: what }),
    placeThing: (slug, worldId, id, what) =>
      request<PlaceThingResponse>(`${inWorld(slug, worldId)}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: what,
      }),
    dismissThing: (slug, worldId, id) =>
      request<void>(`${inWorld(slug, worldId)}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  }
}
