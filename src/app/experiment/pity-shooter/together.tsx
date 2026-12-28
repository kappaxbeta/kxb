'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { PityShooter } from '@kxb/pity-shooter'
import { t } from '../_room/german'
import { realtimeHost } from '@/app/xp/_hosts/realtime'

/**
 * The game's own page, with a line to other people when there is a room.
 *
 * The room id is the invitation, so opening a room is only making one up and
 * going there - nothing is written down anywhere, and a room nobody is in is
 * not a thing that exists.
 */

const never = () => () => {}

function openRoom(): void {
  const url = new URL(window.location.href)
  url.searchParams.set('room', crypto.randomUUID())
  window.location.assign(url)
}

export function Together({ seed, me, room }: { seed: number; me: { id: string; name: string } | null; room: string | null }) {
  const host = useMemo(() => (me && room ? realtimeHost(me, room) : null), [me, room])
  const origin = useSyncExternalStore(never, () => window.location.origin, () => null)
  const invite = room && origin ? `${origin}/experiment/pity-shooter?room=${encodeURIComponent(room)}` : null
  return (
    <PityShooter
      seed={seed}
      host={host}
      topic={room ?? ''}
      invite={invite}
      onTogether={me && !room ? openRoom : undefined}
      notice={me ? null : room ? t('You were sent a room. Sign in and open the link again to join it.') : t('Sign in to play with friends.')}
    />
  )
}
