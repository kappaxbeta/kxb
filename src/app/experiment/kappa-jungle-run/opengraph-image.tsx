import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Kappa Jungle Run's card: him and three of his colours in full flight. English only, like the page. */
export const alt = 'Kappa Jungle Run — a dragon, twelve colours of him, and a jungle that never ends.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Kappa Jungle Run · twelve dragons',
    headline: 'How far can your dragon get?',
    sub: 'A jungle parkour that grows as you run it. Catch aura balls, and they catch you. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('kappa'),
  })
}
