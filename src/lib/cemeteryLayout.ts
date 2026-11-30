// Where each stone stands in the sideways cemetery.
//
// Stones run left to right along one wide strip, on three depth rows (back,
// middle, front). The spacing is worked out from the screen width so that one
// stone is always cut off by the right edge: the visitor sees there is more.

export type Plane = 0 | 1 | 2

export interface StoneSpot {
  /** centre of the stone, px from the strip's left edge */
  left: number
  /** how far the stone's base sits above the strip's bottom, in % */
  bottomPct: number
  scale: number
  /** degrees */
  rotate: number
  /** 0 = back row (far, small, dim), 2 = front row */
  plane: Plane
}

export interface CemeteryLayout {
  step: number
  stripW: number
  /** where the closing line "Rest in prices." sits */
  endX: number
  stones: StoneSpot[]
}

/** Small seeded random generator, so the layout is the same on every visit. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PLANES: { bottom: number; scale: [number, number] }[] = [
  { bottom: 34, scale: [0.6, 0.72] },
  { bottom: 22, scale: [0.76, 0.88] },
  { bottom: 10, scale: [0.9, 1.0] },
]

export interface YearMarker {
  year: number
  /** where the year sign stands, px from the strip's left edge */
  x: number
  /** how many stones died in this year */
  count: number
  /** index of the first stone of this year */
  index: number
}

/**
 * One marker per year. `years` must be in the same order as `lefts` (the stones
 * sorted by death date). A sign stands in the gap before the year's first stone.
 */
export function yearMarkers(years: number[], lefts: number[], step: number): YearMarker[] {
  const out: YearMarker[] = []
  years.forEach((year, i) => {
    const last = out[out.length - 1]
    if (last && last.year === year) {
      last.count += 1
      return
    }
    const gap = i === 0 ? lefts[0] - step * 0.5 : (lefts[i - 1] + lefts[i]) / 2
    out.push({ year, x: Math.max(gap, 70), count: 1, index: i })
  })
  return out
}

/** The scroll position that shows `x` near the left of the screen (clamped). */
export function scrollTargetFor(x: number, viewportW: number, stripW: number): number {
  const max = Math.max(stripW - viewportW, 0)
  return Math.min(Math.max(x - viewportW * 0.2, 0), max)
}

/** Width of one stone in px: smaller on phones, 200 from about 560 px up. */
export function stoneWidthFor(viewportW: number): number {
  return Math.min(200, Math.max(136, viewportW * 0.36))
}

export function computeLayout(count: number, viewportW: number, seed = 42): CemeteryLayout {
  const W = Math.max(viewportW, 320)
  // On phones, stones are small, so pack more of them on screen
  const target = W < 700 ? stoneWidthFor(W) * 1.15 : Math.min(Math.max(W / 5.5, 190), 260)
  // k whole stones fit on screen, and stone number k is cut by the right edge
  const k = Math.max(1, Math.round(W / target - 0.65))
  const step = W / (k + 0.65)
  const x0 = step * 0.55

  const rnd = mulberry32(seed)
  let prev = -1
  const stones: StoneSpot[] = Array.from({ length: count }, (_, i) => {
    let plane = Math.floor(rnd() * 3)
    if (plane === prev) plane = (plane + 1 + Math.floor(rnd() * 2)) % 3
    prev = plane
    const p = PLANES[plane]
    return {
      left: x0 + i * step + (rnd() - 0.5) * step * 0.12,
      bottomPct: p.bottom + (rnd() - 0.5) * 3,
      scale: p.scale[0] + rnd() * (p.scale[1] - p.scale[0]),
      rotate: (rnd() - 0.5) * 8,
      plane: plane as Plane,
    }
  })

  const endX = x0 + count * step + step * 0.4
  return { step, stripW: endX + step * 1.1, endX, stones }
}
