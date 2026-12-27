import type { Pen } from './pen'

export const turtle: Pen = {
  hail: ['Good morning, or whichever it is by now,', 'Dear neighbour, this is my fast handwriting,'],
  on: {
    shout: ['You wrote in capitals. I have pulled my head in and am reading the rest through the sleeve. It is a good letter from in here.'],
    sorry: ['Do not be sorry. I had not noticed yet. I would have been upset around spring, so you have saved me the trip.'],
    love: ['Your letter was very kind. I felt something in my shell. It turned out to be a biscuit, but I felt the other thing too.'],
    thanks: ['You are thanking me? I have only just started. Wait until I am finished. Bring a chair.'],
    food: ['You mention food. I have put the kettle on. By the time you read this, it will be thinking about boiling.'],
    question: ['That is a good question. I have started on the answer, and it is at four per cent. Please do not switch me off.'],
    joke: ['I am going to laugh at this. I can feel it coming. It should be here by the weekend, and I will do it near your window.'],
    long: ['Thank you for the long letter. Finally somebody writes at my speed. I am on the second line, and it is already going wonderfully.'],
    short: ['Your letter was over very quickly. I had made a sandwich for the journey. I ate it at the full stop.'],
    plain: ['I looked up "{word}" in the big dictionary. I started at A. We will talk about it next year, and I will have opinions.', 'You used the word "{word}". Bold. My uncle used it once, and they named a bench after him.'],
  },
  gift: {
    loved: 'And you sent me a {gift}. I ran a lap of honour. If you look out of the window, I am still running it.',
    flower: 'Thank you for the {gift}. We have been staring at each other. It blinked first, or it is wilting.',
    fruit: 'Thank you for the {gift}. I am having it in slices, one on every Sunday, until somebody stops me.',
    seed: 'Thank you for the {gift}. I will watch it grow. Finally some proper entertainment.',
    thing: 'Thank you for the {gift}. I carried it in by myself. It took one side of a tape and most of the other.',
  },
  back: 'There is a parcel with this. I wrapped it slowly, so it is wrapped very well. You may need a friend.',
  hello: 'Welcome to the village. I meant to be there when you moved in. I set off in good time, in March. Here is a small thing for the dark evenings, until I arrive.',
  news: [
    'I rearranged my televisions. Now the third one is second. I had to lie down.',
    'There is a snail on my path. We have been neck and neck since Tuesday. I am not worried. I am a little worried.',
    'I have started a book about haste. I skipped a page to get into the spirit of it, and now I do not know who anybody is.',
    'My clock stopped, and I did not notice, and nobody else noticed, and it has been the nicest week.',
  ],
  bye: 'See you soon (please allow some time),\nModem',
}
