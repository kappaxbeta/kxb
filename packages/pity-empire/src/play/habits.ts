/**
 * How this person likes to play, kept in this browser.
 *
 * Not in the save: a war is shared and moves between devices, while whether a
 * tool should wait for DONE is about one pair of hands. A browser that keeps
 * nothing just asks again next time.
 */
const KEY = 'pity-empire:keep-tool'

export function keepsTool(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function setKeepsTool(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(KEY, '1')
    else window.localStorage.removeItem(KEY)
  } catch {
    // Private windows and locked-down frames: it holds until the page goes.
  }
}
