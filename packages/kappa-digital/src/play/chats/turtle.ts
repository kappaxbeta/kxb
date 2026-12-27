import { outside, type Voice } from './chat'

/** Modem. Always arriving. */
export const turtle: Voice = {
  wish: 'There is something I would like. No hurry. Obviously.',
  thanks: ['Oh! I had only just finished asking. You are terrifyingly quick.', 'Lovely. I will be delighted by this on Thursday.', 'Put it down there. I will walk over to it. See you next week.'],
  chats: [
    {
      when: (now) => now.first,
      say: 'Hello. I saw you arrive. I started waving then. This is that wave.',
      answers: [['Hello! I am new.', 'I know. I baked you a cake. It is on its way. So was I.'], ['Are you all right?', 'I am at ninety-nine per cent. I have been for years. It is a nice number.']],
    },
    {
      when: (now) => now.visiting,
      say: 'Welcome. Please admire the televisions. I have seven, and nothing is on.',
      answers: [['Why seven?', 'One for each day. On Mondays I do not watch the first one.'], ['Should I plug one in?', 'Let us not rush into programmes.']],
    },
    {
      when: ({ village }) => outside(village, 'telly') + outside(village, 'tower') > 0,
      say: 'You put a television outside. I had to sit down. I was already sitting down. I sat further.',
      answers: [['Do you like it?', 'I would marry it, but we have only just met. Ask me in nine years.'], ['It is art.', 'It is a television. That is above art. Literally, if you put it on a statue.']],
    },
    {
      say: 'I am not slow. I am loading in high quality.',
      answers: [['Take your time.', 'I have. I took everybody else\'s as well. They were not using it.'], ['How much is left?', 'It says two minutes. It said that to my grandfather.']],
    },
    {
      say: 'I started walking to your house on Tuesday, with soup.',
      answers: [['Where is the soup?', 'Somewhere around Wednesday I got hungry. It was good soup. You would have been moved.'], ['I live right there.', 'Yes. It is uphill if you believe in yourself too little.']],
    },
    {
      say: 'My shell has a spare room. I rent it to a very small accountant.',
      answers: [['Really?', 'No. But you should see how tidy my receipts are.'], ['Is he any good?', 'He says I own one third of the sea. I have not told the sea.']],
    },
    {
      say: 'I had a race with a rabbit once. Everybody asks how it ended.',
      answers: [['How did it end?', 'It has not. He thinks it was cancelled. Say nothing.'], ['I was not going to ask.', 'Good. I am still in it. Walk normally.']],
    },
    {
      say: 'If you stand still for long enough, birds think you are a rock.',
      answers: [['Is that nice?', 'They tell you things. You would not believe what goes on in that palm tree.'], ['There are no birds here.', 'That is what they said you would say.']],
    },
  ],
}
