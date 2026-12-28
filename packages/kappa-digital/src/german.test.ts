import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { speak } from '@kxb/tongue'
import { GERMAN } from './german'
import { readHere, SAYINGS } from './net/wire'
import { VOICES, voiceOf } from './play/chats'
import { LINES as HAZE } from './play/haze'
import { onGift, PENS, write } from './play/letters'
import { GERMAN_PENS } from './play/letters/german'
import { GENDER } from './play/letters/german/article'
import { topicOf, wordOf } from './play/letters/topic'
import { BAR_NEWS } from './play/news'
import { LINES as ROBOT } from './play/robot'
import { DANCES } from './scene/dance'
import { STYLE_NAMES } from './scene/room-view'
import { COLOURS, CRITTERS, cropOf, dice, foeOf, nameOf, PAPERS, PLANTS, ROOFTOPS, SHAPES, STAGES, STOCK, THINGS, TRACKS, TREATS, WRAPS, type Item, type Who } from './village'

const PEOPLE = Object.keys(VOICES) as Who[]
beforeEach(() => speak('de'))
afterEach(() => speak('en'))

it('has German for everything that is looked up by what it says', () => {
  speak('en')
  const items: Item[] = [...STOCK, ...Object.keys(PLANTS).map(cropOf), ...Object.keys(TREATS).map((kind): Item => `treat:${kind}`)]
  const said = [
    ...items.map(nameOf), ...Object.values(TREATS).map((one) => one.verb), ...Object.values(SHAPES).map((one) => one.name), ...STAGES.map((one) => one.name), ...ROOFTOPS, ...STYLE_NAMES,
    ...PAPERS, ...WRAPS.map((one) => one.name), ...Object.values(COLOURS).flat().map((one) => one.name), ...Object.keys(CRITTERS).map((one) => one.toUpperCase()), ...Object.values(CRITTERS).map((one) => one.line),
    ...TRACKS, ...DANCES, ...SAYINGS, ...ROBOT, ...Object.values(HAZE).flat(), ...Object.values(BAR_NEWS), 'TREES', 'FLOWERS', 'THINGS', 'SELL',
  ]
  expect(said.filter((one) => !Object.hasOwn(GERMAN, one))).toEqual([])
})

describe('the neighbours in German', () => {
  it('say as much as they do in English, and at the same moments', () => {
    for (const who of PEOPLE) {
      const [english, german] = [VOICES[who], voiceOf(who)]
      expect(german).not.toBe(english)
      expect(german.thanks).toHaveLength(english.thanks.length)
      expect(german.chats.map((one) => one.when)).toEqual(english.chats.map((one) => one.when))
      for (const { say, answers } of german.chats) {
        expect(answers).toHaveLength(2)
        for (const line of [say, ...answers.flat()]) expect(line.length, line).toBeLessThan(135)
      }
    }
  })
  it('write as many letters, with the same gaps in them', () => {
    for (const who of PEOPLE) {
      const [english, german] = [PENS[who], GERMAN_PENS[who]]
      expect([german.hail.length, german.news.length]).toEqual([english.hail.length, english.news.length])
      for (const topic of Object.keys(english.on) as (keyof typeof english.on)[]) {
        expect(german.on[topic]).toHaveLength(english.on[topic].length)
        german.on[topic].forEach((line, index) => expect(line.includes('{word}'), line).toBe(english.on[topic][index].includes('{word}')))
      }
      for (const line of Object.values(german.gift)) expect(line).toMatch(/\{gift\}/i)
      for (const gift of [...STOCK, ...Object.keys(PLANTS).map(cropOf)]) expect(onGift(who, gift)).not.toMatch(/[{}]|undefined/)
      for (const why of ['answer', 'thanks', 'hello', 'news'] as const) {
        const text = write({ who, why, text: 'Das Meer ist heute wunderbar.', gift: why === 'news' || why === 'hello' ? undefined : 'thing:lamp', back: 'seed:rose', roll: dice(5) })
        expect(text).not.toMatch(/[{}]|undefined/)
        expect(text.length).toBeLessThan(900)
        if (why === 'answer') expect(text).toContain('wunderbar')
      }
    }
  })
  it('know a der from a die from a das', () => {
    expect(Object.keys(GENDER).sort()).toEqual([...Object.keys(PLANTS), ...Object.keys(THINGS)].sort())
    const plain = (who: Who, item: Item) => onGift(who, item).replaceAll('\u00AD', '')
    expect(plain('dragon', 'thing:couch')).toStartWith('Danke für das Wellensofa. Es hat')
    expect(plain('turtle', 'seed:tulip')).toStartWith('Danke für den Pixeltulpen-Samen. Ich werde ihm')
    expect(plain('butterfly', 'thing:lamp')).toStartWith('Und DIE MONDLAMPE!')
  })
  it('fight with the same moves under German names', () => {
    for (const who of PEOPLE) {
      const german = foeOf(who, 3)
      speak('en')
      const english = foeOf(who, 3)
      speak('de')
      expect(german.turns.map((one) => one.moves)).toEqual(english.turns.map((one) => one.moves))
      expect(german.talk.sorry).toHaveLength(english.talk.sorry.length)
      expect(german.turns.every((one) => one.name)).toBe(true)
      expect(german.talk.hello).not.toBe(english.talk.hello)
    }
  })
})

it('hears what a German letter is about', () => {
  const said = {
    shout: 'WO IST MEIN SOFA', sorry: 'Das mit dem Zaun tut mir leid', love: 'Ich vermisse dich!', thanks: 'Danke für die Lampe', food: 'Magst du Kuchen?', question: 'Wo schläfst du eigentlich?', joke: 'haha, der war gut',
    short: 'na du', plain: 'Das Meer ist heute wieder lila.',
  }
  for (const [topic, text] of Object.entries(said)) expect(topicOf(text), text).toBe(topic as never)
  expect(topicOf('Ich vergesse nie etwas, versprochen.')).toBe('plain')
  expect(wordOf('na du')).toBe('hallo')
})
it('has a name for whoever gave none', () => {
  const here = { from: 'ann', kind: 'dragon', colour: '', place: 'out', x: 0, y: 0, z: 0, face: 0, pose: 'idle', dance: 0 }
  expect(readHere({ ...here, name: 'A stranger' })?.name).toBe('Jemand Fremdes')
  expect(readHere(here)?.name).toBe('Jemand')
})
