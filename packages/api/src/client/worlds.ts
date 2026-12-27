/** A world, walkable: its blocks, its door, and a body to stand in it. */

import type { LayWorld, WorldEdit, WorldEditResponse, WorldMode, WorldResponse } from '../contract'
import type { Request } from './core'

export interface WorldsApi {
  /**
   * One world, walkable: its blocks, its door, and the body to stand in it.
   *
   * `worldId` is the tenant's own id for the lounge and the room's id for a
   * room - the same convention the block table keys on, stated here so a
   * caller never has to learn it from a query that comes back empty.
   */
  world(slug: string, worldId: string): Promise<WorldResponse>

  /**
   * Lay and break blocks, batched like the web's flush.
   *
   * The refusals that matter arrive as `blocked` with the domain's own
   * sentence - battle mode, a guest, a full world - and the caller's job is
   * to undo what it drew optimistically and show the sentence.
   */
  editWorld(slug: string, worldId: string, edit: WorldEdit): Promise<WorldEditResponse>

  /**
   * Flip this world between building and sparring.
   *
   * Answers with nothing: the caller re-reads the world, because a flip
   * changes what may be drawn in it - the build controls, the dash, the yard -
   * and half of that is resolved on the server anyway. Refused as `blocked`
   * with the decider's own sentence for anybody who may not.
   */
  switchMode(slug: string, worldId: string, mode: WorldMode): Promise<void>

  /**
   * Replace this world: lay a ground (`{ ground }`, one of `WorldView.grounds`),
   * load one of this space's saved worlds (`{ arena }`), or bring one in from
   * the community (`{ community }`). Everything built there goes. Answers with
   * nothing: the caller reloads the world and tells the room. Owner or admin;
   * refused as `blocked` with the web's own sentence.
   */
  layWorld(slug: string, worldId: string, what: LayWorld): Promise<{ ok: true }>
}

export function worldsApi(request: Request): WorldsApi {
  return {
    layWorld: (slug, worldId, what) =>
      request<{ ok: true }>(
        `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}`,
        { method: 'POST', body: what },
      ),
    world: (slug, worldId) =>
      request<WorldResponse>(
        `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}`,
      ),
    editWorld: (slug, worldId, edit) =>
      request<WorldEditResponse>(
        `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}/blocks`,
        { method: 'POST', body: edit },
      ),
    switchMode: (slug, worldId, mode) =>
      request<void>(
        `/spaces/${encodeURIComponent(slug)}/world/${encodeURIComponent(worldId)}/mode`,
        { method: 'POST', body: { mode } },
      ),
  }
}
