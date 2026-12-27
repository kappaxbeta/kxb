import { describe, expect, it } from 'bun:test'
import { FACES, faceOf, isPity, ofKind, PITY_KINDS, STARTING_DECK } from '../cards'
import { RIVALS } from '../rivals'
import { botTurn, playOut } from './bot'
import { act, begin, canPlay, incoming, scoreOf, type Command, type Run } from './index'

/** A run with this exact hand, and nerve to play it. */
function holding(ids: string[], change: (run: Run) => void = () => {}): Run {
  const run = begin(1)
  run.fight.hand = ids.map((id) => ({ uid: run.next++, id }))
  run.fight.you.nerve = 9
  change(run)
  return run
}
const play = (run: Run, id: string) => act(run, { do: 'play', uid: run.fight.hand.find((card) => card.id === id)!.uid }).run
const then = (run: Run, ...commands: Command[]) => commands.reduce((now, command) => act(now, command).run, run)

describe('a turn', () => {
  it('opens with five cards and three nerve, and playing costs nerve', () => {
    const run = begin(7)
    expect(run.fight.hand).toHaveLength(5)
    expect(run.fight.you.nerve).toBe(3)
    const poke = run.fight.hand.find((card) => card.id === 'poke')!
    const after = act(run, { do: 'play', uid: poke.uid }).run
    expect(after.fight.you.nerve).toBe(2)
    expect(after.fight.them.hp).toBe(run.fight.them.hp - 6)
    expect(run.fight.hand).toHaveLength(5)
  })

  it('refuses a card you cannot pay for, or do not have', () => {
    const run = holding(['deus-ex'], (r) => (r.fight.you.nerve = 1))
    expect(canPlay(run, run.fight.hand[0].uid)).toBe(false)
    expect(act(run, { do: 'play', uid: run.fight.hand[0].uid }).run).toEqual(run)
    expect(act(run, { do: 'play', uid: 9999 }).run).toEqual(run)
  })

  it('does what the rival said it would, less your guard', () => {
    const run = play(holding(['flinch']), 'flinch')
    const coming = incoming(run)
    const after = act(run, { do: 'end' }).run
    expect(after.fight.you.hp).toBe(run.fight.you.max - (coming - 5))
    expect(after.fight.you.guard).toBe(0)
    expect(after.fight.turn).toBe(2)
  })

  it('counts every card in the deck, wherever it is', () => {
    let run = begin(3)
    for (let i = 0; i < 6 && run.stage.at === 'fight'; i++) {
      const { draw, hand, used, played } = run.fight
      const own = [...draw, ...hand, ...used, ...played].filter((card) => run.deck.some((one) => one.uid === card.uid))
      expect(own).toHaveLength(run.deck.length)
      run = act(run, { do: 'end' }).run
    }
  })

  it('ends, even with a deck of free cards that draw', () => {
    let run = begin(1)
    run.deck = Array.from({ length: 6 }, () => ({ uid: run.next++, id: 'whip-round' }))
    run = then(run, { do: 'lie-down' }, { do: 'skip' })
    let played = 0
    while (run.fight.hand.length > 0 && played < 100) {
      run = act(run, { do: 'play', uid: run.fight.hand[0].uid }).run
      played++
    }
    expect(played).toBe(6)
  })
})

describe('the words on the cards', () => {
  it('guilt softens every hit and wears off by one', () => {
    const run = play(holding(['sigh']), 'sigh')
    expect(incoming(run)).toBe(incoming(begin(1)) - 2)
    expect(act(run, { do: 'end' }).run.fight.them.guilt).toBe(1)
  })

  it('static goes past guard, fades, and can finish a rival', () => {
    const run = play(holding(['dial-tone'], (r) => (r.fight.them.guard = 50)), 'dial-tone')
    const after = act(run, { do: 'end' }).run
    expect(after.fight.them.hp).toBe(run.fight.them.hp - 4)
    expect(after.fight.them.static).toBe(3)
    const last = act({ ...run, fight: { ...run.fight, them: { ...run.fight.them, hp: 3 } } }, { do: 'end' }).run
    expect(last.stage.at).toBe('won')
  })

  it('hype is in every hit, and counts once per hit', () => {
    const run = play(holding(['main-character', 'double-tap']), 'main-character')
    expect(play(run, 'double-tap').fight.them.hp).toBe(run.fight.them.hp - 20)
  })

  it('the cards about losing grow with losing', () => {
    const at = (losses: number) => play(holding(['victim-card'], (r) => (r.losses = losses)), 'victim-card').fight.them.hp
    expect(at(0) - at(3)).toBe(15)
    const hurt = holding(['refund'], (r) => (r.fight.you.taken = 10))
    expect(play(hurt, 'refund').fight.them.hp).toBe(hurt.fight.them.hp - 22)
  })

  it('a card that costs health never costs the last of it', () => {
    const run = play(holding(['overtime'], (r) => (r.fight.you.hp = 2)), 'overtime')
    expect(run.fight.you.hp).toBe(1)
    expect(run.stage.at).toBe('fight')
  })
})

describe('pity, at three sizes', () => {
  it('being hit makes the crowd throw a card, and it waits in your hand', () => {
    const run = holding(['overtime'], (r) => (r.fight.you.pity = 10))
    const after = play(run, 'overtime')
    const thrown = after.fight.hand[0]
    expect(faceOf(thrown.id).kind).toBe('crowd')
    expect(after.fight.you.pity).toBe(1)
    expect(act(after, { do: 'end' }).run.fight.hand).toContainEqual(thrown)
  })

  it('losing a fight offers cards no win ever would, and costs dignity', () => {
    const run = act(begin(5), { do: 'lie-down' }).run
    expect(run.dignity).toBe(4)
    expect(run.stage.at).toBe('lost')
    if (run.stage.at !== 'lost') return
    expect(run.stage.offer).toHaveLength(3)
    for (const id of run.stage.offer) expect(isPity(faceOf(id).kind)).toBe(true)
    const after = act(run, { do: 'take', id: run.stage.offer[0] }).run
    expect(after.deck).toHaveLength(STARTING_DECK.length + 1)
    expect(after.stage.at).toBe('fight')
    expect(after.rung).toBe(0)
  })

  it('a rival you hardly scratched is sorrier; one you hurt stays hurt', () => {
    const lay = act(holding([]), { do: 'lie-down' }).run
    const close = act(holding([], (r) => (r.fight.them.hp = 4)), { do: 'lie-down' }).run
    expect(lay.stage).toMatchObject({ sorry: 2 })
    expect(close.stage).toMatchObject({ sorry: 0 })
    expect(lay.left).toBe(RIVALS[0].health)
    expect(close.left).toBe(4 + (RIVALS[0].health - 4) / 2)
    expect(act(close, { do: 'skip' }).run.fight.them.hp).toBe(close.left)
  })

  it('the last of your dignity ends the run, and one card may be kept', () => {
    let run = begin(9)
    for (let i = 0; i < 5; i++) {
      run = act(run, { do: 'lie-down' }).run
      if (run.stage.at === 'lost') run = act(run, { do: 'take', id: run.stage.offer[0] }).run
    }
    expect(run.stage.at).toBe('over')
    if (run.stage.at !== 'over') return
    const [first, second] = run.stage.offer
    const kept = then(run, { do: 'take', id: first }, { do: 'take', id: second })
    expect(kept.stage).toMatchObject({ kept: first })
    expect(begin(10, [first]).deck.map((card) => card.id)).toEqual([...STARTING_DECK, first])
  })
})

describe('winning', () => {
  const won = () => play(holding(['deus-ex'], (r) => (r.fight.them.hp = 5)), 'deus-ex')

  it('gives an ordinary card and the next rival', () => {
    const run = won()
    expect(run.stage.at).toBe('won')
    if (run.stage.at !== 'won') return
    for (const id of run.stage.offer) expect(faceOf(id).kind).toBe('plain')
    const after = act(run, { do: 'take', id: run.stage.offer[1] }).run
    expect(after.rung).toBe(1)
    expect(after.fight.you.hp).toBe(after.fight.you.max)
    expect(after.fight.them.hp).toBe(RIVALS[1].health)
  })

  it('or takes a card out of the deck', () => {
    const run = won()
    const after = act(run, { do: 'tidy', uid: run.deck[0].uid }).run
    expect(after.deck).toHaveLength(run.deck.length - 1)
    expect(after.rung).toBe(1)
  })

  it('refuses a card that was not offered', () => {
    const run = won()
    expect(act(run, { do: 'take', id: 'plot-armor' }).run).toEqual(run)
  })

  it('at the top is the end, and dignity left is worth points', () => {
    const run = play(
      holding(['deus-ex'], (r) => {
        r.rung = 8
        r.fight.them.hp = 5
        r.dignity = 2
      }),
      'deus-ex',
    )
    expect(run.stage.at).toBe('champion')
    expect(scoreOf(run)).toBe(10_000)
  })
})

describe('a run', () => {
  it('is plain JSON, and one loaded half way plays on the same', () => {
    let run = begin(21)
    for (let i = 0; i < 12; i++) run = run.stage.at === 'fight' ? botTurn(run) : act(run, { do: 'skip' }).run
    const loaded = JSON.parse(JSON.stringify(run)) as Run
    expect(loaded).toEqual(run)
    expect(playOut(loaded)).toEqual(playOut(run))
  })

  it('is the same run twice from the same seed, and another from another', () => {
    expect(playOut(begin(4))).toEqual(playOut(begin(4)))
    expect(begin(4).fight.hand.map((c) => c.id)).not.toEqual(begin(6).fight.hand.map((c) => c.id))
  })

  it('tells what happened, blow by blow, ending where the run ends', () => {
    const { run, beats } = act(begin(2), { do: 'end' })
    expect(beats.map((beat) => beat.what.type)).toEqual(expect.arrayContaining(['move', 'hit', 'turn', 'draw']))
    expect(beats.at(-1)!.run).toEqual(run)
  })
})

describe('the content', () => {
  it('has no two cards with one id, and three to offer of every kind that is offered', () => {
    expect(new Set(FACES.map((face) => face.id)).size).toBe(FACES.length)
    for (const kind of ['plain', ...PITY_KINDS] as const) expect(ofKind(kind).length).toBeGreaterThanOrEqual(3)
  })

  it('is nine rivals, three to an act, with a boss at the end of each', () => {
    expect(RIVALS.map((rival) => rival.act)).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3])
    expect(RIVALS.map((rival) => Boolean(rival.boss))).toEqual([false, false, true, false, false, true, false, false, true])
  })
})
