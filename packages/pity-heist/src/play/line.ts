import type { XpHost, XpSocket } from '@kxb/xp/host'

/**
 * The line to the room, or null if it took too long. One that opens after that
 * is hung up again. A busy server says no after five seconds and is asked once more a
 * second later, so this is long enough for it to say no three times.
 */
const PATIENCE = 20000

export async function openLine(host: XpHost, topic: string): Promise<XpSocket | null> {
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

/** A line with nobody on it, for the museum behind the cover. */
export const deafSocket = (): XpSocket => ({ send: () => {}, on: () => () => {}, peers: () => [], onPeers: () => () => {}, leave: () => {} })
