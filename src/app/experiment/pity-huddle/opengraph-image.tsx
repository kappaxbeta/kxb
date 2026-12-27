import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Huddle's card: a room of it, seen from above, like the other games' cards. English only, like the page. */
export const alt = 'Pity Huddle — tilt the room until nobody is alone.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Huddle · puzzles without end',
    headline: 'Nobody stays alone.',
    sub: 'Tilt the room and everybody slides at once. Whoever touches holds on. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('huddle'),
  })
}
