import type { Flare } from '@/app/world/_stores/flare-store'

/**
 * A flare as the phone app throws it.
 *
 * The app knows one word the pen here does not have: lightning, which lands
 * somewhere. The app is already installed on people's phones, so its page has to
 * go on drawing it.
 */
export type PhoneFlare = Omit<Flare, 'kind'> & {
  kind: Flare['kind'] | 'lightning'
  /** Where the bolt lands, in cells. Absent for everything else. */
  to?: { x: number; y: number; z: number }
}
