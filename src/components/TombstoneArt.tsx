import type { Death } from '../types'
import { pathFromPoints, scalePoints } from '../lib/chart'
import { formatDate, wrapLines } from '../lib/format'
import { STONE_SHAPES, variantFor } from '../lib/stoneShapes'
import type { Offering } from '../lib/offerings'
import type { CSSProperties } from 'react'

// Shared artwork for the on-page tombstone and the exported PNG. Everything uses
// literal colors and inline font attributes so it renders standalone.

const STONE = {
  faceTop: '#55617a',
  faceBottom: '#3d485e',
  band: '#7684a0',
  outline: '#141925',
  slabTop: '#4b576f',
  slabBottom: '#364156',
  crack: '#1a202d',
  text: '#eef2fa',
  textDim: '#dde3ef',
  engraveDark: '#0b0e16',
  engraveLight: '#8f9db8',
  shadow: 'rgba(0,0,0,0.4)',
} as const

const FONT = "'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif"

const SLAB_UPPER = 'M26,284 L214,284 L220,306 L20,306 Z'
const SLAB_LOWER = 'M8,306 L232,306 L238,326 L2,326 Z'
const CHART_BOX = { x: 44, y: 116, w: 152, h: 90 }

// candles fill in from the left, then the right, around the counter
const CANDLE_X = [40, 200, 58, 182, 76, 164]
const GROUND_Y = 346

function Candle({ x, glowId, delay }: { x: number; glowId: string; delay: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle cx="0" cy={GROUND_Y - 16} r="17" fill={`url(#${glowId})`} />
      <rect x="-3" y={GROUND_Y - 10} width="6" height="10" rx="1" fill="#eadfc2" stroke={STONE.outline} strokeWidth="0.8" />
      <line x1="0" y1={GROUND_Y - 10} x2="0" y2={GROUND_Y - 12} stroke={STONE.outline} strokeWidth="0.8" />
      <g className="flame" style={{ animationDelay: `${delay}s` }}>
        <path d={`M0,${GROUND_Y - 24} Q4,${GROUND_Y - 17} 0,${GROUND_Y - 12} Q-4,${GROUND_Y - 17} 0,${GROUND_Y - 24} Z`} fill="#ffb347" />
        <path d={`M0,${GROUND_Y - 20} Q1.8,${GROUND_Y - 16.5} 0,${GROUND_Y - 14} Q-1.8,${GROUND_Y - 16.5} 0,${GROUND_Y - 20} Z`} fill="#fff3c4" />
      </g>
    </g>
  )
}

/** A candle was just lit: `key` restarts the animation, `delay` is in seconds. */
export interface Celebrate {
  key: number
  delay: number
}

function OfferingCounter({ candles, celebrate }: Offering & { celebrate?: Celebrate }) {
  const style = celebrate ? ({ '--pop-delay': `${celebrate.delay}s` } as CSSProperties) : undefined
  return (
    <g transform={`translate(120 ${GROUND_Y - 6})`}>
      {/* inner group so the CSS pop doesn't replace the translate above */}
      <g key={celebrate?.key} className={celebrate ? 'counter-pop' : undefined} style={style}>
        <rect x="-18" y="-8" width="36" height="16" rx="8" fill="rgba(5,5,16,0.78)" stroke={celebrate ? '#ffb347' : STONE.band} strokeWidth={celebrate ? 1.4 : 0.8} />
        <path d="M-8,-4 Q-5,0 -8,3 Q-11,0 -8,-4 Z" fill="#ffb347" />
        <text x="-1" y="3.3" fontFamily={FONT} fontSize="9" fill={STONE.text}>{candles}</text>
      </g>
      {celebrate && (
        <text
          key={`plus-${celebrate.key}`}
          className="plus-one"
          style={style}
          x="0"
          y="-16"
          textAnchor="middle"
          fontFamily={FONT}
          fontSize="18"
          fontWeight="700"
          fill="#ffcf70"
          stroke="#2a1600"
          strokeWidth="0.6"
        >
          +1
        </text>
      )}
    </g>
  )
}

interface TombstoneArtProps {
  death: Death
  /** unique prefix for clipPath/gradient ids (several stones share one page) */
  uid: string
  variant?: number
  /** candles lit on this stone */
  offerings?: Offering
  /** set when a candle was just lit here: plays the "+1" pop */
  celebrate?: Celebrate
}

export function TombstoneArt({ death, uid, variant, offerings, celebrate }: TombstoneArtProps) {
  const shape = STONE_SHAPES[variant ?? variantFor(death.id)] ?? STONE_SHAPES[0]
  const coords = scalePoints(death.points, CHART_BOX)
  const chartPath = pathFromPoints(coords)

  const nameLines = wrapLines(death.name, 16, 2)
  const nameY = 66
  const datesY = nameY + (nameLines.length - 1) * 16 + 20
  const causeLines = wrapLines(death.cause, 32, 4)

  const clipId = `${uid}-clip`
  const faceId = `${uid}-face`
  const slabId = `${uid}-slab`
  const glowId = `${uid}-glow`
  const lit = offerings?.candles ?? 0
  const candles = Math.min(lit, CANDLE_X.length)

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={shape.body} />
        </clipPath>
        <linearGradient id={faceId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={STONE.faceTop} />
          <stop offset="100%" stopColor={STONE.faceBottom} />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor="#ffcf70" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffcf70" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={slabId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={STONE.slabTop} />
          <stop offset="100%" stopColor={STONE.slabBottom} />
        </linearGradient>
      </defs>

      <ellipse cx="120" cy="332" rx="118" ry="5" fill={STONE.shadow} />

      {/* stepped base */}
      <g stroke={STONE.outline} strokeWidth={2.5} strokeLinejoin="round">
        <path d={SLAB_LOWER} fill={`url(#${slabId})`} />
        <path d={SLAB_UPPER} fill={`url(#${slabId})`} />
      </g>
      <path
        d="M14,320 L40,314 L52,320 M170,318 L196,313 L206,319"
        fill="none"
        stroke={STONE.crack}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* stone body: face, lighter inner band, cracks, dark outline */}
      <g className="tombstone__face">
        <path d={shape.body} fill={`url(#${faceId})`} />
        <path
          d={shape.body}
          fill="none"
          stroke={STONE.band}
          strokeWidth={12}
          opacity={0.5}
          clipPath={`url(#${clipId})`}
        />
        <g clipPath={`url(#${clipId})`}>
          {shape.cracks.map((c, i) => (
            <path
              key={i}
              d={c}
              fill="none"
              stroke={STONE.crack}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.75}
            />
          ))}
        </g>
        <path
          d={shape.body}
          fill="none"
          stroke={STONE.outline}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>

      {/* inscription */}
      <text x="120" y="46" textAnchor="middle" fontFamily={FONT} fontSize="12" letterSpacing="2" fill={STONE.textDim}>
        R.I.P.
      </text>
      {nameLines.map((line, i) => (
        <text
          key={i}
          x="120"
          y={nameY + i * 16}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize="15"
          fontWeight="600"
          fill={STONE.text}
        >
          {line}
        </text>
      ))}
      <text x="120" y={datesY} textAnchor="middle" fontFamily={FONT} fontSize="9" fill={STONE.textDim}>
        {formatDate(death.birth)} – {formatDate(death.death)}
      </text>

      {/* carved price curve: dark recess + offset lighter bevel */}
      <g clipPath={`url(#${clipId})`}>
        <path d={chartPath} fill="none" stroke={STONE.engraveDark} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
        <path
          d={chartPath}
          fill="none"
          stroke={STONE.engraveLight}
          strokeWidth={1.2}
          strokeLinecap="round"
          transform="translate(-0.6,-0.8)"
        />
      </g>

      {causeLines.map((line, i) => (
        <text key={i} x="120" y={228 + i * 11} textAnchor="middle" fontFamily={FONT} fontSize="8.5" fill={STONE.textDim}>
          {line}
        </text>
      ))}
      {/* offerings stand in front of the base */}
      {CANDLE_X.slice(0, candles).map((x, i) => (
        <Candle key={x} x={x} glowId={glowId} delay={i * 0.45} />
      ))}
      {lit > 0 && <OfferingCounter candles={lit} celebrate={celebrate} />}
    </g>
  )
}
