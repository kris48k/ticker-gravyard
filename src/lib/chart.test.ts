import { describe, expect, it } from 'vitest'
import type { PricePoint } from '../types'
import {
  declinePct,
  downsample,
  ghostScale,
  pathFromPoints,
  returnPct,
  scalePoints,
} from './chart'

const pts = (ps: number[]): PricePoint[] => ps.map((p, i) => ({ t: i, p }))
const BOX = { x: 0, y: 0, w: 30, h: 10 }

describe('scalePoints', () => {
  it('maps peak to top, trough to bottom, first/last to edges', () => {
    const c = scalePoints(pts([1, 5, 10, 4]), BOX)
    expect(c).toHaveLength(4)
    expect(c[0].x).toBe(0) // first at left
    expect(c[2].y).toBeCloseTo(0) // peak (10) at top
    expect(c[0].y).toBeCloseTo(10) // lowest (1) at bottom
    expect(c[3].x).toBeCloseTo(30) // last at right
  })

  it('flat line when max === min', () => {
    const c = scalePoints(pts([5, 5, 5]), BOX)
    expect(c.every((p) => p.y === 5)).toBe(true)
  })

  it('single point centers', () => {
    expect(scalePoints(pts([7]), BOX)).toEqual([{ x: 15, y: 5 }])
  })

  it('empty stays empty', () => {
    expect(scalePoints([], BOX)).toEqual([])
  })
})

describe('pathFromPoints', () => {
  it('builds an M..L.. path string', () => {
    const d = pathFromPoints([
      { x: 0, y: 1 },
      { x: 10, y: 2 },
    ])
    expect(d.startsWith('M 0.00 1.00')).toBe(true)
    expect(d).toContain('L 10.00 2.00')
  })

  it('empty -> empty string', () => {
    expect(pathFromPoints([])).toBe('')
  })
})

describe('declinePct / ghostScale', () => {
  it('decline is peak-to-trough percent', () => {
    expect(declinePct({ peak: 100, trough: 10 })).toBeCloseTo(90)
    expect(declinePct({ peak: 0, trough: 0 })).toBe(0)
  })

  it('ghost scales 50->0.8, 90->1.12, clamps 100->1.2 and 0->0.4', () => {
    expect(ghostScale(50).scale).toBeCloseTo(0.8)
    expect(ghostScale(90).scale).toBeCloseTo(1.12)
    expect(ghostScale(100).scale).toBeCloseTo(1.2)
    expect(ghostScale(0).scale).toBeCloseTo(0.4)
    expect(ghostScale(50).opacity).toBeGreaterThan(0)
  })
})

describe('returnPct', () => {
  it('first-vs-last percent', () => {
    expect(returnPct(pts([100, 50, 25]))).toBeCloseTo(-75)
    expect(returnPct(pts([2, 4]))).toBeCloseTo(100)
  })

  it('null when fewer than 2 points or start is 0', () => {
    expect(returnPct(pts([1]))).toBeNull()
    expect(returnPct(pts([0, 5]))).toBeNull()
  })
})

describe('downsample', () => {
  it('returns exactly n points including both endpoints', () => {
    const big = pts(Array.from({ length: 250 }, (_, i) => i))
    const d = downsample(big, 10)
    expect(d).toHaveLength(10)
    expect(d[0].p).toBe(0)
    expect(d[9].p).toBe(249)
  })

  it('returns input when already small enough', () => {
    const small = pts([1, 2, 3])
    expect(downsample(small, 100)).toBe(small)
  })
})
