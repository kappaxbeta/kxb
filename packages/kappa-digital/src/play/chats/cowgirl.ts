import type { Voice } from './chat'

/** Reverb. Came for the cattle. There was no cattle. */
export const cowgirl: Voice = {
  wish: 'You look like somebody who gets things done. So:',
  thanks: ['Well, I will tip my hat to that. There. Tipped.', 'Much obliged. I would shake your hand, but I have been in the tub.', 'That is mighty kind. I am putting it next to where the horse would be.'],
  chats: [
    {
      when: (now) => now.first,
      say: 'Howdy. Name is Reverb. Reverb. Reverb.',
      answers: [['Is there an echo?', 'No. I introduce myself three times, in case the first two were not listening.'], ['Do you have a horse?', 'We are going to get along fine, as long as that is the last time you ask.']],
    },
    {
      when: (now) => now.visiting,
      say: 'Make yourself at home. Boots off, hat on. Those are the rules, and there is one of them.',
      answers: [['There is a hot tub in here.', 'It is a trough. I asked for a trough. The vendor asked how many jets.'], ['I like the fence.', 'Keeps the couch from wandering. Lost two that way.']],
    },
    {
      when: ({ village }) => village.shapes.length >= 14,
      say: 'I have been looking at that sculpture of yours. I took my hat off, and put it on again.',
      answers: [['What does it mean?', 'It means I had an itch. But then I kept looking, and now I miss my mother.'], ['It is not finished.', 'Neither is the sky, and folks still pay for a window.']],
    },
    {
      when: ({ night }) => night > 0.7,
      say: 'Quiet night. Too quiet. No, wait, there is the music. It is fine.',
      answers: [['Where does it come from?', 'Same place as elevators. Nobody has ever seen one being born.'], ['Can you sleep?', 'Like a log. I fall over, and somebody has to roll me home.']],
    },
    {
      say: 'Rode in looking for cattle. Found a fountain. Stayed.',
      answers: [['Rode in on what?', 'On a feeling. And a bus. Mostly the bus.'], ['Do you miss the cattle?', 'Never met them. But I had names ready.']],
    },
    {
      say: 'This town is big enough for all of us. I measured it. Twice.',
      answers: [['And the second time?', 'Bigger. Somebody had built a platform. I had to buy more string.'], ['What about a duel?', 'At noon the sun gets in my eyes, and here it is always in my eyes. I would lose to a chair.']],
    },
    {
      say: 'I got a lasso. Never caught a thing with it, except compliments.',
      answers: [['Show me!', 'I threw it on Monday. We are all just waiting to see where it comes down.'], ['Nice lasso.', 'See? Got another one.']],
    },
    {
      say: 'You know what they say about the desert.',
      answers: [['What do they say?', 'I was hoping you knew. I nodded at the time, and now it is too late to ask.'], ['It is dry?', 'So is this conversation, partner, and I am enjoying both.']],
    },
  ],
}
