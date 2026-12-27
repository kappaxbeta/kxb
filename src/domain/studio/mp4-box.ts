/**
 * An MP4 file around H.264 frames, and optionally an AAC sound track.
 *
 * ---------------------------------------------------------------------------
 * Why the studio writes its own container
 * ---------------------------------------------------------------------------
 * The studio's MP4 export draws every frame at its own moment and hands it to
 * the browser's H.264 encoder (WebCodecs' `VideoEncoder`), so the film is
 * frame-exact however slow the machine - the thing the real-time WebM recorder
 * cannot promise. But an encoder gives back loose compressed frames, not a
 * file, and every place a video is going wants an MP4.
 *
 * The format needed is small and fixed: one picture track and at most one
 * sound track, frames in order, no B-frames (the encoder is asked for the baseline profile, which has none), and
 * the index at the front so a phone or a browser can start playing before it
 * has the end. That is the dozen boxes below - the same call this studio made
 * when it wrote its own GIF and animated-WebP encoders (`./gif`, `./webp-anim`)
 * rather than take a dependency for one export.
 *
 * Pure and synchronous, so it is tested with `bun test` like the rest of this
 * folder. The phone app carries the same writer as page script, for the native
 * studio it keeps shelved.
 */

export interface Mp4Sample {
  /** The frame, as the encoder gave it: length-prefixed NAL units ("avc" format). */
  data: Uint8Array
  /** A key frame - one a player can start from. */
  key: boolean
}

export interface Mp4Track {
  /** The `avcC` record the encoder reported in its decoder config. */
  description: Uint8Array
  width: number
  height: number
  /** Frames per second. Every frame lasts exactly one tick of it. */
  fps: number
}

/** An AAC sound track: frames from `AudioEncoder`, and its decoder config. */
export interface Mp4Audio {
  samples: Mp4Sample[]
  /** The AudioSpecificConfig - the encoder's `decoderConfig.description`. */
  config: Uint8Array
  sampleRate: number
  channels: number
}

/** Samples per AAC frame. Every frame of AAC-LC is exactly this long. */
const AAC_FRAME = 1024

const u8 = (n: number) => [n & 255]
const u16 = (n: number) => [(n >>> 8) & 255, n & 255]
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const text = (s: string) => Array.from(s, (c) => c.charCodeAt(0) & 255)
const zeros = (n: number) => new Array<number>(n).fill(0)

function box(type: string, parts: number[][]): number[] {
  const body = parts.flat()
  return [...u32(body.length + 8), ...text(type), ...body]
}

function full(type: string, version: number, flags: number, parts: number[][]): number[] {
  return box(type, [u8(version), [(flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255], ...parts])
}

/** The identity transform, in 16.16 and 2.30 fixed point. */
const MATRIX = [
  ...u32(0x00010000), ...u32(0), ...u32(0),
  ...u32(0), ...u32(0x00010000), ...u32(0),
  ...u32(0), ...u32(0), ...u32(0x40000000),
]

/** The sample tables every track has: sizes, one chunk, and where it is. */
function tables(samples: Mp4Sample[], entry: number[], tick: number, offset: number, sync: boolean): number[] {
  const count = samples.length
  const sizes = samples.flatMap((sample) => u32(sample.data.length))
  const keys = samples.flatMap((sample, index) => (sample.key ? u32(index + 1) : []))
  return box('stbl', [
    full('stsd', 0, 0, [u32(1), entry]),
    full('stts', 0, 0, [u32(1), u32(count), u32(tick)]),
    // Only a picture track lists its key frames; every AAC frame is one.
    sync ? full('stss', 0, 0, [u32(keys.length / 4), keys]) : [],
    full('stsc', 0, 0, [u32(1), u32(1), u32(count), u32(1)]),
    full('stsz', 0, 0, [u32(0), u32(count), sizes]),
    full('stco', 0, 0, [u32(1), u32(offset)]),
  ])
}

function trackHeader(id: number, millis: number, sound: boolean, width: number, height: number): number[] {
  return full('tkhd', 0, 3, [
    u32(0), u32(0), u32(id), u32(0), u32(millis),
    zeros(8), u16(0), u16(0), u16(sound ? 0x0100 : 0), u16(0),
    MATRIX, u32(width * 65536), u32(height * 65536),
  ])
}

function videoTrak(samples: Mp4Sample[], track: Mp4Track, offset: number, millis: number): number[] {
  const avc1 = box('avc1', [
    zeros(6), u16(1),
    zeros(16),
    u16(track.width), u16(track.height),
    u32(0x00480000), u32(0x00480000),
    u32(0), u16(1),
    zeros(32),
    u16(0x0018), u16(0xffff),
    box('avcC', [Array.from(track.description)]),
  ])

  const minf = box('minf', [
    full('vmhd', 0, 1, [zeros(8)]),
    box('dinf', [full('dref', 0, 0, [u32(1), full('url ', 0, 1, [])])]),
    tables(samples, avc1, 1, offset, true),
  ])

  const mdia = box('mdia', [
    // Time scale = fps, so each frame is one tick and stts is a single run.
    full('mdhd', 0, 0, [u32(0), u32(0), u32(track.fps), u32(samples.length), u16(0x55c4), u16(0)]),
    full('hdlr', 0, 0, [u32(0), text('vide'), zeros(12), text('VideoHandler'), [0]]),
    minf,
  ])

  return box('trak', [trackHeader(1, millis, false, track.width, track.height), mdia])
}

/** An MPEG-4 descriptor: a tag, a one-byte length (all of ours are short), the body. */
const descriptor = (tag: number, body: number[]) => [tag, body.length, ...body]

function audioTrak(audio: Mp4Audio, offset: number, millis: number): number[] {
  const config = Array.from(audio.config)
  const esds = full('esds', 0, 0, [
    descriptor(0x03, [
      ...u16(2), 0,
      ...descriptor(0x04, [
        0x40, // MPEG-4 audio
        0x15, // an audio stream
        0, 0, 0, // buffer size: unstated
        ...u32(0), ...u32(0), // max and average bit rate: unstated
        ...descriptor(0x05, config),
      ]),
      ...descriptor(0x06, [0x02]),
    ]),
  ])

  const mp4a = box('mp4a', [
    zeros(6), u16(1),
    zeros(8),
    u16(audio.channels), u16(16),
    u16(0), u16(0),
    u32(audio.sampleRate * 65536),
    esds,
  ])

  const minf = box('minf', [
    full('smhd', 0, 0, [u16(0), u16(0)]),
    box('dinf', [full('dref', 0, 0, [u32(1), full('url ', 0, 1, [])])]),
    tables(audio.samples, mp4a, AAC_FRAME, offset, false),
  ])

  const mdia = box('mdia', [
    // Time scale = the sample rate, so every AAC frame is 1024 ticks.
    full('mdhd', 0, 0, [
      u32(0), u32(0), u32(audio.sampleRate), u32(audio.samples.length * AAC_FRAME), u16(0x55c4), u16(0),
    ]),
    full('hdlr', 0, 0, [u32(0), text('soun'), zeros(12), text('SoundHandler'), [0]]),
    minf,
  ])

  return box('trak', [trackHeader(2, millis, true, 0, 0), mdia])
}

function moov(
  samples: Mp4Sample[],
  track: Mp4Track,
  audio: Mp4Audio | null,
  videoOffset: number,
  audioOffset: number,
): number[] {
  const videoMillis = Math.round((samples.length * 1000) / track.fps)
  const audioMillis = audio ? Math.round((audio.samples.length * AAC_FRAME * 1000) / audio.sampleRate) : 0
  const millis = Math.max(videoMillis, audioMillis)

  const mvhd = full('mvhd', 0, 0, [
    u32(0), u32(0), u32(1000), u32(millis),
    u32(0x00010000), u16(0x0100), zeros(10),
    MATRIX, zeros(24), u32(audio ? 3 : 2),
  ])

  return box('moov', [
    mvhd,
    videoTrak(samples, track, videoOffset, videoMillis),
    audio ? audioTrak(audio, audioOffset, audioMillis) : [],
  ])
}

/**
 * The whole file: `ftyp`, the index, then the frames - every picture, then
 * every sound frame, each track one chunk.
 */
export function writeMp4(samples: Mp4Sample[], track: Mp4Track, audio: Mp4Audio | null = null): Uint8Array {
  if (samples.length === 0) throw new Error('A film needs at least one frame.')
  const sound = audio && audio.samples.length > 0 ? audio : null

  const ftyp = box('ftyp', [text('isom'), u32(512), text('isom'), text('iso2'), text('avc1'), text('mp41')])
  const videoBytes = samples.reduce((sum, sample) => sum + sample.data.length, 0)
  const audioBytes = sound ? sound.samples.reduce((sum, sample) => sum + sample.data.length, 0) : 0

  // The index goes first, so it is measured once to learn where the frames will
  // start - its size does not depend on the offsets written into it.
  const indexSize = moov(samples, track, sound, 0, 0).length
  const dataStart = ftyp.length + indexSize + 8
  const head = [...ftyp, ...moov(samples, track, sound, dataStart, dataStart + videoBytes)]

  const file = new Uint8Array(head.length + 8 + videoBytes + audioBytes)
  file.set(head, 0)
  file.set(u32(videoBytes + audioBytes + 8), head.length)
  file.set(text('mdat'), head.length + 4)
  let at = head.length + 8
  for (const sample of [...samples, ...(sound?.samples ?? [])]) {
    file.set(sample.data, at)
    at += sample.data.length
  }
  return file
}
