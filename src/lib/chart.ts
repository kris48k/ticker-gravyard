import type { PricePoint } from '../types'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface Coord {
  x: number
  y: number
}

/**
 * Scale price points into a box so the peak sits at the top and the trough at the
 * bottom (price -> y is inverted). Guards: empty -> [], single point -> centered,
 * flat (max === min) -> horizontal line at the vertical midpoint.
 */
export function scalePoints(points: PricePoint[], box: Box): Coord[] {
  const n = points.length
  if (n === 0) return []
  if (n === 1) return [{ x: box.x + box.w / 2, y: box.y + box.h / 2 }]

  let pmin = Infinity
  let pmax = -Infinity
  for (const pt of points) {
    if (pt.p < pmin) pmin = pt.p
    if (pt.p > pmax) pmax = pt.p
  }

  const coords: Coord[] = []
  if (pmax === pmin) {
    const y = box.y + box.h / 2
    for (let i = 0; i < n; i++) coords.push({ x: box.x + (i / (n - 1)) * box.w, y })
    return coords
  }

  const span = pmax - pmin
  for (let i = 0; i < n; i++) {
    const x = box.x + (i / (n - 1)) * box.w
    const y = box.y + (1 - (points[i].p - pmin) / span) * box.h
    coords.push({ x, y })
  }
  return coords
}

/** Build an SVG path string (`M ... L ...`) from coordinates. */
export function pathFromPoints(coords: Coord[]): string {
  if (coords.length === 0) return ''
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`
  for (let i = 1; i < coords.length; i++) {
    d += ` L ${coords[i].x.toFixed(2)} ${coords[i].y.toFixed(2)}`
  }
  return d
}

/** Peak-to-trough decline as a percentage (0..100). 0 when peak is non-positive. */
export function declinePct(d: { peak: number; trough: number }): number {
  if (d.peak <= 0) return 0
  return ((d.peak - d.trough) / d.peak) * 100
}

/** Ghost size and opacity from a decline percentage. */
export function ghostScale(decline: number): { scale: number; opacity: number } {
  const scale = Math.min(Math.max(0.4 + (decline / 100) * 0.8, 0.4), 1.2)
  const opacity = Math.min(Math.max(0.25 + (decline / 100) * 0.55, 0.25), 0.8)
  return { scale, opacity }
}

/** Percentage return across a range (first-vs-last price). Null if undefined. */
export function returnPct(points: PricePoint[]): number | null {
  if (points.length < 2) return null
  const start = points[0].p
  const end = points[points.length - 1].p
  if (start === 0) return null
  return ((end - start) / start) * 100
}

/** Downsample to exactly n points, evenly spaced and including both endpoints. */
export function downsample(points: PricePoint[], n: number): PricePoint[] {
  if (points.length <= n) return points
  if (n < 2) return points.slice(0, Math.max(n, 1))
  const out: PricePoint[] = []
  const stride = (points.length - 1) / (n - 1)
  for (let i = 0; i < n; i++) out.push(points[Math.round(i * stride)])
  return out
}
