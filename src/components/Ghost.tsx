import { ghostIndex, ghostSrc } from '../lib/ghostSprites'

interface GhostProps {
  /** stone id; picks which ghost sprite rises from the stone */
  id: string
  /** 0.4..1.2, larger for bigger crashes */
  scale: number
  /** 0.25..0.8, brighter for bigger crashes */
  opacity: number
  reducedMotion: boolean
}

// Sprite box before scaling, in the stone's 240-wide drawing space. The sprite
// stands on y=70 so its lower part hides behind the stone.
const BASE_W = 120
const BASE_H = 100
const FOOT_Y = 70

/** A cartoon ghost looming behind the tombstone. Bigger crash, bigger ghost. */
export function Ghost({ id, scale, opacity, reducedMotion }: GhostProps) {
  const w = BASE_W * scale
  const h = BASE_H * scale
  return (
    <g className="ghost" style={{ opacity }}>
      <g className={reducedMotion ? '' : 'ghost-float'}>
        <image
          href={ghostSrc(ghostIndex(id))}
          x={120 - w / 2}
          y={FOOT_Y - h}
          width={w}
          height={h}
          preserveAspectRatio="xMidYMax meet"
          style={{ filter: 'drop-shadow(0 0 6px rgba(190,210,255,0.55))' }}
        />
      </g>
    </g>
  )
}
