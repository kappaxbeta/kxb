/** The palette: the shelves a builder picks a block from. */

import type { PaletteResponse } from '../contract'
import type { Request } from './core'

export interface PaletteApi {
  /** `locale` names the blocks in that language; the server falls back to English. */
  palette(locale?: string | null): Promise<PaletteResponse>
}

export function paletteApi(request: Request): PaletteApi {
  return {
    palette: (locale) =>
      request<PaletteResponse>(locale ? `/palette?locale=${encodeURIComponent(locale)}` : '/palette'),
  }
}
