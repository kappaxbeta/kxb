import * as THREE from 'three'

/** Batches of plain bright shapes: beams, rings, bars. Like ./batch, with a colour in place of a model. */
const place = new THREE.Matrix4()

export class Flats {
  readonly mesh: THREE.InstancedMesh
  private used = 0

  constructor(geometry: THREE.BufferGeometry, private most: number, look: { opacity?: number; on?: boolean; order?: number } = {}) {
    const { opacity = 1, on = false, order = 0 } = look
    const material = new THREE.MeshBasicMaterial({ transparent: opacity < 1 || on, opacity, depthTest: !on, depthWrite: !on && opacity === 1, side: THREE.DoubleSide, toneMapped: false })
    this.mesh = new THREE.InstancedMesh(geometry, material, most)
    this.mesh.setColorAt(0, new THREE.Color())
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = order
    this.mesh.count = 0
  }

  begin(): void {
    this.used = 0
  }

  put(at: THREE.Vector3, turn: THREE.Quaternion, size: THREE.Vector3, colour: THREE.Color): void {
    if (this.used >= this.most) return
    this.mesh.setMatrixAt(this.used, place.compose(at, turn, size))
    this.mesh.setColorAt(this.used, colour)
    this.used += 1
  }

  end(): void {
    this.mesh.count = this.used
    this.mesh.visible = this.used > 0
    if (this.used === 0) return
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.mesh.dispose()
  }
}
