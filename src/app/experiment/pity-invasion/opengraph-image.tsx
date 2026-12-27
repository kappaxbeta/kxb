import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Invasion's card: a frame of the game, and the joke in one line.
 *
 * Pity Golf's card, invaded: the picture is the game itself rather than one of
 * the site's scenes - the rainbow formation marching over the striped sun,
 * the crystal shields, the cannon on the grid. English only, like the page;
 * the button is the one word the card says in its own right, from the shared
 * words like every other card's.
 */

export const alt = 'Pity Invasion — holographic aliens over a hyperwave sun, in 2D.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Invasion · 2D',
    headline: 'Holographic aliens over a hyperwave sun.',
    sub: 'Lose a ship and the invaders feel sorry for you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('invasion'),
  })
}
