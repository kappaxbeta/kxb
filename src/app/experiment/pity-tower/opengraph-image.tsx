import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Tower's card: a frame of a night in it, like the other games' cards. English only, like the page. */
export const alt = 'Pity Tower — a vaporwave tower defence for two sides.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Tower · you or a friend',
    headline: 'One builds. One sends. Then the sun comes up.',
    sub: 'Marble busts with laser eyes against a crowd with dolphins in it. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('tower'),
  })
}
