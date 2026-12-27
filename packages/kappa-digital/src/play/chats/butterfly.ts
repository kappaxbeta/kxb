import { outside, type Voice } from './chat'

/** Lumi. All feelings, no volume control. */
export const butterfly: Voice = {
  wish: 'Close your eyes and imagine it. Now open them and fetch it:',
  thanks: ['I am so happy that I might flap at something. Stand back.', 'I will never forget this! I forget most things, so that is a big promise.', 'I would cry, but I am mostly powder.'],
  chats: [
    {
      when: (now) => now.first,
      say: 'A NEW PERSON! Sorry. A new person. I practised that quietly and it went wrong on the day.',
      answers: [['Pleased to meet you.', 'Already? We have only just started! I have a whole second half!'], ['Please do not shout.', 'This is my whisper. My shout is a kind of weather.']],
    },
    {
      when: (now) => now.visiting,
      say: 'Come in, come in! Do not mind the light. The light minds you.',
      answers: [['It is very bright.', 'I tried a smaller lamp, but we did not have the same goals.'], ['Where do you sleep?', 'In a dramatic pose, wherever I happen to be when it hits me.']],
    },
    {
      when: ({ village }) => outside(village, 'lamp') >= 3,
      say: 'Who put up all those lamps? I have walked into every single one. It was the best night of my life.',
      answers: [['That was me.', 'You are dangerous, and I would like to be your friend.'], ['Are you hurt?', 'Only emotionally, when one of them turned out to be the moon.']],
    },
    {
      when: ({ night }) => night > 0.7,
      say: 'It is night! Quick, name something that is not better at night.',
      answers: [['Finding my shoes.', 'You do not have shoes. See? The night has already solved it.'], ['Sleeping in the sun.', 'I hate that you are right. Go away. No, come back.']],
    },
    {
      say: 'I was a caterpillar with a plan. This was not the plan.',
      answers: [['What was the plan?', 'Leaves. Just leaves. Then I woke up with luggage on my back.'], ['This suits you.', 'It does, doesn\'t it? The bag it came in was awful, though.']],
    },
    {
      say: 'Do you hear the flowers? One of them is a little flat. I love her.',
      answers: [['Which one?', 'If I told you, she would hear, and then she would be sharp.'], ['Flowers cannot sing.', 'They said the same thing about you, and I defended you.']],
    },
    {
      say: 'I tried being subtle today. It lasted most of a morning.',
      answers: [['I did not notice.', 'THANK YOU. That means it was working.'], ['What ended it?', 'A bee said good morning, and I wrote her a poem at the top of my voice.']],
    },
    {
      say: 'My feet can taste things. People never ask about it, and then they do.',
      answers: [['What does this street taste of?', 'Checkers. Every second tile is vanilla. Every other one is a decision I regret.'], ['I was not going to ask.', 'And yet here we both are, standing in it.']],
    },
  ],
}
