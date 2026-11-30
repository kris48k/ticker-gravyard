import type { Death } from '../types'
import { declinePct, ghostScale } from '../lib/chart'
import { Ghost } from './Ghost'
import { TombstoneArt } from './TombstoneArt'

// Self-contained, inline-styled SVG for PNG export (portrait 1080x1350). The
// same artwork as the on-page stone, scaled up and placed on a night sky.

export function ExportTombstone({ death }: { death: Death }) {
  const { scale, opacity } = ghostScale(declinePct(death))

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1080 1350"
      width="1080"
      height="1350"
      role="img"
      aria-label={`Tombstone for ${death.name}`}
    >
      <defs>
        <linearGradient id="export-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1b3f" />
          <stop offset="60%" stopColor="#0a0a1e" />
          <stop offset="100%" stopColor="#050510" />
        </linearGradient>
        <radialGradient id="export-moon-glow">
          <stop offset="0%" stopColor="rgba(255,225,150,0.35)" />
          <stop offset="100%" stopColor="rgba(255,225,150,0)" />
        </radialGradient>
      </defs>

      <rect width="1080" height="1350" fill="url(#export-sky)" />

      {/* moon */}
      <circle cx="880" cy="170" r="260" fill="url(#export-moon-glow)" />
      <circle cx="880" cy="170" r="84" fill="#f2e3b8" />

      {/* ground */}
      <ellipse cx="540" cy="1330" rx="640" ry="120" fill="#0a1020" />

      {/* stone artwork: 240x420 units scaled 3.05x and centered */}
      <g transform="translate(174 218) scale(3.05)">
        <Ghost id={death.id} scale={scale} opacity={opacity} reducedMotion />
        <TombstoneArt death={death} uid={`x-${death.id}`} />
      </g>
    </svg>
  )
}
