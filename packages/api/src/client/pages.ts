/** Pages, and one document. */

import type { PageResponse, PagesResponse } from '../contract'
import type { Request } from './core'

export interface PagesApi {
  pages(slug: string): Promise<PagesResponse>
  page(slug: string, id: string): Promise<PageResponse>
}

export function pagesApi(request: Request): PagesApi {
  return {
    pages: (slug) => request<PagesResponse>(`/spaces/${encodeURIComponent(slug)}/pages`),
    page: (slug, id) =>
      request<PageResponse>(`/spaces/${encodeURIComponent(slug)}/pages/${encodeURIComponent(id)}`),
  }
}
