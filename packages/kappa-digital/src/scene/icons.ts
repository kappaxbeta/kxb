import * as THREE from 'three'
import { isTreat, kindOf, SHAPES, sortOf, type Item, type ShapeKind } from '../village'
import { Kit } from './kit'
import { paint } from './paint'
import { parcelGeometry } from './parcel'
import { plantGeometry } from './plant-models'
import { treatGeometry } from './robot-view'
import { addShape } from './shape-models'
import { thingGeometry } from './thing-models'
import { shared } from './world-shader'

/** Little pictures of things for the pockets and the vendor: the same models, photographed once each. */
const SIZE = 96
export class Icons {
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60)
  private target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 })
  private material = paint()
  private made = new Map<string, string>()

  constructor(private renderer: THREE.WebGLRenderer) {}

  item(item: Item): string {
    const [sort, kind] = [sortOf(item), kindOf(item)]
    if (isTreat(kind)) return this.shoot(item, () => treatGeometry(kind))
    return this.shoot(item, () => (sort === 'thing' ? thingGeometry(kind) : sort === 'seed' ? plantGeometry(kind, 'body') : plantGeometry(kind, 'crop')), sort === 'seed' ? plantGeometry(kind, 'crop') : undefined)
  }
  parcel(wrap: number): string {
    return this.shoot(`parcel:${wrap}`, () => parcelGeometry(wrap))
  }
  shape(kind: ShapeKind): string {
    return this.shoot(`shape:${kind}`, () => {
      const kit = new Kit()
      const [w, h, d] = SHAPES[kind].size
      addShape(kit, { id: 0, shape: kind, place: 'out', x: 0, y: 0, z: 0, w, h, d, turn: 1, lay: false, colour: 1, finish: 'neon' })
      return kit.build()
    })
  }

  private shoot(name: string, make: () => THREE.BufferGeometry, more?: THREE.BufferGeometry): string {
    const old = this.made.get(name)
    if (old !== undefined) return old
    const { renderer, scene, camera, target } = this
    const meshes = [make(), ...(more ? [more] : [])].map((geometry) => new THREE.Mesh(geometry, this.material))
    scene.add(...meshes)
    const box = new THREE.Box3()
    for (const mesh of meshes) box.expandByObject(mesh)
    const middle = box.getCenter(new THREE.Vector3())
    const round = Math.max(0.2, box.getSize(new THREE.Vector3()).length() / 2)
    camera.position.copy(middle).add(new THREE.Vector3(0.45, 0.42, 1).normalize().multiplyScalar(round / Math.sin(THREE.MathUtils.degToRad(12.5))))
    camera.lookAt(middle)
    // A portrait is taken in daylight, on flat ground, whatever the village is doing.
    const kept = { curve: shared.uCurve.value, night: shared.uNight.value, far: shared.uFar.value.clone(), me: shared.uMe.value.z, shade: shared.uShade.value.clone() }
    shared.uCurve.value = shared.uNight.value = shared.uMe.value.z = 0
    shared.uFar.value.set(900, 999)
    shared.uShade.value.set('#8f7bea')
    const before = renderer.getRenderTarget()
    const clear = renderer.getClearAlpha()
    renderer.setRenderTarget(target)
    renderer.setClearAlpha(0)
    renderer.clear()
    renderer.render(scene, camera)
    const pixels = new Uint8Array(SIZE * SIZE * 4)
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels)
    renderer.setRenderTarget(before)
    renderer.setClearAlpha(clear)
    shared.uCurve.value = kept.curve
    shared.uNight.value = kept.night
    shared.uFar.value.copy(kept.far)
    shared.uMe.value.z = kept.me
    shared.uShade.value.copy(kept.shade)
    scene.remove(...meshes)

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    const pen = canvas.getContext('2d')
    let picture = ''
    if (pen) {
      const image = pen.createImageData(SIZE, SIZE)
      for (let y = 0; y < SIZE; y += 1)
        for (let x = 0; x < SIZE; x += 1) {
          const [from, to] = [((SIZE - 1 - y) * SIZE + x) * 4, (y * SIZE + x) * 4]
          // The target is linear light and a canvas is not.
          for (let part = 0; part < 3; part += 1) image.data[to + part] = 255 * (pixels[from + part] / 255) ** (1 / 2.2)
          image.data[to + 3] = pixels[from + 3]
        }
      pen.putImageData(image, 0, 0)
      picture = canvas.toDataURL()
    }
    this.made.set(name, picture)
    return picture
  }
  dispose(): void {
    this.target.dispose()
    this.material.dispose()
  }
}
