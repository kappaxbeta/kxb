'use client'

import { useGLTF } from '@react-three/drei'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useRainbowFor } from '@/app/world/_canvas/rainbow'
import { BLOCK_SCALE, blockY } from '@/app/world/shots/pieces'
import { setBlocks, setReach } from '@/app/world/shots/set-cache'
import { modelUrl } from '@/domain/lounge/palette'
import type { BlockSpec, Vec3 } from '@/domain/studio/scene'

const ORIGIN: Vec3 = [0, 0, 0]

/**
 * The world a scene names as its set, drawn.
 *
 * The other half of `SetSpec` in `@/domain/studio/scene`: the document carries
 * a world id, and this is the thing that turns one into blocks on screen. Both
 * halves of the studio use it, and so does the player at `/s/<id>`, so a set
 * looks the same in the editor, in the recording and in the link you sent.
 *
 * ---------------------------------------------------------------------------
 * Drawn as instances, not as clones
 * ---------------------------------------------------------------------------
 * `@/app/world/shots/pieces` clones a glTF per block, which is right for the
 * dozen props a still places by hand and hopeless for a world: a built world is
 * routinely thousands of blocks, and thousands of cloned scene graphs is
 * thousands of draw calls and an editor at two frames a second.
 *
 * So one `InstancedMesh` per model, exactly as the lounge draws the same worlds
 * and for the same reason - twenty-odd draw calls whatever the block count. It
 * is the reason the set has no per-block cap worth speaking of while a
 * hand-placed block still does.
 */

export function WorldSet({
  worldId,
  from: [x, y, z] = ORIGIN,
  /**
   * How far the set reaches, once it is known.
   *
   * Reported upward rather than measured up there, because the stage does not
   * have the blocks - that is the entire point of a set being a reference - and
   * a shadow camera sized to the document alone would light a metre of a world
   * that is forty across, which reads as the far half being unlit rather than
   * as a shadow map that ran out.
   */
  onReach,
}: {
  worldId: string
  /** See `SetSpec.from`. */
  from?: Vec3
  onReach?: (worldId: string, reach: number) => void
}) {
  const { blocks } = use(setBlocks(worldId))

  /** One list per model, which is one `InstancedMesh` per model below. */
  const grouped = useMemo(() => {
    const out = new Map<string, BlockSpec[]>()
    for (const block of blocks) {
      const held = out.get(block.model)
      if (held) held.push(block)
      else out.set(block.model, [block])
    }
    return [...out.entries()]
  }, [blocks])

  useEffect(() => {
    onReach?.(worldId, setReach(blocks) + Math.max(Math.abs(x), Math.abs(z)))
  }, [worldId, blocks, onReach, x, z])

  return (
    <group position={[-x, -y, -z]}>
      {grouped.map(([model, placements]) => (
        <BlockInstances key={model} model={model} blocks={placements} />
      ))}
    </group>
  )
}

/**
 * Every block of one model, as a single draw.
 *
 * The lounge's `BlockInstances` with one difference, and it is the coordinate
 * convention rather than anything structural: a lounge cell is addressed by its
 * corner and offset by half a block to find its centre, while a scene's blocks
 * are already centres with their *top* face named. `blockY` is that difference,
 * and it is the same function the hand-placed blocks go through - which is what
 * makes a crate you drop on an imported floor land on the floor.
 */
function BlockInstances({ model, blocks }: { model: string; blocks: BlockSpec[] }) {
  const { scene } = useGLTF(modelUrl(model))
  const meshRef = useRef<THREE.InstancedMesh>(null)
  // Null unless the scene asked for a rainbow and this model is in it. A set is
  // where the mode earns its keep: somebody's whole town, in glass.
  const skin = useRainbowFor(model)

  // The palette models are single-mesh cubes, so the first mesh is the model.
  // A model that is not - none are today - would draw as its first piece rather
  // than not at all.
  const source = useMemo(() => {
    let found: THREE.Mesh | null = null
    scene.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!found && mesh.isMesh) found = mesh
    })
    return found as THREE.Mesh | null
  }, [scene])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const matrix = new THREE.Matrix4()
    const translation = new THREE.Vector3()
    const rotation = new THREE.Quaternion()
    const scale = new THREE.Vector3(BLOCK_SCALE, BLOCK_SCALE, BLOCK_SCALE)

    blocks.forEach((block, index) => {
      translation.set(block.x, blockY(block.top), block.z)
      rotation.setFromEuler(new THREE.Euler(0, (block.rotation * Math.PI) / 180, 0))
      matrix.compose(translation, rotation, scale)
      mesh.setMatrixAt(index, matrix)
    })
    mesh.count = blocks.length
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    // `skin` is a dependency because it is a constructor argument below, and
    // R3F rebuilds the mesh when those change - a fresh one has none of these
    // matrices on it, so without this the rainbow would empty the set.
  }, [blocks, skin])

  if (!source) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[
        source.geometry,
        skin ?? (source.material as THREE.Material),
        Math.max(blocks.length, 1),
      ]}
      castShadow
      receiveShadow
    />
  )
}
