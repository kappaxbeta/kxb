import * as THREE from 'three'

/** A name over a head, with a thin bar of how much of them is left. Redrawn only when either changes. */
export type Nametag = { object: THREE.Sprite; show(name: string, health: number, shield: number): void }

/** The app's pixel face, by the variable it is published under; a canvas cannot read a CSS class. */
function pixelFont(): string {
  const read = (element: Element) => getComputedStyle(element).getPropertyValue('--font-pixel-millennium').trim()
  return `${read(document.documentElement) || read(document.body) || 'ui-monospace'}, ui-monospace, monospace`
}

export function makeNametag(hex: string): Nametag {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const pen = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
  const object = new THREE.Sprite(material)
  object.scale.set(1.7, 0.425, 1)
  object.position.y = 2.42
  let drawn = ''
  return {
    object,
    show(name, health, shield) {
      const now = `${name}|${Math.ceil(health / 4)}|${Math.ceil(shield / 4)}`
      if (now === drawn || !pen) return
      drawn = now
      pen.clearRect(0, 0, 256, 64)
      pen.font = `28px ${pixelFont()}`
      pen.textAlign = 'center'
      pen.lineWidth = 6
      pen.strokeStyle = 'rgba(3,2,12,0.85)'
      pen.strokeText(name, 128, 30, 244)
      pen.fillStyle = hex
      pen.fillText(name, 128, 30, 244)
      pen.fillStyle = 'rgba(3,2,12,0.7)'
      pen.fillRect(58, 42, 140, 10)
      pen.fillStyle = hex
      pen.fillRect(60, 44, 1.36 * Math.max(0, health), 6)
      if (shield > 0) {
        pen.fillStyle = '#4dc3ff'
        pen.fillRect(60, 54, 1.36 * shield, 4)
      }
      texture.needsUpdate = true
    },
  }
}
