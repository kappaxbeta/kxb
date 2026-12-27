import * as THREE from 'three'
import { THINGS, time, tintOf } from './palette'
import { free, type Piece } from './stage'

/**
 * Every small bright thing that flies.
 *
 * One ring of points, written once each and never touched again: a spark is
 * where it started, which way, when, and what colour, and the vertex shader
 * works out the rest. Two thousand in the air cost what one does.
 */

const MOST = 2400

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec3 aWay;
  attribute vec4 aLife;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vLeft;
  void main() {
    float age = uTime - aLife.x;
    float t = age / aLife.y;
    vLeft = age < 0.0 ? 0.0 : clamp(1.0 - t, 0.0, 1.0);
    vColor = aColor;
    float drag = (1.0 - exp(-2.2 * age)) / 2.2;
    vec3 at = position + aWay * drag + vec3(0.0, -aLife.w * age * age * 0.5, 0.0);
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    gl_Position = vLeft <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * view;
    gl_PointSize = clamp(aLife.z * uScale * (0.35 + 0.65 * vLeft) / max(0.4, -view.z), 1.0, 42.0);
  }
`

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vLeft;
  void main() {
    vec2 at = abs(gl_PointCoord * 2.0 - 1.0);
    // A diamond with a hot middle; round ones look like soap.
    float shape = 1.0 - smoothstep(0.5, 1.0, at.x + at.y);
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.45 * shape) * 1.3, shape * vLeft);
  }
`

type Burst = {
  at: { x: number; y: number; z: number }
  count: number
  hex: string
  speed: number
  size: number
  life: number
  fall: number
  up?: number
}

export function makeSparks(): Piece {
  const geometry = new THREE.BufferGeometry()
  const slot = (name: string, size: number) => {
    const attribute = new THREE.BufferAttribute(new Float32Array(MOST * size), size)
    attribute.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute(name, attribute)
    return attribute
  }
  const position = slot('position', 3)
  const way = slot('aWay', 3)
  const life = slot('aLife', 4)
  const tint = slot('aColor', 3)
  for (let index = 0; index < MOST; index += 1) life.setXYZW(index, -99, 0.1, 0, 0)
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: time, uScale: { value: 700 } },
    transparent: true,
    depthWrite: false,
  })
  const object = new THREE.Points(geometry, material)
  object.frustumCulled = false
  const ink = new THREE.Color()
  let next = 0

  const burst = ({ at, count, hex, speed, size, life: lasts, fall, up = 0 }: Burst) => {
    ink.set(hex)
    for (let index = 0; index < count; index += 1) {
      const around = Math.random() * Math.PI * 2
      const lift = Math.random() * 2 - 1
      const flat = Math.sqrt(1 - lift * lift)
      const fast = speed * (0.3 + 0.7 * Math.random())
      position.setXYZ(next, at.x, at.y, at.z)
      way.setXYZ(next, Math.cos(around) * flat * fast, lift * fast + up, Math.sin(around) * flat * fast)
      life.setXYZW(next, time.value, lasts * (0.5 + 0.5 * Math.random()), size * (0.6 + 0.8 * Math.random()), fall)
      tint.setXYZ(next, ink.r, ink.g, ink.b)
      next = (next + 1) % MOST
    }
    for (const attribute of [position, way, life, tint]) attribute.needsUpdate = true
  }

  return {
    object,
    update(stage) {
      const { match, me, playing } = stage.session
      const own = (id: string) => playing && id === me.id
      for (const cue of stage.cues) {
        if (cue.type === 'shot') {
          const hex = cue.strong ? THINGS.overdrive : cue.weapon === 'blaster' ? tintOf(cue.by, own(cue.by)) : THINGS[cue.weapon]
          for (const end of cue.ends) {
            if (end.on === 'sky') continue
            const body = end.on === 'body'
            const big = cue.weapon === 'rail'
            burst({
              at: end,
              count: big ? 26 : cue.ends.length > 1 ? 3 : body ? 9 : 5,
              hex: body ? '#ffffff' : hex,
              speed: big ? 9 : 5,
              size: big ? 0.13 : 0.085,
              life: 0.42,
              fall: 9,
            })
          }
        } else if (cue.type === 'blast') {
          const hex = cue.strong ? THINGS.overdrive : THINGS.lobber
          burst({ at: cue.at, count: 90, hex, speed: 17, size: 0.2, life: 0.95, fall: 11, up: 3 })
          burst({ at: cue.at, count: 30, hex: '#ffffff', speed: 9, size: 0.26, life: 0.4, fall: 0 })
        } else if (cue.type === 'died') {
          const body = match.fighters.get(cue.who)?.body
          if (!body) continue
          const at = { x: body.x, y: body.y + 1.1, z: body.z }
          burst({ at, count: 130, hex: tintOf(cue.who, own(cue.who)), speed: 10, size: 0.19, life: 1.5, fall: 7, up: 3 })
          burst({ at, count: 26, hex: '#ffffff', speed: 5, size: 0.24, life: 0.5, fall: 0 })
        } else if (cue.type === 'arrived') {
          const body = match.fighters.get(cue.who)?.body
          if (!body || own(cue.who)) continue
          burst({ at: { x: body.x, y: body.y + 0.2, z: body.z }, count: 44, hex: tintOf(cue.who, false), speed: 3, size: 0.13, life: 0.9, fall: -7 })
        } else if (cue.type === 'took') {
          const stand = match.island.stands[cue.stand]
          if (stand) burst({ at: { x: stand.x, y: stand.y + 1, z: stand.z }, count: 34, hex: THINGS[cue.kind], speed: 5, size: 0.13, life: 0.7, fall: -3 })
        } else if (cue.type === 'step' && cue.what !== 'jump') {
          const body = match.fighters.get(cue.who)?.body
          if (body) burst({ at: { x: body.x, y: body.y + 0.1, z: body.z }, count: cue.what === 'pad' ? 24 : 9, hex: '#ffffff', speed: 4, size: 0.08, life: 0.4, fall: 0 })
        }
      }
      for (const lob of match.lobs) {
        burst({ at: lob.at, count: 1, hex: lob.strong ? THINGS.overdrive : THINGS.lobber, speed: 0.8, size: 0.14, life: 0.5, fall: 0 })
      }
    },
    dispose: () => free(object),
  }
}
