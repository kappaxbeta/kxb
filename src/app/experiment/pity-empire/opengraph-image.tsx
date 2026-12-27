import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Empire's card: a frame of a city in it, like the other games' cards. English only, like the page. */
export const alt = 'Pity Empire — a neon stronghold, for one player or two.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Empire · one player or two',
    headline: 'Build it. Tax it. Defend it. Then take theirs.',
    sub: 'Cities, fleets, asteroids and lords who apologise. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('empire'),
  })
}
