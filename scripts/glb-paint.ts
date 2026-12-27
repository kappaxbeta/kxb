/**
 * Opening a `.glb`, changing what it is painted with, and closing it again.
 *
 * Out of `xp-recolour.ts`, which was the only caller until the whole cast came
 * in two colours or more: one model at a time is a command, and a hundred is a
 * table - see `xp-cast.ts`. Both want the same three functions.
 */

import { readFileSync, writeFileSync } from 'node:fs'

const JSON_CHUNK = 0x4e4f534a
const BIN_CHUNK = 0x004e4942

/** Round up to the next multiple of four, which is what glTF aligns on. */
function pad4(n: number): number {
  return (n + 3) & ~3
}

export interface Glb {
  json: Record<string, unknown>
  bin: Uint8Array
}

/** Split a `.glb` into its JSON and its binary chunk. */
export function readGlb(file: string): Glb {
  const bytes = new Uint8Array(readFileSync(file))
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error(`${file}: not a glb`)

  let json: Record<string, unknown> | null = null
  let bin: Uint8Array | null = null
  let at = 12
  while (at < bytes.byteLength) {
    const length = view.getUint32(at, true)
    const kind = view.getUint32(at + 4, true)
    const body = bytes.subarray(at + 8, at + 8 + length)
    if (kind === JSON_CHUNK) json = JSON.parse(new TextDecoder().decode(body))
    if (kind === BIN_CHUNK) bin = body
    at += 8 + pad4(length)
  }
  if (!json || !bin) throw new Error(`${file}: expected a JSON chunk and a BIN chunk`)
  return { json, bin }
}

/** Put the two chunks back together, padded as the spec requires. */
export function writeGlb(file: string, glb: Glb): void {
  // JSON pads with spaces and BIN with zeroes: a parser reads the JSON as text,
  // and trailing NULs are not whitespace.
  const jsonBytes = new TextEncoder().encode(JSON.stringify(glb.json))
  const jsonLength = pad4(jsonBytes.byteLength)
  const binLength = pad4(glb.bin.byteLength)

  const total = 12 + 8 + jsonLength + 8 + binLength
  const out = new Uint8Array(total)
  const view = new DataView(out.buffer)
  view.setUint32(0, 0x46546c67, true)
  view.setUint32(4, 2, true)
  view.setUint32(8, total, true)

  view.setUint32(12, jsonLength, true)
  view.setUint32(16, JSON_CHUNK, true)
  out.fill(0x20, 20 + jsonBytes.byteLength, 20 + jsonLength)
  out.set(jsonBytes, 20)

  const binAt = 20 + jsonLength
  view.setUint32(binAt, binLength, true)
  view.setUint32(binAt + 4, BIN_CHUNK, true)
  out.set(glb.bin, binAt + 8)

  writeFileSync(file, out)
}

interface BufferView {
  buffer: number
  byteOffset?: number
  byteLength: number
  byteStride?: number
  target?: number
}

/**
 * Give a painted model that shipped without its picture the picture.
 *
 * One kit file does this - the orc's material is named after a texture nobody
 * embedded, and it draws as a white orc. The bytes go on the end of the buffer
 * and every material without a texture is pointed at them.
 */
function embed(glb: Glb, png: Uint8Array): Glb {
  const views = (glb.json.bufferViews ??= []) as BufferView[]
  const start = pad4(glb.bin.byteLength)
  const bin = new Uint8Array(start + png.byteLength)
  bin.set(glb.bin, 0)
  bin.set(png, start)
  views.push({ buffer: 0, byteOffset: start, byteLength: png.byteLength })

  glb.json.images = [{ bufferView: views.length - 1, mimeType: 'image/png', name: 'texture' }]
  glb.json.samplers = [{ magFilter: 9729, minFilter: 9987 }]
  glb.json.textures = [{ sampler: 0, source: 0 }]
  for (const material of glb.json.materials as { pbrMetallicRoughness: Record<string, unknown> }[]) {
    material.pbrMetallicRoughness.baseColorTexture = { index: 0 }
  }
  ;(glb.json.buffers as { byteLength: number }[])[0]!.byteLength = bin.byteLength
  return { json: glb.json, bin }
}

/**
 * Replace one embedded image's bytes and rebuild every offset around it.
 *
 * Which image: the only one, when there is only one. The action figure carries
 * two - his clothes and a sheet of faces - so a kit like that is named rather
 * than guessed at, and forgetting to is a throw rather than a man wearing his
 * own expression.
 */
export function recolour(glb: Glb, png: Uint8Array, named?: string): Glb {
  const images = (glb.json.images ?? []) as { bufferView?: number; mimeType?: string; name?: string }[]
  if (images.length === 0) return embed(glb, png)
  const image = named ? images.find((one) => one.name === named) : images.length === 1 ? images[0] : undefined
  if (!image) throw new Error(`which image? it has ${images.map((one) => one.name).join(', ')}`)
  const target = image.bufferView
  if (target === undefined) throw new Error('the image is a URI rather than embedded')

  const views = (glb.json.bufferViews ?? []) as BufferView[]
  // Offset order, not declaration order: the two agree in every file we ship
  // and nothing in the spec says they must, and copying in the wrong order
  // would interleave the buffers rather than fail.
  const order = views.map((_, index) => index).sort((a, b) => (views[a]!.byteOffset ?? 0) - (views[b]!.byteOffset ?? 0))

  const pieces: Uint8Array[] = []
  let at = 0
  for (const index of order) {
    const view = views[index]!
    const from = view.byteOffset ?? 0
    const bytes = index === target ? png : glb.bin.subarray(from, from + view.byteLength)
    // Pad the *previous* piece up to alignment rather than the next one down,
    // so the first bufferView still starts at zero.
    const start = pad4(at)
    if (start > at) pieces.push(new Uint8Array(start - at))
    pieces.push(bytes)
    view.byteOffset = start
    view.byteLength = bytes.byteLength
    at = start + bytes.byteLength
  }

  const bin = new Uint8Array(at)
  let write = 0
  for (const piece of pieces) {
    bin.set(piece, write)
    write += piece.byteLength
  }

  const buffers = (glb.json.buffers ?? []) as { byteLength: number }[]
  if (buffers.length !== 1) throw new Error(`expected one buffer, found ${buffers.length}`)
  buffers[0]!.byteLength = bin.byteLength

  return { json: glb.json, bin }
}
