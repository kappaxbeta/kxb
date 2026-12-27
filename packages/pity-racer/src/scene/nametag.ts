import * as THREE from 'three'

/** Somebody's name over their car. Only people have one: a name up there means there is a person in it. */
export function nametag(name: string, colour: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.font = '700 58px ui-sans-serif, system-ui, sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.lineWidth = 12
    pen.strokeStyle = 'rgba(4, 2, 18, 0.85)'
    pen.fillStyle = colour
    const short = name.slice(0, 14).toUpperCase()
    pen.strokeText(short, 256, 48)
    pen.fillText(short, 256, 48)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }))
  sprite.scale.set(6.4, 1.2, 1)
  sprite.position.y = 3
  return sprite
}
