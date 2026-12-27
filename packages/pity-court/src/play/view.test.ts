import { describe, expect, test } from 'bun:test'
import { memoryHost, memoryNetwork } from '@kxb/xp/host'
import { advance, openSession, type Session } from '../net'
import { handIn, vote, type Phase } from '../rules'
import { court, until } from '../rules/testing'
import { readView } from './view'

/** Ann's screen, at a point in a case where everybody has written. */
async function screen(phase: Phase): Promise<Session> {
  const socket = await memoryHost({ player: { id: 'ann', name: 'ANN' }, network: memoryNetwork() }).network.join('t')
  const session = openSession({ me: { id: 'ann', name: 'ANN' }, socket, seed: 1 })
  const at = court(['ann', 'bob', 'cat'])
  until(at, 'writing')
  for (const id of ['ann', 'bob', 'cat']) handIn(at, id, [`said by ${id}`])
  if (phase !== 'writing') until(at, phase, () => at.phase === 'voting' && vote(at, 'cat', at.trial!.excuses.findIndex((one) => one.by === 'bob')))
  session.court = at
  advance(session, 0.01)
  return session
}
const none = new Set<string>()

describe('what a screen is told', () => {
  test('while people write: only that something was handed in', async () => {
    const view = readView(await screen('writing'), none)
    expect(view.exhibits).toEqual([])
    expect(view.people.every((one) => one.done)).toBe(true)
    expect(JSON.stringify(view)).not.toContain('said by')
  })

  test('while they read and vote: every excuse, and nobody’s name', async () => {
    for (const phase of ['reading', 'voting'] as const) {
      const view = readView(await screen(phase), none)
      expect(view.exhibits).toHaveLength(3)
      expect(view.exhibits.every((one) => one.by === null)).toBe(true)
      expect(view.exhibits.filter((one) => one.mine)).toHaveLength(1)
    }
  })

  test('at the verdict: who wrote what', async () => {
    const view = readView(await screen('verdict'), none)
    expect(view.exhibits.map((one) => one.text)).toEqual(view.exhibits.map((one) => `said by ${one.by!.id}`))
    expect(view.verdict!.earned.bob).toBe(1)
  })

  test('somebody hidden stays hidden, also on the last page', async () => {
    const session = await screen('verdict')
    const view = readView(session, new Set(['bob']))
    expect(JSON.stringify(view)).not.toContain('said by bob')
    expect(view.best).toBeNull()
    expect(readView(session, none).best?.text).toBe('said by bob')
  })
})
