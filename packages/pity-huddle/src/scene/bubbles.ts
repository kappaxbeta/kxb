import * as THREE from 'three'

/** What somebody says, over their head: words are the page's business, so these are elements and not pixels. */
type Bubble = { element: HTMLElement; who: number; until: number }
const FOR = 1.15
const MOST = 4
const spot = new THREE.Vector3()

export class Bubbles {
  private all: Bubble[] = []
  private clock = 0

  constructor(private host: HTMLElement) {}

  say(who: number, text: string): void {
    const old = this.all.find((one) => one.who === who)
    if (old) this.drop(old)
    if (this.all.length >= MOST) this.drop(this.all[0])
    const element = document.createElement('span')
    element.dataset.bubble = ''
    element.setAttribute('aria-hidden', 'true')
    element.textContent = text
    this.host.append(element)
    this.all.push({ element, who, until: this.clock + FOR })
  }

  update(dt: number, camera: THREE.Camera, where: (who: number) => { x: number; y: number; z: number } | null, wide: number, high: number): void {
    this.clock += dt
    for (const one of [...this.all]) {
      const at = where(one.who)
      if (!at || this.clock > one.until) {
        this.drop(one)
        continue
      }
      spot.set(at.x, at.y, at.z).project(camera)
      const half = one.element.offsetWidth / 2 + 4
      const x = Math.max(half, Math.min(wide - half, (spot.x * 0.5 + 0.5) * wide))
      one.element.style.transform = `translate(${x.toFixed(1)}px, ${((0.5 - spot.y * 0.5) * high).toFixed(1)}px) translate(-50%, -100%)`
    }
  }

  clear(): void {
    for (const one of [...this.all]) this.drop(one)
  }

  private drop(bubble: Bubble): void {
    bubble.element.remove()
    this.all = this.all.filter((one) => one !== bubble)
  }
}
