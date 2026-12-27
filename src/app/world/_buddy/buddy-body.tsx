'use client'

import { useFrame } from '@react-three/fiber'
import { Suspense, useRef, useState } from 'react'
import type * as THREE from 'three'
import { buddySaid, useBuddy } from '@/app/world/_buddy/buddy-store'
import { clipFor, follow, type Standing } from '@/app/world/_buddy/follow'
import { GridbotModel } from '@/app/world/_buddy/gridbot-model'
import { type TellyClip, TellyModel } from '@/app/world/_buddy/telly-model'
import { ChatBubble } from '@/app/world/_canvas/chat-bubble'
import { Nameplate } from '@/app/world/_canvas/nameplate'
import { BUDDIES, type BuddyId } from '@/domain/buddy/persona'

/**
 * A buddy at your side.
 *
 * Where he walks is ./follow, which the phone shares.
 *
 * Purely local: nothing here is sent anywhere. See ./buddy-store.
 */

export function BuddyBody({
  who = 'telly',
  playerRef,
  headingRef,
  eyeHeight,
  dancing = false,
}: {
  who?: BuddyId
  /** The player's eye. Feet are `eyeHeight` below it. */
  playerRef: React.RefObject<THREE.Vector3>
  /** Which way the player faces, flat. */
  headingRef: React.RefObject<THREE.Vector3>
  eyeHeight: number
  /** Dance when you dance. */
  dancing?: boolean
}) {
  const group = useRef<THREE.Group>(null)
  const [clip, setClip] = useState<TellyClip>('idle')

  /** Null until the first frame, which places him without walking him in. */
  const at = useRef<Standing | null>(null)

  useFrame((_, delta) => {
    const node = group.current
    const player = playerRef.current
    const facing = headingRef.current
    if (!node || !player || !facing) return

    const { here, speed } = follow(at.current, player, player.y - eyeHeight, facing, delta)
    at.current = here
    node.position.set(here.x, here.y, here.z)
    node.rotation.y = here.yaw

    const next = clipFor(speed, dancing)
    if (next !== clip) setClip(next)
  })

  return (
    <group ref={group}>
      <Suspense fallback={null}>
        {/* Keyed, so a swap is a new body with its own mixer - see `AvatarModel`. */}
        {BUDDIES[who].rig === 'gridbot' ? (
          <GridbotModel key={who} model={BUDDIES[who].model} clip={clip} />
        ) : (
          <TellyModel key={who} model={BUDDIES[who].model} clip={clip} />
        )}
      </Suspense>
      <Nameplate name={BUDDIES[who].name} height={1.95} />
      <ChatBubble state={buddySaid} height={2.6} />
    </group>
  )
}

/**
 * The body, only while he is out.
 *
 * Its own component so the scene does not have to re-render to call him: the
 * store answers here, inside the canvas, and nothing above it changes.
 */
export function Buddy(props: React.ComponentProps<typeof BuddyBody>) {
  const { out, who } = useBuddy()
  return out ? <BuddyBody {...props} who={who} /> : null
}
