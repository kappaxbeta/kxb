/** The studio's verbs, described - see `contract/actions.ts`. */

import type { StudioActionsResponse } from '../contract'
import type { Request } from './core'

export interface ActionsApi {
  studioActions(slug: string): Promise<StudioActionsResponse>
}

export function actionsApi(request: Request): ActionsApi {
  return {
    studioActions: (slug) =>
      request<StudioActionsResponse>(`/spaces/${encodeURIComponent(slug)}/studio/actions`),
  }
}
