import type { Rival } from '@kxb/pity-deck/rivals'
import { spoken } from '@kxb/tongue'
import { NAMES } from './colours'
import { GERMAN_FOES } from './german/foes'
import type { Who } from './state'

/**
 * The neighbours, at the card table. The cards and the rules are Pity Deck's;
 * who these people are when they fight is theirs. Nobody here is any good at
 * being cross, which is why losing to them pays so well.
 */
const FOES: Record<Who, Pick<Rival, 'turns' | 'talk'>> = {
  dragon: {
    turns: [
      { name: 'Small fire', moves: [{ do: 'hit', n: 11 }] },
      { name: 'Reads the manual', moves: [{ do: 'guard', n: 6 }, { do: 'hype', n: 1 }] },
      { name: 'Slightly bigger fire', moves: [{ do: 'hit', n: 7, times: 2 }] },
    ],
    talk: {
      hello: 'I should warn you that I am a dragon. I have a certificate.',
      again: 'Again? I have only just put my eyebrows out.',
      low: 'Please note that I am now fighting ironically.',
      beaten: 'Well fought. I will be telling everybody it was a draw.',
      sorry: ['Close one! Here, you dropped this. I found it in my deck.', 'Oh no. Was that too much fire? It is always too much fire.', 'I feel awful. Take a good one. Take the good one!'],
    },
  },
  turtle: {
    turns: [
      { name: 'Dial-up', moves: [{ do: 'static', n: 4 }, { do: 'hit', n: 5 }] },
      { name: 'Goes inside', moves: [{ do: 'guard', n: 10 }, { do: 'hit', n: 6 }] },
      { name: 'Comes back out', moves: [{ do: 'hit', n: 17 }] },
    ],
    talk: {
      hello: 'I will be attacking at 56 kilobits per second. Please hold.',
      again: 'Reconnecting. Reconnecting. Hello.',
      low: 'My shell is under warranty. I am not.',
      beaten: 'Connection closed by the better player.',
      sorry: ['You nearly had me. I nearly noticed.', 'I am so slow, and still. I am sorry.', 'That was over before I had finished loading. Please take this.'],
    },
  },
  butterfly: {
    turns: [
      { name: 'Flap', moves: [{ do: 'hit', n: 4, times: 3 }] },
      { name: 'Glitter, in the eyes', moves: [{ do: 'static', n: 3 }, { do: 'hit', n: 8 }] },
      { name: 'Has a little drink', moves: [{ do: 'heal', n: 6 }, { do: 'hype', n: 1 }, { do: 'hit', n: 5 }] },
    ],
    talk: {
      hello: 'I weigh four grams and I have never lost my temper. Until now!',
      again: 'Oh good, more of you! I did a little stretch.',
      low: 'That was my favourite wing!',
      beaten: 'You win! I will cause a storm about it, somewhere far away.',
      sorry: ['So close! You were ever so shiny.', 'Oh dear. Was it the glitter? It gets everywhere.', 'You poor thing. Four grams! Here, have all my sympathy.'],
    },
  },
  cowgirl: {
    turns: [
      { name: 'Lasso', moves: [{ do: 'hit', n: 9 }, { do: 'guard', n: 5 }] },
      { name: 'Hands you flyers', moves: [{ do: 'junk', n: 1 }, { do: 'hit', n: 8 }] },
      { name: 'High noon', moves: [{ do: 'hit', n: 16 }] },
    ],
    talk: {
      hello: 'This village ain’t big enough for the two of us. It is about forty metres.',
      again: 'Back in the saddle, partner? I do not have a horse. It is a chair.',
      low: 'Well, butter my floppy disk.',
      beaten: 'Fastest hands in the West. I am told this is the West.',
      sorry: ['Near thing, partner. Tip of the hat.', 'Shucks. I came in a bit hot, did I not.', 'Partner, that was a rodeo and you were the bull. Take this, please.'],
    },
  },
}

const inGerman = (who: Who): Pick<Rival, 'turns' | 'talk'> => ({ talk: GERMAN_FOES[who].talk, turns: FOES[who].turns.map((turn, index) => ({ ...turn, name: GERMAN_FOES[who].turns[index] })) })

/** A neighbour as they are after being beaten this often: they practise. */
export function foeOf(who: Who, beaten: number): Rival {
  const { turns, talk } = spoken() === 'de' ? inGerman(who) : FOES[who]
  const better = Math.min(beaten, 10)
  return {
    id: who, name: NAMES[who], act: better >= 6 ? 3 : better >= 2 ? 2 : 1, health: 48 + better * 9, talk,
    turns: turns.map((turn) => ({ ...turn, moves: turn.moves.map((move) => (move.do === 'hit' ? { ...move, n: move.n + Math.floor((better * (move.times ? 1 : 2)) / 2) } : move)) })),
  }
}
