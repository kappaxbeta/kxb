/** Streaks: your own run, and the space's. */

import type { StandingsResponse } from '../contract'
import type { Request } from './core'

export interface StandingsApi {
  standings(slug: string): Promise<StandingsResponse>
}

export function standingsApi(request: Request): StandingsApi {
  return {
    standings: (slug) => request<StandingsResponse>(`/spaces/${encodeURIComponent(slug)}/standings`),
  }
}
