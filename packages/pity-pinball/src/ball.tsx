'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HUE_GLSL, holoTime } from './palette'
import type { Session } from './session'
import { BALL_RADIUS, LANE } from './table'

/**
 * The ball: a chrome sphere that mirrors the table, dragging a rainbow comet
 * tail behind it.
 *
 * The chrome is the room's reflection (the environment ./pity-pinball sets
 * up) - a metal ball with nothing to reflect is a grey disc. The tail is the
 * last few dozen places the ball was, drawn as soft points whose hue runs
 * along the tail and whose size falls off toward the end, so a fast ball
 * draws a long streak and a resting one draws nothing.
 */

const TAIL = 28

const TAIL_VERTEX = /* glsl */ `
attribute float aAge;
uniform float uTime;
varying float vAge;
void main() {
  vAge = aAge;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = (1.0 - aAge) * 150.0 / -view.z;
  gl_Position = projectionMatrix * view;
}
`

const TAIL_FRAGMENT = /* glsl */ `
uniform float uTime;
varying float vAge;
${HUE_GLSL}
void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.0, d);
  vec3 c = hue(fract(vAge * 0.9 + uTime * 0.4)) * 1.8;
  gl_FragColor = vec4(c, soft * (1.0 - vAge) * 0.55);
}
`

/**
 * Put the ball, its halo and the head of its tail where the session says.
 * Module level so the frame loop's writes are a plain function's, see ./glow.
 */
function place(
  session: Session,
  ball: THREE.Mesh | null,
  halo: THREE.Mesh | null,
  history: Float32Array,
  tail: THREE.BufferGeometry,
): void {
  const world = session.world
  const { x, y } = world.ball
  // Drawn back with the plunger: the ball rides the rod down.
  const pulled = x > LANE.inner && y < LANE.floor + 1.1 ? world.plunger.charge * 0.7 : 0
  const visible = world.live || session.phase === 'drained'
  const z = -(y - pulled)
  if (ball) {
    ball.position.set(x, BALL_RADIUS, z)
    ball.visible = visible
  }
  if (halo) {
    halo.position.set(x, 0.02, z)
    halo.visible = visible
  }
  history.copyWithin(3, 0, (TAIL - 1) * 3)
  history[0] = x
  history[1] = BALL_RADIUS
  history[2] = z
  const position = tail.getAttribute('position') as THREE.BufferAttribute
  ;(position.array as Float32Array).set(history)
  position.needsUpdate = true
}

export function Ball({ session }: { session: Session }) {
  const ball = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.Mesh>(null)
  const { tail, tailMaterial, history } = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TAIL * 3), 3))
    geometry.setAttribute(
      'aAge',
      new THREE.Float32BufferAttribute(
        Float32Array.from({ length: TAIL }, (_, index) => index / TAIL),
        1,
      ),
    )
    return {
      tail: geometry,
      tailMaterial: new THREE.ShaderMaterial({
        vertexShader: TAIL_VERTEX,
        fragmentShader: TAIL_FRAGMENT,
        uniforms: { uTime: holoTime },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      history: new Float32Array(TAIL * 3),
    }
  }, [])
  useEffect(
    () => () => {
      tail.dispose()
      tailMaterial.dispose()
    },
    [tail, tailMaterial],
  )

  useFrame(() => place(session, ball.current, halo.current, history, tail))

  return (
    <group>
      <mesh ref={ball} castShadow>
        <sphereGeometry args={[BALL_RADIUS, 32, 24]} />
        <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.06} envMapIntensity={1.6} />
      </mesh>
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[BALL_RADIUS * 2.2, 32]} />
        <meshBasicMaterial
          color="#5ee9ff"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <points geometry={tail} material={tailMaterial} frustumCulled={false} />
    </group>
  )
}
