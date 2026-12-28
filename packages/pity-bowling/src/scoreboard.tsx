'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Game } from './game'
import { t } from './german'
import { HEAD_PIN_Z } from './lane'
import { position, sheet } from './score'

/**
 * The scoresheet, hung in the air - twice.
 *
 * Once huge, over the pins, where every alley hangs it; and once at arm's
 * length to your left, angled toward you, because in a headset the big one is
 * twenty metres away and the DOM strip a screen player reads does not exist.
 * Both are one canvas texture, redrawn when a ball is decided and never
 * otherwise, so it costs nothing between throws.
 *
 * Drawn in the pixel face the rest of the site uses, read off the CSS variable
 * `next/font` publishes, with a monospace fallback for the frame before it
 * loads - after which `document.fonts.ready` redraws it properly.
 */

const WIDTH = 1600
const HEIGHT = 400

function pixelFamily(): string {
  if (typeof document === 'undefined') return 'monospace'
  const family = getComputedStyle(document.documentElement)
    .getPropertyValue('--font-pixel-millennium')
    .trim()
  return family ? `${family}, ui-monospace, monospace` : 'ui-monospace, monospace'
}

function draw(canvas: HTMLCanvasElement, game: Game): void {
  const context = canvas.getContext('2d')
  if (!context) return
  const family = pixelFamily()
  context.clearRect(0, 0, WIDTH, HEIGHT)

  // The glass.
  const glass = context.createLinearGradient(0, 0, WIDTH, HEIGHT)
  glass.addColorStop(0, 'rgba(60, 20, 120, 0.55)')
  glass.addColorStop(1, 'rgba(10, 60, 110, 0.55)')
  context.fillStyle = glass
  context.beginPath()
  context.roundRect(6, 6, WIDTH - 12, HEIGHT - 12, 28)
  context.fill()
  const rim = context.createLinearGradient(0, 0, WIDTH, 0)
  for (let stop = 0; stop <= 6; stop += 1) rim.addColorStop(stop / 6, `hsl(${stop * 60}, 100%, 65%)`)
  context.strokeStyle = rim
  context.lineWidth = 6
  context.stroke()

  // Title and the lane's last word.
  context.textBaseline = 'middle'
  context.font = `64px ${family}`
  context.fillStyle = rim
  context.fillText('PITY BOWLING', 40, 64)
  if (game.message) {
    context.textAlign = 'right'
    context.font = `${game.message.tone === 'pity' ? 44 : 64}px ${family}`
    context.fillStyle = game.message.tone === 'pity' ? '#ffb3f0' : '#ffffff'
    context.fillText(game.message.text, WIDTH - 40, 64)
    context.textAlign = 'left'
  }

  // Ten frames and a total.
  const frames = sheet(game.rolls)
  const at = position(game.rolls)
  const box = (WIDTH - 80) / 11.4
  const top = 120
  const tall = 240
  frames.forEach((frame, index) => {
    const x = 40 + index * box
    const width = index === 9 ? box * 1.4 : box
    const current = !at.over && at.frame === index
    context.fillStyle = current ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.25)'
    context.fillRect(x, top, width - 8, tall)
    context.strokeStyle = current ? '#ffffff' : 'rgba(170, 230, 255, 0.6)'
    context.lineWidth = current ? 4 : 2
    context.strokeRect(x, top, width - 8, tall)

    context.font = `30px ${family}`
    context.fillStyle = 'rgba(200, 235, 255, 0.7)'
    context.fillText(String(index + 1), x + 12, top + 26)

    // The marks, right-aligned in little boxes the way the sheet does it.
    context.font = `46px ${family}`
    const slots = index === 9 ? 3 : 2
    const slot = 46
    frame.marks.forEach((mark, ball) => {
      const sx = x + width - 8 - (slots - ball) * slot
      context.fillStyle = mark === 'X' ? '#ff7ae6' : mark === '/' ? '#7affe0' : '#ffffff'
      context.textAlign = 'center'
      context.fillText(mark, sx + slot / 2, top + 64)
      context.textAlign = 'left'
    })

    if (frame.total != null) {
      context.font = `64px ${family}`
      context.fillStyle = '#ffffff'
      context.textAlign = 'center'
      context.fillText(String(frame.total), x + (width - 8) / 2, top + 170)
      context.textAlign = 'left'
    }
  })

  // The pity tally, in the corner, because the sheet should know.
  context.font = `30px ${family}`
  context.fillStyle = '#ffb3f0'
  context.textAlign = 'right'
  context.fillText(game.pity ? t('BUMPERS UP') : t('pity taken: {n}', { n: game.pityTaken }), WIDTH - 40, HEIGHT - 28)
  context.textAlign = 'left'
}

export function Scoreboard({ game }: { game: Game }) {
  const canvas = useMemo(() => {
    const element = document.createElement('canvas')
    element.width = WIDTH
    element.height = HEIGHT
    return element
  }, [])
  const texture = useMemo(() => {
    const made = new THREE.CanvasTexture(canvas)
    made.colorSpace = THREE.SRGBColorSpace
    made.anisotropy = 8
    return made
  }, [canvas])
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    [texture],
  )

  useEffect(() => {
    paint(canvas, texture, game)
    // Again once the pixel face has loaded, if it had not yet.
    let live = true
    void document.fonts?.ready.then(() => {
      if (live) paint(canvas, texture, game)
    })
    return () => {
      live = false
    }
  }, [canvas, texture, game])

  useEffect(
    () => () => {
      texture.dispose()
      material.dispose()
    },
    [texture, material],
  )

  return (
    <group>
      <mesh position={[0, 2.5, HEAD_PIN_Z - 1.6]} material={material}>
        <planeGeometry args={[4.4, 1.1]} />
      </mesh>
      <mesh position={[-1.3, 1.35, -0.6]} rotation-y={0.5} material={material}>
        <planeGeometry args={[1.2, 0.3]} />
      </mesh>
    </group>
  )
}

function paint(canvas: HTMLCanvasElement, texture: THREE.CanvasTexture, game: Game): void {
  draw(canvas, game)
  texture.needsUpdate = true
}
