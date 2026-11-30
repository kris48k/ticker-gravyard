import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CryptOverlay } from './CryptOverlay'
import { Tombstone } from './Tombstone'
import { WalkHint } from './WalkHint'
import { DEATHS } from '../data/deaths'
import type { Death } from '../types'
import { computeLayout } from '../lib/cemeteryLayout'
import { NO_OFFERINGS } from '../lib/offerings'
import { useOfferings } from '../lib/useOfferings'
import { useViewportWidth } from '../lib/useViewportWidth'

interface CemeterySceneProps {
  reduced: boolean
  onBury?: () => void
  /** Lifted so App's shared AtmosphereCanvas can react to hover. */
  onHover?: (id: string | null) => void
}

const NUDGE_KEY = 'ticker-graveyard-nudged'
const NUDGE_DISTANCE = 140
const NUDGE_MS = 1500

export function CemeteryScene({ reduced, onBury, onHover }: CemeterySceneProps) {
  const [open, setOpen] = useState<Death | null>(null)
  const { map: offerings, offer } = useOfferings()
  const viewportW = useViewportWidth()
  const layout = useMemo(() => computeLayout(DEATHS.length, viewportW), [viewportW])

  const rootRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const nudging = useRef(false)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const [walked, setWalked] = useState(false)

  // Keep the parallax and progress CSS variables in step with the scroll.
  const syncScroll = useCallback(() => {
    const el = scrollerRef.current
    const root = rootRef.current
    if (!el || !root) return
    const max = Math.max(el.scrollWidth - el.clientWidth, 1)
    root.style.setProperty('--scroll-x', String(el.scrollLeft))
    root.style.setProperty('--progress', String(el.scrollLeft / max))
    setAtStart(el.scrollLeft < 8)
    setAtEnd(el.scrollLeft >= max - 8)
    if (el.scrollLeft > 60 && !nudging.current) setWalked(true)
  }, [])

  useEffect(() => {
    syncScroll()
  }, [syncScroll, layout])

  // Turn a mouse wheel (up/down) into sideways walking. Trackpads and phones
  // already scroll sideways by themselves.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1
      el.scrollLeft += e.deltaY * unit
      e.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // One gentle nudge on the first visit of a session: slide right and back.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el || reduced) return
    try {
      if (sessionStorage.getItem(NUDGE_KEY)) return
    } catch {
      /* storage blocked: nudge anyway */
    }
    let raf = 0
    let cancelled = false
    const stop = () => {
      cancelled = true
      cancelAnimationFrame(raf)
      nudging.current = false
    }
    const timer = window.setTimeout(() => {
      if (cancelled) return
      try {
        sessionStorage.setItem(NUDGE_KEY, '1')
      } catch {
        /* ignore */
      }
      nudging.current = true
      const t0 = performance.now()
      const tick = (now: number) => {
        if (cancelled) return
        const p = Math.min((now - t0) / NUDGE_MS, 1)
        el.scrollLeft = NUDGE_DISTANCE * Math.sin(p * Math.PI)
        if (p < 1) {
          raf = requestAnimationFrame(tick)
        } else {
          el.scrollLeft = 0
          nudging.current = false
        }
      }
      raf = requestAnimationFrame(tick)
    }, 1000)
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    for (const name of events) window.addEventListener(name, stop, { passive: true, once: true })
    return () => {
      window.clearTimeout(timer)
      stop()
      for (const name of events) window.removeEventListener(name, stop)
    }
  }, [reduced])

  const page = (dir: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className="cemetery" ref={rootRef}>
        {/* Ground: moonlit grass, moonbeam, path, and the parallax silhouette */}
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

        <div
          className="cemetery__scroller"
          ref={scrollerRef}
          onScroll={syncScroll}
          tabIndex={0}
          role="region"
          aria-label="The graveyard. Swipe, scroll or use the arrow keys to walk between graves."
        >
          <div className="cemetery__strip" style={{ width: layout.stripW }}>
            {DEATHS.map((d, i) => {
              const s = layout.stones[i]
              return (
                <div
                  key={d.id}
                  className={`cemetery__plot cemetery__plot--z${s.plane}`}
                  style={{
                    left: `${s.left}px`,
                    bottom: `${s.bottomPct}%`,
                    transform: `translateX(-50%) rotate(${s.rotate}deg) scale(${s.scale})`,
                    zIndex: s.plane + 1,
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
            <p className="cemetery__foot" style={{ left: layout.endX }}>
              Rest in prices.
            </p>
          </div>
        </div>

        {!atStart && <div className="cemetery__edge cemetery__edge--left" aria-hidden="true" />}
        {!atEnd && <div className="cemetery__edge cemetery__edge--right" aria-hidden="true" />}

        {!atStart && (
          <button
            type="button"
            className="walk-arrow walk-arrow--left"
            aria-label="Walk left"
            onClick={() => page(-1)}
          >
            ←
          </button>
        )}
        {!atEnd && (
          <button
            type="button"
            className={`walk-arrow walk-arrow--right${walked ? '' : ' walk-arrow--pulse'}`}
            aria-label="Walk right"
            onClick={() => page(1)}
          >
            →
          </button>
        )}

        <WalkHint visible={!walked} />

        <div className="cemetery__progress" aria-hidden="true">
          <span />
        </div>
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
