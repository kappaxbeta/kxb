/** The workbench: the magazine, the store, and an account's projects. */

import type { BrowseResponse } from '../contract'
import type { Request } from './core'

export interface BrowseApi {
  browse(slug: string): Promise<BrowseResponse>
}

export function browseApi(request: Request): BrowseApi {
  return {
    browse: (slug) => request<BrowseResponse>(`/spaces/${encodeURIComponent(slug)}/browse`),
  }
}
