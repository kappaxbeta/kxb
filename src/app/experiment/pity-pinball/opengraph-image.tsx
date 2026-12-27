import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity pinball's card: a frame of the machine itself, and the joke in one line.
 *
 * Pity golf's argument - the picture is the game rather than one of the
 * site's scenes: the holographic table and its gold rails in the void. English
 * only, like the page; the button word comes from the shared words like every
 * other card's.
 */

export const alt = 'Pity Pinball — a holographic hyperwave pinball machine that feels sorry for you.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Pinball · 3 balls',
    headline: 'Holographic hyperwave pinball.',
    sub: 'Drain enough and the machine feels sorry for you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('pinball'),
  })
}
