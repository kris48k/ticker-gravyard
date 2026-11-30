import { BASE_PATH } from './basePath'

// 30 cartoon ghost sprites in public/ghosts (cut from a sheet by
// scripts/slice-ghosts.py). Each stone gets one, chosen from its id.

export const GHOST_COUNT = 30

/** Stable sprite index (0..29) for a stone id. */
export function ghostIndex(id: string): number {
  let h = 5381
  for (let i = 0; i < id.length; i++) h = ((h * 33) ^ id.charCodeAt(i)) >>> 0
  return h % GHOST_COUNT
}

export function ghostSrc(index: number): string {
  return `${BASE_PATH}/ghosts/ghost-${String(index).padStart(2, '0')}.png`
}
