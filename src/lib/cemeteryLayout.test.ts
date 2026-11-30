import { describe, expect, it } from 'vitest'
import { computeLayout } from './cemeteryLayout'

describe('computeLayout', () => {
  it('is the same every time for the same input', () => {
    expect(computeLayout(24, 1280)).toEqual(computeLayout(24, 1280))
  })

  it('makes a strip at least two screens wide', () => {
    for (const w of [390, 768, 1280, 1440, 2560]) {
      expect(computeLayout(24, w).stripW).toBeGreaterThan(w * 2)
    }
  })

  it('always leaves one stone cut off by the right edge', () => {
    for (const w of [360, 390, 768, 1024, 1280, 1440, 1920, 2560]) {
      const { step, stones } = computeLayout(24, w)
      const cut = stones.filter((s) => s.left > w - 0.3 * step && s.left < w)
      expect(cut.length, `width ${w}`).toBeGreaterThanOrEqual(1)
    }
  })

  it('never puts two neighbours on the same depth row', () => {
    const { stones } = computeLayout(24, 1280)
    for (let i = 1; i < stones.length; i++) {
      expect(stones[i].plane).not.toBe(stones[i - 1].plane)
    }
  })

  it('makes back stones smaller than front stones', () => {
    const { stones } = computeLayout(60, 1280)
    const avg = (p: number) => {
      const s = stones.filter((x) => x.plane === p)
      return s.reduce((a, b) => a + b.scale, 0) / s.length
    }
    expect(avg(0)).toBeLessThan(avg(1))
    expect(avg(1)).toBeLessThan(avg(2))
  })
})
