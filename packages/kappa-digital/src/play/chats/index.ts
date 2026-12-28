import { spoken } from '@kxb/tongue'
import type { Who } from '../../village'
import { butterfly } from './butterfly'
import type { Chat, Moment, Voice } from './chat'
import { cowgirl } from './cowgirl'
import { dragon } from './dragon'
import { GERMAN_VOICES } from './german'
import { turtle } from './turtle'

export type { Chat, Moment } from './chat'
export const VOICES: Record<Who, Voice> = { dragon, turtle, butterfly, cowgirl }
const german = (who: Who): Voice => ({ ...GERMAN_VOICES[who], chats: GERMAN_VOICES[who].chats.map((one, index) => ({ ...one, when: VOICES[who].chats[index]?.when })) })
const GERMAN: Record<Who, Voice> = { dragon: german('dragon'), turtle: german('turtle'), butterfly: german('butterfly'), cowgirl: german('cowgirl') }
export const voiceOf = (who: Who): Voice => (spoken() === 'de' ? GERMAN : VOICES)[who]

/** Remembers what has been said, so that nobody tells the same joke twice until they have told all of them. */
export class Chatter {
  private said = new Map<Who, Set<Chat>>()
  private met = new Set<Who>()

  next(who: Who, moment: Omit<Moment, 'first'>): Chat {
    const said = this.said.get(who) ?? new Set<Chat>()
    this.said.set(who, said)
    const now: Moment = { ...moment, first: !this.met.has(who) }
    this.met.add(who)
    const { chats } = voiceOf(who)
    const fresh = chats.filter((chat) => !said.has(chat))
    // What fits this very moment comes first, then the ones that always do.
    const chat = fresh.find((one) => one.when?.(now)) ?? fresh.find((one) => !one.when)
    if (chat) {
      said.add(chat)
      return chat
    }
    said.clear()
    return this.next(who, moment)
  }
}
