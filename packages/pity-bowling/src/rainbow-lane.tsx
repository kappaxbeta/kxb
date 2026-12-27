'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HUE_GLSL, holoMaterial, holoTime } from './holo-material'
import {
  APPROACH,
  BOARD,
  GUTTER_RADIUS,
  HEAD_PIN_Z,
  KICKBACK_X,
  LANE_HALF,
  LANE_WIDTH,
  PIT_Z,
  RACK,
} from './lane'
import type { Session } from './session'

/**
 * The lane: sixty feet of rainbow, and everything bolted to it.
 *
 * The rainbow runs *down* the lane and flows toward the pins, slowly, so the
 * whole strip reads as pointing somewhere - which is the job a lane's arrows
 * and boards do on a real one, and this keeps them as well. Boards are drawn
 * as faint seams, the seven arrows and the dots sit where they sit in every
 * alley, the foul line is a bar of white, and each pin's spot glows on the
 * deck so an empty rack still shows where the pins were.
 *
 * Unlit, like the canyon: the colour is computed, not shaded. A glossy sweep
 * of light rolls down the boards every few seconds to stand in for the oil
 * sheen, and that is the only thing pretending to be a reflection.
 */

const LENGTH = APPROACH - PIT_Z
const MIDDLE = (APPROACH + PIT_Z) / 2

const LANE_VERTEX = /* glsl */ `
varying vec3 vPosW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const LANE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec2 uSpots[10];
varying vec3 vPosW;
${HUE_GLSL}

const float HALF = ${LANE_HALF.toFixed(5)};
const float BOARD = ${BOARD.toFixed(6)};
const float HEAD = ${HEAD_PIN_Z.toFixed(4)};

void main() {
  float x = vPosW.x;
  float z = vPosW.z;

  // The rainbow, flowing toward the pins.
  float h = fract(-z * 0.032 + uTime * 0.05 + x * 0.12);
  vec3 tint = hue(h);
  vec3 colour = mix(vec3(0.03, 0.015, 0.07), tint, 0.62);

  // Board seams.
  float seam = abs(fract((x + HALF) / BOARD) - 0.5);
  colour *= 1.0 - smoothstep(0.44, 0.5, seam) * 0.45;

  // The sheen rolling down the lane - the oil, more or less.
  float sheen = pow(0.5 + 0.5 * sin(z * 0.55 + uTime * 2.4), 24.0);
  colour += mix(tint, vec3(1.0), 0.5) * sheen * 0.35;

  // Darker behind the foul line, where you stand.
  if (z > 0.0) colour *= 0.45;

  // The foul line.
  colour += vec3(1.0) * smoothstep(0.014, 0.004, abs(z)) * 1.3;

  // The seven arrows, a V pointing down the lane, fifteen feet out.
  for (int i = 0; i < 7; i++) {
    float board = float(5 + i * 5);
    float ax = -HALF + (board - 0.5) * BOARD;
    float tip = -4.15 - (3.0 - abs(float(i) - 3.0)) * 0.105;
    float t = (z - tip) / 0.32;
    if (t > 0.0 && t < 1.0 && abs(x - ax) < t * BOARD * 0.55) colour = mix(colour, vec3(1.0), 0.85);
  }

  // The dots, seven feet out: boards 3, 5, 8, 11 and 14 in from each gutter.
  for (int i = 0; i < 10; i++) {
    int k = i - (i / 5) * 5;
    float fromEdge = k == 0 ? 3.0 : k == 1 ? 5.0 : k == 2 ? 8.0 : k == 3 ? 11.0 : 14.0;
    float board = i < 5 ? fromEdge : 40.0 - fromEdge;
    float dx = x - (-HALF + (board - 0.5) * BOARD);
    float dz = z + 2.13;
    colour += vec3(1.0) * smoothstep(0.016, 0.009, sqrt(dx * dx + dz * dz)) * 0.9;
  }

  // Each pin's spot, glowing on the deck.
  for (int i = 0; i < 10; i++) {
    float d = distance(vec2(x, z), uSpots[i]);
    float ring = smoothstep(0.012, 0.0, abs(d - 0.07)) + smoothstep(0.03, 0.0, d) * 0.6;
    colour += hue(fract(float(i) * 0.1 + uTime * 0.2)) * ring * 0.8;
  }

  // The deck is a shade darker, so the pins stand out against it.
  if (z < HEAD + 0.45) colour *= 0.7;

  gl_FragColor = vec4(colour, 1.0);
}
`

function createLaneMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: LANE_VERTEX,
    fragmentShader: LANE_FRAGMENT,
    uniforms: {
      uTime: holoTime,
      uSpots: { value: RACK.map((spot) => new THREE.Vector2(spot.x, spot.z)) },
    },
  })
}

/** A thin rail of light along a lane edge, coloured by where along the lane it is. */
function createEdgeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: LANE_VERTEX,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vPosW;
      ${HUE_GLSL}
      void main() {
        float h = fract(-vPosW.z * 0.032 + uTime * 0.05 + 0.5);
        float pulse = 0.7 + 0.3 * sin(vPosW.z * 3.0 + uTime * 9.0);
        gl_FragColor = vec4(hue(h) * 1.6 * pulse, 1.0);
      }
    `,
    uniforms: { uTime: holoTime },
  })
}

/**
 * Bumpers rising and falling. Out here, taking the mesh, for the same reason
 * the canyon writes its clock from a plain function: it is renderer state, not
 * React's.
 */
function raise(rail: THREE.Object3D, up: boolean, delta: number): void {
  const target = up ? 0.07 : -0.2
  rail.position.y += (target - rail.position.y) * (1 - Math.exp(-delta * 7))
  rail.visible = rail.position.y > -0.18
}

export function RainbowLane({ session }: { session: Session }) {
  const lane = useMemo(() => createLaneMaterial(), [])
  const edge = useMemo(() => createEdgeMaterial(), [])
  const gutter = useMemo(() => holoMaterial({ hue: 0.6, opacity: 0.32, side: THREE.DoubleSide }), [])
  const kickback = useMemo(() => holoMaterial({ hue: 0.1, opacity: 0.8, side: THREE.DoubleSide }), [])
  const curtain = useMemo(() => holoMaterial({ hue: 0.85, opacity: 1, scan: 0.8, side: THREE.DoubleSide }), [])
  const bumper = useMemo(() => holoMaterial({ hue: 0.3, opacity: 1.4, scan: 0.3 }), [])

  useEffect(
    () => () => {
      for (const material of [lane, edge, gutter, kickback, curtain, bumper]) material.dispose()
    },
    [lane, edge, gutter, kickback, curtain, bumper],
  )

  /**
   * The half-pipe a gutter is: the lower half of an open cylinder, laid along
   * the lane. Rotating a cylinder a quarter turn about x puts its axis on z and
   * sends θ = 0 straight down, so −π/2..π/2 is the bottom half.
   */
  const gutterGeometry = useMemo(() => {
    const geometry = new THREE.CylinderGeometry(
      GUTTER_RADIUS,
      GUTTER_RADIUS,
      -PIT_Z,
      28,
      1,
      true,
      -Math.PI / 2,
      Math.PI,
    )
    geometry.rotateX(Math.PI / 2)
    return geometry
  }, [])
  useEffect(() => () => gutterGeometry.dispose(), [gutterGeometry])

  const left = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    const { game, world } = session
    const up = (game.phase === 'ready' && game.pity) || (game.phase === 'rolling' && world.bumpers)
    if (left.current) raise(left.current, up, delta)
    if (right.current) raise(right.current, up, delta)
  })

  const deckLength = HEAD_PIN_Z + 0.6 - PIT_Z

  return (
    <group>
      {/* The lane itself, approach to pit. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, MIDDLE]} material={lane}>
        <planeGeometry args={[LANE_WIDTH, LENGTH, 1, 1]} />
      </mesh>

      {/* The slab it is cut from, so it is a thing floating in the void and not a decal. */}
      <mesh position={[0, -0.29, MIDDLE]}>
        <boxGeometry args={[KICKBACK_X * 2 + 0.08, 0.3, LENGTH]} />
        <meshStandardMaterial color="#07040f" roughness={0.3} metalness={0.6} />
      </mesh>

      {/* Approach floor either side of the lane. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation-x={-Math.PI / 2}
          position={[side * (LANE_HALF + (KICKBACK_X - LANE_HALF + 0.04) / 2), 0.0005, APPROACH / 2]}
        >
          <planeGeometry args={[KICKBACK_X - LANE_HALF + 0.04, APPROACH]} />
          <meshStandardMaterial color="#120a24" roughness={0.25} metalness={0.5} />
        </mesh>
      ))}

      {/* Rails of light along both lane edges. */}
      {[-1, 1].map((side) => (
        <mesh key={`edge${side}`} position={[side * (LANE_HALF + 0.004), 0.003, MIDDLE]} material={edge}>
          <boxGeometry args={[0.008, 0.006, LENGTH]} />
        </mesh>
      ))}

      {/* Gutters. */}
      {[-1, 1].map((side) => (
        <mesh
          key={`gutter${side}`}
          geometry={gutterGeometry}
          material={gutter}
          position={[side * (LANE_HALF + GUTTER_RADIUS), 0, PIT_Z / 2]}
        />
      ))}

      {/* Pity bumpers, hidden under the gutters until they are earned. */}
      <mesh ref={left} position={[-(LANE_HALF + 0.045), -0.2, PIT_Z / 2 + 0.3]} material={bumper}>
        <boxGeometry args={[0.05, 0.09, -PIT_Z - 0.6]} />
      </mesh>
      <mesh ref={right} position={[LANE_HALF + 0.045, -0.2, PIT_Z / 2 + 0.3]} material={bumper}>
        <boxGeometry args={[0.05, 0.09, -PIT_Z - 0.6]} />
      </mesh>

      {/* Kickbacks either side of the deck. */}
      {[-1, 1].map((side) => (
        <mesh
          key={`kick${side}`}
          position={[side * KICKBACK_X, 0.35, PIT_Z + deckLength / 2]}
          rotation-y={Math.PI / 2}
          material={kickback}
        >
          <planeGeometry args={[deckLength + 0.4, 0.7]} />
        </mesh>
      ))}

      {/* The pit, and the curtain behind it. */}
      <mesh position={[0, -0.3, PIT_Z - 0.45]}>
        <boxGeometry args={[KICKBACK_X * 2, 0.4, 0.9]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[0, 0.45, PIT_Z - 0.9]} material={curtain}>
        <planeGeometry args={[KICKBACK_X * 2 + 0.2, 1.1]} />
      </mesh>
    </group>
  )
}
