// Candles visitors light on a stone. Stored in the browser only, so counts
// belong to this visitor.

export type OfferingKind = 'candles'

export interface Offering {
  candles: number
}

export type OfferingsMap = Record<string, Offering>

export const OFFERING_MAX = 1 // one candle per stone
const KEY = 'ticker-graveyard-offerings'

export const NO_OFFERINGS: Offering = { candles: 0 }

/** Return a new map with one more candle on stone `id` (capped). */
export function addOffering(map: OfferingsMap, id: string, kind: OfferingKind): OfferingsMap {
  const cur = map[id] ?? NO_OFFERINGS
  return { ...map, [id]: { ...cur, [kind]: Math.min(cur[kind] + 1, OFFERING_MAX) } }
}

function validCount(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0
    ? Math.min(Math.floor(n), OFFERING_MAX)
    : 0
}

type ReadStore = Pick<Storage, 'getItem'>
type WriteStore = Pick<Storage, 'setItem'>

function defaultStore(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined // storage blocked (private mode, etc.)
  }
}

/** Read saved offerings; bad or missing data gives an empty map. */
export function loadOfferings(store: ReadStore | undefined = defaultStore()): OfferingsMap {
  if (!store) return {}
  try {
    const raw = store.getItem(KEY)
    if (!raw) return {}
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return {}
    const out: OfferingsMap = {}
    for (const [id, v] of Object.entries(data)) {
      if (typeof v !== 'object' || v === null) continue
      const candles = validCount((v as Record<string, unknown>).candles)
      if (candles) out[id] = { candles }
    }
    return out
  } catch {
    return {}
  }
}

export function saveOfferings(map: OfferingsMap, store: WriteStore | undefined = defaultStore()): void {
  if (!store) return
  try {
    store.setItem(KEY, JSON.stringify(map))
  } catch {
    /* storage full or blocked: offerings just won't persist */
  }
}
