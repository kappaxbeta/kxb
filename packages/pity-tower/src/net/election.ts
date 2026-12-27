import { askWhole, here, SETTLE, SILENT, type Session } from './session'

/**
 * Who keeps the clock. Whoever already does; failing that whoever has seen the
 * most of the night, and between equals the lowest id - which both machines can
 * work out without asking.
 */
export function elect(session: Session, dt: number): void {
  // Back from a sleep: listen before claiming anything. Somebody may have carried on.
  if (dt > SILENT) {
    session.settled = false
    session.keeping = false
    session.helloAt = 0
    session.settleAt = session.clock + SETTLE
    for (const peer of session.peers.values()) peer.heardAt = session.clock
  }
  if (!session.settled) {
    if (session.clock < session.settleAt) return
    session.settled = true
  }
  const tick = session.game?.tick ?? 0
  /** Whether they have a better claim than I do. */
  const ahead = (id: string, one: { night: number; tick: number }) => one.night > session.night || (one.night === session.night && (one.tick > tick || (one.tick === tick && id < session.me.id)))
  const others = here(session)
  const keeper = others.find(([, one]) => one.keeping)
  if (session.keeping) {
    // Two of us think so. One steps back, and takes the other's word for everything.
    if (keeper && ahead(...keeper)) {
      session.keeping = false
      session.keeper = keeper[0]
      if (keeper[1].night > 0) askWhole(session)
    }
    return
  }
  if (keeper) {
    const behind = keeper[1].night > session.night || (keeper[1].night > 0 && session.game === null)
    if ((session.waiting && session.clock > session.askAt) || (behind && !session.waiting)) askWhole(session)
    return
  }
  if (others.some(([id, one]) => one.settled && ahead(id, one))) return
  session.keeping = true
  session.waiting = false
  session.beats = []
  session.n = Math.max(session.n, session.heard)
  session.helloAt = 0
}
