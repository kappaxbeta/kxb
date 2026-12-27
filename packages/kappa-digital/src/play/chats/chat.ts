import type { Village } from '../../village'

/** One thing somebody says, and what can be said back. Each answer gets the last word it deserves. */
export interface Chat {
  say: string
  answers: readonly (readonly [say: string, reply: string])[]
  /** Only said when this is so; these are said before anything else. */
  when?: (moment: Moment) => boolean
}
export interface Moment {
  village: Village
  /** Zero by day, one at midnight. */
  night: number
  /** In their own house. */
  visiting: boolean
  glowing: boolean
  first: boolean
}
export interface Voice {
  chats: readonly Chat[]
  thanks: readonly string[]
  wish: string
}
export const outside = (village: Village, kind: string): number => village.things.filter((one) => one.place === 'out' && one.kind === kind).length
