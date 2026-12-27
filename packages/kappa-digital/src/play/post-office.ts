import { deliver, have, NAMES, nameOf, neighbours, post, present, readLetter, tear, unwrap, WRAPS, type Item, type Who } from '../village'
import { onGift, write } from './letters'
import type { Office } from './office'

/** The letter that is being written. It waits here while its writer goes and picks a flower to put in. */
export interface Draft {
  to: Who
  text: string
  gift: Item | null
  wrap: number
  paper: number
}
export const blank = (to: Who): Draft => ({ to, text: '', gift: null, wrap: 0, paper: 0 })

/** Writing, sending, receiving and unwrapping. */
export class PostOffice {
  private since = 0

  constructor(private office: Office) {}

  draft(part: Partial<Draft>): void {
    this.office.show({ draft: { ...this.office.read().draft, ...part } })
  }
  send(): void {
    const { office } = this
    const { draft } = office.read()
    if (!post(office.village(), draft.to, draft.text, draft.gift ?? undefined, Date.now())) {
      office.sound.play('no')
      return
    }
    office.empty()
    office.sound.play('post')
    office.burst('#ffffff', 26)
    office.show({ draft: blank(draft.to), panel: null })
    office.changed()
    office.say(`On its way to ${NAMES[draft.to]}. The answer comes to your mailbox.`)
  }
  /** Hands a present to whoever is being talked to. */
  hand(item: Item): void {
    const { office } = this
    const { talk } = office.read()
    if (!talk || !present(office.village(), talk.who, item, Date.now())) return office.sound.play('no')
    office.empty()
    office.sound.play('tear')
    office.burst(WRAPS[0].paper, 34)
    office.show({ talk: { ...talk, line: onGift(talk.who, item), answers: [], wish: null, granted: false } })
    office.changed()
  }

  open(id: number | null): void {
    if (id !== null) {
      readLetter(this.office.village(), id)
      this.office.sound.play('open')
    }
    this.office.show({ letter: id, found: null })
    if (id !== null) this.office.changed()
  }
  unwrap(id: number): void {
    const { office } = this
    const item = unwrap(office.village(), id)
    if (!item) return
    office.sound.play('tear')
    office.burst('#fffb96', 40)
    office.show({ found: item })
    office.changed()
  }
  tear(id: number): void {
    const { office } = this
    const gift = office.village().mail.find((one) => one.id === id)?.gift
    tear(office.village(), id)
    office.sound.play('close')
    office.show({ letter: null, found: null })
    office.changed()
    if (gift) office.say(`The ${nameOf(gift)} inside is in your pockets.`)
  }
  /** Writes back to whoever wrote. */
  reply(who: Who): void {
    this.draft({ to: who })
    this.office.show({ letter: null, found: null })
  }

  /** Looks once a second whether something has come. */
  update(dt: number): void {
    this.since += dt
    if (this.since < 1) return
    this.since = 0
    const { office } = this
    const came = deliver(office.village(), Date.now(), write)
    if (came.length === 0) return
    office.sound.play('post')
    office.changed()
    const from = [...new Set(came.map((one) => NAMES[one.from]))].join(' and ')
    office.say(`You have mail from ${from}${came.some((one) => one.gift) ? ', and there is a parcel' : ''}.`)
  }
  /** Whoever moves in as somebody else has other neighbours. */
  address(): void {
    const { draft } = this.office.read()
    const people = neighbours(this.office.village().me.kind)
    const gift = draft.gift && have(this.office.village(), draft.gift) > 0 ? draft.gift : null
    if (!people.includes(draft.to) || gift !== draft.gift) this.draft({ to: people.includes(draft.to) ? draft.to : people[0], gift })
  }
}
