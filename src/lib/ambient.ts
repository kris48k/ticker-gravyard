// Sad, spooky graveyard ambience made with the Web Audio API (no audio files).
//
//   pad        slow minor chords (Am, F, Dm, E) that swell and fade
//   music box  a lonely melody in A minor that tends to sink downward
//   ghost      a faint, wavering two-voice "choir" now and then
//   whistle    a thin high wind (not broad noise, so no sea sound)
//   bell, crow rare, far away
//   everything goes through a long, dark echo

export interface Ambient {
  start: () => Promise<void>
  stop: () => void
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** A minor (natural), A3 to A5, in Hz. */
export const SCALE = [
  220, 261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880,
]

/** Next melody note: mostly steps down, sometimes up, sometimes a repeat. */
export function nextScaleIndex(i: number, r: number): number {
  const step = r < 0.4 ? -1 : r < 0.6 ? -2 : r < 0.8 ? 1 : r < 0.9 ? 0 : 2
  const next = i + step
  if (next < 0) return Math.min(SCALE.length - 1, i + 2) // bounce off the bottom
  return Math.min(next, SCALE.length - 1)
}

// Bass-ish chord voicings in Hz: Am, F, Dm, E (E major gives the sad tension)
const CHORDS = [
  [110, 130.81, 164.81],
  [87.31, 110, 130.81],
  [73.42, 110, 146.83],
  [82.41, 103.83, 123.47],
]

export function createAmbient(): Ambient {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let timers: number[] = []
  let nodes: AudioScheduledSourceNode[] = []

  const loop = (fn: () => void, minMs: number, maxMs: number) => {
    const tick = () => {
      timers.push(
        window.setTimeout(() => {
          if (!ctx) return
          fn()
          tick()
        }, rand(minMs, maxMs)),
      )
    }
    tick()
  }

  /** Long, dark echo made from decaying noise. */
  function makeReverb(c: AudioContext): ConvolverNode {
    const seconds = 4.2
    const len = Math.floor(c.sampleRate * seconds)
    const buf = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        lp += 0.12 * (white - lp) // low-pass the noise so the echo sounds dark
        data[i] = lp * Math.pow(1 - i / len, 2.4) * 3
      }
    }
    const conv = c.createConvolver()
    conv.buffer = buf
    return conv
  }

  function whistle(c: AudioContext, out: AudioNode) {
    const len = c.sampleRate * 2
    const buf = c.createBuffer(1, len, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = buf
    src.loop = true

    const gain = c.createGain()
    gain.gain.value = 0.03
    for (const [freq, q] of [
      [1250, 9],
      [820, 11],
    ] as const) {
      const bp = c.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = q
      src.connect(bp).connect(gain)
    }
    // a slow, uneven breathing of the wind
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.06
    const depth = c.createGain()
    depth.gain.value = 0.02
    lfo.connect(depth).connect(gain.gain)
    gain.connect(out)
    for (const n of [src, lfo]) {
      n.start()
      nodes.push(n)
    }
  }

  function chord(c: AudioContext, out: AudioNode, index: number) {
    const t = c.currentTime
    const low = c.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 650
    const env = c.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.055, t + 3.5)
    env.gain.linearRampToValueAtTime(0.04, t + 7)
    env.gain.linearRampToValueAtTime(0, t + 13)
    low.connect(env).connect(out)
    for (const f of CHORDS[index % CHORDS.length]) {
      for (const detune of [-5, 5]) {
        const o = c.createOscillator()
        o.type = 'triangle'
        o.frequency.value = f
        o.detune.value = detune
        o.connect(low)
        o.start(t)
        o.stop(t + 13.2)
      }
    }
  }

  /** One music-box note: a bright pluck with a short, glassy overtone. */
  function pluck(c: AudioContext, out: AudioNode, freq: number, vol: number) {
    const t = c.currentTime
    for (const [mult, v, decay] of [
      [1, 1, 3.2],
      [2, 0.35, 1.4],
      [4.02, 0.1, 0.5],
    ] as const) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq * mult
      o.detune.value = rand(-4, 4)
      const g = c.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(vol * v, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0004, t + decay)
      o.connect(g).connect(out)
      o.start(t)
      o.stop(t + decay + 0.1)
    }
  }

  /** A faint wavering two-voice "oooh" that fades in and out. */
  function ghostVoice(c: AudioContext, out: AudioNode) {
    const t = c.currentTime
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 650
    bp.Q.value = 1.4
    const env = c.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.05, t + 2.2)
    env.gain.linearRampToValueAtTime(0, t + 7)
    bp.connect(env).connect(out)

    const from = rand(0, 1) < 0.5 ? 392 : 329.63
    for (const [freq, fall] of [
      [from, 0.94],
      [from * 0.8409, 0.95], // a minor third below
    ] as const) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(freq, t)
      o.frequency.exponentialRampToValueAtTime(freq * fall, t + 6)
      const vib = c.createOscillator()
      vib.frequency.value = rand(4.6, 5.6)
      const vibDepth = c.createGain()
      vibDepth.gain.value = 5
      vib.connect(vibDepth).connect(o.frequency)
      o.connect(bp)
      o.start(t)
      vib.start(t)
      o.stop(t + 7.2)
      vib.stop(t + 7.2)
    }
  }

  function caw(c: AudioContext, out: AudioNode, when: number) {
    const o = c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(rand(460, 540), when)
    o.frequency.exponentialRampToValueAtTime(rand(290, 360), when + 0.3)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 850
    bp.Q.value = 2
    const g = c.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(0.06, when + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0005, when + 0.34)
    o.connect(bp).connect(g).connect(out)
    o.start(when)
    o.stop(when + 0.4)
  }

  function crows(c: AudioContext, out: AudioNode) {
    const count = 2 + Math.floor(Math.random() * 2)
    for (let i = 0; i < count; i++) caw(c, out, c.currentTime + i * rand(0.45, 0.65))
  }

  /** A low, far-off funeral bell. */
  function bell(c: AudioContext, out: AudioNode) {
    const base = rand(98, 123)
    const t = c.currentTime
    for (const [mult, vol] of [
      [1, 0.09],
      [2.01, 0.04],
      [2.76, 0.03],
      [5.4, 0.012],
    ] as const) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = base * mult
      const g = c.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0004, t + 8)
      o.connect(g).connect(out)
      o.start(t)
      o.stop(t + 8.2)
    }
  }

  return {
    async start() {
      if (ctx) return
      const c = new AudioContext()
      ctx = c
      master = c.createGain()
      master.gain.setValueAtTime(0, c.currentTime)
      master.gain.linearRampToValueAtTime(0.85, c.currentTime + 2)
      master.connect(c.destination)
      await c.resume()

      // every sound goes to `bus`: some dry, most through the long echo
      const bus = c.createGain()
      const dry = c.createGain()
      dry.gain.value = 0.6
      const wet = c.createGain()
      wet.gain.value = 0.9
      const reverb = makeReverb(c)
      bus.connect(dry).connect(master)
      bus.connect(reverb).connect(wet).connect(master)

      whistle(c, bus)

      let chordIndex = 0
      chord(c, bus, chordIndex++)
      timers.push(window.setInterval(() => ctx && chord(ctx, bus, chordIndex++), 9000))

      // lonely melody
      let note = 9
      loop(
        () => {
          if (!ctx || Math.random() < 0.28) return // sometimes just silence
          note = nextScaleIndex(note, Math.random())
          pluck(ctx, bus, SCALE[note], rand(0.1, 0.16))
        },
        1800,
        4200,
      )

      loop(() => ctx && ghostVoice(ctx, bus), 18000, 32000)
      loop(() => ctx && crows(ctx, bus), 22000, 45000)
      loop(() => ctx && bell(ctx, bus), 26000, 52000)
    },

    stop() {
      for (const id of timers) {
        window.clearTimeout(id)
        window.clearInterval(id)
      }
      timers = []
      const c = ctx
      const m = master
      const live = nodes
      ctx = null
      master = null
      nodes = []
      if (!c || !m) return
      m.gain.cancelScheduledValues(c.currentTime)
      m.gain.setValueAtTime(m.gain.value, c.currentTime)
      m.gain.linearRampToValueAtTime(0, c.currentTime + 0.6)
      window.setTimeout(() => {
        for (const n of live) {
          try {
            n.stop()
          } catch {
            /* already stopped */
          }
        }
        void c.close()
      }, 700)
    },
  }
}
