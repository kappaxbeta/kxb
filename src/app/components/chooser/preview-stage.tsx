'use client'

import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useStore } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Block, GrassPatch, Peep, Rig } from '@/app/world/shots/pieces'
import { setReach } from '@/app/world/shots/set-cache'
import { WorldSet } from '@/app/world/shots/world-set'
import { framingFor } from '@/domain/scenes/world-import'
import { qualifiedModel } from '@/domain/studio/model-id'
import { type BlockSpec, DEFAULT_SCENE, type Vec3 } from '@/domain/studio/scene'
import { drawingOf, modelUrlFor } from '@/domain/thingiverse/models'

/** What is standing in the preview. */
export type Subject =
  | { kind: 'body'; model: string }
  | { kind: 'prop'; model: string }
  | { kind: 'world'; worldId: string; blocks: BlockSpec[] }

/**
 * The thing itself, turning slowly, drawn by the pieces the scene will use.
 *
 * Not a second renderer for thumbnails: `Peep`, `Block` and `WorldSet` are what
 * the studio and the player draw with, so what somebody picks here is what
 * walks on. One canvas for as long as the chooser is open, with the subject
 * swapped inside it - a context per click is how a browser runs out of them.
 */
export function PreviewStage({ subject }: { subject: Subject }) {
  const reach = subject.kind === 'world' ? setReach(subject.blocks) : 4
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        camera={{ position: BODY.position, fov: 38, near: 0.1, far: 600 }}
      >
        <Rig light={DEFAULT_SCENE.light} radius={Math.max(reach + 4, 8)} />
        <OrbitControls makeDefault enablePan={false} autoRotate={!still} autoRotateSpeed={1.2} />
        {/* Keyed, so the last thing is gone while the next is on its way. */}
        <Suspense
          key={subject.kind === 'world' ? subject.worldId : subject.model}
          fallback={
            <Html center className="text-xs text-muted-foreground">
              Loading…
            </Html>
          }
        >
          {subject.kind === 'body' ? <Body model={subject.model} /> : null}
          {subject.kind === 'prop' ? <Prop model={subject.model} /> : null}
          {subject.kind === 'world' ? (
            <>
              <Framed {...framingFor(subject.blocks)} />
              <WorldSet worldId={subject.worldId} />
            </>
          ) : null}
        </Suspense>
      </Canvas>
    </div>
  )
}

/** Tall enough for the rigged bodies, which are twice the height of an animal. */
const BODY: { position: Vec3; target: Vec3 } = { position: [2.2, 2.2, 5.6], target: [0, 1.1, 0] }

/** Somebody, breathing. */
function Body({ model }: { model: string }) {
  const time = useClock()

  return (
    <>
      <Framed {...BODY} />
      <GrassPatch cols={3} rows={3} />
      <Peep model={model} clip="idle" time={time} position={[0, 0, 0]} />
    </>
  )
}

/**
 * A thing, doing whatever it does, with the camera at a distance that suits it.
 *
 * Measured off the model as it was made rather than as it is drawn: a firework's
 * burst begins at no size at all, and fitting a camera to that is a camera inside
 * a speck.
 */
function Prop({ model }: { model: string }) {
  const id = qualifiedModel(model)
  const { scene } = useGLTF(modelUrlFor(id))
  const { scale = 1, lift = 0 } = drawingOf(id) ?? {}
  const time = useClock()

  const { position, target } = useMemo(() => {
    const ball = new THREE.Box3().setFromObject(scene).getBoundingSphere(new THREE.Sphere())
    const [x, y, z] = [ball.center.x * scale, ball.center.y * scale + lift, ball.center.z * scale]
    const away = Math.max(ball.radius * scale, 0.05) * 3.4
    return {
      position: [x + away * 0.5, y + away * 0.35, z + away * 0.8] as Vec3,
      target: [x, y, z] as Vec3,
    }
  }, [scene, scale, lift])

  return (
    <>
      <Framed position={position} target={target} />
      <Block model={model} position={[0, 0.5, 0]} time={time} />
    </>
  )
}

/** Seconds since this was put in front of somebody. */
function useClock(): number {
  const [time, setTime] = useState(0)
  useFrame((_, delta) => setTime((before) => before + delta))
  return time
}

/** Puts the camera somewhere once, and leaves it to whoever is dragging it. */
function Framed({ position, target }: { position: Vec3; target: Vec3 }) {
  const store = useStore()
  const at = [...position, ...target].join(' ')

  useEffect(() => {
    const [x, y, z, tx, ty, tz] = at.split(' ').map(Number) as [...Vec3, ...Vec3]
    const { camera, controls, size } = store.getState()
    // The framing is for a frame as wide as it is tall. A narrower one sees less
    // to either side, so it stands that much further back.
    const back = Math.max(1, size.height / size.width)
    camera.position.set(tx + (x - tx) * back, ty + (y - ty) * back, tz + (z - tz) * back)
    const orbit = controls as { target?: { set: (...to: Vec3) => void }; update?: () => void } | null
    orbit?.target?.set(tx, ty, tz)
    orbit?.update?.()
  }, [store, at])

  return null
}
