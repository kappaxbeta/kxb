'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { holoMaterial, lightLineMaterial } from './holo'
import { GATE, type Point, wallRuns } from './table'

/**
 * The walls: every fixed edge on the table as one hologram and one set of
 * lines of light.
 *
 * One merged mesh rather than a mesh per segment - the arch alone is
 * twenty-eight pieces, and forty draw calls of additive glass is forty
 * passes of overdraw on a phone that is already fill-rate bound. The lines
 * run along the top and the foot of every wall, which is most of what makes
 * a translucent shell read as a solid shape at all.
 */

const HEIGHT = 0.55
const THICK = 0.1

function slab(a: Point, b: Point, height: number, thick: number): THREE.BufferGeometry {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const box = new THREE.BoxGeometry(length + thick, height, thick)
  // Table (x, y) is world (x, -z): a wall from a to b turns by the table angle about world Y.
  const angle = Math.atan2(b.y - a.y, b.x - a.x)
  box.rotateY(angle)
  box.translate((a.x + b.x) / 2, height / 2, -(a.y + b.y) / 2)
  return box
}

function edges(runs: Point[][], heights: number[]): THREE.BufferGeometry {
  const positions: number[] = []
  for (const run of runs) {
    for (let index = 1; index < run.length; index += 1) {
      const a = run[index - 1]
      const b = run[index]
      for (const height of heights) positions.push(a.x, height, -a.y, b.x, height, -b.y)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geometry
}

export function Walls() {
  const { shell, lines, shellMaterial, lineMaterial } = useMemo(() => {
    const runs = wallRuns()
    const pieces: THREE.BufferGeometry[] = []
    for (const run of runs) {
      for (let index = 1; index < run.length; index += 1) pieces.push(slab(run[index - 1], run[index], HEIGHT, THICK))
    }
    pieces.push(slab(GATE.a, GATE.b, HEIGHT * 0.5, THICK * 0.6))
    const merged = mergeGeometries(pieces)
    for (const piece of pieces) piece.dispose()
    return {
      shell: merged,
      lines: edges([...runs, [GATE.a, GATE.b]], [HEIGHT, 0.02]),
      shellMaterial: holoMaterial({ hue: 0.78, spread: 0.6, opacity: 0.85, side: THREE.DoubleSide }),
      lineMaterial: lightLineMaterial(0.55, 1, 1.9),
    }
  }, [])

  useEffect(
    () => () => {
      shell.dispose()
      lines.dispose()
      shellMaterial.dispose()
      lineMaterial.dispose()
    },
    [shell, lines, shellMaterial, lineMaterial],
  )

  return (
    <group>
      <mesh geometry={shell} material={shellMaterial} renderOrder={2} />
      <lineSegments geometry={lines} material={lineMaterial} renderOrder={3} />
    </group>
  )
}
