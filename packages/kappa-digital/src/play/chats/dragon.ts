import type { Voice } from './chat'

/** Kappa. Used to be frightening, and is relieved that it is over. */
export const dragon: Voice = {
  wish: 'If it is no trouble, I have been dreaming about this:',
  thanks: ['For me? I would hoard this, but I have stopped doing that. Mostly.', 'I am going to put it on the pile. There is no pile. Forget the pile.', 'Nobody has given me anything since the knights, and they were throwing it.'],
  chats: [
    {
      when: (now) => now.first,
      say: 'Halt! Who goes... sorry. Old habit. Hello. I live here. I am Kappa.',
      answers: [['Were you going to eat me?', 'I have a sensitive stomach and a coupon for soup. You were never in danger.'], ['Nice wings.', 'Thank you! They are mostly for doorways. For getting stuck in them.']],
    },
    {
      when: (now) => now.visiting,
      say: 'You are in my house. Good. The last visitor came in armour and scratched the floor.',
      answers: [['Is that a hoard?', 'It is a collection. A hoard is when you growl at people about it. I only growl a bit.'], ['Two arcade machines?', 'One is for playing. The other is so that the first one has somebody to talk to.']],
    },
    {
      when: (now) => now.glowing,
      say: 'You are glowing. Is that on purpose, or should one of us be running?',
      answers: [['I ate a fruit.', 'I ate a fruit once and got the hiccups. We lost a barn.'], ['I am always like this.', 'Then I apologise for my curtains. I bought them because of you.']],
    },
    {
      say: 'I breathed fire once this year. It was a birthday cake.',
      answers: [['Did everybody clap?', 'Everybody clapped. Then everybody asked where the cake was.'], ['Whose birthday?', 'The cake\'s, as it turned out. Also its funeral.']],
    },
    {
      say: 'The horizon keeps falling off the edge. I have reported it.',
      answers: [['Who to?', 'The edge. It said it would look into it, and then it did, and now it is gone too.'], ['The world is round.', 'So am I. Nobody lets me roll away from my duties.']],
    },
    {
      say: 'Be honest. Does the pyramid on your roof make my house look plain?',
      answers: [['Yours has more teeth in it.', 'That is the kindest thing anybody has said about the bathroom.'], ['A little.', 'Then I shall sit on my roof. Problem solved, and the view is good.']],
    },
    {
      say: 'I tried yoga. The instructor said to breathe out slowly.',
      answers: [['And?', 'And we are all very sorry about the mats.'], ['Did it help?', 'I can now touch my toes. I could not find them before.']],
    },
    {
      say: 'Do you know what is hard to buy? Trousers.',
      answers: [['Because of the tail?', 'Because of the shopkeepers. They faint, and then who does the till?'], ['You are not wearing any.', 'I see the search has been noticed.']],
    },
  ],
}
