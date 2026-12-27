/** A scene's timeline, sampled on the server - see `contract/playback.ts`. */

import type { PreviewPlayback, ScenePlaybackResponse } from '../contract'
import type { Request } from './core'

export interface PlaybackApi {
  /**
   * Every frame of one scene. `fps` is a wish - the server lowers it for a long
   * scene so the response stays a size a phone can hold.
   */
  scenePlayback(slug: string, id: string, fps?: number): Promise<ScenePlaybackResponse>
  /** Frames for an unsaved working copy of that scene. Writes nothing. */
  previewPlayback(slug: string, id: string, preview: PreviewPlayback): Promise<ScenePlaybackResponse>
}

export function playbackApi(request: Request): PlaybackApi {
  return {
    scenePlayback: (slug, id, fps) =>
      request<ScenePlaybackResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/scenes/${encodeURIComponent(id)}/playback`,
        { query: { fps } },
      ),
    previewPlayback: (slug, id, preview) =>
      request<ScenePlaybackResponse>(
        `/spaces/${encodeURIComponent(slug)}/studio/scenes/${encodeURIComponent(id)}/playback`,
        { method: 'POST', body: preview },
      ),
  }
}
