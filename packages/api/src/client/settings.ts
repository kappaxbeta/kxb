/** A room's name, icon and colour, and a space's own switches and name - the phone's settings. */

import type { RoomEdit, SpaceSettings } from '../contract'
import type { Request } from './core'

export interface SettingsApi {
  /** `room` is the room's address or its id. */
  editRoom(slug: string, room: string, edit: RoomEdit): Promise<{ ok: true }>
  /** `{ glitch }` from the room settings, `{ name }` to rename the space. Owner or admin. */
  setSpaceSettings(slug: string, settings: SpaceSettings): Promise<{ ok: true }>
}

export function settingsApi(request: Request): SettingsApi {
  const space = (slug: string) => `/spaces/${encodeURIComponent(slug)}`
  return {
    editRoom: (slug, room, edit) =>
      request<{ ok: true }>(`${space(slug)}/rooms/${encodeURIComponent(room)}`, { method: 'PATCH', body: edit }),
    setSpaceSettings: (slug, settings) =>
      request<{ ok: true }>(space(slug), { method: 'PATCH', body: settings }),
  }
}
