import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Deck's card: a hand of the good ones, and the joke in one line.
 *
 * English only, like the page; the button is the one word the card says in its
 * own right, from the shared words like every other card's.
 */

export const alt = 'Pity Deck — a card battler where losing gives you better cards.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Deck · Cards',
    headline: 'Losing gives you better cards.',
    sub: 'Nine rivals, five hearts, and they all feel terrible about beating you. Plays in the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('deck'),
  })
}
