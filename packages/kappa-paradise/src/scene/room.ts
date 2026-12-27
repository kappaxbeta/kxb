import * as THREE from 'three'
import { MAT, ROOM_DEEP, ROOM_WIDE, type HouseId } from '../village'
import { bendable } from './bend'
import type { Piece, View } from './view'

/**
 * The inside of a house: a floor, three walls, a window and a mat.
 *
 * The fourth wall is where the camera is. All three houses are one room with
 * different paper on the walls, built once and repainted on the way in, because
 * what makes a room somebody's is the furniture, and that is not drawn here.
 */
const PAPER: Record<HouseId, { wall: string; skirt: string; floor: [string, string]; mat: string }> = {
  home: { wall: '#fbe9c6', skirt: '#e59a63', floor: ['#dcab70', '#cf9c60'], mat: '#e25d4e' },
  west: { wall: '#d3f0df', skirt: '#57b38a', floor: ['#c9a57a', '#bb966b'], mat: '#3f9d7a' },
  east: { wall: '#eadcf8', skirt: '#a37bd6', floor: ['#e0b98a', '#d3aa7a'], mat: '#8f6bd1' },
}
const TALL = 2.6

export class Room implements Piece {
  readonly object = new THREE.Group()
  private wall = bendable(new THREE.MeshLambertMaterial())
  private skirt = bendable(new THREE.MeshLambertMaterial())
  private boards = [bendable(new THREE.MeshLambertMaterial()), bendable(new THREE.MeshLambertMaterial())]
  private mat = bendable(new THREE.MeshLambertMaterial())
  private pane = new THREE.MeshBasicMaterial()
  private frame = bendable(new THREE.MeshLambertMaterial({ color: '#fff7e8' }))
  private shapes: THREE.BufferGeometry[] = []
  private dressed: HouseId | null = null

  constructor() {
    const add = (wide: number, tall: number, deep: number, x: number, y: number, z: number, paint: THREE.Material) => {
      const shape = new THREE.BoxGeometry(wide, tall, deep)
      this.shapes.push(shape)
      const part = new THREE.Mesh(shape, paint)
      part.position.set(x, y, z)
      this.object.add(part)
    }
    // Boards, running away from the door.
    for (let x = 0; x < ROOM_WIDE * 2; x += 1) add(0.5, 0.2, ROOM_DEEP, x * 0.5 + 0.25, -0.1, ROOM_DEEP / 2, this.boards[x % 2])
    // The back wall and the two sides, with a skirting board round the bottom.
    add(ROOM_WIDE + 0.4, TALL, 0.2, ROOM_WIDE / 2, TALL / 2, -0.1, this.wall)
    add(0.2, TALL, ROOM_DEEP, -0.1, TALL / 2, ROOM_DEEP / 2, this.wall)
    add(0.2, TALL, ROOM_DEEP, ROOM_WIDE + 0.1, TALL / 2, ROOM_DEEP / 2, this.wall)
    add(ROOM_WIDE, 0.28, 0.06, ROOM_WIDE / 2, 0.14, 0.03, this.skirt)
    add(0.06, 0.28, ROOM_DEEP, 0.03, 0.14, ROOM_DEEP / 2, this.skirt)
    add(0.06, 0.28, ROOM_DEEP, ROOM_WIDE - 0.03, 0.14, ROOM_DEEP / 2, this.skirt)
    // A window in the back wall, which shows what time it is outside.
    add(2.3, 1.3, 0.08, ROOM_WIDE / 2, 1.55, 0.02, this.frame)
    add(2.0, 1.0, 0.1, ROOM_WIDE / 2, 1.55, 0.03, this.pane)
    add(0.08, 1.0, 0.12, ROOM_WIDE / 2, 1.55, 0.03, this.frame)
    // The mat: the way out.
    add(MAT.x1 - MAT.x0 + 0.7, 0.04, 0.7, (MAT.x0 + MAT.x1 + 1) / 2, 0.02, ROOM_DEEP - 0.42, this.mat)
  }

  update({ village, day }: View): void {
    const here = village.me.place
    this.object.visible = here !== 'village'
    if (here === 'village') return
    if (this.dressed !== here) {
      const paper = PAPER[here]
      this.wall.color.set(paper.wall)
      this.skirt.color.set(paper.skirt)
      this.boards.forEach((board, index) => board.color.set(paper.floor[index]))
      this.mat.color.set(paper.mat)
      this.dressed = here
    }
    this.pane.color.copy(day.low).lerp(day.top, 0.4)
  }

  dispose(): void {
    for (const shape of this.shapes) shape.dispose()
    for (const paint of [this.wall, this.skirt, ...this.boards, this.mat, this.pane, this.frame]) paint.dispose()
  }
}
