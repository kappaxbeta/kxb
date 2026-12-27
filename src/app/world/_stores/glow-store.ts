'use client'

import { useSyncExternalStore } from 'react'

/**
 * The glow switch, published by the scene and pressed from the rail.
 *
 * The rainbow store's arrangement exactly - see `rainbow-store` and, behind it,
 * `party-store` for why a room effect is a published function rather than a row.
 *
 * What it switches is the *bodies*: everybody in the room wears the party's rim
 * and its light, and nothing else happens - no sweeping lamps, no clouds. Party
 * mode is the room going wild; glow is only the people in it lit up. Whoever
 * runs the space (an owner or an admin) glows through the rainbow, and
 * everybody else wears the one colour their id hashes to (`hueFor`), so a
 * person is the same colour on every screen and the people running the room
 * are the ones who shimmer.
 *
 * Its own store rather than a flag on the party's: the two are independent -
 * a room can glow without a party, or party with the glow its own way - and
 * the rail draws them as two switches.
 */

export interface GlowState {
  /** Whether the bodies are lit right now. */
  on: boolean
  /** Whether this viewer may change that. Owners and admins only. */
  canSet: boolean
}

export interface GlowActions {
  set: (on: boolean) => void
}

const OFF: GlowState = { on: false, canSet: false }

let state: GlowState = OFF
let actions: GlowActions | null = null

const listeners = new Set<() => void>()

/** The scene publishing itself, and `null` to take it back on unmount. */
export function publishGlow(next: { state: GlowState; actions: GlowActions } | null) {
  state = next?.state ?? OFF
  actions = next?.actions ?? null
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const snapshot = () => state

/** The server has no scene and no glow. */
const serverSnapshot = () => OFF

export function useGlowSwitch(): GlowState & { set: ((on: boolean) => void) | null } {
  const current = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
  return { ...current, set: current.canSet && actions ? actions.set : null }
}
