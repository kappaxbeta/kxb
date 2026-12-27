import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity King's card: a frame of the game, and the joke in one line.
 *
 * Made for sharing the link, so the picture is the game itself - the neon
 * girders, the king on top, a ring rolling at the climber - rather than one of
 * the site's scenes, like Pity Golf's. English only, like the page; the button
 * is the shared word every card uses.
 */

export const alt = 'Pity King — climb a hologram tower while a king made of light rolls rings at you.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity King · 3 towers',
    headline: 'Climb the hologram tower. Jump the rings.',
    sub: 'Fall enough and the king feels sorry for you. Flat or in 3D, in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('king'),
  })
}
