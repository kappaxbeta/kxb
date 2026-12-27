import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity golf's card: a frame of the game, and the joke in one line.
 *
 * Made for sharing the link - a post, a chat - so the picture is the game
 * itself rather than one of the site's scenes: the neon fairway running into
 * the striped sun, the ball and its aim dots, the flag. English only, like the
 * page; the button is the one word the card says in its own right, and that
 * comes from the shared words like every other card's.
 */

export const alt = 'Pity Golf — neon mini golf, nine holes grown fresh every round.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Golf · 9 holes',
    headline: 'Neon mini golf, grown fresh every round.',
    sub: 'Miss enough and the hole feels sorry for you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('golf'),
  })
}
