import * as THREE from 'three'

/**
 * Many copies of one model, laid out afresh every frame.
 *
 * `begin`, any number of `add`, `end`. The buffers double when they are full
 * and never shrink. A hundred skaters are one draw call.
 */
const spot = new THREE.Vector3()
const turn = new THREE.Quaternion()
const size = new THREE.Vector3()
const lean = new THREE.Euler()
const tip = new THREE.Quaternion()
const SIDEWAYS = new THREE.Vector3(1, 0, 0)
const place = new THREE.Matrix4()

export class Batch {
  readonly mesh: THREE.InstancedMesh
  private tints: Float32Array
  private states: Float32Array
  private room: number
  private used = 0

  constructor(geometry: THREE.BufferGeometry, private material: THREE.Material, room = 16) {
    this.room = room
    this.tints = new Float32Array(room * 3)
    this.states = new Float32Array(room * 4)
    this.mesh = new THREE.InstancedMesh(geometry, material, room)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.bind()
  }

  private bind(): void {
    const { geometry } = this.mesh
    geometry.setAttribute('iTint', new THREE.InstancedBufferAttribute(this.tints, 3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('iState', new THREE.InstancedBufferAttribute(this.states, 4).setUsage(THREE.DynamicDrawUsage))
  }

  begin(): void {
    this.used = 0
  }

  add(x: number, y: number, z: number, look: { lean?: number; turn?: number; tilt?: number; roll?: number; size?: number; tint?: THREE.Color; built?: number; hit?: number; plan?: number; own?: number }): void {
    if (this.used >= this.room) this.grow()
    const index = this.used
    this.used += 1
    const { lean: back = 0, turn: about = 0, tilt = 0, roll = 0, size: big = 1, tint, built = 1, hit = 0, plan = 0, own = 0 } = look
    // Leaning is done last and towards the back of the room, whichever way somebody faces.
    place.compose(spot.set(x, y, z), turn.setFromEuler(lean.set(tilt, about, roll, 'YXZ')).premultiply(tip.setFromAxisAngle(SIDEWAYS, -back)), size.set(big, big, big))
    this.mesh.setMatrixAt(index, place)
    this.tints.set(tint ? [tint.r, tint.g, tint.b] : [1, 1, 1], index * 3)
    this.states.set([built, hit, plan, own], index * 4)
  }

  end(): void {
    this.mesh.count = this.used
    this.mesh.visible = this.used > 0
    if (this.used === 0) return
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.geometry.attributes.iTint.needsUpdate = true
    this.mesh.geometry.attributes.iState.needsUpdate = true
  }

  private grow(): void {
    const was = this.mesh.instanceMatrix.array
    this.room *= 2
    const matrices = new Float32Array(this.room * 16)
    matrices.set(was)
    this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(matrices, 16).setUsage(THREE.DynamicDrawUsage)
    const tints = new Float32Array(this.room * 3)
    tints.set(this.tints)
    const states = new Float32Array(this.room * 4)
    states.set(this.states)
    this.tints = tints
    this.states = states
    // The old buffers belong to a vertex layout that no longer fits.
    this.mesh.geometry.dispose()
    this.bind()
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.dispose()
  }
}
