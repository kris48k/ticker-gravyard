import { describe, expect, it } from 'vitest'
import { OFFERING_MAX, addOffering, loadOfferings, saveOfferings } from './offerings'

function fakeStore(initial?: string) {
  let value = initial ?? null
  return {
    getItem: () => value,
    setItem: (_k: string, v: string) => {
      value = v
    },
    peek: () => value,
  }
}

describe('addOffering', () => {
  it('adds one candle or flower without changing the old map', () => {
    const a = addOffering({}, 'luna', 'candles')
    const b = addOffering(a, 'luna', 'flowers')
    expect(a).toEqual({ luna: { candles: 1, flowers: 0 } })
    expect(b).toEqual({ luna: { candles: 1, flowers: 1 } })
  })

  it('caps at the maximum', () => {
    let m = { luna: { candles: OFFERING_MAX, flowers: 0 } }
    m = addOffering(m, 'luna', 'candles') as typeof m
    expect(m.luna.candles).toBe(OFFERING_MAX)
  })
})

describe('load / save', () => {
  it('round-trips', () => {
    const s = fakeStore()
    saveOfferings({ ftt: { candles: 3, flowers: 2 } }, s)
    expect(loadOfferings(s)).toEqual({ ftt: { candles: 3, flowers: 2 } })
  })

  it('ignores corrupt or hostile data', () => {
    expect(loadOfferings(fakeStore('not json'))).toEqual({})
    expect(loadOfferings(fakeStore('[1,2]'))).toEqual({})
    expect(
      loadOfferings(fakeStore(JSON.stringify({ a: { candles: -4, flowers: 'x' }, b: { candles: 500, flowers: 1.9 } }))),
    ).toEqual({ b: { candles: OFFERING_MAX, flowers: 1 } })
  })

  it('works with no storage', () => {
    expect(loadOfferings(undefined)).toEqual({})
  })
})
