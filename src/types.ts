// Core data model for The Ticker Graveyard.
// See specs/.../design.md §4.

export interface PricePoint {
  /** unix milliseconds */
  t: number
  /** price in usd */
  p: number
}

export interface TimelineNote {
  /** unix milliseconds */
  t: number
  /** short human label, e.g. "UST de-peg" */
  label: string
}

export type DeathCategory = "crypto" | "fraud" | "bankruptcy" | "meme-stock"

export interface Death {
  /** stable slug, e.g. "luna" */
  id: string
  /** display name, e.g. "Terra (LUNA)" */
  name: string
  /** ticker, e.g. "LUNA" */
  symbol: string
  category: DeathCategory
  /** ISO date, first listed point */
  birth: string
  /** ISO date, last point or delisting */
  death: string
  /** one-line cause of death */
  cause: string
  /** downsampled ~100 points, peak-to-end */
  points: PricePoint[]
  /** max price (precomputed) */
  peak: number
  /** min price after peak */
  trough: number
  /** last price */
  end: number
  /** optional dated events for the crypt */
  notes?: TimelineNote[]
  /** citations; may be empty */
  sources: string[]
}

export interface BuryResult {
  kind: "live" | "fallback"
  symbol: string
  start: string
  end: string
  points: PricePoint[]
  /** null on the fallback path */
  returnPct: number | null
  /** user-editable epitaph */
  epitaph: string
}
