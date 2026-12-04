import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BASE_PATH } from '../lib/basePath'
import type { CSSProperties } from 'react'
import { CryptOverlay } from './CryptOverlay'
import { Tombstone } from './Tombstone'
import { WalkHint } from './WalkHint'
import { AuthButton } from './AuthButton'
import { SignInDialog } from './SignInDialog'
import { useSession } from 'next-auth/react'
import { useAuthProviders } from '../lib/useAuthProviders'
import { candleReturnUrl, pendingCandle, withoutPendingCandle } from '../lib/pendingCandle'
import { DEATHS } from '../data/deaths'
import type { Death } from '../types'
import { computeLayout, scrollTargetFor, stoneWidthFor, yearMarkers } from '../lib/cemeteryLayout'
import { NO_OFFERINGS } from '../lib/offerings'
import { useOfferings } from '../lib/useOfferings'
import { useViewportWidth } from '../lib/useViewportWidth'

interface CemeterySceneProps {
  reduced: boolean
  onBury?: () => void
  /** Lifted so App's shared AtmosphereCanvas can react to hover. */
  onHover?: (id: string | null) => void
}

// Oldest death on the left, newest on the right.
const SORTED: Death[] = [...DEATHS].sort((a, b) => a.death.localeCompare(b.death))

const KNOWN_IDS: ReadonlySet<string> = new Set(SORTED.map((d) => d.id))

const NUDGE_KEY = 'ticker-graveyard-nudged'
interface JustLit {
  id: string
  key: number
  /** seconds to wait before the pop plays */
  delay: number
}

const NUDGE_DISTANCE = 140
const NUDGE_MS = 1500

export function CemeteryScene({ reduced, onBury, onHover }: CemeterySceneProps) {
  const [open, setOpen] = useState<Death | null>(null)
  const { map: offerings, offer } = useOfferings()
  const { status } = useSession()
  // candle counts from the database, shared by all visitors
  const [shared, setShared] = useState<Record<string, number>>({})
  const loadShared = useCallback(() => {
    fetch(`${BASE_PATH}/api/candles`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: { stone_id: string; count: number | string }[]) => {
        const m: Record<string, number> = {}
        for (const r of rows) m[r.stone_id] = Number(r.count)
        setShared(m)
      })
      .catch(() => {})
  }, [])
  useEffect(loadShared, [loadShared])
  const shown = (id: string) => Math.max(shared[id] ?? 0, offerings[id]?.candles ?? 0)
  const { providers, ready } = useAuthProviders()
  // stone id whose candle is waiting for the visitor to sign in
  const [signInFor, setSignInFor] = useState<string | null>(null)

  // The candle that was just lit: drives the "+1" pop and the toast.
  // `key` restarts the animation on every new candle.
  const [justLit, setJustLit] = useState<JustLit | null>(null)
  const litTimer = useRef(0)
  useEffect(() => () => window.clearTimeout(litTimer.current), [])

  const lightCandle = useCallback(
    (id: string, delay = 0) => {
      if ((offerings[id]?.candles ?? 0) >= 1) return // one candle per stone
      offer(id, 'candles')
      // Tell the server too (signed-in users only). A 409 "already lit" is fine.
      if (status === 'authenticated') {
        void fetch(`${BASE_PATH}/api/candles`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stoneId: id }),
        })
          .then(loadShared)
          .catch(() => {})
      }
      setJustLit({ id, key: Date.now(), delay })
      window.clearTimeout(litTimer.current)
      litTimer.current = window.setTimeout(() => setJustLit(null), 3200 + delay * 1000)
    },
    [offer, offerings, status, loadShared],
  )

  // Light a candle only when signed in. With no social login set up at all,
  // anyone can light one, so the demo still works.
  const requestCandle = (id: string) => {
    if ((offerings[id]?.candles ?? 0) >= 1) return
    if (status === 'authenticated' || (ready && providers.length === 0)) lightCandle(id)
    else setSignInFor(id)
  }

  // Back from GitHub/Google with ?light=<id>: light that candle and walk to
  // its stone; the "+1" waits for the walk to arrive.
  const handledReturn = useRef(false)
  useEffect(() => {
    if (status !== 'authenticated' || handledReturn.current) return
    handledReturn.current = true
    const id = pendingCandle(window.location.href, KNOWN_IDS)
    if (!id) return
    document
      .getElementById(`tombstone-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    // light it once the walk to the stone has (mostly) arrived
    const t = window.setTimeout(() => {
      window.history.replaceState(null, '', withoutPendingCandle(window.location.href))
      lightCandle(id)
    }, 800)
    return () => {
      // effect torn down early (React dev mode runs effects twice): try again next run
      window.clearTimeout(t)
      handledReturn.current = false
    }
  }, [status, lightCandle])
  const litDeath = justLit ? SORTED.find((d) => d.id === justLit.id) : undefined
  const viewportW = useViewportWidth()
  const layout = useMemo(() => computeLayout(SORTED.length, viewportW), [viewportW])
  const markers = useMemo(
    () =>
      yearMarkers(
        SORTED.map((d) => Number(d.death.slice(0, 4))),
        layout.stones.map((st) => st.left),
        layout.step,
      ),
    [layout],
  )
  // where each year sits on the timeline bar, as a % of its width
  const tickPct = useMemo(() => {
    const max = layout.stripW - viewportW
    return markers.map((m) =>
      max > 0 ? (scrollTargetFor(m.x, viewportW, layout.stripW) / max) * 100 : 0,
    )
  }, [markers, layout, viewportW])

  const rootRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const nudging = useRef(false)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const [walked, setWalked] = useState(false)
  const [activeYear, setActiveYear] = useState(0)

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
    // the year whose sign was passed most recently
    const reach = el.scrollLeft + el.clientWidth * 0.45
    let idx = 0
    markers.forEach((m, i) => {
      if (m.x <= reach) idx = i
    })
    setActiveYear(idx)
  }, [markers])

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

  const jumpTo = (x: number) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollTo({
      left: scrollTargetFor(x, el.clientWidth, el.scrollWidth),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  const page = (dir: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div
        className="cemetery"
        ref={rootRef}
        style={{ '--stone-w': `${stoneWidthFor(viewportW)}px` } as CSSProperties}
      >
        {/* Ground: moonlit grass, moonbeam, path, and the parallax silhouette */}
        <div className="cemetery__ground" aria-hidden="true">
          <div className="cemetery__ground-grass" />
          <div className="cemetery__ground-earth" />
          <div className="cemetery__ground-moonbeam" />
          <div className="cemetery__ground-path" />
          <div className="cemetery__ground-silhouette" />
        </div>

        <header className="cemetery__header">
          <h1 className="cemetery__title">The Ticker Graveyard</h1>
          <AuthButton />
          {onBury && (
            <button type="button" className="bury-btn" onClick={onBury}>
              Bury your own trade
            </button>
          )}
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
            <div className="cemetery__decor" aria-hidden="true" />
            {SORTED.map((d, i) => {
              const s = layout.stones[i]
              return (
                <div
                  key={d.id}
                  className={`cemetery__plot cemetery__plot--z${s.plane}`}
                  style={{
                    left: `${s.left}px`,
                    bottom: `${s.bottomPct}%`,
                    transform: `translate(-50%, 6.5%) rotate(${s.rotate}deg) scale(${s.scale})`,
                    zIndex: s.plane + 1,
                  }}
                >
                  <span className="cemetery__mound" aria-hidden="true" />
                  <Tombstone
                    death={d}
                    variant={i % 6}
                    offerings={{ candles: shown(d.id) }}
                    celebrate={justLit?.id === d.id ? justLit : undefined}
                    reducedMotion={reduced}
                    onHover={onHover}
                    onOpen={setOpen}
                  />
                </div>
              )
            })}
            {markers.map((m) => (
              <div key={m.year} className="cemetery__year" style={{ left: m.x }} aria-hidden="true">
                <span className="cemetery__year-num">{m.year}</span>
                <span className="cemetery__year-count">
                  {m.count} {m.count === 1 ? 'death' : 'deaths'}
                </span>
                <span className="cemetery__year-line" />
              </div>
            ))}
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

        <nav className="timeline" aria-label="Timeline: when each asset died. Choose a year to jump there.">
          <div className="timeline__rail" aria-hidden="true">
            <span />
          </div>
          {markers.map((m, i) => (
            <button
              key={m.year}
              type="button"
              className={`timeline__tick${i === activeYear ? ' is-active' : ''}`}
              style={{ left: `${tickPct[i]}%` }}
              onClick={() => jumpTo(m.x)}
              aria-label={`Jump to ${m.year}, ${m.count} ${m.count === 1 ? 'death' : 'deaths'}`}
              aria-current={i === activeYear ? 'true' : undefined}
            >
              <span className="timeline__year">{m.year}</span>
              <span className="timeline__dot" />
            </button>
          ))}
        </nav>
      </div>

      {open && (
        <CryptOverlay
          death={open}
          onClose={() => setOpen(null)}
          offerings={{ ...(offerings[open.id] ?? NO_OFFERINGS), candles: shown(open.id) }}
          lit={(offerings[open.id]?.candles ?? 0) >= 1}
          onOffer={() => requestCandle(open.id)}
          celebrateKey={justLit?.id === open.id ? justLit.key : undefined}
        />
      )}

      {justLit && litDeath && (
        <div
          key={justLit.key}
          className="candle-toast"
          role="status"
          style={{ '--pop-delay': `${justLit.delay}s` } as CSSProperties}
        >
          <span className="candle-toast__flame" aria-hidden="true">
            🕯️
          </span>
          <span>
            <strong>+1 candle</strong> for {litDeath.name}
          </span>
        </div>
      )}

      {signInFor && (
        <SignInDialog
          providers={providers}
          redirectTo={candleReturnUrl(window.location.href, signInFor)}
          onClose={() => setSignInFor(null)}
        />
      )}
    </>
  )
}
