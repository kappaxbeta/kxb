/** Streaks: your own run in a space, and everybody's. */

export interface StandingsResponse {
  /** Your own run in this space. */
  streak: {
    current: number
    longest: number
    total: number
    lastDay: string | null
    countedToday: boolean
  }
  /**
   * The space, ranked by live streak.
   *
   * Names are resolved here rather than shipped as ids, for the same reason the
   * board does it: a phone should never have to turn a UUID into a person.
   */
  board: {
    userId: string
    username: string
    streak: number
    longest: number
    /** Is the run still going? A cold best reads differently from a live one. */
    alive: boolean
    lastDay: string
  }[]
}
