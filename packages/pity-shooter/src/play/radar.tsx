'use client'

import { useEffect, useRef } from 'react'
import { t } from '../german'
import { mine, type Session } from '../net'
import { THINGS, tintOf } from '../scene'
import { CELLS, HALF, RIM, type Island } from '../world'
import styles from './hud.module.css'

/**
 * The island from above, turned so that up is ahead.
 *
 * The ground is drawn once, as the same contour map the scene is, and then
 * only turned. Pickups are small and always there; people show when they are
 * close or have just fired, so standing still and quiet is worth something.
 */

const SIZE = 136
/** Metres from the middle of the dial to its edge. */
const REACH = 34

function drawMap(island: Island): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CELLS
  const pen = canvas.getContext('2d')
  if (!pen) return canvas
  const image = pen.createImageData(CELLS, CELLS)
  const { heights, low, high } = island.ground
  const row = CELLS + 1
  for (let z = 0; z < CELLS; z += 1) {
    for (let x = 0; x < CELLS; x += 1) {
      const height = heights[z * row + x]
      const inside = Math.hypot(x - HALF, z - HALF) < RIM
      const line =
        Math.floor(height / 2) !== Math.floor(heights[z * row + x + 1] / 2) ||
        Math.floor(height / 2) !== Math.floor(heights[(z + 1) * row + x] / 2)
      const up = Math.min(1, Math.max(0, (height - low) / (high - low)))
      const at = (z * CELLS + x) * 4
      const bright = (line ? 120 : 30) + up * 70
      image.data[at] = bright * 0.62
      image.data[at + 1] = bright * 0.8
      image.data[at + 2] = bright * 1.15
      image.data[at + 3] = inside ? 235 : 0
    }
  }
  pen.putImageData(image, 0, 0)
  return canvas
}

function draw(pen: CanvasRenderingContext2D, session: Session, map: HTMLCanvasElement, loud: Map<string, number>): void {
  const you = mine(session)
  if (!you) return
  const { match, me } = session
  const half = SIZE / 2
  const scale = half / REACH
  pen.clearRect(0, 0, SIZE, SIZE)
  pen.save()
  pen.beginPath()
  pen.arc(half, half, half - 1, 0, 7)
  pen.fillStyle = 'rgba(5,4,20,0.72)'
  pen.fill()
  pen.clip()
  pen.translate(half, half)
  pen.rotate(you.yaw)
  pen.scale(scale, scale)
  pen.translate(-you.body.x, -you.body.z)
  pen.globalAlpha = 0.8
  pen.drawImage(map, -HALF, -HALF)
  pen.globalAlpha = 1
  for (const stand of match.island.stands) {
    if (match.gone[stand.id] > match.now) continue
    pen.fillStyle = THINGS[stand.kind]
    pen.fillRect(stand.x - 0.8, stand.z - 0.8, 1.6, 1.6)
  }
  for (const other of match.fighters.values()) {
    if (other.id === me.id || !other.alive) continue
    const far = Math.hypot(other.body.x - you.body.x, other.body.z - you.body.z)
    if (far > 17 && match.now - (loud.get(other.id) ?? -9) > 1.6) continue
    pen.fillStyle = tintOf(other.id, false)
    pen.beginPath()
    pen.arc(other.body.x, other.body.z, 1.7, 0, 7)
    pen.fill()
  }
  pen.restore()
  pen.fillStyle = '#fff'
  pen.beginPath()
  pen.moveTo(half, half - 7)
  pen.lineTo(half + 5, half + 5)
  pen.lineTo(half, half + 2)
  pen.lineTo(half - 5, half + 5)
  pen.fill()
}

export function Radar({ session, loud }: { session: Session; loud: Map<string, number> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    const sharp = Math.min(2, window.devicePixelRatio || 1)
    pen.canvas.width = pen.canvas.height = SIZE * sharp
    pen.scale(sharp, sharp)
    let { island } = session.match
    let map = drawMap(island)
    const timer = window.setInterval(() => {
      if (session.match.island !== island) {
        island = session.match.island
        map = drawMap(island)
      }
      draw(pen, session, map, loud)
    }, 50)
    return () => window.clearInterval(timer)
  }, [session, loud])
  return <canvas ref={canvas} className={styles.radar} role="img" aria-label={t('Radar')} />
}
