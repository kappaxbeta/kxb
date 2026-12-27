import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { bendable } from './bend'

/**
 * The kits the site already ships, fetched once and handed out as often as
 * asked.
 *
 * Every model in a kit is painted from that kit's one small picture, so this
 * keeps one material per picture and gives it to every model that uses it: a
 * forest of forty files is one material, one texture and one shader program.
 * The materials are matte on purpose. Kay's models are flat colour, and a
 * village lit like a toy reads better at phone size than one lit like a film.
 */
export const PACKS = '/xp/packs'

const loader = new GLTFLoader()
const files = new Map<string, Promise<GLTF>>()
const ready = new Map<string, GLTF>()
const paints = new Map<string, THREE.Material>()

/** Everything that glows by itself, so the time of day can turn it up after dark. */
export const glowing: THREE.MeshLambertMaterial[] = []

function matte(file: string, from: THREE.Material): THREE.Material {
  const standard = from as THREE.MeshStandardMaterial
  const glows = !!standard.emissiveMap || (standard.emissive && standard.emissive.r + standard.emissive.g + standard.emissive.b > 0.1)
  const key = `${file.slice(0, file.lastIndexOf('/'))}:${standard.map ? 'map' : 'plain'}:${glows ? 'glow' : ''}:${standard.vertexColors ? 'v' : ''}`
  let paint = paints.get(key)
  if (!paint) {
    // Everything from a kit stands up, so everything from a kit can be in the way: see `hole` in ./bend.
    const made = bendable(new THREE.MeshLambertMaterial({ map: standard.map, vertexColors: standard.vertexColors, color: standard.map ? 0xffffff : standard.color }), { seeThrough: true })
    if (glows) {
      made.emissive.set('#ffd9a0')
      made.emissiveMap = standard.map
      made.emissiveIntensity = 0.5
      glowing.push(made)
    }
    paints.set(key, (paint = made))
  }
  return paint
}

export function fetchModel(file: string): Promise<GLTF> {
  let model = files.get(file)
  if (!model) {
    model = loader.loadAsync(`${PACKS}/${file}`).then((gltf) => {
      gltf.scene.traverse((one) => {
        const mesh = one as THREE.Mesh
        if (!mesh.isMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return
        const old = mesh.material as THREE.Material
        mesh.material = matte(file, old)
        old.dispose()
      })
      ready.set(file, gltf)
      return gltf
    })
    // A failed fetch is not remembered: the next try may have a network.
    model.catch(() => files.delete(file))
    files.set(file, model)
  }
  return model
}

/** A model that has arrived, as a new object sharing its shapes and paint. Nothing, if it has not. */
export function make(file: string, scale = 1): THREE.Object3D | null {
  const gltf = ready.get(file)
  if (!gltf) return null
  const copy = gltf.scene.clone(true)
  copy.scale.setScalar(scale)
  return copy
}

/** The first shape in a model, for drawing a great many of it in one go. */
export function shapeOf(file: string): { geometry: THREE.BufferGeometry; material: THREE.Material } | null {
  let found: { geometry: THREE.BufferGeometry; material: THREE.Material } | null = null
  ready.get(file)?.scene.traverse((one) => {
    const mesh = one as THREE.Mesh
    if (mesh.isMesh && !found) found = { geometry: mesh.geometry, material: mesh.material as THREE.Material }
  })
  return found
}

export const forest = (model: string, colour = 1): string => `forest/color${colour}/${model}_Color${colour}.gltf`

/** A soft dark spot to stand things on. One texture, made here, for every shadow in the village. */
let spot: THREE.MeshBasicMaterial | null = null
const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
export function shadow(wide: number, deep = wide): THREE.Mesh {
  if (!spot) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const pen = canvas.getContext('2d')!
    const fade = pen.createRadialGradient(32, 32, 2, 32, 32, 32)
    fade.addColorStop(0, 'rgba(0,0,0,0.42)')
    fade.addColorStop(0.6, 'rgba(0,0,0,0.25)')
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    pen.fillStyle = fade
    pen.fillRect(0, 0, 64, 64)
    spot = bendable(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  }
  const mesh = new THREE.Mesh(disc, spot)
  mesh.scale.set(wide, 1, deep)
  mesh.position.y = 0.02
  mesh.renderOrder = 1
  return mesh
}
