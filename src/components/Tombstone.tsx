import type { Death } from '../types'
import { declinePct, ghostScale } from '../lib/chart'
import { formatPrice } from '../lib/format'
import { Ghost } from './Ghost'
import { TombstoneArt } from './TombstoneArt'
import type { Celebrate } from './TombstoneArt'
import type { Offering } from '../lib/offerings'

interface TombstoneProps {
  death: Death
  onOpen?: (death: Death) => void
  onHover?: (id: string | null) => void
  reducedMotion?: boolean
  /** gravestone shape 0..5; defaults to one picked from the id */
  variant?: number
  /** candles lit on this stone */
  offerings?: Offering
  /** set when a candle was just lit here: plays the "+1" pop */
  celebrate?: Celebrate
}

export function Tombstone({
  death,
  onOpen,
  onHover,
  reducedMotion = false,
  variant,
  offerings,
  celebrate,
}: TombstoneProps) {
  const { scale, opacity } = ghostScale(declinePct(death))
  const label = `${death.name} (${death.symbol}). Peaked at ${formatPrice(
    death.peak,
  )}, ended at ${formatPrice(death.end)}. ${death.cause}`

  return (
    <button
      type="button"
      className="tombstone-btn"
      id={`tombstone-${death.id}`}
      aria-label={label}
      onClick={() => onOpen?.(death)}
      onMouseEnter={() => onHover?.(death.id)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(death.id)}
      onBlur={() => onHover?.(null)}
    >
      <svg className="tombstone" viewBox="0 -60 240 420" aria-hidden="true">
        <Ghost id={death.id} scale={scale} opacity={opacity} reducedMotion={reducedMotion} />
        <TombstoneArt
          death={death}
          uid={`t-${death.id}`}
          variant={variant}
          offerings={offerings}
          celebrate={celebrate}
        />
      </svg>
    </button>
  )
}
