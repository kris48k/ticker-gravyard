// Synthesized graveyard ambience (Web Audio API). No audio files.
// Layers: wind (filtered noise), low drone, random crow caws, a distant bell.

export interface Ambient {
  start: () => Promise<void>
  stop: () => void
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function createAmbient(): Ambient {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let timers: number[] = []
  let nodes: AudioScheduledSourceNode[] = []

  const schedule = (fn: () => void, minMs: number, maxMs: number) => {
    const loop = () => {
      const id = window.setTimeout(() => {
        fn()
        loop()
      }, rand(minMs, maxMs))
      timers.push(id)
    }
    loop()
  }

  function wind(c: AudioContext, out: AudioNode) {
    const len = c.sampleRate * 2
    const buf = c.createBuffer(1, len, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = buf
    src.loop = true

    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 450
    filter.Q.value = 0.7

    const gain = c.createGain()
    gain.gain.value = 0.35

    // slow gusts: LFOs sweep the filter and the volume
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.07
    const lfoDepth = c.createGain()
    lfoDepth.gain.value = 220
    lfo.connect(lfoDepth).connect(filter.frequency)

    const lfo2 = c.createOscillator()
    lfo2.frequency.value = 0.11
    const lfo2Depth = c.createGain()
    lfo2Depth.gain.value = 0.15
    lfo2.connect(lfo2Depth).connect(gain.gain)

    src.connect(filter).connect(gain).connect(out)
    for (const n of [src, lfo, lfo2]) {
      n.start()
      nodes.push(n)
    }
  }

  function drone(c: AudioContext, out: AudioNode) {
    const gain = c.createGain()
    gain.gain.value = 0.05
    const low = c.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 220
    low.connect(gain).connect(out)
    for (const f of [55, 82.4, 110.6]) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.connect(low)
      o.start()
      nodes.push(o)
    }
  }

  function caw(c: AudioContext, out: AudioNode, when: number) {
    const o = c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(rand(480, 560), when)
    o.frequency.exponentialRampToValueAtTime(rand(300, 380), when + 0.28)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 900
    bp.Q.value = 2
    const g = c.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(0.1, when + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0005, when + 0.3)
    o.connect(bp).connect(g).connect(out)
    o.start(when)
    o.stop(when + 0.35)
  }

  function crows(c: AudioContext, out: AudioNode) {
    const count = 2 + Math.floor(Math.random() * 2)
    for (let i = 0; i < count; i++) caw(c, out, c.currentTime + i * rand(0.35, 0.5))
  }

  function bell(c: AudioContext, out: AudioNode) {
    const base = rand(150, 200)
    for (const [mult, vol] of [[1, 0.06], [2.4, 0.03], [3.9, 0.015]] as const) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = base * mult
      const g = c.createGain()
      const t = c.currentTime
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0005, t + 6)
      o.connect(g).connect(out)
      o.start(t)
      o.stop(t + 6.2)
    }
  }

  return {
    async start() {
      if (ctx) return
      const c = new AudioContext()
      ctx = c
      master = c.createGain()
      master.gain.setValueAtTime(0, c.currentTime)
      master.gain.linearRampToValueAtTime(0.8, c.currentTime + 1.2)
      master.connect(c.destination)
      await c.resume()

      wind(c, master)
      drone(c, master)
      schedule(() => ctx && master && crows(ctx, master), 7000, 18000)
      schedule(() => ctx && master && bell(ctx, master), 22000, 45000)
    },

    stop() {
      for (const id of timers) window.clearTimeout(id)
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
      m.gain.linearRampToValueAtTime(0, c.currentTime + 0.5)
      window.setTimeout(() => {
        for (const n of live) {
          try {
            n.stop()
          } catch {
            /* already stopped */
          }
        }
        void c.close()
      }, 600)
    },
  }
}
