/** Bodies: what other people look like, resolved to files a phone can draw. */

import type { WorldBodyView } from './worlds'

/**
 * Looks in, bodies out.
 *
 * The room's presence channel carries each person's *look* - `fox`, or
 * `adventurers/Knight` - because that is what the web resolves locally. A
 * phone cannot: a skin goes through the pack table, which the app does not
 * carry. So it asks, once per look it has not seen, and draws what comes back.
 *
 * Keyed by the look that was asked for. A look the server does not recognise
 * is simply absent, rather than an error for the whole batch: one stale or
 * forged presence entry must not stop everybody else in the room being drawn.
 */
export interface BodiesResponse {
  bodies: Record<string, WorldBodyView>
}

/** How many looks one request may ask about - a full room, with room to spare. */
export const MAX_BODIES = 64
