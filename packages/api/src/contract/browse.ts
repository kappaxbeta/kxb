/**
 * The workbench, as far as a phone can carry it: the magazine, the store, and
 * the projects an account has a hand in.
 *
 * The web's `/browse` reads live documents to answer "may this be played" -
 * `listPlayableXps` parses a level's own file. A phone gets the same two lists
 * `readShelf` already joins, `inMagazine` and `catalogue`, as names rather than
 * playable summaries: opening one is a browser's job, same as summoning a
 * thing or serving a customer, and this is the list screen for it.
 */

export interface MagazineRow {
  /** What a place would be given, were this played. Not itself actionable here. */
  ref: string
  name: string
  blurb: string | null
}

/** The six states a project passes through. See `src/domain/xps/events.ts`. */
export type ProjectState = 'draft' | 'submitted' | 'published' | 'unlisted' | 'removed' | 'archived'

export interface ProjectRow {
  id: string
  name: string
  blurb: string | null
  state: ProjectState
  updatedAt: string
}

export interface BrowseResponse {
  /** On this space's shelf, newest first. */
  inMagazine: MagazineRow[]
  /** Everything else this space could take in. Editing the shelf is a browser's job. */
  catalogue: MagazineRow[]
  /** This space's own projects, drafts included. */
  projects: ProjectRow[]
  /** This account's projects living in a different space. */
  elsewhere: ProjectRow[]
}
