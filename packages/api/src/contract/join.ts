import { z } from 'zod'

/**
 * Joining a battle from the app: a scanned QR, a pasted link, or a code.
 *
 * The QR on a match is a guest link (`https://kxb.team/g/<token>`), the same
 * link can be pasted, and the six-character code can be typed. The app sends
 * whichever it has as `link`; the server decides what page of the site it
 * means - or refuses it, for anything that is not this site's own guest door
 * or join form - opens a web session for this person (as `webStudioPath` does,
 * see `./web-studio.ts`), and answers `WebStudioResponse` with where to go.
 *
 * Not under a space: the battle being joined may be in a space this person
 * has never been in. The guest door decides how they come in.
 */
export const joinLinkSchema = z.object({
  link: z.string().trim().min(1).max(500),
})

export type JoinLink = z.infer<typeof joinLinkSchema>

/** Where the app's handoff page POSTs a join, relative to the API base. */
export const JOIN_WEB_PATH = '/join/web'
