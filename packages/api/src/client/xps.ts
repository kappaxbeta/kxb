/** The space's XPs: the list, one played, and a sketch project opened and saved. */

import type {
  SaveSketch,
  SaveSketchResponse,
  SketchProjectResponse,
  SketchXpResponse,
  XpsResponse,
} from '../contract'
import type { Request } from './core'

export interface XpsApi {
  xps(slug: string): Promise<XpsResponse>
  sketchXp(slug: string, ref: string): Promise<SketchXpResponse>
  sketchProject(slug: string, xpId: string): Promise<SketchProjectResponse>
  saveSketch(slug: string, xpId: string, save: SaveSketch): Promise<SaveSketchResponse>
}

export function xpsApi(request: Request): XpsApi {
  return {
    xps: (slug) => request<XpsResponse>(`/spaces/${encodeURIComponent(slug)}/xps`),
    sketchXp: (slug, ref) =>
      request<SketchXpResponse>(
        `/spaces/${encodeURIComponent(slug)}/xps/${encodeURIComponent(ref)}`,
      ),
    sketchProject: (slug, xpId) =>
      request<SketchProjectResponse>(
        `/spaces/${encodeURIComponent(slug)}/xps/${encodeURIComponent(xpId)}/sketch`,
      ),
    saveSketch: (slug, xpId, save) =>
      request<SaveSketchResponse>(
        `/spaces/${encodeURIComponent(slug)}/xps/${encodeURIComponent(xpId)}/sketch`,
        { method: 'POST', body: save },
      ),
  }
}
