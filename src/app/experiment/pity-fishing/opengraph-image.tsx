import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Fishing's card: a frame of the game, and the joke in one line.
 *
 * Pity Asteroid's card with a pier on it: the picture is the game itself
 * rather than one of the site's scenes. English only, like the page; the
 * button is the one word the card says in its own right, from the shared
 * words like every other card's.
 */

export const alt = 'Pity Fishing — a neon pier under a vaporwave sunset, in 2D.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Fishing · 2D',
    headline: 'A neon pier and a vaporwave sunset.',
    sub: 'One button. Lose a fish and the others feel sorry for you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('fishing'),
  })
}
