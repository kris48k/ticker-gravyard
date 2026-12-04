import { useEffect, useRef } from 'react'
import type { Death, TimelineNote } from '../types'
import { pathFromPoints, scalePoints, type Box } from '../lib/chart'
import { formatDate, formatPrice } from '../lib/format'
import type { Offering, OfferingKind } from '../lib/offerings'

interface CryptOverlayProps {
  death: Death
  onClose: () => void
  offerings: Offering
  /** this visitor already lit a candle here */
  lit?: boolean
  onOffer: (kind: OfferingKind) => void
  /** set right after a candle is lit here: plays the "+1" pop */
  celebrateKey?: number
}

const CHART_BOX: Box = { x: 60, y: 40, w: 680, h: 240 }

export function CryptOverlay({ death, onClose, offerings, lit = false, onOffer, celebrateKey }: CryptOverlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const prevFocus = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    prevFocus.current = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus.current?.focus()
    }
  }, [])

  const coords = scalePoints(death.points, CHART_BOX)
  const chartPath = pathFromPoints(coords)
  const t0 = new Date(death.birth).getTime()
  const t1 = new Date(death.death).getTime()
  const noteX = (n: TimelineNote) =>
    t1 === t0
      ? CHART_BOX.x + CHART_BOX.w / 2
      : CHART_BOX.x + ((n.t - t0) / (t1 - t0)) * CHART_BOX.w

  // year labels along the x axis, placed by time between birth and death
  const y0 = new Date(t0).getUTCFullYear()
  const y1 = new Date(t1).getUTCFullYear()
  const yearStep = Math.max(1, Math.ceil((y1 - y0 + 1) / 8))
  const yearTicks: { year: number; x: number }[] = []
  for (let y = y0; y <= y1; y += yearStep) {
    const t = Math.max(t0, Date.UTC(y, 0, 1))
    const x =
      t1 === t0 ? CHART_BOX.x + CHART_BOX.w / 2 : CHART_BOX.x + ((t - t0) / (t1 - t0)) * CHART_BOX.w
    yearTicks.push({ year: y, x })
  }

  const hasNotes = Array.isArray(death.notes) && death.notes.length > 0

  return (
    <div
      className="crypt"
      role="dialog"
      aria-modal="true"
      aria-label={`Crypt: ${death.name}`}
      onClick={onClose}
    >
      <div className="crypt__card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="crypt__close"
          ref={closeRef}
          onClick={onClose}
          aria-label="Close crypt"
        >
          ✕
        </button>

        <h2 className="crypt__name">
          {death.name} <span className="crypt__symbol">({death.symbol})</span>
        </h2>
        <p className="crypt__dates">
          {formatDate(death.birth)} – {formatDate(death.death)}
        </p>
        <p className="crypt__cause">{death.cause}</p>

        <div className="crypt__offerings">
          <button
            type="button"
            className="offer-btn offer-btn--candle"
            disabled={lit}
            onClick={() => onOffer('candles')}
            aria-label={`Light a candle for ${death.name}. ${offerings.candles} lit so far.`}
          >
            <span aria-hidden="true">🕯️</span> {lit ? 'Candle lit' : 'Light a candle'}
            <span
              key={celebrateKey}
              className={`offer-btn__count${celebrateKey ? ' offer-btn__count--pop' : ''}`}
              aria-live="polite"
            >
              {offerings.candles}
            </span>
            {celebrateKey && (
              <span key={`plus-${celebrateKey}`} className="offer-btn__plus" aria-hidden="true">
                +1
              </span>
            )}
          </button>
        </div>

        <svg
          className="crypt__chart"
          viewBox="0 0 800 320"
          role="img"
          aria-label={`Price chart of ${death.name}, peaked at ${formatPrice(
            death.peak,
          )}, ended at ${formatPrice(death.end)}`}
        >
          <line
            x1={CHART_BOX.x}
            y1={CHART_BOX.y + CHART_BOX.h}
            x2={CHART_BOX.x + CHART_BOX.w}
            y2={CHART_BOX.y + CHART_BOX.h}
            stroke="var(--stone-edge)"
          />
          <path
            d={chartPath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {yearTicks.map((yt) => (
            <g key={yt.year}>
              <line
                x1={yt.x}
                y1={CHART_BOX.y + CHART_BOX.h}
                x2={yt.x}
                y2={CHART_BOX.y + CHART_BOX.h + 5}
                stroke="var(--stone-edge)"
              />
              <text
                x={yt.x}
                y={CHART_BOX.y + CHART_BOX.h + 18}
                textAnchor="middle"
                className="crypt__axis"
              >
                {yt.year}
              </text>
            </g>
          ))}
          <text x={CHART_BOX.x} y={CHART_BOX.y - 8} className="crypt__axis">
            peak {formatPrice(death.peak)}
          </text>
          <text
            x={CHART_BOX.x + CHART_BOX.w}
            y={CHART_BOX.y + CHART_BOX.h + 36}
            textAnchor="end"
            className="crypt__axis"
          >
            end {formatPrice(death.end)}
          </text>
          {hasNotes &&
            death.notes!.map((n, i) => (
              <g key={i}>
                <line
                  x1={noteX(n)}
                  y1={CHART_BOX.y}
                  x2={noteX(n)}
                  y2={CHART_BOX.y + CHART_BOX.h}
                  stroke="var(--moon)"
                  strokeOpacity={0.4}
                  strokeDasharray="3 4"
                />
                <circle cx={noteX(n)} cy={CHART_BOX.y} r={3} fill="var(--moon)" />
              </g>
            ))}
        </svg>

        {hasNotes && (
          <ul className="crypt__notes">
            {death.notes!.map((n, i) => (
              <li key={i}>
                <span className="crypt__note-date">
                  {formatDate(new Date(n.t).toISOString())}
                </span>{' '}
                — {n.label}
              </li>
            ))}
          </ul>
        )}

        {death.sources.length > 0 && (
          <div className="crypt__sources">
            <h3 className="crypt__sources-title">Sources</h3>
            <ul>
              {death.sources.map((s, i) => (
                <li key={i}>
                  <a href={s} target="_blank" rel="noreferrer">
                    {s}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
