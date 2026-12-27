/**
 * The noise a lane makes, synthesised.
 *
 * No samples, for two reasons. The repo's audio is pruned to a catalogue, and
 * a bowling alley is two sounds anyway: a low rumble that follows the ball, and
 * a hard wooden clatter when anything hits anything. Both are noise through a
 * filter - the rumble low-passed and swelled with the ball's speed, the
 * clatter band-passed high with a short knock under it - and both are louder
 * for harder hits, which is the only thing a recording could not do.
 *
 * The context is made on the first gesture, not at import: browsers refuse to
 * start audio nobody asked for, and a context made too early sits suspended
 * and silent with no error to say why.
 */

export type Sounds = {
  /** A collision. `strength` is the closing speed in m/s. */
  hit(strength: number, ball: boolean): void
  /** The ball's rolling speed this frame, 0 when it is not rolling. */
  roll(speed: number, gutter: boolean): void
  close(): void
}

export function createSounds(): Sounds | null {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return null

  const context = new Context()
  const master = context.createGain()
  master.gain.value = 0.7
  master.connect(context.destination)

  // A second of white noise, shared by everything.
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = noise.getChannelData(0)
  // A fixed generator rather than Math.random, so the noise is the same every load.
  let seed = 12345
  for (let index = 0; index < data.length; index += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    data[index] = (seed / 0x7fffffff) * 2 - 1
  }

  // The rumble runs the whole time, at zero gain until there is a ball moving.
  const rumbleSource = context.createBufferSource()
  rumbleSource.buffer = noise
  rumbleSource.loop = true
  const rumbleFilter = context.createBiquadFilter()
  rumbleFilter.type = 'lowpass'
  rumbleFilter.frequency.value = 140
  const rumbleGain = context.createGain()
  rumbleGain.gain.value = 0
  rumbleSource.connect(rumbleFilter).connect(rumbleGain).connect(master)
  rumbleSource.start()

  /** Hits arriving in the same few milliseconds are one sound, not a buzz. */
  let lastHit = 0

  return {
    hit(strength, ball) {
      const now = context.currentTime
      if (strength < 0.15 || now - lastHit < 0.012) return
      lastHit = now
      const loud = Math.min(1, strength / (ball ? 6 : 4))

      // The clack: a burst of noise through a resonant band.
      const source = context.createBufferSource()
      source.buffer = noise
      source.playbackRate.value = 0.8 + ((now * 997) % 0.4)
      const band = context.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = ball ? 1400 : 2200 + ((now * 7919) % 900)
      band.Q.value = 3
      const gain = context.createGain()
      gain.gain.setValueAtTime(loud * 0.9, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12 + loud * 0.1)
      source.connect(band).connect(gain).connect(master)
      source.start(now, (now * 0.37) % 0.8, 0.3)

      // The knock under it: a pin is hollow-ish maple and rings, briefly.
      const tone = context.createOscillator()
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(ball ? 180 : 620 + ((now * 4931) % 260), now)
      tone.frequency.exponentialRampToValueAtTime(ball ? 90 : 380, now + 0.08)
      const toneGain = context.createGain()
      toneGain.gain.setValueAtTime(loud * 0.5, now)
      toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
      tone.connect(toneGain).connect(master)
      tone.start(now)
      tone.stop(now + 0.12)
    },

    roll(speed, gutter) {
      const now = context.currentTime
      const level = speed <= 0 ? 0 : Math.min(0.55, 0.12 + speed * 0.05)
      rumbleGain.gain.setTargetAtTime(level, now, 0.06)
      // A ball in a gutter rattles: higher, thinner.
      rumbleFilter.frequency.setTargetAtTime(gutter ? 420 : 110 + speed * 12, now, 0.08)
    },

    close() {
      rumbleSource.stop()
      void context.close()
    },
  }
}
