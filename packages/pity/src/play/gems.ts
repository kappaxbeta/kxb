import { gemUrl } from '../art/gem'
import { PAINT } from '../art/palette'
import { KINDS, type Kind } from '../rules/pieces'

/**
 * The seven blocks, ready to stamp.
 *
 * Rasterised once per size: a vector drawn two hundred times a frame is the
 * whole frame. Until the pictures have decoded - a tick or two - a block is a
 * plain square of its own colour.
 */
export function createGems() {
  const pictures = new Map<Kind, HTMLImageElement>()
  for (const kind of KINDS) {
    const image = new Image()
    image.src = gemUrl(kind)
    pictures.set(kind, image)
  }
  let size = 0
  const stamps = new Map<Kind, HTMLCanvasElement>()

  return (ctx: CanvasRenderingContext2D, x: number, y: number, side: number, kind: Kind) => {
    if (side !== size) {
      stamps.clear()
      size = side
    }
    let stamp = stamps.get(kind)
    const picture = pictures.get(kind)
    if (!stamp && picture?.complete && picture.naturalWidth > 0) {
      stamp = document.createElement('canvas')
      stamp.width = stamp.height = side
      stamp.getContext('2d')?.drawImage(picture, 0, 0, side, side)
      stamps.set(kind, stamp)
    }
    if (stamp) return ctx.drawImage(stamp, x, y)
    ctx.fillStyle = PAINT[kind].face
    ctx.fillRect(x, y, side, side)
  }
}

export type Gems = ReturnType<typeof createGems>
