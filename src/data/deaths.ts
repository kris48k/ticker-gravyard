import type { Death } from '../types'
import deathsJson from './deaths.json'

// Fields a Death cannot be missing to render. `notes` is optional.
const REQUIRED: (keyof Death)[] = [
  'id',
  'name',
  'symbol',
  'category',
  'birth',
  'death',
  'cause',
  'points',
  'peak',
  'trough',
  'end',
  'sources',
]

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

/**
 * Load and validate the baked cemetery dataset. Malformed entries are skipped
 * (with a console warning) so one bad row never breaks the whole cemetery.
 *
 * Accepts an optional raw input so tests can inject fixtures.
 */
export function loadDeaths(raw: unknown = deathsJson): Death[] {
  if (!Array.isArray(raw)) return []
  const clean: Death[] = []
  for (const entry of raw) {
    if (!isRecord(entry)) {
      console.warn('[deaths] skipping non-object entry')
      continue
    }
    const hasFields = REQUIRED.every((k) => k in entry)
    if (!hasFields) {
      console.warn(`[deaths] skipping malformed entry: ${String(entry.id ?? '?')}`)
      continue
    }
    if (!Array.isArray(entry.points) || entry.points.length === 0) {
      console.warn(`[deaths] skipping entry with no points: ${String(entry.id ?? '?')}`)
      continue
    }
    clean.push(entry as unknown as Death)
  }
  return clean
}

// The validated dataset, computed once at module load.
export const DEATHS: Death[] = loadDeaths()
