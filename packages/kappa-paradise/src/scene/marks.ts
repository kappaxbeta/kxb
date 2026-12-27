import * as THREE from 'three'
import { bendable } from './bend'
import type { Piece, View } from './view'

/**
 * The mark on the tile in front of you.
 *
 * It is the whole of aiming in this game. Nothing is ever clicked on, so the
 * one tile the button would act on has to be plain before the button is
 * pressed: a soft square for "this one", and a bright one when something would
 * go into it.
 */
export class Marks implements Piece {
  readonly object: THREE.Mesh
  private paint: THREE.MeshBasicMaterial

  constructor() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const pen = canvas.getContext('2d')!
    pen.strokeStyle = '#ffffff'
    pen.lineWidth = 9
    pen.lineJoin = 'round'
    pen.beginPath()
    pen.roundRect(14, 14, 100, 100, 26)
    pen.stroke()
    pen.fillStyle = 'rgba(255,255,255,0.22)'
    pen.fill()
    this.paint = bendable(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 2, 2).rotateX(-Math.PI / 2), this.paint)
    this.object.renderOrder = 2
    this.object.frustumCulled = false
  }

  update({ offer, posing, time, village }: View): void {
    this.object.visible = !!offer && !posing && village.me.pose === 'up'
    if (!offer) return
    const going = offer.main?.verb === 'plant' || offer.main?.verb === 'place'
    this.object.position.set(offer.tile.x + 0.5, 0.035, offer.tile.z + 0.5)
    this.object.scale.setScalar(0.9 + Math.sin(time * 5) * 0.03)
    this.paint.color.set(going ? '#ffe36e' : '#ffffff')
    this.paint.opacity = offer.main ? 0.95 : 0.4
  }

  dispose(): void {
    this.object.geometry.dispose()
    this.paint.map?.dispose()
    this.paint.dispose()
  }
}
