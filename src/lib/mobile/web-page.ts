import type { WebStudioRequest } from '@kxb/api'

/**
 * The address of the page the app asked to have opened, from the site root.
 *
 * Built here from a page name and ids that have already been checked, and never
 * taken from the request - which is what keeps the handoff from being a way to
 * send somebody anywhere else with a fresh session in hand.
 *
 * Null when the page needs an id the request did not bring.
 */
export function webPageAddress(slug: string, request: WebStudioRequest): string | null {
  const space = `/t/${encodeURIComponent(slug)}`

  switch (request.page ?? 'studio') {
    case 'battle':
      return `${space}/battle${request.mode ? `?mode=${request.mode}` : ''}`
    case 'match':
      return request.battleId ? `${space}/battle/${encodeURIComponent(request.battleId)}` : null
    case 'room':
      return request.room ? `${space}/rooms/${encodeURIComponent(request.room)}` : null
    case 'play':
      return request.level ? `${space}/play/${encodeURIComponent(request.level)}` : null
    case 'cafe':
      return `${space}/cafe`
    case 'thingiverse':
      // The workbench lives at `/browse`; `/thingiverse` only redirects there.
      return `${space}/browse`
    case 'studio':
      // `only=xo`: the studio without the XP editors and the games, with Pages. See the
      // studio page, which reads it.
      return request.scene
        ? `${space}/studio/video?scene=${encodeURIComponent(request.scene)}`
        : `${space}/studio?only=xo`
  }
}
