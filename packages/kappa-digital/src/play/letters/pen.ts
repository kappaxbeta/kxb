/** What a letter from the player was about, as far as anybody here can tell. */
export type Topic = 'shout' | 'sorry' | 'love' | 'thanks' | 'food' | 'question' | 'joke' | 'long' | 'short' | 'plain'

/** How somebody writes. `{word}` is the longest word of the letter they are answering. */
export interface Pen {
  hail: readonly string[]
  on: Record<Topic, readonly string[]>
  /** About a present: one they love, or else by what it is. */
  gift: Record<'loved' | 'flower' | 'fruit' | 'seed' | 'thing', string>
  /** There is something wrapped up with this letter. */
  back: string
  hello: string
  news: readonly string[]
  bye: string
}
