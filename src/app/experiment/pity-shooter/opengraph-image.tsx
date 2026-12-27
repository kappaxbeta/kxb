import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/**
 * Pity Shooter's card: a frame of the game, and the joke in one line.
 *
 * The picture is the game itself, like the other Pity games' cards. English
 * only, like the page; the button is the shared word every card uses.
 */

export const alt = 'Pity Shooter — a neon arena on a generated island, against bots or friends.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Shooter · bots or friends',
    headline: 'Every island is new. Everyone on it is armed.',
    sub: 'Keep losing and it starts slipping you guns. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('shooter'),
  })
}
