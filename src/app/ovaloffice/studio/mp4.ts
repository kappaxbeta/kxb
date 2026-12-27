'use client'

import { writeMp4, type Mp4Audio, type Mp4Sample } from '@/domain/studio/mp4-box'

/**
 * A shot, as an MP4 - drawn one frame at a time and encoded by the browser.
 *
 * ---------------------------------------------------------------------------
 * Beside the WebM, not instead of it
 * ---------------------------------------------------------------------------
 * The WebM export (`./record`) is `MediaRecorder` off the wall clock: it keeps
 * the voice track, and it drops frames when the scene is heavier than the
 * machine. This one drives the clock itself, exactly as the transparent
 * exports in `./frames` do, and hands each frame to WebCodecs' H.264 encoder
 * with its own timestamp - so the film is smooth on any machine, a slow one
 * just takes longer to make it, and it comes out as the MP4 every platform
 * wants without the ffmpeg pass `FFMPEG_HINT` describes. The voice comes along
 * as AAC, rendered offline from the same schedule the preview plays (see
 * `renderVoice`) - where the browser can encode AAC; where it cannot, the
 * film is made silent rather than not at all, and the caller is told.
 *
 * It is also the export the app uses when the studio is open inside it - a
 * phone's WebView is exactly the slow machine the real-time recorder is bad on.
 */

export interface Mp4Options {
  fps: number
  duration: number
  width: number
  height: number
  /** Move the scene to `t` seconds. The two frames after it are waited for. */
  render: (t: number) => void
  onProgress?: (fraction: number) => void
  /** The sound, as mono samples, or null for a silent film. */
  audio?: { samples: Float32Array; sampleRate: number } | null
}

/** Baseline profile, level 4.2: no B-frames, and room for 1080x1920 at 30. */
const CODEC = 'avc1.42002a'

function config(width: number, height: number, fps: number): VideoEncoderConfig {
  return {
    codec: CODEC,
    width,
    height,
    framerate: fps,
    // Roughly what the platforms recommend for an upload this size - they
    // re-encode on arrival, and quality lost before that is not coming back.
    bitrate: Math.round(Math.min(12_000_000, Math.max(2_000_000, width * height * fps * 0.12))),
    avc: { format: 'avc' },
  }
}

/** Whether this browser can make an MP4 this size at all. */
export async function canEncodeMp4(width: number, height: number, fps: number): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return false
  try {
    const answer = await VideoEncoder.isConfigSupported(config(even(width), even(height), fps))
    return answer.supported === true
  } catch {
    return false
  }
}

/** H.264 works in two-by-two blocks of colour, so both sides must be even. */
const even = (n: number) => n - (n % 2)

const nextFrame = () => new Promise<void>((go) => requestAnimationFrame(() => go()))

/**
 * Mono samples as AAC frames, or null when this browser cannot make AAC.
 *
 * Fed in slices of one AAC frame each (1024 samples), timestamped from the
 * start, and flushed - the encoder hands back exactly one chunk per frame.
 */
async function encodeAac(audio: { samples: Float32Array; sampleRate: number }): Promise<Mp4Audio | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null
  const config: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    sampleRate: audio.sampleRate,
    numberOfChannels: 1,
    bitrate: 128_000,
  }
  try {
    const answer = await AudioEncoder.isConfigSupported(config)
    if (!answer.supported) return null
  } catch {
    return null
  }

  const samples: Mp4Sample[] = []
  let description: Uint8Array | null = null
  let failed: Error | null = null
  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      const given = meta?.decoderConfig?.description
      if (given && !description) {
        description = ArrayBuffer.isView(given)
          ? new Uint8Array(given.buffer, given.byteOffset, given.byteLength).slice()
          : new Uint8Array(given).slice()
      }
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: true })
    },
    error: (error) => {
      failed = error instanceof Error ? error : new Error(String(error))
    },
  })
  encoder.configure(config)

  const FRAME = 1024
  for (let start = 0; start < audio.samples.length; start += FRAME) {
    const slice = audio.samples.slice(start, start + FRAME)
    const data = new AudioData({
      format: 'f32',
      sampleRate: audio.sampleRate,
      numberOfFrames: slice.length,
      numberOfChannels: 1,
      timestamp: Math.round((start * 1_000_000) / audio.sampleRate),
      data: slice,
    })
    encoder.encode(data)
    data.close()
  }
  await encoder.flush()
  encoder.close()

  if (failed || samples.length === 0) return null
  // AAC-LC, mono, at the rate given - the two-byte AudioSpecificConfig, for an
  // encoder that did not report its own.
  const asc = description ?? aacConfig(audio.sampleRate)
  if (!asc) return null
  return { samples, config: asc, sampleRate: audio.sampleRate, channels: 1 }
}

/** The AudioSpecificConfig for AAC-LC mono, or null for a rate AAC has no index for. */
function aacConfig(sampleRate: number): Uint8Array | null {
  const rates = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]
  const index = rates.indexOf(sampleRate)
  if (index < 0) return null
  const objectType = 2 // AAC-LC
  const channels = 1
  return new Uint8Array([(objectType << 3) | (index >> 1), ((index & 1) << 7) | (channels << 3)])
}

export async function captureMp4(
  canvas: HTMLCanvasElement,
  options: Mp4Options,
): Promise<{ blob: Blob; frames: number; sound: boolean }> {
  const { fps, duration, render, onProgress } = options
  const width = even(options.width)
  const height = even(options.height)

  const samples: Mp4Sample[] = []
  let description: Uint8Array | null = null
  let failed: Error | null = null

  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const given = meta?.decoderConfig?.description
      if (given) {
        // A buffer or a view onto one; copied either way, because the encoder
        // may reuse the memory once this callback returns.
        description = ArrayBuffer.isView(given)
          ? new Uint8Array(given.buffer, given.byteOffset, given.byteLength).slice()
          : new Uint8Array(given).slice()
      }
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: chunk.type === 'key' })
    },
    error: (error) => {
      failed = error instanceof Error ? error : new Error(String(error))
    },
  })
  encoder.configure(config(width, height, fps))

  // `+ 1` so the last frame lands on the end itself, the pose the author ended on.
  const total = Math.max(1, Math.floor(duration * fps) + 1)

  try {
    for (let i = 0; i < total; i += 1) {
      if (failed) throw failed
      render(Math.min(i / fps, duration))
      // Two frames, for the reason `captureAlpha` gives: the first lets the
      // scene react to the new time, the second is the one drawn from it.
      await nextFrame()
      await nextFrame()

      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((i * 1_000_000) / fps),
        duration: Math.round(1_000_000 / fps),
      })
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 })
      frame.close()

      // Do not run ahead of the encoder - every queued frame is a full-size
      // picture held in memory, and a phone has little of it.
      while (encoder.encodeQueueSize > 4) await new Promise((go) => setTimeout(go, 5))
      onProgress?.((i + 1) / total)
    }
    await encoder.flush()
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }

  if (failed) throw failed
  if (!description || samples.length === 0) throw new Error('The encoder gave back nothing to keep.')

  // After the pictures, so a browser that cannot encode sound still gets its
  // film - just a silent one, which the caller says out loud.
  const sound = options.audio ? await encodeAac(options.audio) : null

  const file = writeMp4(samples, { description, width, height, fps }, sound)
  return {
    blob: new Blob([file as BlobPart], { type: 'video/mp4' }),
    frames: samples.length,
    sound: sound !== null,
  }
}
