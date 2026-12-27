import type { Kind } from '../rules/pieces'
import { PAINT } from './palette'

/**
 * One block, as glass: lit from above, glowing from below.
 *
 * A picture rather than drawing code, because it is wanted in three places that
 * draw differently - the well's canvas, the previews' SVG and the cover's
 * renderer - and three hand-matched versions of a highlight never match.
 */
export function gem(kind: Kind): string {
  const { face, light, dark } = PAINT[kind]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<defs>
<linearGradient id="edge" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".5" stop-color="${face}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<linearGradient id="body" x2="0" y2="1"><stop stop-color="${face}"/><stop offset=".55" stop-color="${dark}"/><stop offset="1" stop-color="${face}"/></linearGradient>
<radialGradient id="bounce" cx=".5" cy="1" r=".7"><stop stop-color="${light}" stop-opacity=".95"/><stop offset="1" stop-color="${face}" stop-opacity="0"/></radialGradient>
<linearGradient id="gloss" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
</defs>
<rect x="2" y="2" width="96" height="96" rx="20" fill="url(#edge)"/>
<rect x="9" y="9" width="82" height="82" rx="15" fill="${face}"/>
<rect x="9" y="9" width="82" height="82" rx="15" fill="url(#body)" opacity=".6"/>
<rect x="9" y="9" width="82" height="82" rx="15" fill="url(#bounce)"/>
<path d="M24 12h52a12 12 0 0 1 12 12v14q-38 16-76 0V24a12 12 0 0 1 12-12z" fill="url(#gloss)"/>
<rect x="3.5" y="3.5" width="93" height="93" rx="18.5" fill="none" stroke="${light}" stroke-opacity=".65" stroke-width="2"/>
</svg>`
}

export const gemUrl = (kind: Kind): string => `data:image/svg+xml,${encodeURIComponent(gem(kind))}`
