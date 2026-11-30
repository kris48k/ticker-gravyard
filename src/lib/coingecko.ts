import type { BuryResult, PricePoint } from '../types'
import { downsample, returnPct } from './chart'
import { TICKER_TO_COINGECKO_ID } from '../data/tickerMap'

const TIMEOUT_MS = 8000

export interface BuryInput {
  symbol: string
  start: string
  end: string
}

/** Resolve a ticker to a CoinGecko coin id (the market_chart endpoint needs an id). */
async function resolveId(symbol: string): Promise<string | null> {
  const mapped = TICKER_TO_COINGECKO_ID[symbol.toLowerCase()]
  if (mapped) return mapped
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(symbol)}`,
    )
    if (!res.ok) return null
    const data = (await res.json()) as { coins?: { id: string }[] }
    return data.coins?.[0]?.id ?? null
  } catch {
    return null
  }
}

function fallback(symbol: string, start: string, end: string): BuryResult {
  return { kind: 'fallback', symbol, start, end, points: [], returnPct: null, epitaph: '' }
}

/**
 * Fetch a coin's price history for a date range from CoinGecko and return a
 * BuryResult. Any failure (unknown coin, network error, 429, empty data, timeout)
 * routes to a fallback result with no live data so the UI can show the roster.
 */
export async function buryTrade({ symbol, start, end }: BuryInput): Promise<BuryResult> {
  try {
    const id = await resolveId(symbol)
    if (!id) return fallback(symbol, start, end)

    const startUnix = Math.floor(new Date(start).getTime() / 1000)
    const endUnix = Math.floor(new Date(end).getTime() / 1000)
    const url = `https://api.coingecko.com/api/v3/coins/${id}/market_chart/range?vs_currency=usd&from=${startUnix}&to=${endUnix}`

    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
    let res: Response
    try {
      res = await fetch(url, { signal: ctrl.signal })
    } finally {
      clearTimeout(timer)
    }

    if (!res.ok) return fallback(symbol, start, end)

    const data = (await res.json()) as { prices?: [number, number][] }
    const raw: PricePoint[] = (data.prices ?? []).map(([t, p]) => ({ t, p }))
    if (raw.length === 0) return fallback(symbol, start, end)

    const points = downsample(raw, 100)
    return {
      kind: 'live',
      symbol,
      start,
      end,
      points,
      returnPct: returnPct(points),
      epitaph: '',
    }
  } catch {
    return fallback(symbol, start, end)
  }
}
