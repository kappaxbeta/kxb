import * as THREE from 'three'
import { at, inside, SHORE, WOODS, type Ground, type Land } from '../village'
import { bend, BEND_HEAD, bendable } from './bend'

/**
 * The ground under the village, and the water in it.
 *
 * One mesh, two corners to a tile. Only the middle of a water tile is low, so
 * a river has banks without anybody drawing them, and they are in the river's
 * tiles and not in the meadow's. It runs on well past the last tile that can
 * be walked on: the globe needs something to roll over the horizon.
 */
const MARGIN = 26
const HIGH: Record<Ground | 'woods' | 'deep', number> = { grass: 0, path: -0.015, sand: -0.05, water: -0.5, bridge: -0.5, floor: 0, woods: 0.05, deep: -0.9 }
export const WATER_LEVEL = -0.17

function kindAt(land: Land, x: number, z: number): Ground | 'woods' | 'deep' {
  if (inside(land, x, z)) {
    const kind = land.ground[at(land, x, z)]
    return kind === 'grass' && (x < WOODS || x >= land.wide - WOODS || z < WOODS) ? 'woods' : kind
  }
  // Past the edge: sea to the south, the river on to the north, and woods everywhere else.
  if (z >= land.deep) return 'deep'
  if (z < 0 && x >= 0 && x < land.wide && land.ground[at(land, x, 0)] === 'water') return 'water'
  if (z >= SHORE && z < land.deep) return land.ground[at(land, Math.max(0, Math.min(land.wide - 1, x)), z)] === 'water' ? 'deep' : 'sand'
  return 'woods'
}

/**
 * What each tile is, as a picture one pixel to a tile: path in red, sand in
 * green, water in blue, woods in alpha. The ground is painted from it on the
 * way to the screen, and because the picture is read smoothly and then cut at
 * the halfway line, a path drawn in square tiles comes out with round corners
 * and a clean edge. Past the last tile the picture repeats its own rim, which
 * is right on every side: woods go on being woods and the sea the sea.
 */
function landPicture(land: Land): THREE.DataTexture {
  const pixels = new Uint8Array(land.wide * land.deep * 4)
  for (let z = 0; z < land.deep; z += 1) {
    for (let x = 0; x < land.wide; x += 1) {
      const kind = kindAt(land, x, z)
      const n = at(land, x, z) * 4
      pixels[n] = kind === 'path' ? 255 : 0
      pixels[n + 1] = kind === 'sand' ? 255 : 0
      pixels[n + 2] = kind === 'water' || kind === 'bridge' ? 255 : 0
      pixels[n + 3] = kind === 'woods' ? 255 : 0
    }
  }
  const picture = new THREE.DataTexture(pixels, land.wide, land.deep, THREE.RGBAFormat)
  picture.magFilter = picture.minFilter = THREE.LinearFilter
  picture.needsUpdate = true
  return picture
}

const PAINT = /* glsl */ `
  vec4 kind = texture2D(uLand, vLand / uLandSize);
  float mottle = sin(vLand.x * 0.83 + sin(vLand.y * 0.61) * 1.7) * sin(vLand.y * 0.74 + sin(vLand.x * 0.52) * 1.3);
  vec3 ground = mix(vec3(0.47, 0.80, 0.33), vec3(0.56, 0.86, 0.38), smoothstep(-0.25, 0.25, mottle));
  ground = mix(ground, vec3(0.36, 0.68, 0.27), smoothstep(0.3, 0.7, kind.a));
  float edge = 1.0 - smoothstep(0.0, 0.16, abs(kind.r - 0.5));
  ground = mix(ground, vec3(0.93, 0.80, 0.56), smoothstep(0.44, 0.56, kind.r));
  ground *= 1.0 - edge * 0.07;
  ground = mix(ground, vec3(0.97, 0.90, 0.68), smoothstep(0.4, 0.6, kind.g));
  ground = mix(ground, vec3(0.50, 0.74, 0.62), smoothstep(0.25, 0.6, kind.b));
  // Written above as they look; lit as light.
  diffuseColor.rgb = pow(ground, vec3(2.2));
`

export function buildGround(land: Land): THREE.Mesh {
  const [x0, z0, x1, z1] = [-MARGIN, -MARGIN, land.wide + MARGIN, land.deep + MARGIN]
  const [across, down] = [(x1 - x0) * 2 + 1, (z1 - z0) * 2 + 1]
  const place = new Float32Array(across * down * 3)
  for (let j = 0; j < down; j += 1) {
    for (let i = 0; i < across; i += 1) {
      const [x, z] = [x0 + i / 2, z0 + j / 2]
      // The tiles this corner belongs to: one in the middle of a tile, two on an edge, four on a corner.
      const xs = Number.isInteger(x) ? [x - 1, x] : [Math.floor(x)]
      const zs = Number.isInteger(z) ? [z - 1, z] : [Math.floor(z)]
      // The highest of them wins, so a bank is all inside the water's own tile: a tile that can be stood on is dry to its edge.
      let high = -Infinity
      for (const tz of zs) for (const tx of xs) high = Math.max(high, HIGH[kindAt(land, tx, tz)])
      place.set([x, high, z], (j * across + i) * 3)
    }
  }
  const index: number[] = []
  for (let j = 0; j < down - 1; j += 1) {
    for (let i = 0; i < across - 1; i += 1) {
      const a = j * across + i
      index.push(a, a + across, a + 1, a + 1, a + across, a + across + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const picture = landPicture(land)
  const material = bendable(new THREE.MeshLambertMaterial(), { head: 'varying vec2 vLand;', body: 'vLand = (modelMatrix * vec4(transformed, 1.0)).xz;' })
  const bent = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    bent.call(material, shader, renderer)
    shader.uniforms.uLand = { value: picture }
    shader.uniforms.uLandSize = { value: new THREE.Vector2(land.wide, land.deep) }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uLand;\nuniform vec2 uLandSize;\nvarying vec2 vLand;')
      .replace('#include <color_fragment>', PAINT)
  }
  material.customProgramCacheKey = () => 'ground'
  material.addEventListener('dispose', () => picture.dispose())
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

/** River, pond and sea: one sheet just under the grass, showing wherever the ground dips below it. */
export function buildWater(land: Land): THREE.Mesh {
  const [wide, deep] = [land.wide + MARGIN * 2, land.deep + MARGIN * 2]
  const geometry = new THREE.PlaneGeometry(wide, deep, wide, deep).rotateX(-Math.PI / 2).translate(land.wide / 2, WATER_LEVEL, land.deep / 2)
  const material = new THREE.ShaderMaterial({
    uniforms: { ...bend, uLight: { value: new THREE.Color('#ffffff') } },
    transparent: true,
    vertexShader: /* glsl */ `
      ${BEND_HEAD}
      varying vec2 vAt;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vAt = world.xz;
        gl_Position = projectionMatrix * viewMatrix * bent(world);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLight;
      varying vec2 vAt;
      void main() {
        float a = sin(vAt.x * 2.1 + uTime * 0.9) + sin(vAt.y * 2.7 - uTime * 0.7) + sin((vAt.x + vAt.y) * 1.3 + uTime * 0.5);
        float glint = smoothstep(2.2, 2.75, a);
        vec3 colour = mix(vec3(0.30, 0.72, 0.86), vec3(0.42, 0.84, 0.92), 0.5 + 0.5 * sin(vAt.x * 0.6 + vAt.y * 0.4 + uTime * 0.3));
        gl_FragColor = vec4((colour + glint * 0.35) * uLight, 0.82);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

/** The sky: two colours behind everything, top to bottom of the screen. */
export function buildSky(): { mesh: THREE.Mesh; top: THREE.Color; low: THREE.Color } {
  const top = new THREE.Color()
  const low = new THREE.Color()
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uTop: { value: top }, uLow: { value: low } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying float vUp; void main() { vUp = position.y * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uLow;
        varying float vUp;
        void main() {
          gl_FragColor = vec4(mix(uLow, uTop, smoothstep(0.35, 1.0, vUp)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, top, low }
}
