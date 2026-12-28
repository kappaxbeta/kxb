'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { createXRStore, useXR, XR, XROrigin, type XRStore } from '@react-three/xr'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import type { Game } from './game'
import { t } from './german'
import { bowl, carry, grab, setVr, type Session } from './session'
import { letGo } from './throw'

/**
 * Pity bowling, worn.
 *
 * The lane is already real size, so a headset needs almost nothing from the
 * game: stand behind the foul line, reach for the ball on its stand at your
 * right hip, squeeze, swing, let go. The ball leaves your hand with your
 * hand's velocity and the physics takes it from there - the same physics a
 * flick on a phone feeds. Turning your wrist through the release hooks it, the
 * way lifting your fingers through it does on a real lane.
 *
 * Grip or trigger, either hand, controllers or bare hands (a pinch is a
 * trigger to the browser). Left stick slides you along the approach for
 * anybody bowling seated. A or X starts a new game once one is over.
 *
 * Shaped after the lounge's VR file (`world/lounge/_canvas/vr.tsx`) and
 * deliberately not importing it: that one is an input adapter for a world
 * with walking and building in it, and the two need different stores - the
 * lounge hides controller rays for pointing at blocks, this game hides them
 * because there is nothing to point at, and pulling the lounge's scene refs
 * and dictionaries in to share forty lines of availability check would make
 * the bowling page carry the lounge.
 */

/**
 * One store for the page, built lazily the first time anybody asks.
 *
 * Never at import: Next renders client components on the server too, and a
 * store there would be a headset on a machine with no `navigator`.
 * The emulator is opt-in (`?emulate=1`) so a laptop in development can wear the
 * library's fake Quest without every visitor on localhost seeing a VR button.
 */
let store: XRStore | null = null

function vrStore(): XRStore {
  store ??= createXRStore({
    // Never the library's own emulator - see `installEmulator` for why.
    emulate: false,
    offerSession: false,
    // Nothing in the lane is pointed at: no rays, no teleport arcs.
    controller: { rayPointer: false, teleportPointer: false, grabPointer: false },
    hand: { rayPointer: false, teleportPointer: false, grabPointer: false, touchPointer: false },
  })
  return store
}

/**
 * Read off the address rather than passed down, and that is the fix for a bug:
 * the store is built by whichever caller asks first, and the first caller is
 * the button's render reading "is anybody wearing it?" - which had no flag to
 * pass. Built without it, the store was then the only store, and the emulator
 * never arrived. Every caller asking the URL means every caller agrees.
 */
function wantsEmulator(): boolean {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('emulate') === '1'
}

/**
 * A fake Quest 3 for a laptop, installed by hand.
 *
 * The library's `emulate` option cannot do this any more: it calls iwer's
 * `installRuntime()` with no options, and iwer 2.3 began *skipping* the install
 * whenever a native `navigator.xr` exists - which in Chrome it always does,
 * headset or not. So the emulator loaded, logged that it was skipping, and the
 * page went on asking Chrome's own runtime, which says no. `forceInstall` is
 * iwer's documented way through. Loaded only when asked for, once.
 *
 * Without iwer's DevUI panel, on purpose: `@iwer/devui` carries its own older
 * copy of three, and two copies in one page throw `material.onBuild is not a
 * function` the moment a session renders. The headset works without its
 * remote control; drive it from a script.
 */
let emulator: Promise<void> | null = null

function installEmulator(): Promise<void> {
  emulator ??= import('iwer').then(({ XRDevice, metaQuest3 }) => {
    new XRDevice(metaQuest3).installRuntime({ forceInstall: true })
  })
  return emulator
}

const subscribeToVr = (onChange: () => void) => vrStore().subscribe(onChange)
const inVr = () => vrStore().getState().session != null
const noSession = () => false

/** Whether there is a headset to put this on. See the lounge's `useVrAvailable` for the reasoning. */
function useVrAvailable(): boolean {
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    let live = true
    /**
     * Read `navigator.xr` fresh on every ask: the emulator replaces it, and it
     * arrives asynchronously, so a reference taken up front is the browser's
     * own, which says no.
     */
    const ask = () => {
      const xr = typeof navigator === 'undefined' ? undefined : navigator.xr
      if (!xr) return
      xr.isSessionSupported('immersive-vr').then(
        (supported) => live && setAvailable(supported),
        () => live && setAvailable(false),
      )
    }
    const xr = typeof navigator === 'undefined' ? undefined : navigator.xr
    // With the emulator asked for, install it first and ask once it is in.
    if (wantsEmulator()) void installEmulator().then(ask, () => ask())
    else ask()
    xr?.addEventListener('devicechange', ask)
    return () => {
      live = false
      xr?.removeEventListener('devicechange', ask)
    }
  }, [])
  return available
}

/** The way in: renders nothing without a headset, and nothing once you are wearing one. */
export function EnterVr({ className }: { className?: string }) {
  const available = useVrAvailable()
  const wearing = useSyncExternalStore(subscribeToVr, inVr, noSession)
  const [failed, setFailed] = useState<string | null>(null)
  if (!available || wearing) return null

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => {
          setFailed(null)
          vrStore()
            .enterVR()
            .then(
              (session) => {
                if (!session) setFailed(t('The headset did not start a session.'))
              },
              (error: unknown) => setFailed(String((error as Error)?.message ?? error)),
            )
        }}
        className="pointer-events-auto rounded-full border border-white/20 bg-black/50 px-5 py-2.5 font-pixel text-lg text-white backdrop-blur transition-colors hover:border-white/60"
      >
        {t('Enter VR')}
      </button>
      {failed && <p className="mt-1.5 max-w-[14rem] text-[11px] leading-relaxed text-rose-300/90">{failed}</p>}
    </div>
  )
}

/** Mounted inside the Canvas: the XR binding and the rig. */
export function VrLayer({
  session,
  onGame,
  onRestart,
  onGesture,
  onWear,
}: {
  session: Session
  onGame: (game: Game) => void
  onRestart: () => void
  onGesture: () => void
  /** The headset went on - the cover has nothing to show a person wearing one, so this starts the game. */
  onWear: () => void
}) {
  return (
    <XR store={vrStore()}>
      <VrRig session={session} onGame={onGame} onRestart={onRestart} onGesture={onGesture} onWear={onWear} />
    </XR>
  )
}

/** A hand's recent poses, to measure a throw by. */
type Track = { t: number; position: THREE.Vector3; quaternion: THREE.Quaternion }[]

/** How far back a release velocity looks. Long enough to smooth, short enough to be the flick. */
const WINDOW = 0.07
const REACH = 0.28
/** Where the ball sits relative to a gripping hand: a little below and in front of the palm. */
const IN_HAND = new THREE.Vector3(0, -0.03, -0.06)

const POSE = new THREE.Matrix4()
const HAND_POSITION = new THREE.Vector3()
const HAND_QUATERNION = new THREE.Quaternion()
const SCALE = new THREE.Vector3()
const HELD_AT = new THREE.Vector3()
const DELTA_Q = new THREE.Quaternion()

type Grip = { hand: XRHandedness | null; was: Record<string, boolean>; track: Track; restartWas: boolean }

/**
 * One frame of hands. Plain function over the session and a scratch object,
 * so the frame loop below is only plumbing.
 */
function handle(
  session: Session,
  grip: Grip,
  sources: readonly { inputSource: XRInputSource }[],
  frame: XRFrame,
  reference: XRReferenceSpace,
  origin: THREE.Object3D,
  rig: THREE.Group,
  now: number,
  delta: number,
  onGame: (game: Game) => void,
  onRestart: () => void,
  onGesture: () => void,
): void {
  let restart = false
  for (const { inputSource } of sources) {
    const pad = inputSource.gamepad
    const hand = inputSource.handedness
    const space = inputSource.gripSpace ?? inputSource.targetRaySpace
    const pose = frame.getPose(space, reference)
    if (!pose) continue

    POSE.fromArray(pose.transform.matrix).premultiply(origin.matrixWorld)
    POSE.decompose(HAND_POSITION, HAND_QUATERNION, SCALE)

    const squeezing = Boolean(pad && (pad.buttons[0]?.pressed || pad.buttons[1]?.pressed))
    const was = grip.was[hand] ?? false
    grip.was[hand] = squeezing

    // Face buttons: A on the right, X on the left, both index 4.
    if (pad?.buttons[4]?.pressed) restart = true

    // Left stick slides you along the approach.
    if (hand === 'left' && pad && pad.axes.length >= 4) {
      rig.position.x = THREE.MathUtils.clamp(rig.position.x + pad.axes[2] * delta * 1.2, -1.4, 1.4)
      rig.position.z = THREE.MathUtils.clamp(rig.position.z + pad.axes[3] * delta * 1.2, 0.2, 4)
    }

    if (squeezing && !was && grip.hand == null) {
      const ball = session.world.ball
      const near = HAND_POSITION.distanceTo(HELD_AT.set(ball.x, ball.y, ball.z)) < REACH
      if (near && grab(session)) {
        onGesture()
        grip.hand = hand
        grip.track = []
        pulse(pad, 0.5, 40)
      }
    }

    if (grip.hand !== hand) continue

    HELD_AT.copy(IN_HAND).applyQuaternion(HAND_QUATERNION).add(HAND_POSITION)
    carry(session, HELD_AT.x, HELD_AT.y, HELD_AT.z)
    grip.track.push({ t: now, position: HELD_AT.clone(), quaternion: HAND_QUATERNION.clone() })
    while (grip.track.length > 2 && now - grip.track[0].t > WINDOW) grip.track.shift()

    if (!squeezing) {
      grip.hand = null
      const first = grip.track[0]
      const last = grip.track[grip.track.length - 1]
      const span = Math.max(1e-3, last.t - first.t)
      const velocity = last.position.clone().sub(first.position).divideScalar(span)
      // The wrist's turn about the direction of travel, in radians a second.
      DELTA_Q.copy(first.quaternion).invert().premultiply(last.quaternion)
      const angle = 2 * Math.acos(THREE.MathUtils.clamp(DELTA_Q.w, -1, 1))
      const axis = new THREE.Vector3(DELTA_Q.x, DELTA_Q.y, DELTA_Q.z)
      if (axis.lengthSq() > 1e-8) axis.normalize()
      const along = velocity.clone().setY(0)
      const roll = along.lengthSq() > 1e-4 ? (axis.dot(along.normalize()) * angle) / span : 0
      const game = bowl(session, letGo(last.position, velocity, roll))
      if (game) onGame(game)
      grip.track = []
    }
  }

  if (restart && !grip.restartWas && session.game.phase === 'over') onRestart()
  grip.restartWas = restart
}

function pulse(pad: Gamepad | undefined, strength: number, ms: number): void {
  const actuator = pad?.hapticActuators?.[0] as unknown as
    | { pulse?: (value: number, duration: number) => Promise<boolean> }
    | undefined
  void actuator?.pulse?.(strength, ms)
}

function VrRig({
  session,
  onGame,
  onRestart,
  onGesture,
  onWear,
}: {
  session: Session
  onGame: (game: Game) => void
  onRestart: () => void
  onGesture: () => void
  onWear: () => void
}) {
  const origin = useRef<THREE.Group>(null)
  const wearing = useXR((state) => state.session != null)
  const { gl } = useThree()
  const [grip] = useState<Grip>(() => ({ hand: null, was: {}, track: [], restartWas: false }))

  useEffect(() => {
    if (wearing) onWear()
    setVr(session, wearing)
  }, [session, wearing, onWear])

  useFrame((state, delta, frame?: XRFrame) => {
    const rig = origin.current
    if (!rig || !wearing || !frame) return
    const reference = gl.xr.getReferenceSpace()
    if (!reference) return
    const sources = vrStore().getState().inputSourceStates
    handle(
      session,
      grip,
      sources,
      frame,
      reference,
      rig,
      rig,
      state.clock.elapsedTime,
      delta,
      onGame,
      onRestart,
      onGesture,
    )
  })

  // Behind the foul line, a stride back, facing down the lane.
  return <XROrigin ref={origin} position={[0, 0, 1.2]} />
}
