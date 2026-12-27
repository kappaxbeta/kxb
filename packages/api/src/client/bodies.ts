/** Bodies: other people's looks, resolved to files. See the contract's note. */

import type { BodiesResponse } from '../contract'
import type { Request } from './core'

export interface BodiesApi {
  bodies(looks: readonly string[]): Promise<BodiesResponse>
}

export function bodiesApi(request: Request): BodiesApi {
  return {
    bodies: (looks) =>
      request<BodiesResponse>(
        `/bodies?${looks.map((look) => `look=${encodeURIComponent(look)}`).join('&')}`,
      ),
  }
}
