import type { Topic } from '../pen'

/** The words of ../topic, in German. Letters with dots on them are no letters to `\b`. */
const word = (words: string) => new RegExp(`(?<!\\p{L})(${words})(?!\\p{L})`, 'iu')
export const GERMAN_ABOUT: [Topic, RegExp][] = [
  ['sorry', word('sorry|entschuldig\\p{L}*|verzeih\\p{L}*|(tut|tuts|tut’s|tut\'s) (es )?mir (so |sehr |echt |wirklich )*leid|leidtut|meine schuld')],
  ['love', word('liebe|liebste\\p{L}*|lieb|hab dich lieb|vermiss\\p{L}*|umarm\\p{L}*|freunde?|freundin\\p{L}*|freundschaft|herz\\p{L}*')],
  ['thanks', word('danke\\p{L}*|dank|dankbar|merci')],
  ['joke', word('haha\\p{L}*|hihi\\p{L}*|lol|witz\\p{L}*|lustig\\p{L}*|klopf klopf')],
  ['food', word('obst|frucht|früchte|suppen?|kuchen|torten?|pfirsich\\p{L}*|zitronen?|pizza|hunger|hungrig|essen|esse|isst|melonen?|kokos\\p{L}*|kekse?|eis')],
]
