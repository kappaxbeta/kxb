import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Court's card: the judge, waiting. English only, like the page. */
export const alt = 'Pity Court — a party game of terrible excuses, for three to eight players.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Court · three to eight players',
    headline: 'You are charged. Say something.',
    sub: 'Everybody writes an excuse and the room votes. Lose and you get a sympathy card. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('court'),
  })
}
