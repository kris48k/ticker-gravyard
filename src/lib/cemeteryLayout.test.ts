import { describe, expect, it } from 'vitest'
import { computeLayout, scrollTargetFor, stoneWidthFor, yearMarkers } from './cemeteryLayout'

describe('yearMarkers', () => {
  it('makes one marker per year and counts the stones', () => {
    const m = yearMarkers([2001, 2001, 2008, 2008, 2008, 2022], [100, 300, 500, 700, 900, 1100], 200)
    expect(m.map((x) => [x.year, x.count, x.index])).toEqual([
      [2001, 2, 0],
      [2008, 3, 2],
      [2022, 1, 5],
    ])
  })

  it('puts a sign in the gap before the first stone of a year', () => {
    const m = yearMarkers([2001, 2008], [300, 500], 200)
    expect(m[1].x).toBe(400)
    expect(m[0].x).toBe(200)
  })

  it('keeps the first sign off the left edge', () => {
    expect(yearMarkers([2001], [100], 200)[0].x).toBe(70)
  })

  it('returns nothing for no stones', () => {
    expect(yearMarkers([], [], 200)).toEqual([])
  })
})

describe('scrollTargetFor', () => {
  it('shows the sign near the left and stays inside the strip', () => {
    expect(scrollTargetFor(1000, 1000, 5000)).toBe(800)
    expect(scrollTargetFor(50, 1000, 5000)).toBe(0)
    expect(scrollTargetFor(4900, 1000, 5000)).toBe(4000)
    expect(scrollTargetFor(100, 1000, 800)).toBe(0)
  })
})

describe('stoneWidthFor', () => {
  it('is small on phones and 200 on larger screens', () => {
    expect(stoneWidthFor(360)).toBe(136)
    expect(stoneWidthFor(390)).toBeCloseTo(140.4)
    expect(stoneWidthFor(768)).toBe(200)
    expect(stoneWidthFor(1920)).toBe(200)
  })

  it('shows at least two whole stones on a phone', () => {
    for (const w of [360, 390, 430]) {
      const { step } = computeLayout(24, w)
      expect(step).toBeLessThan(w / 1.9)
    }
  })
})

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
