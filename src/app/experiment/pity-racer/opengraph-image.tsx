import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Racer's card: a frame of the game, and what is in it in one line.
 *
 * The picture is the game itself, like the other Pity games' cards. English
 * only, like the page; the button is the shared word every card uses.
 */

export const alt = 'Pity Racer — a neon kart race with loopings, against bots or friends.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Racer · bots or friends',
    headline: 'Every course is new. Some of it is upside down.',
    sub: 'Loopings, boosters, and better boxes the further back you are. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('racer'),
  })
}
