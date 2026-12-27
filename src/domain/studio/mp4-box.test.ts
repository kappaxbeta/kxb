import { describe, expect, test } from 'bun:test'
import { writeMp4, type Mp4Audio, type Mp4Sample } from './mp4-box'

/** Walk the top-level boxes of a file: type, offset, size. */
function boxes(file: Uint8Array, from = 0, to = file.length) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const out: { type: string; at: number; size: number }[] = []
  let at = from
  while (at < to) {
    const size = view.getUint32(at)
    const type = String.fromCharCode(...file.subarray(at + 4, at + 8))
    out.push({ type, at, size })
    if (size < 8) break
    at += size
  }
  return out
}

/** Find a box anywhere below `parent` by its path of types. */
function find(file: Uint8Array, path: string[]): { at: number; size: number } | null {
  let span = { at: 0, size: file.length, body: 0 }
  for (const type of path) {
    const inside = boxes(file, span.body, span.at + span.size)
    const hit = inside.find((one) => one.type === type)
    if (!hit) return null
    span = { at: hit.at, size: hit.size, body: hit.at + 8 }
  }
  return { at: span.at, size: span.size }
}

const track = { description: new Uint8Array([1, 66, 0, 42, 255, 225, 0, 0]), width: 1280, height: 720, fps: 30 }
const frame = (bytes: number, key: boolean): Mp4Sample => ({
  data: new Uint8Array(bytes).fill(key ? 7 : 3),
  key,
})

describe('writeMp4', () => {
  test('is ftyp, then the index, then the frames - nothing left over', () => {
    const file = writeMp4([frame(100, true), frame(40, false), frame(50, false)], track)
    const top = boxes(file)
    expect(top.map((one) => one.type)).toEqual(['ftyp', 'moov', 'mdat'])
    const last = top[top.length - 1]
    expect(last.at + last.size).toBe(file.length)
  })

  test('the chunk offset points at the first frame inside mdat', () => {
    const file = writeMp4([frame(100, true), frame(40, false)], track)
    const stco = find(file, ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stco'])!
    const view = new DataView(file.buffer)
    // version+flags (4), entry count (4), then the one offset.
    const offset = view.getUint32(stco.at + 8 + 8)
    const mdat = boxes(file).find((one) => one.type === 'mdat')!
    expect(offset).toBe(mdat.at + 8)
    expect(file[offset]).toBe(7)
  })

  test('lists every frame size and only the key frames as sync samples', () => {
    const samples = [frame(100, true), frame(40, false), frame(50, false), frame(90, true)]
    const file = writeMp4(samples, track)
    const view = new DataView(file.buffer)

    const stsz = find(file, ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stsz'])!
    expect(view.getUint32(stsz.at + 16)).toBe(4)
    expect([0, 1, 2, 3].map((i) => view.getUint32(stsz.at + 20 + i * 4))).toEqual([100, 40, 50, 90])

    const stss = find(file, ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stss'])!
    expect(view.getUint32(stss.at + 12)).toBe(2)
    expect([view.getUint32(stss.at + 16), view.getUint32(stss.at + 20)]).toEqual([1, 4])
  })

  test('says how long it runs, at the frame rate it was made at', () => {
    const file = writeMp4(Array.from({ length: 301 }, (_, i) => frame(10, i % 60 === 0)), track)
    const view = new DataView(file.buffer)
    const mvhd = find(file, ['moov', 'mvhd'])!
    // timescale 1000 at +20, duration at +24 for a version-0 mvhd.
    expect(view.getUint32(mvhd.at + 20)).toBe(1000)
    expect(view.getUint32(mvhd.at + 24)).toBe(Math.round((301 * 1000) / 30))
    const mdhd = find(file, ['moov', 'trak', 'mdia', 'mdhd'])!
    expect(view.getUint32(mdhd.at + 20)).toBe(30)
    expect(view.getUint32(mdhd.at + 24)).toBe(301)
  })

  test('refuses an empty film', () => {
    expect(() => writeMp4([], track)).toThrow()
  })

  describe('with a sound track', () => {
    const audio: Mp4Audio = {
      samples: [frame(20, true), frame(22, true), frame(18, true)],
      config: new Uint8Array([0x11, 0x88]),
      sampleRate: 48000,
      channels: 1,
    }

    /** Both traks, in order, as [start, end) spans. */
    const traks = (file: Uint8Array) => {
      const moov = find(file, ['moov'])!
      return boxes(file, moov.at + 8, moov.at + moov.size).filter((one) => one.type === 'trak')
    }

    test('has a picture track and a sound track', () => {
      const file = writeMp4([frame(100, true), frame(40, false)], track, audio)
      const both = traks(file)
      expect(both.length).toBe(2)
      const handler = (trak: { at: number; size: number }) => {
        const hdlr = boxes(file, trak.at + 8, trak.at + trak.size)
          .filter((one) => one.type === 'mdia')
          .flatMap((mdia) => boxes(file, mdia.at + 8, mdia.at + mdia.size))
          .find((one) => one.type === 'hdlr')!
        return String.fromCharCode(...file.subarray(hdlr.at + 16, hdlr.at + 20))
      }
      expect(both.map(handler)).toEqual(['vide', 'soun'])
    })

    test('the sound chunk starts right after the last picture', () => {
      const file = writeMp4([frame(100, true), frame(40, false)], track, audio)
      const view = new DataView(file.buffer)
      const stcos = traks(file).map((trak) => {
        let span = { at: trak.at, size: trak.size }
        for (const type of ['mdia', 'minf', 'stbl', 'stco']) {
          const hit = boxes(file, span.at + 8, span.at + span.size).find((one) => one.type === type)!
          span = { at: hit.at, size: hit.size }
        }
        return view.getUint32(span.at + 16)
      })
      expect(stcos[1] - stcos[0]).toBe(140)
      const mdat = boxes(file).find((one) => one.type === 'mdat')!
      expect(mdat.at + mdat.size).toBe(stcos[1] + 60)
      expect(file[stcos[1]]).toBe(7)
    })

    test('carries the decoder config and counts AAC frames at the sample rate', () => {
      const file = writeMp4([frame(100, true)], track, audio)
      const at = file.findIndex((_, i) => file[i] === 0x05 && file[i + 1] === 2 && file[i + 2] === 0x11 && file[i + 3] === 0x88)
      expect(at).toBeGreaterThan(0)
      const view = new DataView(file.buffer)
      const sound = traks(file)[1]
      const mdia = boxes(file, sound.at + 8, sound.at + sound.size).find((one) => one.type === 'mdia')!
      const mdhd = boxes(file, mdia.at + 8, mdia.at + mdia.size).find((one) => one.type === 'mdhd')!
      expect(view.getUint32(mdhd.at + 20)).toBe(48000)
      expect(view.getUint32(mdhd.at + 24)).toBe(3 * 1024)
    })

    test('an empty sound track is left out rather than written empty', () => {
      const file = writeMp4([frame(100, true)], track, { ...audio, samples: [] })
      expect(traks(file).length).toBe(1)
    })
  })
})
