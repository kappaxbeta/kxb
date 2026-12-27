import * as THREE from 'three'
import { depth, HOLE, inkOf, STEP_TURN, tallness, type Finish, type Shape } from '../village'
import { circle, Kit, type Look } from './kit'

/** The shapes of the Shape Lab, at their real size, so that their edges stay as thin on a tower as on a pebble. */
const LOOKS: Record<Finish, Omit<Look, 'colour'>> = {
  neon: { edge: 1, glow: 0.12 },
  solid: { edge: 0.15 },
  glass: { edge: 1, glow: 0.4, finish: 1 },
  wire: { edge: 1, glow: 1, finish: 2 },
}

export function addShape(kit: Kit, shape: Shape): void {
  const { w, h, d } = shape
  const look: Look = { colour: inkOf(shape), ...LOOKS[shape.finish] }
  // Lifted by half its height, so that lying down turns it about its own middle.
  const around = new THREE.Matrix4().makeTranslation(shape.x, shape.y + tallness(shape) / 2, shape.z)
  const turn = shape.turn * STEP_TURN
  kit.at(around.elements[12], around.elements[13], around.elements[14], turn, shape.lay ? -Math.PI / 2 : 0)
  const [x, y] = [w / 2, h / 2]
  switch (shape.shape) {
    case 'platform':
    case 'cube':
      kit.box(0, -y, 0, w, h, d, look)
      break
    case 'ramp': {
      const slope = Math.hypot(h, d)
      kit.quad([-x, -y, d / 2], [x, -y, d / 2], [x, y, -d / 2], [-x, y, -d / 2], look, w, slope)
      kit.quad([x, -y, -d / 2], [-x, -y, -d / 2], [-x, y, -d / 2], [x, y, -d / 2], look, w, h)
      kit.quad([-x, -y, -d / 2], [x, -y, -d / 2], [x, -y, d / 2], [-x, -y, d / 2], look, w, d)
      for (const side of [-1, 1]) kit.quad([side * x, -y, d / 2], [side * x, -y, -d / 2], [side * x, y, -d / 2], [side * x, y, -d / 2], look, d, h)
      break
    }
    case 'ball':
      kit.ball(0, 0, 0, x, y, d / 2, look, 18)
      break
    case 'dome':
      kit.ball(0, -y, 0, x, h, d / 2, look, 18, 0)
      break
    case 'pillar':
      kit.drum(0, -y, 0, x, x, h, 24, look, 0, d / w)
      break
    case 'cone':
      kit.drum(0, -y, 0, x, 0, h, 24, look, 0, d / w)
      break
    case 'pyramid':
      kit.drum(0, -y, 0, x * Math.SQRT2, 0, h, 4, look, Math.PI / 4, d / w)
      break
    case 'crystal':
      kit.drum(0, 0, 0, x, 0, y, 4, look, 0, d / w).drum(0, -y, 0, 0, x, y, 4, look, 0, d / w)
      break
    case 'ring':
      kit.slab(circle(x, 32, y), circle(x * HOLE, 32, y * HOLE), 0, d, look)
      break
    case 'arch': {
      // The way through is half an ellipse on two straight sides, as ../village/shape-kinds has it.
      const inner: [number, number][] = [[x * HOLE, -y], ...circle(x * HOLE, 32, y * 0.5).slice(0, 17), [-x * HOLE, -y]]
      const outer: [number, number][] = inner.map(([px, py], index) => {
        if (index === 0) return [x, -y]
        if (index === inner.length - 1) return [-x, -y]
        const angle = ((index - 1) / 16) * Math.PI
        const [c, s] = [Math.cos(angle), Math.sin(angle)]
        const reach = 1 / Math.max(Math.abs(c), Math.abs(s), 1e-6)
        return py >= -1e-6 ? [c * reach * x, s * reach * y] : [px, py]
      })
      // Closed under the feet as well, where nobody looks.
      kit.slab(outer, inner, 0, d, look)
      break
    }
  }
  kit.at()
}
/** A frame round each piece in hand, a little larger than it is. */
export function frameGeometry(shapes: readonly Shape[]): THREE.BufferGeometry {
  const kit = new Kit()
  for (const shape of shapes) kit.at(shape.x, shape.y, shape.z, shape.turn * STEP_TURN).box(0, -0.06, 0, shape.w + 0.14, tallness(shape) + 0.12, depth(shape) + 0.14, { colour: '#fffb96', edge: 1, glow: 1, finish: 2 })
  return kit.build()
}
