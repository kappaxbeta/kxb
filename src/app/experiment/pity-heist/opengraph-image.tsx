import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Heist's card: a frame of the museum at night, like the other games' cards. English only, like the page. */
export const alt = 'Pity Heist — rob a neon museum together, for two to four players.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Heist · two to four players',
    headline: 'One sees. One opens. One carries.',
    sub: 'Rob a neon museum before dawn. Get caught and you get a biscuit. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('heist'),
  })
}
