/** The studio: scenes made here, one read as a script, and its renders. */

import type {
  NewSceneRender,
  RenderResponse,
  RendersResponse,
  SaveScene,
  SaveSceneResponse,
  SceneDocumentResponse,
  StudioSceneResponse,
  StudioScenesResponse,
} from '../contract'
import type { Request } from './core'

export interface StudioApi {
  studioScenes(slug: string): Promise<StudioScenesResponse>
  studioScene(slug: string, id: string): Promise<StudioSceneResponse>
  renders(slug: string): Promise<RendersResponse>
  render(slug: string, id: string): Promise<RenderResponse>
  requestRender(slug: string, render: NewSceneRender): Promise<{ id: string }>
  /** One scene as a document, for editing. See `SceneDocumentResponse`. */
  sceneDocument(slug: string, id: string): Promise<SceneDocumentResponse>
  saveScene(slug: string, id: string, save: SaveScene): Promise<SaveSceneResponse>
}

export function studioApi(request: Request): StudioApi {
  return {
    studioScenes: (slug) =>
      request<StudioScenesResponse>(`/spaces/${encodeURIComponent(slug)}/studio/scenes`),
    studioScene: (slug, id) =>
      request<StudioSceneResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/scenes/${encodeURIComponent(id)}`,
      ),
    renders: (slug) =>
      request<RendersResponse>(`/spaces/${encodeURIComponent(slug)}/studio/renders`),
    render: (slug, id) =>
      request<RenderResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/renders/${encodeURIComponent(id)}`,
      ),
    requestRender: (slug, render) =>
      request<{ id: string }>(`/spaces/${encodeURIComponent(slug)}/studio/renders`, {
        method: 'POST',
        body: render,
      }),
    sceneDocument: (slug, id) =>
      request<SceneDocumentResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/scenes/${encodeURIComponent(id)}/document`,
      ),
    saveScene: (slug, id, save) =>
      request<SaveSceneResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/scenes/${encodeURIComponent(id)}/document`,
        { method: 'POST', body: save },
      ),
  }
}
