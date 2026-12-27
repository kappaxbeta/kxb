'use client'

import { useEffect, useState } from 'react'
import type { XpHost, XpSocket } from '@kxb/xp/host'
import { closeSession, openSession, type Session } from '../net'
import type { Settings } from '../rules'

/**
 * A session, opened once and closed on the way out.
 *
 * Alone it is there on the first render. In a room there is somebody to be and
 * a line to open first, both of which take a moment, so it is null until then.
 * And a line that never opens - a wifi that swallows sockets, a room that says
 * no - is not a reason to look at a loading screen for ever: after a while you
 * get the bots, and `lost` so the cover can say so.
 */

const PATIENCE = 9000

type Opened = { session: Session | null; lost: boolean }

/** The line to the room, or null if it took too long. One that opens after that is hung up again. */
async function line(host: XpHost, topic: string): Promise<XpSocket | null> {
  let late = false
  const joined = host.network.join(topic).then((socket) => {
    if (late) socket.leave()
    return socket
  })
  const waited = new Promise<null>((resolve) =>
    window.setTimeout(() => {
      late = true
      resolve(null)
    }, PATIENCE),
  )
  try {
    return await Promise.race([joined, waited])
  } catch {
    return null
  }
}

export function useSession(options: { seed: number; settings: Settings; host: XpHost | null; topic: string }): Opened {
  const { seed, settings, host, topic } = options
  const [opened, setOpened] = useState<Opened>(() => ({ session: host ? null : openSession({ seed, settings }), lost: false }))

  useEffect(() => {
    if (!host) return
    let session: Session | null = null
    let gone = false
    void (async () => {
      const me = await host.identity.current()
      const socket = me ? await line(host, topic) : null
      if (gone) {
        socket?.leave()
        return
      }
      session = openSession({
        seed,
        settings,
        ...(socket ? { socket } : {}),
        ...(me ? { me: { id: me.id, name: me.name } } : {}),
      })
      setOpened({ session, lost: !socket })
    })()
    return () => {
      gone = true
      if (session) closeSession(session)
    }
    // The seed and settings are only what a room starts with; after that the room says.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, topic])

  return opened
}
