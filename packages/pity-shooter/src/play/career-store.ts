import { readCareer, type Career } from '../rules'

/** Where your career is kept: this browser. One that refuses storage just never remembers. */

const KEY = 'pity-shooter-career'

export function loadCareer(): Career {
  try {
    return readCareer(JSON.parse(window.localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return readCareer(null)
  }
}

export function keepCareer(career: Career): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(career))
  } catch {
    // Nothing to do about it, and nothing worth interrupting a match for.
  }
}
