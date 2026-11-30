import { afterEach, describe, expect, it, vi } from 'vitest'
import { buryTrade } from './coingecko'

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const INPUT = { symbol: 'btc', start: '2020-01-01', end: '2020-01-05' }

afterEach(() => vi.unstubAllGlobals())

describe('buryTrade', () => {
  it('returns a live result with % return on success', async () => {
    // 100 -> 60 over the range = -40%
    const prices: [number, number][] = [100, 90, 80, 70, 60].map((p, i) => [i * 1000, p])
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes({ prices })))
    const r = await buryTrade(INPUT)
    expect(r.kind).toBe('live')
    expect(r.returnPct).toBeCloseTo(-40)
    expect(r.points.length).toBeGreaterThan(0)
  })

  it('returns fallback on 429 rate limit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes({}, 429)))
    const r = await buryTrade(INPUT)
    expect(r.kind).toBe('fallback')
    expect(r.returnPct).toBeNull()
  })

  it('returns fallback on network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
    const r = await buryTrade(INPUT)
    expect(r.kind).toBe('fallback')
  })

  it('returns fallback on empty prices', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes({ prices: [] })))
    const r = await buryTrade(INPUT)
    expect(r.kind).toBe('fallback')
  })

  it('returns fallback for a coin search cannot resolve', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes({ coins: [] })))
    const r = await buryTrade({ ...INPUT, symbol: 'ZZNOTACOIN' })
    expect(r.kind).toBe('fallback')
  })
})
