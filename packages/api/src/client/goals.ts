/** Goals and the door: placing and changing marks, setting where people arrive. */

import type { Arrival, GoalChange, NewGoal } from '../contract'
import type { Request } from './core'

export interface GoalsApi {
  placeGoal(slug: string, worldId: string, goal: NewGoal): Promise<{ id: string }>
  changeGoal(slug: string, worldId: string, id: string, change: GoalChange): Promise<{ ok: true }>
  removeGoal(slug: string, worldId: string, id: string): Promise<{ ok: true }>
  setArrival(slug: string, worldId: string, at: Arrival): Promise<{ ok: true }>
  clearArrival(slug: string, worldId: string): Promise<{ ok: true }>
}

export function goalsApi(request: Request): GoalsApi {
  const world = (slug: string, worldId: string) =>
    `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}`
  return {
    placeGoal: (slug, worldId, goal) =>
      request<{ id: string }>(`${world(slug, worldId)}/goals`, { method: 'POST', body: goal }),
    changeGoal: (slug, worldId, id, change) =>
      request<{ ok: true }>(`${world(slug, worldId)}/goals/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: change,
      }),
    removeGoal: (slug, worldId, id) =>
      request<{ ok: true }>(`${world(slug, worldId)}/goals/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    setArrival: (slug, worldId, at) =>
      request<{ ok: true }>(`${world(slug, worldId)}/arrival`, { method: 'PUT', body: at }),
    clearArrival: (slug, worldId) =>
      request<{ ok: true }>(`${world(slug, worldId)}/arrival`, { method: 'DELETE' }),
  }
}
