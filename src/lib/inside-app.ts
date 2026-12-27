import { useSyncExternalStore } from 'react'

/**
 * Is this page inside the kxb app?
 *
 * The app marks <html> with `data-app` before the first paint - see the
 * `[data-app]` rules in globals.css - and never takes it off, so there is
 * nothing to subscribe to.
 *
 * It matters to the controls because of the app on a Mac. The pointer there is
 * a mouse, so `(pointer: coarse)` says "not touch"; and a WebView has no pointer
 * lock, so the mouse path has no way to look around - a scene you can walk and
 * cannot turn in. The touch layout is driven by pointer events and works under a
 * mouse (drag to look, the buttons clickable), and the keyboard is heard in
 * either layout, so inside the app it is always the one drawn.
 */
export function insideApp(): boolean {
  return document.documentElement.hasAttribute('data-app')
}

const never = () => () => {}

/** `insideApp`, for a render: false on the server and while hydrating. */
export function useInsideApp(): boolean {
  return useSyncExternalStore(never, insideApp, () => false)
}
