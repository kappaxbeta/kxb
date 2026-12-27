import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogWords, scene } from '@/app/og'

/** Pity Dungeon's card: a room of it with everybody in, like the other games' cards. English only, like the page. */
export const alt = 'Pity Dungeon — a roguelike where every death leaves you a helpful ghost.'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image() {
  return ogCard({
    eyebrow: 'Pity Dungeon · for one, and nine ghosts',
    headline: 'Die once, get a friend.',
    sub: 'Tiny neon rooms, one step at a time. Whatever gets you decides who helps you next. In the browser, on a phone too.',
    button: ogWords('en').play,
    art: await scene('dungeon'),
  })
}
