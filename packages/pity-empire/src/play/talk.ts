import { t, type Words } from '../german'
import { LORDS, nameOf, type Cue, type Game, type LordId } from '../sim'
import { forceOf } from '../sim'
import { called } from './called'

/**
 * Everybody's lines. The lords are not villains; they are people who are good at
 * this and embarrassed about it. The steward runs your city and has opinions.
 */
export type Speaker = LordId | 'steward'
export type Line = { who: Speaker; name: string; text: string }
export type News = { text: string; tone: 'good' | 'bad' | 'plain'; planet?: number; space?: boolean }

const STEWARD = 'Steward Rewind'

const COMING: Record<LordId, Words[]> = {
  chroma: ['En garde! Also, sorry. Also, en garde.', 'I am invading you. I have sent flowers ahead. Mind the flowers.', 'Nothing personal. I just love the drive over.'],
  static: ['I ran out of room for walls. You have room.', 'My fleet is on its way. Do wipe your feet when they arrive.', 'I would have called first, but the line was bzzzt.'],
  cassette: ['Side B. This is the loud one.', 'I brought everybody. I always bring everybody.', 'Please hold. Your invasion is important to us.'],
}
const TOOK: Record<LordId, Words[]> = {
  chroma: ['I won? Oh no. Are you all right? You look all right.', 'Lovely planet. I feel awful. I am keeping it.'],
  static: ['It is mine now. I will put a wall round it, and think of you.', 'You fought well. I am told one says that.'],
  cassette: ['I would rewind this if I could. I cannot. I tried.', 'That went on a bit. Sorry about the noise. And the planet.'],
}
const BASKET: Record<LordId, Words[]> = {
  chroma: ['A fruit basket is on its way. No attacks until you have eaten all of it.', 'Please accept these planks. I cried on some of them.'],
  static: ['I enclose supplies, and a drawing of a wall.', 'I shall look the other way for a while. It is a good way. There is a wall there.'],
  cassette: ['I made you a mixtape. It is mostly building materials.', 'Take a breather. I will be over here, feeling bad, in stereo.'],
}
const LOST: Record<LordId, Words[]> = {
  chroma: ['Beautifully done. I was rooting for you, quietly.', 'My planet! Well. It suits you better.'],
  static: ['You came through the wall. Nobody comes through the wall.', 'Impossible. I shall need a longer wall.'],
  cassette: ['Oh, you are good. Is it all right if I sit down?', 'Eject. Eject!'],
}
const FALLEN: Record<LordId, Words[]> = {
  chroma: ['I yield. The flowers are yours now. All of them.'],
  static: ['Every wall falls. I just did not think it would be all of them, and today.'],
  cassette: ['This is the end of the tape. Thank you for listening.'],
}
const REPELLED: Words[] = ['They have left. One of them forgot a shoe.', 'We held! The restaurant is naming a dish after you. It is soup.', 'Invaders repelled. The queue at the club barely moved.', 'They are gone, my liege. Shall I put the good cushions out again?']
const HUNGRY: Words[] = ['The people have started describing meals to each other. More farms, please.', 'We are out of food. Somebody ate a menu.', 'The larder echoes. I shouted "bread" and it said "bread" back, mockingly.']
const HOMES: (Words | '')[] = ['', 'New capsules. They sleep three, or one with a hobby.', 'A condo! They have started saying "we should have you over".', 'A skytower. The top floor pays more tax and complains about the lift.']

const pick = (list: readonly Words[], by: number): string => t(list[Math.abs(by) % list.length])

/** What to put in the corner of the screen, and who has something to say about it. */
export function hear(cue: Cue, game: Game, me: number): { news?: News; line?: Line } {
  const planet = (id: number) => game.planets[id]?.name ?? t('somewhere')
  const salt = game.tick
  const lord = (id: number, lines: Record<LordId, Words[]>): Line | undefined => {
    const empire = game.empires[id]
    if (!empire || empire.person) return undefined
    return { who: empire.lord, name: LORDS[empire.lord].name, text: pick(lines[empire.lord], salt) }
  }
  const steward = (text: string): Line => ({ who: 'steward', name: STEWARD, text })
  const who = (id: number) => (game.empires[id] ? called(game.empires[id].name) : t('Nobody in particular'))
  switch (cue.type) {
    case 'coming':
      return cue.owner === me ? { news: { text: t('{who} is flying to {planet}. {n} seconds.', { who: who(cue.by), planet: planet(cue.planet), n: cue.secs }), tone: 'bad', planet: cue.planet, space: true }, line: lord(cue.by, COMING) } : {}
    case 'orbit':
      if (cue.owner === me) return { news: { text: t('Enemy ships over {planet}!', { planet: planet(cue.planet) }), tone: 'bad', planet: cue.planet, space: true } }
      return cue.by === me ? { news: { text: t('Your fleet has reached {planet}.', { planet: planet(cue.planet) }), tone: 'good', planet: cue.planet, space: true } } : {}
    case 'landed':
      return cue.owner === me ? { news: { text: t(cue.count === 1 ? '{n} invaders have landed on {planet}!|one' : '{n} invaders have landed on {planet}!', { n: cue.count, planet: planet(cue.planet) }), tone: 'bad', planet: cue.planet } } : {}
    case 'taken': {
      if (cue.from === me) return { news: { text: t('{planet} is lost to {who}.', { planet: planet(cue.planet), who: who(cue.by) }), tone: 'bad' }, line: lord(cue.by, TOOK) }
      if (cue.by === me) return { news: { text: t('{planet} is yours!', { planet: planet(cue.planet) }), tone: 'good', planet: cue.planet }, line: lord(cue.from, LOST) ?? steward(t('{planet} is ours. I have already ordered curtains.', { planet: planet(cue.planet) })) }
      return { news: { text: t('{who} took {planet}.', { who: who(cue.by), planet: planet(cue.planet) }), tone: 'plain' } }
    }
    case 'repelled':
      return cue.owner === me ? { news: { text: t('{planet} held.', { planet: planet(cue.planet) }), tone: 'good', planet: cue.planet }, line: steward(pick(REPELLED, salt)) } : {}
    case 'fallen': {
      const line = lord(cue.empire, FALLEN)
      return { news: { text: t('{who} is out of the war.', { who: who(cue.empire) }), tone: cue.empire === me ? 'bad' : 'plain' }, ...(line ? { line } : {}) }
    }
    case 'pity':
      return cue.empire === me ? { news: { text: t('A basket of supplies has arrived, and nobody will attack you for a while.'), tone: 'good' }, line: lord(cue.by, BASKET) } : {}
    case 'built':
      if (cue.owner !== me || cue.kind === 'wall') return {}
      if (cue.kind === 'keep') return { news: { text: t('The citadel on {planet} is level {n}.', { planet: planet(cue.planet), n: cue.level }), tone: 'good', planet: cue.planet }, line: steward(t('The citadel is taller. I can see my house from here. It is next to the citadel.')) }
      return { news: { text: t('{name} finished.', { name: t.any(nameOf(cue.kind, cue.level)) }), tone: 'plain', planet: cue.planet }, ...(cue.kind === 'home' && salt % 3 === 0 ? { line: steward(t.any(HOMES[cue.level])) } : {}) }
    case 'ready':
      return cue.owner === me ? { news: { text: t('{name} ready on {planet}.', { name: t.any(forceOf(cue.kind).name), planet: planet(cue.planet) }), tone: 'plain', planet: cue.planet } } : {}
    case 'hauled':
      return cue.owner === me ? { news: { text: t('Miners brought home {n} {good}.', { n: Math.round(cue.amount), good: t(cue.good) }), tone: 'plain' } } : {}
    case 'spent':
      return cue.owner === me ? { news: { text: t('That asteroid is empty. Another one is drifting in somewhere.'), tone: 'plain' }, line: steward(t('We have eaten the whole rock. The miners would like it known that it was not good for them.')) } : {}
    case 'hungry':
      return cue.owner === me ? { news: { text: t('{planet} is starving.', { planet: planet(cue.planet) }), tone: 'bad', planet: cue.planet }, line: steward(pick(HUNGRY, Math.floor(salt / 10))) } : {}
    default:
      return {}
  }
}

export const hello = (level: Game['level']): Line => ({
  who: 'steward',
  name: STEWARD,
  text: t(({
    mild: 'Welcome, my liege. The neighbours are nice. Suspiciously nice. Start with homes, and somebody to live in them.',
    fair: 'Welcome, my liege. You have a citadel, three troopers and a great deal of pink. Homes first, then food.',
    grim: 'Welcome, my liege. The previous one left in a hurry and took the good kettle. Build quickly.',
  } as const)[level]),
})
