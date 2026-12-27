import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Mood } from '../track'
import { MOOD_GLSL, moodUniforms } from './palette'

/**
 * One car: a wedge from 1985, in chrome.
 *
 * Built here rather than loaded, so it can be in any colour, wear its own
 * edges as neon, and arrive with the page. Nose toward +z, wheels on y = 0.
 */

type Ring = readonly (readonly [number, number])[]

/** A skin stretched over slices: each is a z and a ring of points round the car there. Flat shaded, like everything in 1985. */
function loft(slices: readonly { z: number; ring: Ring }[]): THREE.BufferGeometry {
  const at: number[] = []
  const put = (slice: { z: number; ring: Ring }, n: number) => {
    const [x, y] = slice.ring[n % slice.ring.length]
    at.push(x, y, slice.z)
  }
  for (let index = 1; index < slices.length; index += 1) {
    const back = slices[index - 1]
    const front = slices[index]
    for (let n = 0; n < back.ring.length; n += 1) {
      for (const [slice, corner] of [[back, n], [front, n], [back, n + 1], [back, n + 1], [front, n], [front, n + 1]] as const) put(slice, corner)
    }
  }
  for (const [slice, flip] of [[slices[0], false], [slices[slices.length - 1], true]] as const) {
    for (let n = 1; n < slice.ring.length - 1; n += 1) for (const corner of flip ? [0, n + 1, n] : [0, n, n + 1]) put(slice, corner)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** Half a slice, from the sill up to the deck, and its mirror image. */
const slice = (z: number, ...half: [number, number][]) => ({ z, ring: [...half, ...[...half].reverse().map(([x, y]) => [-x, y] as [number, number])] })

const box = (w: number, h: number, l: number, x: number, y: number, z: number) => {
  const geometry = new THREE.BoxGeometry(w, h, l).translate(x, y, z).toNonIndexed()
  geometry.deleteAttribute('uv')
  return geometry
}

const shell = () =>
  mergeGeometries([
    loft([
      slice(-2.3, [0.92, 0.36], [1.1, 0.62], [0.98, 0.94]),
      slice(-1.35, [1.02, 0.26], [1.2, 0.62], [1.02, 1.0]),
      slice(-0.35, [1.0, 0.24], [1.06, 0.55], [0.9, 0.88]),
      slice(0.85, [1.0, 0.24], [1.12, 0.52], [0.9, 0.76]),
      slice(1.65, [0.98, 0.24], [1.1, 0.46], [0.8, 0.6]),
      slice(2.35, [0.84, 0.28], [0.92, 0.36], [0.62, 0.43]),
    ]),
    // The wing, because of course.
    box(2.3, 0.06, 0.46, 0, 1.34, -2.12),
    box(0.05, 0.34, 0.56, -1.15, 1.28, -2.12),
    box(0.05, 0.34, 0.56, 1.15, 1.28, -2.12),
    box(0.07, 0.42, 0.22, -0.6, 1.13, -2.08),
    box(0.07, 0.42, 0.22, 0.6, 1.13, -2.08),
  ])

const cockpit = () =>
  loft([
    slice(-1.95, [0.8, 0.94], [0.7, 0.98]),
    slice(-0.95, [0.84, 0.9], [0.58, 1.34]),
    slice(-0.2, [0.84, 0.84], [0.56, 1.32]),
    slice(1.05, [0.78, 0.7], [0.66, 0.76]),
  ])

type Shared = Record<'shell' | 'edges' | 'cabin' | 'cabinEdges' | 'wheel' | 'rim' | 'tail' | 'head' | 'flame' | 'glow' | 'bubble', THREE.BufferGeometry>

export function makeShapes(): Shared {
  const hull = shell()
  const cabin = cockpit()
  return {
    shell: hull,
    edges: new THREE.EdgesGeometry(hull, 16),
    cabin,
    cabinEdges: new THREE.EdgesGeometry(cabin, 16),
    wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.34, 18).rotateZ(Math.PI / 2),
    rim: new THREE.TorusGeometry(0.3, 0.035, 6, 18).rotateY(Math.PI / 2),
    tail: mergeGeometries([-1, 1].flatMap((side) => [0.62, 0.74, 0.86].map((y) => new THREE.BoxGeometry(0.78, 0.055, 0.05).translate(side * 0.52, y, -2.31)))),
    head: mergeGeometries([new THREE.BoxGeometry(0.55, 0.07, 0.05).translate(-0.55, 0.42, 2.34), new THREE.BoxGeometry(0.55, 0.07, 0.05).translate(0.55, 0.42, 2.34)]),
    flame: new THREE.ConeGeometry(0.2, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
    glow: new THREE.PlaneGeometry(4.6, 7).rotateX(-Math.PI / 2),
    bubble: new THREE.SphereGeometry(2.7, 28, 18).scale(0.85, 0.7, 1.08).translate(0, 0.7, 0),
  }
}

export type Body = {
  object: THREE.Group
  /** The part that leans, hops and spins, above the glow that does not. */
  tub: THREE.Group
  wheels: THREE.Group[]
  flames: THREE.Mesh[]
  bubble: THREE.Mesh
  paint: THREE.ShaderMaterial
  trim: THREE.LineBasicMaterial
  glow: THREE.ShaderMaterial
  tail: THREE.MeshBasicMaterial
  dispose(): void
}

export function makeBody(shapes: Shared, mood: Mood, colour: string): Body {
  const object = new THREE.Group()
  const tub = new THREE.Group()
  object.add(tub)

  const paint = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...moodUniforms(mood), uPaint: { value: new THREE.Color(colour) }, uStar: { value: 0 }, uDazed: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vLocal;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vLocal = position;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      uniform vec3 uPaint;
      uniform float uStar, uDazed;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vLocal;
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        vec3 n = normalize(vNormal);
        if (dot(n, dir) > 0.0) n = -n;
        vec3 r = reflect(dir, n);
        // Airbrushed chrome: sky above, a hot line at the horizon, dark below, and the horizon again in the floor.
        vec3 up = skyAt(vec3(r.x, abs(r.y), r.z));
        vec3 floor_ = mix(uZenith * 0.5, uGrid * 0.45, smoothstep(0.35, 0.95, abs(sin(r.y * 14.0))) * 0.5);
        vec3 chrome = mix(floor_, up, smoothstep(-0.02, 0.04, r.y));
        chrome += uSunTop * exp(-abs(r.y - 0.03) * 26.0) * 0.7;
        vec3 star = rainbow(vLocal.z * 0.16 + vLocal.y * 0.2 - uTime * 1.6);
        vec3 coat = mix(uPaint, star, uStar);
        float key = 0.5 + 0.5 * n.y;
        vec3 col = coat * (0.05 + 0.4 * key * key) + chrome * (0.3 + 0.75 * coat);
        col += coat * pow(clamp(1.0 - dot(n, -dir), 0.0, 1.0), 3.0) * 0.8 + star * uStar * 0.5;
        col = mix(col, vec3(dot(col, vec3(0.33))) * vec3(0.6, 0.6, 0.9), uDazed * 0.75);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const glass = paint.clone()
  glass.uniforms = { ...paint.uniforms, uPaint: { value: new THREE.Color('#0a0714') } }
  const trim = new THREE.LineBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(1.5) })
  tub.add(new THREE.Mesh(shapes.shell, paint), new THREE.LineSegments(shapes.edges, trim))
  tub.add(new THREE.Mesh(shapes.cabin, glass), new THREE.LineSegments(shapes.cabinEdges, trim))

  const rubber = new THREE.MeshBasicMaterial({ color: '#07060d' })
  const wheels = [[-1.02, 1.32], [1.02, 1.32], [-1.08, -1.36], [1.08, -1.36]].map(([x, z]) => {
    const wheel = new THREE.Group()
    const rim = new THREE.Mesh(shapes.rim, trim)
    rim.position.x = Math.sign(x) * 0.18
    wheel.add(new THREE.Mesh(shapes.wheel, rubber), rim)
    wheel.position.set(x, 0.42, z)
    tub.add(wheel)
    return wheel
  })

  const tail = new THREE.MeshBasicMaterial({ color: '#ff2348' })
  const head = new THREE.MeshBasicMaterial({ color: '#f4ffff' })
  tub.add(new THREE.Mesh(shapes.tail, tail), new THREE.Mesh(shapes.head, head))

  const fire = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const flames = [-0.5, 0.5].map((x) => {
    const flame = new THREE.Mesh(shapes.flame, fire)
    flame.position.set(x, 0.42, -2.3)
    flame.visible = false
    tub.add(flame)
    return flame
  })

  const glow = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uPaint: { value: new THREE.Color(colour) }, uPower: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uPaint;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(max(abs(p) - vec2(0.32, 0.5), 0.0));
        gl_FragColor = vec4(uPaint * smoothstep(0.5, 0.0, d) * uPower, 1.0);
      }
    `,
  })
  const pool = new THREE.Mesh(shapes.glow, glow)
  pool.position.y = 0.06
  object.add(pool)

  const film = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: moodUniforms(mood),
    vertexShader: /* glsl */ `
      varying float vRim; varying vec3 vAt;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        vRim = max(0.0, 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(eye.xyz))));
        vAt = position;
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      varying float vRim; varying vec3 vAt;
      void main() {
        float hex = smoothstep(0.86, 1.0, max(sin(vAt.z * 5.0 + uTime), sin(vAt.y * 7.0 + vAt.z * 2.5 - uTime)));
        gl_FragColor = vec4(vec3(0.3, 0.95, 1.0) * (pow(max(0.0, vRim), 2.4) * 1.1 + hex * 0.14), 1.0);
      }
    `,
  })
  const bubble = new THREE.Mesh(shapes.bubble, film)
  bubble.visible = false
  object.add(bubble)

  return {
    object,
    tub,
    wheels,
    flames,
    bubble,
    paint,
    trim,
    glow,
    tail,
    dispose() {
      for (const material of [paint, glass, trim, rubber, tail, head, fire, glow, film]) material.dispose()
    },
  }
}
