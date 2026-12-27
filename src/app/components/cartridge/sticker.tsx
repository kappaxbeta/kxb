'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CART } from '@/app/components/cartridge/model'

/**
 * A round sticker on a cartridge: this one plays with a joystick.
 *
 * On the shell rather than over the cover. The cover is the game's own picture
 * and already carries its own badges; the corner beside it is bare plastic,
 * which is where a shop would have put one.
 *
 * Light, and the same on every cartridge whatever its hue. A sticker is added
 * afterwards by somebody else, and one that took the shell's colour would read
 * as part of the moulding and be missed.
 */

const PX = 256

/** Beside the top of the cover, clear of the moulded arrow under it. */
const AT = { x: 0.31, y: 0.3, z: CART.depth / 2 + 0.006 }
const RADIUS = 0.105
/** Put on by hand. */
const TILT = -0.18

function paint(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas')
  canvas.width = PX
  canvas.height = PX
  const pen = canvas.getContext('2d')
  if (!pen) return null

  const disc = (radius: number, fill: string) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.arc(PX / 2, PX / 2, radius, 0, Math.PI * 2)
    pen.fill()
  }
  disc(126, '#ffffff')
  disc(114, '#12091f')

  // An arcade stick from the front: the box with its two buttons, the shaft
  // leaning as it does in a hand, and the ball. Few shapes, because on a phone
  // the whole sticker is about twenty pixels across.
  pen.strokeStyle = '#ffffff'
  pen.lineCap = 'round'
  pen.lineWidth = 16
  pen.beginPath()
  pen.moveTo(112, 150)
  pen.lineTo(134, 86)
  pen.stroke()

  pen.fillStyle = '#ffffff'
  pen.beginPath()
  pen.roundRect(54, 146, 148, 48, 14)
  pen.fill()

  const dot = (x: number, y: number, radius: number, fill: string) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.arc(x, y, radius, 0, Math.PI * 2)
    pen.fill()
  }
  dot(138, 74, 30, '#ff3d81')
  dot(152, 170, 11, '#12091f')
  dot(180, 170, 11, '#12091f')

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function JoystickSticker() {
  const texture = useMemo(() => paint(), [])
  useEffect(() => () => texture?.dispose(), [texture])
  if (!texture) return null

  return (
    // No raycast, like the cover: the whole cartridge is one thing to press.
    <mesh position={[AT.x, AT.y, AT.z]} rotation={[0, 0, TILT]} raycast={() => null}>
      <circleGeometry args={[RADIUS, 48]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}
