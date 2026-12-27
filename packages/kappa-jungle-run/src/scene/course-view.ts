import * as THREE from 'three'
import { CRUMBLES, middleAt, type Course } from '../course'
import { paintedMaterial } from './bend'
import { buildBlock, buildSlab, buildWall } from './pieces'
import type { Piece, View } from './view'

/** How far ahead pieces are built. The fog has the rest. */
const AHEAD = 150
/** At most this many a frame, so that a new stretch never costs a stutter. */
const PER_FRAME = 2

/**
 * The course, as meshes that come and go with it.
 *
 * Every piece is built once when it comes into sight and let go when it is
 * behind. The rules' objects are the keys: what has been forgotten there is
 * taken down here.
 */
export class CourseView implements Piece {
  readonly object = new THREE.Group()
  private material = paintedMaterial()
  private meshes = new Map<number, THREE.Mesh>()
  private course: Course | null = null
  /** When each mushroom last threw somebody. */
  private thrown = new Map<number, number>()

  update({ run, s, time, cues }: View): void {
    if (this.course !== run.course) {
      this.clear()
      this.course = run.course
    }
    let build = this.meshes.size === 0 ? Infinity : PER_FRAME
    const keep = new Set<number>()
    const show = (id: number, s0: number, make: () => THREE.BufferGeometry): THREE.Mesh | null => {
      if (s0 > s + AHEAD) return null
      let mesh = this.meshes.get(id)
      if (!mesh) {
        if (build <= 0) return null
        build -= 1
        mesh = new THREE.Mesh(make(), this.material)
        // The bend moves things the frustum does not know about.
        mesh.frustumCulled = false
        this.meshes.set(id, mesh)
        this.object.add(mesh)
      }
      keep.add(id)
      return mesh
    }

    if (cues.some((cue) => cue.type === 'bounce')) {
      const from = run.course.slabs.find((one) => one.kind === 'mushroom' && one.s0 - 1 < run.s && one.s1 + 2 > run.s)
      if (from) this.thrown.set(from.id, time)
    }
    for (const slab of run.course.slabs) {
      const mesh = show(slab.id, slab.s0, () => buildSlab(slab))
      if (!mesh) continue
      mesh.position.set(middleAt(slab, run.t), slab.y, -slab.s0)
      if (slab.kind === 'mushroom') {
        const since = time - (this.thrown.get(slab.id) ?? -9)
        mesh.scale.y = 1 - Math.exp(-since * 5) * Math.cos(since * 24) * 0.3
      }
      if (slab.kind === 'crumble' && slab.touched !== null) {
        const since = run.t - slab.touched
        const gone = Math.max(0, since - CRUMBLES)
        mesh.position.x += gone > 0 ? 0 : Math.sin(since * 70) * 0.05
        mesh.position.y -= gone * gone * 16 + Math.min(since, CRUMBLES) * 0.12
        mesh.rotation.set(gone * 0.7, 0, gone * (slab.seed - 0.5) * 2.4)
      }
    }
    for (const wall of run.course.walls) show(wall.id, wall.s0, () => buildWall(wall))?.position.set(wall.x, wall.y0, -wall.s0)
    for (const block of run.course.blocks) {
      const base = block.kind === 'branch' ? block.y1 - 3.4 : block.y0
      show(block.id, block.s0, () => buildBlock(block))?.position.set(block.x, base, -(block.s0 + block.s1) / 2)
    }

    for (const [id, mesh] of this.meshes) {
      if (keep.has(id)) continue
      mesh.geometry.dispose()
      this.object.remove(mesh)
      this.meshes.delete(id)
      this.thrown.delete(id)
    }
  }

  private clear(): void {
    for (const mesh of this.meshes.values()) mesh.geometry.dispose()
    this.object.clear()
    this.meshes.clear()
    this.thrown.clear()
  }

  dispose(): void {
    this.clear()
    this.material.dispose()
  }
}
