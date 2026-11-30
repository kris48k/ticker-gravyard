import { describe, expect, it } from 'vitest'
import { SCALE, nextScaleIndex } from './ambient'

describe('nextScaleIndex', () => {
  it('always stays on the scale', () => {
    for (let i = 0; i < SCALE.length; i++) {
      for (let r = 0; r < 1; r += 0.05) {
        const n = nextScaleIndex(i, r)
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThan(SCALE.length)
      }
    }
  })

  it('tends to sink: more steps down than up', () => {
    let down = 0
    let up = 0
    for (let i = 3; i < SCALE.length - 3; i++) {
      for (let r = 0; r < 1; r += 0.01) {
        const n = nextScaleIndex(i, r)
        if (n < i) down++
        if (n > i) up++
      }
    }
    expect(down).toBeGreaterThan(up)
  })

  it('bounces up instead of falling off the bottom', () => {
    expect(nextScaleIndex(0, 0.1)).toBeGreaterThan(0)
    expect(nextScaleIndex(1, 0.5)).toBeGreaterThan(1)
  })
})
