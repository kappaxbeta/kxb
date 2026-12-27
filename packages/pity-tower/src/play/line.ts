import type { XpHost } from '@kxb/xp/host'
import { openSession, type Session } from '../net'

/**
 * The way into a session. Alone that is nothing at all; in a room there is
 * somebody to be and a line to open first. A line that never opens is no reason
 * to look at a loading screen for ever: after a while you get the computer.
 */
const PATIENCE = 9000
export const ALONE = { id: 'me', name: 'YOU' }

export async function dial(host: XpHost, topic: string): Promise<{ session: Session; lost: boolean }> {
  const me = await host.identity.current().catch(() => null)
  if (!me) return { session: openSession(ALONE), lost: true }
  let late = false
  const joined = host.network.join(topic).then((socket) => {
    // Too late to be any use, so it is hung up again.
    if (late) socket.leave()
    return socket
  })
  const waited = new Promise<null>((resolve) => window.setTimeout(() => ((late = true), resolve(null)), PATIENCE))
  const socket = await Promise.race([joined, waited]).catch(() => null)
  return { session: openSession({ id: me.id, name: me.name.toUpperCase().slice(0, 18) }, socket), lost: !socket }
}
