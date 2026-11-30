import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ExportTombstone } from './ExportTombstone'
import { Tombstone } from './Tombstone'
import { DEATHS } from '../data/deaths'
import { buryTrade } from '../lib/coingecko'
import { svgToPngDownload } from '../lib/export'
import { formatPct } from '../lib/format'
import type { BuryResult, Death } from '../types'

interface BuryViewProps {
  onBack: () => void
  reduced: boolean
}

type Errors = { symbol?: string; dates?: string }

function buildRenderDeath(result: BuryResult, picked: Death | null, epitaph: string): Death | null {
  if (result.kind === 'live') {
    const ps = result.points
    let peak = -Infinity
    let trough = Infinity
    for (const pt of ps) {
      if (pt.p > peak) peak = pt.p
      if (pt.p < trough) trough = pt.p
    }
    const endP = ps.length ? ps[ps.length - 1].p : 0
    const sym = result.symbol.toUpperCase()
    return {
      id: 'mine',
      name: sym,
      symbol: sym,
      category: 'crypto',
      birth: result.start,
      death: result.end,
      cause: `${formatPct(result.returnPct ?? 0)} — your hold`,
      points: ps,
      peak: peak === -Infinity ? 0 : peak,
      trough: trough === Infinity ? 0 : trough,
      end: endP,
      sources: ['CoinGecko'],
    }
  }
  // fallback: use the picked roster coin, override its cause with the epitaph
  if (!picked) return null
  return { ...picked, cause: epitaph.trim() || picked.cause }
}

export function BuryView({ onBack, reduced }: BuryViewProps) {
  const [symbol, setSymbol] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const [result, setResult] = useState<BuryResult | null>(null)
  const [epitaph, setEpitaph] = useState('')
  const [pickedId, setPickedId] = useState('')
  const [exportError, setExportError] = useState<string | null>(null)
  const exportWrapRef = useRef<HTMLDivElement>(null)

  const picked = DEATHS.find((d) => d.id === pickedId) ?? null
  const renderDeath = result ? buildRenderDeath(result, picked, epitaph) : null

  const handleExport = async () => {
    const svg = exportWrapRef.current?.querySelector('svg') as SVGSVGElement | null
    if (!svg || !renderDeath) return
    try {
      await svgToPngDownload(svg, `${renderDeath.symbol}-tombstone.png`)
      setExportError(null)
    } catch {
      setExportError('Export failed — please try again.')
    }
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const errs: Errors = {}
    if (!symbol.trim()) errs.symbol = 'Enter a coin ticker.'
    const ds = new Date(start)
    const de = new Date(end)
    if (!start || !end || Number.isNaN(ds.getTime()) || Number.isNaN(de.getTime())) {
      errs.dates = 'Enter valid dates.'
    } else if (ds > de) {
      errs.dates = 'Hold start must be before hold end.'
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})
    setStatus('loading')
    const res = await buryTrade({ symbol: symbol.trim(), start, end })
    setResult(res)
    setEpitaph('')
    setPickedId('')
    setStatus('done')
  }

  return (
    <div className="bury">
      <header className="bury__header">
        <button type="button" className="bury-btn" onClick={onBack}>
          ← Back to the graveyard
        </button>
        <h1 className="bury__title">Bury your own trade</h1>
      </header>

      <main className="bury__main">
        <form className="bury__form" onSubmit={submit} noValidate>
          <label className="bury__field">
            <span>Coin ticker</span>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="e.g. BTC"
              autoComplete="off"
            />
          </label>
          {errors.symbol && <p className="bury__error">{errors.symbol}</p>}

          <div className="bury__dates">
            <label className="bury__field">
              <span>Held from</span>
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label className="bury__field">
              <span>Held to</span>
              <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </div>
          {errors.dates && <p className="bury__error">{errors.dates}</p>}

          <button type="submit" className="bury__submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Digging…' : 'Bury it'}
          </button>
        </form>

        {status === 'done' && result && renderDeath && (
          <div className="bury__result">
            {result.kind === 'live' ? (
              <>
                <p className="bury__return">
                  {formatPct(result.returnPct ?? 0)} over your hold
                </p>
                <Tombstone death={renderDeath} reducedMotion={reduced} />
              </>
            ) : (
              <>
                <p className="bury__fallback-note">
                  Couldn't reach the live morgue. Pick a famous corpse to bury instead:
                </p>
                <label className="bury__field bury__picker">
                  <span>Coin</span>
                  <select
                    value={pickedId}
                    onChange={(e) => setPickedId(e.target.value)}
                  >
                    <option value="">Choose a coin…</option>
                    {DEATHS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.symbol})
                      </option>
                    ))}
                  </select>
                </label>
                {picked && <Tombstone death={renderDeath} reducedMotion={reduced} />}
              </>
            )}

            <label className="bury__field bury__epitaph">
              <span>Epitaph</span>
              <input
                type="text"
                value={epitaph}
                onChange={(e) => setEpitaph(e.target.value)}
                placeholder="Write your inscription…"
                maxLength={120}
              />
            </label>

            <button type="button" className="bury__submit" onClick={handleExport}>
              Export image
            </button>
            {exportError && <p className="bury__error">{exportError}</p>}

            {/* offscreen, self-contained SVG used only for PNG export */}
            <div className="bury__export" ref={exportWrapRef} aria-hidden="true">
              <ExportTombstone death={renderDeath} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
