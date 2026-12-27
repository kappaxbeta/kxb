import { finished, loopOf, playWord } from '@/app/world/_ink/demo-frame'
import { createNeon, type Neon } from '@/app/world/_ink/neon'
import { type Sample, sampleFor } from '@/app/world/_ink/samples'
import type { Word } from '@/app/world/_ink/words'

/**
 * The book's rows on a phone: the web's neon, from one context.
 *
 * On the web every row owns a WebGL canvas. Eight more of those beside the
 * world's is about all a phone gives a page, and the one it takes away to make
 * room is the world. So a single sheet draws each row in turn and is copied into
 * the row's own plain canvas - same ink, one context.
 */
interface Row {
  pen: CanvasRenderingContext2D
  sample: Sample
  started: number
}

const rows = new Set<Row>()
let sheet: { canvas: HTMLCanvasElement; neon: Neon; width: number; height: number } | null = null
let frame = 0

/** Write `word` in `canvas`, over and over. Returns how to stop. */
export function drawWord(canvas: HTMLCanvasElement, word: Word): () => void {
  const sample = sampleFor(word)
  const pen = canvas.getContext('2d')
  if (!sample || !pen) return () => {}

  if (!sheet) {
    const glass = document.createElement('canvas')
    const neon = createNeon(glass)
    if (!neon) return () => {}
    sheet = { canvas: glass, neon, width: 0, height: 0 }
    frame = requestAnimationFrame(tick)
  }

  const row = { pen, sample, started: performance.now() }
  rows.add(row)
  return () => {
    rows.delete(row)
    if (rows.size > 0 || !sheet) return
    cancelAnimationFrame(frame)
    sheet.neon.destroy()
    sheet = null
  }
}

function tick(now: number) {
  frame = requestAnimationFrame(tick)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  for (const row of rows) paint(row, now, calm)
}

function paint({ pen, sample, started }: Row, now: number, calm: boolean) {
  const { canvas } = pen
  const { clientWidth: width, clientHeight: height } = canvas
  if (!sheet || width === 0 || height === 0) return

  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  if (sheet.width !== width || sheet.height !== height) {
    sheet.neon.resize(width, height, ratio)
    sheet.width = width
    sheet.height = height
  }
  const { width: wide, height: high } = sheet.canvas
  if (canvas.width !== wide || canvas.height !== high) {
    canvas.width = wide
    canvas.height = high
  }

  const seconds = calm ? finished(sample) : (Math.max(0, now - started) / 1000) % loopOf(sample)
  playWord(sheet.neon, sample, { width, height }, seconds)
  // In the same breath as the drawing: a WebGL canvas is blank again after it.
  pen.clearRect(0, 0, wide, high)
  pen.drawImage(sheet.canvas, 0, 0)
}
