import { useMemo, useState } from 'react'
import { CryptOverlay } from './CryptOverlay'
import { Tombstone } from './Tombstone'
import { DEATHS } from '../data/deaths'
import type { Death } from '../types'
import { NO_OFFERINGS } from '../lib/offerings'
import { useOfferings } from '../lib/useOfferings'

interface CemeterySceneProps {
  reduced: boolean
  onBury?: () => void
  /** Lifted so App's shared AtmosphereCanvas can react to hover. */
  onHover?: (id: string | null) => void
}

/** Deterministic PRNG so the scatter layout is stable across renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SIZE_MIN = 0.55
const SIZE_MAX = 1.0
const ROW_HEIGHT = 130  // vertical spacing per row
// Left edge padding so stones don't clip at screen edges (% of field width)
const EDGE_PAD = 0.06

interface Scatter {
  leftPct: number  // 0..1 fraction of field width for left edge of stone
  scale: number
  rotate: number
  z: number        // 0 = back (smaller, dimmer), 1 = front
  top: number      // px from top of field
}

function scatterLayout(seed: number, count: number): Scatter[] {
  const rnd = mulberry32(seed)
  // Three depth planes: 0=back, 1=mid, 2=front, cycling 0-1-2 per stone
  return Array.from({ length: count }, (_, i) => {
    const plane = i % 3                      // 0, 1, 2
    const row   = Math.floor(i / 3)
    // Back stones sit higher (further away), front stones lower
    const baseTop = row * ROW_HEIGHT * 3 + plane * ROW_HEIGHT
    // Keep stones away from the very edge so they don't clip
    const leftPct = EDGE_PAD + rnd() * (1 - EDGE_PAD * 2)
    // Back stones are smaller and dimmer
    const scaleRange = plane === 0
      ? [SIZE_MIN, SIZE_MIN + 0.15]
      : plane === 1
        ? [SIZE_MIN + 0.1, SIZE_MIN + 0.3]
        : [SIZE_MIN + 0.25, SIZE_MAX]
    return {
      leftPct,
      scale: scaleRange[0] + rnd() * (scaleRange[1] - scaleRange[0]),
      rotate: (rnd() - 0.5) * 12,
      z: plane,
      top: baseTop + rnd() * 30,
    }
  })
}

const GROUND_SEED = 42

export function CemeteryScene({ reduced, onBury, onHover }: CemeterySceneProps) {
  const [open, setOpen] = useState<Death | null>(null)
  const { map: offerings, offer } = useOfferings()
  const layout = useMemo(
    () => scatterLayout(GROUND_SEED, DEATHS.length),
    [],
  )

  return (
    <>
      <div className="cemetery">
        {/* Ground: moonlit grass, moonbeam, path, iron fence — pure CSS layers */}
        <div className="cemetery__ground" aria-hidden="true">
          <div className="cemetery__ground-grass" />
          <div className="cemetery__ground-moonbeam" />
          <div className="cemetery__ground-path" />
          <div className="cemetery__ground-silhouette" />
        </div>

        <header className="cemetery__header">
          <h1 className="cemetery__title">The Ticker Graveyard</h1>
          <button type="button" className="bury-btn" onClick={onBury}>
            Bury your own trade
          </button>
        </header>

        <div className="cemetery__field">
          {DEATHS.map((d, i) => {
            const s = layout[i]
            return (
              <div
                key={d.id}
                className={`cemetery__plot cemetery__plot--z${s.z}`}
                style={{
                  top: `${s.top}px`,
                  left: `${s.leftPct * 100}%`,
                  transform: `translateX(-50%) rotate(${s.rotate}deg) scale(${s.scale})`,
                  zIndex: s.z,
                }}
              >
                <Tombstone
                  death={d}
                  variant={i % 6}
                  offerings={offerings[d.id]}
                  reducedMotion={reduced}
                  onHover={onHover}
                  onOpen={setOpen}
                />
              </div>
            )
          })}
        </div>

        <footer className="cemetery__foot">Rest in prices.</footer>
      </div>
      {open && (
        <CryptOverlay
          death={open}
          onClose={() => setOpen(null)}
          offerings={offerings[open.id] ?? NO_OFFERINGS}
          onOffer={(kind) => offer(open.id, kind)}
        />
      )}
    </>
  )
}
