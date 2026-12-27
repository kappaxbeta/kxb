/** The studio's catalogue: start a scene, rename or share it, throw it away. */

import type {
  NewScene,
  NewSceneResponse,
  SceneDetailsEdit,
  SceneDetailsResponse,
  StudioTemplatesResponse,
} from '../contract'
import type { Request } from './core'

export interface SceneMakingApi {
  /** The worked examples a new scene can start from. */
  studioTemplates(slug: string): Promise<StudioTemplatesResponse>
  /** A new row, from nothing, a template, or a copy. Opens like any scene. */
  newScene(slug: string, scene: NewScene): Promise<NewSceneResponse>
  sceneDetails(slug: string, id: string, edit: SceneDetailsEdit): Promise<SceneDetailsResponse>
  deleteScene(slug: string, id: string): Promise<void>
}

export function sceneMakingApi(request: Request): SceneMakingApi {
  const scenes = (slug: string) => `/spaces/${encodeURIComponent(slug)}/studio/scenes`

  return {
    studioTemplates: (slug) =>
      request<StudioTemplatesResponse>(`/spaces/${encodeURIComponent(slug)}/studio/templates`),
    newScene: (slug, scene) =>
      request<NewSceneResponse>(scenes(slug), { method: 'POST', body: scene }),
    sceneDetails: (slug, id, edit) =>
      request<SceneDetailsResponse>(`${scenes(slug)}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: edit,
      }),
    deleteScene: async (slug, id) => {
      await request<{ ok: true }>(`${scenes(slug)}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    },
  }
}
