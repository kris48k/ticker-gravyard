import { describe, expect, it } from 'vitest'
import { STONE_SHAPES, variantFor } from './stoneShapes'

describe('stone shapes', () => {
  it('has six closed shapes with cracks', () => {
    expect(STONE_SHAPES).toHaveLength(6)
    for (const s of STONE_SHAPES) {
      expect(s.body.startsWith('M')).toBe(true)
      expect(s.body.trim().endsWith('Z')).toBe(true)
      expect(s.cracks.length).toBeGreaterThan(0)
    }
  })

  it('variantFor is stable and in range', () => {
    for (const id of ['luna', 'ftt', 'mine', 'a', '']) {
      const v = variantFor(id)
      expect(v).toBe(variantFor(id))
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(6)
    }
  })
})
