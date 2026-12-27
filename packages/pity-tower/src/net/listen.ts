import type { XpSocket } from '@kxb/xp/host'
import { askWhole, carryOut, setPace, start, takeWhole, tellWhole, type Session } from './session'
import { ASK, BEAT, EVERYBODY, HELLO, readAsk, readBeat, readHello, readWhole, WHOLE } from './wire'

/** Everything the other machine can say, and what is done about it. */
export function listen(session: Session, socket: XpSocket): (() => void)[] {
  const { me } = session
  return [
    socket.on(HELLO, (raw) => {
      const hello = readHello(raw)
      if (!hello || hello.from === me.id) return
      // Somebody new: say who is here at once, rather than when it is next time to.
      if (!session.peers.has(hello.from)) session.helloAt = 0
      const { from, ...rest } = hello
      session.peers.set(from, { ...rest, heardAt: session.clock })
    }),
    socket.on(BEAT, (raw) => {
      const beat = readBeat(raw && structuredClone(raw))
      if (!beat || beat.from === me.id || session.keeping) return
      const peer = session.peers.get(beat.from)
      if (peer) peer.heardAt = session.clock
      // Of another night than the one in hand: the hello or the whole of it is on its way.
      if (beat.night !== session.night) return
      if (beat.from !== session.keeper) {
        // The clock has changed hands. Fine if this is the very next beat; otherwise we have missed something.
        session.keeper = beat.from
        if (beat.n !== session.heard + 1) session.heard = beat.n - 2
      }
      if (beat.n <= session.heard) return
      // One went missing, and with it perhaps something somebody did.
      if (beat.n !== session.heard + 1 && !session.waiting) askWhole(session)
      session.heard = beat.n
      session.beats.push(beat)
      if (session.beats.length > 200) session.beats.shift()
    }),
    socket.on(ASK, (raw) => {
      const ask = readAsk(raw)
      if (!ask || ask.from === me.id || !session.keeping) return
      const peer = session.peers.get(ask.from)
      if (ask.whole) tellWhole(session, ask.from)
      // Only somebody at the table may touch anything: a third person in the room is watching.
      const side = session.game?.chairs.findIndex((one) => one.person === ask.from) ?? -1
      const plays = side === 0 || side === 1
      if (ask.command && plays) carryOut(session, side, ask.command)
      if (plays && (ask.paused !== undefined || ask.speed !== undefined)) setPace(session, { paused: ask.paused, speed: ask.speed })
      const between = session.game === null || (session.game.winner !== null && plays)
      if (ask.start && peer && between) start(session, ask.start, { id: ask.from, name: peer.name })
    }),
    socket.on(WHOLE, (raw) => {
      const whole = readWhole(raw)
      if (!whole || whole.from === me.id || session.keeping || (whole.to !== me.id && whole.to !== EVERYBODY)) return
      takeWhole(session, whole.from, whole)
    }),
  ]
}
