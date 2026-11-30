// Six cartoon gravestone silhouettes, drawn in a 240-wide space.
// Body bottom is y=290; the stepped base sits below it (see TombstoneArt).
// Text and chart live between y=40 and y=280, x=44..196, so every shape keeps
// that area solid.

export interface StoneShape {
  /** closed body outline */
  body: string
  /** zigzag crack lines, drawn on the stone face */
  cracks: string[]
}

const CRACK_RIGHT = 'M198,128 L187,142 L195,151 L183,169 L191,178'
const CRACK_LOW_LEFT = 'M42,258 L55,268 L49,277 L64,290'
const CRACK_UPPER_LEFT = 'M40,118 L50,128 L43,138'
const CRACK_LOW_RIGHT = 'M192,246 L180,258 L188,266 L176,282'

export const STONE_SHAPES: StoneShape[] = [
  // 0: chamfered top
  {
    body: 'M30,290 L38,56 L56,18 L184,18 L202,56 L210,290 Z',
    cracks: [CRACK_RIGHT, CRACK_LOW_LEFT],
  },
  // 1: dome with shoulders
  {
    body: 'M30,290 L36,70 Q36,56 50,52 Q82,46 100,26 Q120,8 140,26 Q158,46 190,52 Q204,56 204,70 L210,290 Z',
    cracks: [CRACK_RIGHT, CRACK_LOW_LEFT],
  },
  // 2: bell / knob top
  {
    body: 'M30,290 Q28,200 32,110 Q34,70 54,62 Q74,58 76,44 Q78,14 120,14 Q162,14 164,44 Q166,58 186,62 Q206,70 208,110 Q212,200 210,290 Z',
    cracks: [CRACK_LOW_RIGHT, CRACK_UPPER_LEFT],
  },
  // 3: pointed gable
  {
    body: 'M30,290 L36,84 L120,18 L204,84 L210,290 Z',
    cracks: [CRACK_RIGHT, CRACK_LOW_LEFT],
  },
  // 4: slanted top
  {
    body: 'M30,290 L34,18 L206,42 L210,290 Z',
    cracks: [CRACK_LOW_RIGHT, CRACK_UPPER_LEFT],
  },
  // 5: notched shoulders
  {
    body: 'M30,290 L32,60 Q32,50 42,48 L52,46 Q58,45 60,38 L62,28 Q64,18 74,18 L166,18 Q176,18 178,28 L180,38 Q182,45 188,46 L198,48 Q208,50 208,60 L210,290 Z',
    cracks: [CRACK_RIGHT, CRACK_LOW_LEFT],
  },
]

/** Stable variant index (0..5) from an id, for stones without an explicit one. */
export function variantFor(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h % STONE_SHAPES.length
}
