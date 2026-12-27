/**
 * The box the noises come out of: oscillators and one second of hiss.
 *
 * Made on the spot like the other games on this shelf. What to play is
 * ./sound and ./music; how a note is shaped is here. The context starts on the
 * first gesture, because a browser keeps anything earlier silent without
 * saying so.
 */
export interface Note {
  type: OscillatorType
  from: number
  to?: number
  length: number
  level: number
  delay?: number
  cutoff?: number
  attack?: number
}

export interface Synth {
  tone(note: Note): void
  hiss(frequency: number, q: number, length: number, level: number, delay?: number): void
  wake(): void
  mute(muted: boolean): void
  close(): void
}

const VOLUME = 0.5

export function makeSynth(): Synth {
  let ctx: AudioContext | null = null
  let out: GainNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false
  const ready = () => (ctx?.state === 'running' && out ? { ctx, out } : null)

  return {
    wake() {
      if (!ctx) {
        const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Context) return
        ctx = new Context()
        out = ctx.createGain()
        out.gain.value = muted ? 0 : VOLUME
        // Drums and ten balls in a row at once would clip without it.
        out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let n = 0; n < data.length; n += 1) data[n] = Math.random() * 2 - 1
      }
      if (ctx.state !== 'running') void ctx.resume()
    },
    mute(on) {
      muted = on
      if (ctx && out) out.gain.setTargetAtTime(on ? 0 : VOLUME, ctx.currentTime, 0.02)
    },
    tone({ type, from, to = from, length, level, delay = 0, cutoff, attack = 0.005 }) {
      const on = ready()
      if (!on) return
      const at = on.ctx.currentTime + delay
      const voice = on.ctx.createOscillator()
      voice.type = type
      voice.frequency.setValueAtTime(from, at)
      voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length)
      const gain = on.ctx.createGain()
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(level, at + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
      let tail: AudioNode = voice
      if (cutoff) {
        const low = on.ctx.createBiquadFilter()
        low.type = 'lowpass'
        low.frequency.value = cutoff
        tail = voice.connect(low)
      }
      tail.connect(gain).connect(on.out)
      voice.start(at)
      voice.stop(at + length + 0.02)
    },
    hiss(frequency, q, length, level, delay = 0) {
      const on = ready()
      if (!on || !noise) return
      const at = on.ctx.currentTime + delay
      const source = on.ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      const band = on.ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.Q.value = q
      band.frequency.value = frequency
      const gain = on.ctx.createGain()
      gain.gain.setValueAtTime(level, at)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
      source.connect(band).connect(gain).connect(on.out)
      source.start(at, Math.random() * 0.5)
      source.stop(at + length + 0.03)
    },
    close() {
      void ctx?.close()
      ctx = null
      out = null
    },
  }
}
