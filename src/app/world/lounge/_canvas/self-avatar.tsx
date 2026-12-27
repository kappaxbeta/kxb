'use client'

import { useFrame } from '@react-three/fiber'
import { Suspense, useRef, useState } from 'react'
import * as THREE from 'three'
import { BodyModel } from '@/app/world/lounge/_canvas/body-model'
import { KICK_LUNGE_DURATION, kickLunge } from '@/app/world/lounge/_sim/combat'
import { gaitOver } from '@/app/world/lounge/_sim/gait'
import { EYE_HEIGHT } from '@/app/world/lounge/_sim/physics'
import { MAX_DELTA } from '@/app/world/lounge/_scene/scene-types'
import { useSceneRefs } from '@/app/world/lounge/_scene/scene-refs'
import { ChatBubble } from '@/app/world/_canvas/chat-bubble'
import { EmoteBubble } from '@/app/world/_canvas/emote-bubble'
import type { PlateTone } from '@/app/world/_canvas/nameplate'
import { PartyGlow, usePartyColour } from '@/app/world/_canvas/party-glow'
import { AvatarPlaceholder } from '@/app/world/_canvas/rainbow'
import { newGlitch } from '@/app/world/_canvas/body-shader'
import { glitchPreviewing } from '@/app/world/_stores/glitch-store'
import { TeamRing } from '@/app/world/_canvas/team-ring'
import { FaceCircle } from '@/app/world/_canvas/face-circle'
import { useLocalFace } from '@/app/world/_stores/face-store'
import type { Gait } from '@/domain/lounge/avatars'
import type { BodyClip } from '@/domain/lounge/body-clips'
import { HeldThing } from '@/app/world/lounge/_canvas/held-thing'
import type { HoldSpec } from '@/domain/thingiverse/hold'

/**
 * The avatar gets its own scratch, rather than borrowing the controller's.
 *
 * Both run inside useFrame and neither holds a value across frames, so sharing
 * would work today - and would break silently the first time somebody reordered
 * the components or read the vector after an await. Two vectors is cheaper than
 * that bug.
 */
const AVATAR_FORWARD = new THREE.Vector3()

/**
 * Which way the animals face in model space.
 *
 * The pack faces +Z, so turning to look along a direction is a plain
 * atan2(x, z) with no half-turn correction. Verified by eye rather than from the
 * glTF - nothing in the file records which end is the front.
 */
const AVATAR_FACING_OFFSET = 0

/**
 * You, as seen from behind.
 *
 * The gait is read from the player's actual displacement rather than from the
 * key state, which means it needs no plumbing into the controller and works
 * identically for a thumbstick, a keyboard, or anything added later. If you
 * moved, you are walking - that is the whole rule.
 *
 * **Mounted below <PlayerControls>, and it has to be.** Frame callbacks run in
 * the order they were mounted, so a body above its controller is drawn where the
 * player was last frame, under a camera that is already at this one. The gap is
 * speed times frame time, so every uneven frame slides the body about on screen
 * - which on a phone, where frames are never even, is a jiggle that never stops.
 * `body-after-controls.test.ts` holds every scene to it.
 *
 * Clip changes go through React state, but only on a change, following the same
 * discipline as <Targeting>: setting state every frame would re-render the scene
 * sixty times a second.
 */
export function SelfAvatar({
  model,
  holding,
  tone,
  visible,
  dancing,
  posing = null,
  pose = null,
  party,
  partyHost,
  down = false,
}: {
  model: string
  /** Our own side, in a match that has them. */
  tone?: PlateTone
  visible: boolean
  dancing: boolean
  /**
   * A clip a *thing* is making the body play, or null for its own gait.
   *
   * Sitting in a chair, pulling a lever, whatever the blueprint's `use` block
   * names. It overrides the gait outright rather than blending with it, which
   * is the honest shape: somebody in a chair is not also walking, and the speed
   * the gait is computed from is zero anyway while the body is pinned to a seat.
   *
   * Narrower than what a blueprint may name - a `UseSpec` clip is any string,
   * because which clips exist is the body's business and this app has two kinds
   * of body. The scene is what maps a name onto the four every body has or the
   * six seats a skin has (`asBodyClip`); a name it does not recognise arrives
   * here as null and the body stands there.
   */
  posing?: BodyClip | null
  /**
   * A clip the space made, built by the scene and handed down ready to play.
   *
   * Beside `posing` rather than folded into it, because the two are resolved in
   * different places and only one of them can be: a pack clip is one of four
   * names this rig carries, and a space clip is an object nobody can name their
   * way to. See `BodyModel.pose`.
   */
  pose?: THREE.AnimationClip | null
  /** Our own id while the lights are on, null otherwise. It picks the hue. */
  party: string | null
  /** Whether we are the one who started it, and so cycle rather than sit still. */
  partyHost: boolean
  /**
   * Knocked out. The body tips over and lies where it fell until we are back
   * up - the same fall everybody else already sees us take (a peer's body in
   * multiplayer.tsx). Standing upright at zero health read, in third person
   * and the mirror, as the knockout not having happened.
   */
  down?: boolean
  /**
   * What is in your hand, resolved to something drawable, or nothing.
   *
   * Resolved outside rather than read from the pocket here, because turning a
   * word into a model needs the *shelf* - which belongs to `use-things`, out
   * beyond the Canvas. This component is handed the answer, exactly as it is
   * handed a clip the space made.
   */
  holding?: { model: string; hold: HoldSpec; scale: number } | null
}) {
  const { playerRef, headingRef, stepLagRef, kickLungeRef, selfEmoteRef, selfSaidRef } = useSceneRefs()

  const group = useRef<THREE.Group>(null)
  /** Inside the turned group, so the fall is backwards along our own facing. */
  const tip = useRef<THREE.Group>(null)
  const previous = useRef(new THREE.Vector3())
  const gait = useRef<Gait | null>(null)
  const [clip, setClip] = useState<BodyClip>('idle')
  /**
   * What the feet do while dancing on the move. Null on the spot, and null
   * whenever the clip is not the dance - see `BodyModel.feet`.
   */
  const [feet, setFeet] = useState<Gait | null>(null)

  /**
   * Our own glitch, which only the test button ever switches on.
   *
   * Nothing measures our own link from here - the buffers measure the people
   * we hear, and we do not hear ourselves - so this is not a reading of
   * anything. It is the rail's test button, putting the effect on *you* and
   * nobody else, so the person pressing it sees it in the mirror without the
   * room's peers being made to look broken. Same shape as a peer's: uniforms
   * in a ref, written per frame, and one state flag for whether the shader is
   * worn at all.
   */
  const glitchRef = useRef(newGlitch(0.5))
  const [glitching, setGlitching] = useState(false)

  // Held whether or not there is a party on: it is one Color and a sine, and a
  // hook cannot be called conditionally. What `party` decides is who reads it.
  const partyColour = usePartyColour(party ?? 'you', partyHost)

  /** Our own picture, when the switch in the HUD is on. See `face-store`. */
  const selfFace = useLocalFace()

  useFrame(({ clock }, delta) => {
    const node = group.current
    if (!node) return

    const player = playerRef.current

    // Gait first, so it keeps updating while the body is hidden - stepping into
    // first person and back out should not catch the avatar mid-pose.
    const travelled = Math.hypot(player.x - previous.current.x, player.z - previous.current.z)
    previous.current.copy(player)

    const stepping = gaitOver(travelled, Math.min(delta, MAX_DELTA), gait.current)
    gait.current = stepping
    const next: BodyClip = posing ? posing : dancing ? 'dance' : (stepping ?? 'idle')
    if (next !== clip) setClip(next)
    // The legs keep stepping under a dance; nothing else wants the second word.
    const nextFeet = next === 'dance' ? stepping : null
    if (nextFeet !== feet) setFeet(nextFeet)

    // The lunge clock, ticked here for the same reason the gait is: a kick
    // thrown in first person should be over by the time you turn around, not
    // waiting to play the moment a body appears. Clamped at the end so it
    // cannot count up forever.
    kickLungeRef.current = Math.min(kickLungeRef.current + delta, KICK_LUNGE_DURATION)

    // The fall, eased so it reads as one, and ticked before the visibility
    // gate like the rest: turning to third person while down shows you down.
    if (tip.current) {
      const lying = down ? -Math.PI / 2 : 0
      tip.current.rotation.x += (lying - tip.current.rotation.x) * Math.min(1, delta * 8)
    }

    // The test button's moment, eased in and out like a peer's. Ticked before
    // the visibility gate so a preview that ends in first person is over by
    // the time the body is looked at again.
    const wanted = glitchPreviewing() ? 1 : 0
    const strength = glitchRef.current.strength
    strength.value += (wanted - strength.value) * Math.min(1, delta * 4)
    if (wanted === 0 && strength.value < 0.01) strength.value = 0
    glitchRef.current.time.value = clock.elapsedTime
    const worn = strength.value > 0
    if (worn !== glitching) setGlitching(worn)

    if (!visible) return

    // Standing where the player is, feet on the surface the eye is above - and
    // climbing a step with the camera rather than ahead of it.
    node.position.set(player.x, player.y - stepLagRef.current - EYE_HEIGHT, player.z)

    /**
     * Turned by the horizontal part of the *player's* heading.
     *
     * From `headingRef` and not from the camera, which is the whole of the
     * mirror bug: with the camera round the front looking back, its direction is
     * the opposite of the way you are facing, so the body turned to keep its
     * back to the lens and the mirror showed the back of your head.
     *
     * Horizontal only. The full vector would tip the body forward whenever you
     * glanced at your feet, and an animal lying face-down in the floor is not
     * what looking down means - `headingRef` is already flattened, and this
     * repeats it so the invariant is enforced where it is relied on.
     */
    AVATAR_FORWARD.copy(headingRef.current)
    AVATAR_FORWARD.y = 0
    // Looking straight up or down leaves nothing to normalise; keep the last
    // heading rather than snapping to an arbitrary one.
    if (AVATAR_FORWARD.lengthSq() < 1e-6) return
    AVATAR_FORWARD.normalize()

    node.rotation.y =
      Math.atan2(AVATAR_FORWARD.x, AVATAR_FORWARD.z) + AVATAR_FACING_OFFSET

    /**
     * And the kick's shove forward, applied to the drawn body only.
     *
     * Along the heading we are facing *now* rather than the one the kick was
     * aimed along, so a lunge and a turn do not tear the body away from its own
     * feet. Over a quarter of a second the difference is nothing you could spot,
     * and the alternative is an animal sliding sideways.
     */
    const push = kickLunge(kickLungeRef.current)
    if (push > 0) {
      node.position.x += AVATAR_FORWARD.x * push
      node.position.z += AVATAR_FORWARD.z * push
    }
  })

  return (
    <group ref={group} visible={visible}>
      {/* A body-shaped ghost rather than nothing, so third person and the
          mirror have something standing where you are from the first frame -
          an empty mirror reads as a broken camera, not as a pending download. */}
      <group ref={tip}>
        <Suspense fallback={<AvatarPlaceholder />}>
          <BodyModel
            look={model}
            clip={clip}
            feet={feet ?? undefined}
            pose={pose}
            ignoreRay
            rim={party ? partyColour : null}
            glitch={glitching ? glitchRef : null}
          />
        </Suspense>
      </group>

      {/*
        Whatever is in your hand, drawn on your own body.

        Inside the visibility gate with the body it hangs off: in first person
        there is no body, and a pistol floating where your chest would be is the
        one prop a first-person camera is guaranteed to be looking straight
        through. The HUD's pocket panel is where you check what you are holding
        when you cannot see your hands.
      */}
      {holding && (
        <HeldThing model={holding.model} hold={holding.hold} scale={holding.scale} />
      )}

      {/* Inside the visibility gate with the body, because it is drawn at our
          own feet: in first person there is no body for it to belong to, and
          the roster in the HUD is where you look to be told your own side. */}
      {tone && <TeamRing tone={tone} />}

      {/* Outside it would be better - a light does not need a body to shine -
          but the group carries the whole gate, and a first-person player is
          standing inside their own light either way: the one thing a point
          light at your own chest cannot illuminate is the room in front of you.
          So it goes out with the body, and third person is where you see it. */}
      {party && <PartyGlow colour={partyColour} />}

      {/*
        Your own camera, over your own body.
        Inside the visibility gate with everything else here, which makes third
        person and the mirror the two places you can see it - and makes the
        mirror the check somebody actually performs: press R, and either your
        own face is looking back at you or the camera never started. Without it
        the only way to know whether the switch worked is to ask somebody else
        in the room.
      */}
      {selfFace && <FaceCircle stream={selfFace} />}

      {/* Inside the visibility gate on purpose. In first person there is no
          body to hang a face over, and a bubble floating in front of your own
          camera reads as a bug rather than as feedback. */}
      <EmoteBubble state={selfEmoteRef} />
      {/* Same gate, same reason. Your own words are in the panel in front of
          you either way; this is only so third person shows you what everybody
          else is seeing over your head. */}
      <ChatBubble state={selfSaidRef} />
    </group>
  )
}
