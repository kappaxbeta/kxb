import * as THREE from 'three'

/** Many of the same thing in one draw call. Emptied, filled and closed again every frame. */
export class Flock {
  readonly group = new THREE.Group()
  private meshes = new Map<THREE.BufferGeometry, THREE.InstancedMesh>()
  private matrix = new THREE.Matrix4()
  private turn = new THREE.Quaternion()
  private up = new THREE.Vector3(0, 1, 0)
  private where = new THREE.Vector3()
  private size = new THREE.Vector3()

  constructor(private material: THREE.Material) {}

  open(): void {
    for (const mesh of this.meshes.values()) mesh.count = 0
  }
  add(geometry: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0, scale = 1, tall = scale): void {
    let mesh = this.meshes.get(geometry)
    if (!mesh || mesh.count >= mesh.instanceMatrix.count) {
      const old = mesh
      mesh = new THREE.InstancedMesh(geometry, this.material, old ? old.instanceMatrix.count * 2 : 16)
      mesh.frustumCulled = false
      mesh.count = old?.count ?? 0
      if (old) {
        mesh.instanceMatrix.array.set(old.instanceMatrix.array)
        this.group.remove(old)
        old.dispose()
      }
      this.meshes.set(geometry, mesh)
      this.group.add(mesh)
    }
    this.matrix.compose(this.where.set(x, y, z), this.turn.setFromAxisAngle(this.up, turn), this.size.set(scale, tall, scale))
    mesh.setMatrixAt(mesh.count, this.matrix)
    mesh.count += 1
  }
  close(): void {
    for (const mesh of this.meshes.values()) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  dispose(): void {
    for (const mesh of this.meshes.values()) mesh.dispose()
  }
}
