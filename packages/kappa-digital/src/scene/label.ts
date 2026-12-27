import * as THREE from 'three'

/** A name over somebody's head, and what they have just said. */
export class Label {
  readonly sprite: THREE.Sprite
  private canvas = document.createElement('canvas')
  private texture = new THREE.CanvasTexture(this.canvas)
  private text = ''

  constructor() {
    this.canvas.width = 512
    this.canvas.height = 128
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, transparent: true, depthTest: false, depthWrite: false, fog: false }))
    this.sprite.scale.set(2, 0.5, 1)
    this.sprite.renderOrder = 5
  }
  write(name: string, said: string | null): void {
    const text = said ? `${said}` : name
    if (text === this.text) return
    this.text = text
    const pen = this.canvas.getContext('2d')
    if (!pen) return
    pen.clearRect(0, 0, 512, 128)
    // The page's own pixel letters, whatever name the font was given there.
    const family = getComputedStyle(document.querySelector('.font-pixel') ?? document.body).fontFamily
    let size = said ? 64 : 48
    do pen.font = `${size}px ${family}`
    while (pen.measureText(text).width > 460 && (size -= 4) > 16)
    const wide = pen.measureText(text).width + 36
    pen.fillStyle = said ? '#fffb96' : 'rgba(42, 20, 88, 0.85)'
    pen.fillRect(256 - wide / 2, 64 - size * 0.62, wide, size * 1.24)
    pen.fillStyle = said ? '#2a1458' : '#ffffff'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, 256, 66)
    this.texture.needsUpdate = true
  }
  dispose(): void {
    this.texture.dispose()
    this.sprite.material.dispose()
  }
}
