/** The places in a space, one of them, opening and closing one, and their groups. */

import type { NewRoom, NewRoomGroup, RoomGroupEdit, RoomResponse, RoomsResponse } from '../contract'
import type { Request } from './core'

export interface RoomsApi {
  rooms(slug: string): Promise<RoomsResponse>
  /** One room, by the name in its URL: what it is, who is in it, is it full. */
  room(slug: string, roomSlug: string): Promise<RoomResponse>
  openRoom(slug: string, room: NewRoom): Promise<{ roomId: string; slug: string }>
  /** Take a room down. `room` is its address or its id. Owner or admin. */
  closeRoom(slug: string, room: string): Promise<{ ok: true }>
  /** Make a group of these rooms. Owner or admin. */
  createRoomGroup(slug: string, group: NewRoomGroup): Promise<{ ok: true }>
  /** Rename a group, or delete it and keep its rooms. Owner or admin. */
  editRoomGroup(slug: string, edit: RoomGroupEdit): Promise<{ ok: true }>
}

export function roomsApi(request: Request): RoomsApi {
  return {
    rooms: (slug) => request<RoomsResponse>(`/spaces/${encodeURIComponent(slug)}/rooms`),
    room: (slug, roomSlug) =>
      request<RoomResponse>(
        `/spaces/${encodeURIComponent(slug)}/rooms/${encodeURIComponent(roomSlug)}`,
      ),
    openRoom: (slug, room) =>
      request<{ roomId: string; slug: string }>(`/spaces/${encodeURIComponent(slug)}/rooms`, {
        method: 'POST',
        body: room,
      }),
    closeRoom: (slug, room) =>
      request<{ ok: true }>(
        `/spaces/${encodeURIComponent(slug)}/rooms/${encodeURIComponent(room)}`,
        { method: 'DELETE' },
      ),
    createRoomGroup: (slug, group) =>
      request<{ ok: true }>(`/spaces/${encodeURIComponent(slug)}/room-groups`, {
        method: 'POST',
        body: group,
      }),
    editRoomGroup: (slug, edit) =>
      request<{ ok: true }>(`/spaces/${encodeURIComponent(slug)}/room-groups`, {
        method: 'PATCH',
        body: edit,
      }),
  }
}
