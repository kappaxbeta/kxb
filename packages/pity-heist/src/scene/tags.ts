import * as THREE from 'three'

/**
 * Words over heads: names, how sure a guard is of you, and what they say about
 * it. Elements of the page and not of the scene, so they are sharp and can be
 * read; styled by the page through `data-tag`.
 */
type Tag = { element: HTMLElement; text: string; seen: boolean }
const spot = new THREE.Vector3()

export class Tags {
  private layer: HTMLElement
  private tags = new Map<string, Tag>()

  constructor(host: HTMLElement) {
    this.layer = document.createElement('div')
    Object.assign(this.layer.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none' })
    this.layer.dataset.tags = ''
    host.append(this.layer)
  }

  begin(): void {
    for (const tag of this.tags.values()) tag.seen = false
  }

  show(id: string, kind: 'name' | 'meter' | 'say', text: string, x: number, high: number, y: number, camera: THREE.Camera, wide: number, tall: number, amount = 0): void {
    let tag = this.tags.get(id)
    if (!tag) {
      const element = document.createElement('span')
      element.dataset.tag = kind
      this.layer.append(element)
      tag = { element, text: '', seen: true }
      this.tags.set(id, tag)
    }
    tag.seen = true
    if (tag.text !== text) tag.element.textContent = tag.text = text
    spot.set(x, high, y).project(camera)
    const left = Math.round((spot.x * 0.5 + 0.5) * wide)
    const top = Math.round((0.5 - spot.y * 0.5) * tall)
    tag.element.style.transform = `translate(${left}px, ${top}px) translate(-50%, -100%)`
    if (kind === 'meter') tag.element.style.setProperty('--sure', amount.toFixed(2))
  }

  end(): void {
    for (const [id, tag] of this.tags) {
      if (tag.seen) continue
      tag.element.remove()
      this.tags.delete(id)
    }
  }

  dispose(): void {
    this.layer.remove()
    this.tags.clear()
  }
}
