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
  it('adds one candle without changing the old map', () => {
    const a = addOffering({}, 'luna', 'candles')
    const b = addOffering(a, 'luna', 'candles')
    expect(a).toEqual({ luna: { candles: 1 } })
    expect(b).toEqual({ luna: { candles: 2 } })
  })

  it('caps at the maximum', () => {
    const m = addOffering({ luna: { candles: OFFERING_MAX } }, 'luna', 'candles')
    expect(m.luna.candles).toBe(OFFERING_MAX)
  })
})

describe('load / save', () => {
  it('round-trips', () => {
    const s = fakeStore()
    saveOfferings({ ftt: { candles: 3 } }, s)
    expect(loadOfferings(s)).toEqual({ ftt: { candles: 3 } })
  })

  it('drops old flower counts from earlier saves', () => {
    const s = fakeStore(JSON.stringify({ a: { candles: 2, flowers: 5 }, b: { flowers: 3 } }))
    expect(loadOfferings(s)).toEqual({ a: { candles: 2 } })
  })

  it('ignores corrupt or hostile data', () => {
    expect(loadOfferings(fakeStore('not json'))).toEqual({})
    expect(loadOfferings(fakeStore('[1,2]'))).toEqual({})
    expect(
      loadOfferings(fakeStore(JSON.stringify({ a: { candles: -4 }, b: { candles: 500 }, c: { candles: 1.9 } }))),
    ).toEqual({ b: { candles: OFFERING_MAX }, c: { candles: 1 } })
  })

  it('works with no storage', () => {
    expect(loadOfferings(undefined)).toEqual({})
  })
})
