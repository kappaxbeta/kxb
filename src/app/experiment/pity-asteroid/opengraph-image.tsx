import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Asteroid's card: a frame of the game, and the joke in one line.
 *
 * Pity Invasion's card with the rocks on it: the picture is the game itself
 * rather than one of the site's scenes. English only, like the page; the
 * button is the one word the card says in its own right, from the shared
 * words like every other card's.
 */

export const alt = 'Pity Asteroid — neon rocks over a vaporwave sun, in 2D.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Asteroid · 2D',
    headline: 'Neon rocks over a vaporwave sun.',
    sub: 'Lose a ship and the rocks feel sorry for you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('asteroid'),
  })
}
