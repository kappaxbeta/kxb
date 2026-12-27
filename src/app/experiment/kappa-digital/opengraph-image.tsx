import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Kappa Digital's card, which is also what a friend sees of an invitation: a
 * frame of the village. English only, like the page; the button is the one word
 * the card says in its own right, from the shared words like every other card's.
 */

export const alt = 'Kappa Digital — a vaporwave village on a small bending world, in 3D.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Kappa Digital · 3D',
    headline: 'A village inside a computer nobody switched off.',
    sub: 'Plant, build, dance, and fight your neighbours with cards. Friends can visit without an account.',
    button: ogWords('en').play,
    art: await scene('village'),
  })
}
