# Design — The Ticker Graveyard

## 1. Overview

A Next.js (App Router) + React 19 + TypeScript app. The scene renders in the browser only; a backend is allowed but none is required yet. The main
cemetery renders from a baked JSON dataset over a Canvas 2D atmosphere layer. Each
tombstone is an SVG whose price curve is carved into the stone via a clip mask. A
full-screen overlay ("crypt") opens on tap with an enlarged chart and timeline notes.
"Bury your own trade" is a second view that fetches live history from CoinGecko,
falls back to the baked roster on any failure, and exports a self-contained PNG.

This satisfies the requirements as follows:

| Requirement | Design element |
|---|---|
| 1 Moonlit scene | `AtmosphereCanvas` (fog, moon glow, crows) + night-sky CSS |
| 2 Carved chart | SVG tombstone with `clipPath` silhouette + two-pass engraved path |
| 3 Bigger ghost | `Ghost` scale/opacity from `ghostScale(declinePct)` |
| 4 Hover | Canvas reads hovered tombstone rect, intensifies local fog/crows; touch needs none of it |
| 5 Crypt | `CryptOverlay` full-screen modal, focus-managed, keyboard close |
| 6 Bury input/fetch | `BuryView` + `lib/coingecko.ts` + `lib/chart.ts` `% return` |
| 7 Export | `ExportTombstone` standalone SVG → `lib/export.ts` → PNG |
| 8 Dataset | `data/deaths.json` + `data/deaths.ts` loader (skip-malformed) |
| NFR perf | Canvas 2D (no heavy dep), render-all dataset of 20–30, windowing as documented lever |
| NFR a11y | Keyboard crypt, reduced-motion hook, chart captions, 44px targets |
| NFR robust | CoinGecko failure → roster fallback; cemetery offline-safe |
| NFR build | Vite build + oxlint; Vitest for pure logic |

## 2. Architecture

The app is a single page with state-based view switching (no router) between
`cemetery` and `bury`. A single fixed full-screen `AtmosphereCanvas` sits behind the
scrolling tombstone column. The crypt is a modal overlay above everything.

```mermaid
graph TD
  App[App.tsx<br/>view: cemetery|bury] --> CemeteryScene
  App --> BuryView
  CemeteryScene --> AtmosphereCanvas
  CemeteryScene --> TombstoneList[Tombstone list<br/>from deaths.json]
  TombstoneList --> Tombstone
  Tombstone --> CarvedChart[Carved chart SVG]
  Tombstone --> Ghost
  Tombstone -- tap --> CryptOverlay
  CryptOverlay --> ChartLarge[Enlarged chart + notes + sources]
  BuryView --> BuryForm[Form: ticker + date range]
  BuryForm --> CoinGeckoLib[lib/coingecko.ts]
  CoinGeckoLib -- success --> PersonalTomb[Personal tombstone]
  CoinGeckoLib -- failure --> RosterPicker[Roster picker fallback]
  PersonalTomb --> ExportTombstone
  RosterPicker --> ExportTombstone
  ExportTombstone --> ExportLib[lib/export.ts → PNG]
```

## 3. Component breakdown

- **`App.tsx`** — holds `view` state (`'cemetery' | 'bury'`), renders the active view
  and the shared `AtmosphereCanvas`. "Bury your own trade" is opened from a header
  control and returns to the cemetery.
- **`CemeteryScene.tsx`** — night-sky background, the scrolling tombstone column, and
  the header with the "Bury your own trade" entry point. Loads `deaths.json` once via
  `data/deaths.ts`. Tracks the hovered tombstone's screen rect and passes it down to
  `AtmosphereCanvas`.
- **`AtmosphereCanvas.tsx`** — one full-screen `<canvas>` (CSS `position: fixed`,
  `z-index: 0`), drawn each frame via `requestAnimationFrame`: moon glow, drifting fog
  blobs, and crows. When a hovered rect is present, adds a local fog puff and an extra
  crow fly-by. Stops all motion under `prefers-reduced-motion` (renders one static
  frame). Resizes to `devicePixelRatio` and viewport.
- **`Tombstone.tsx`** — an SVG group sized per entry. Renders the tombstone silhouette
  as a `clipPath`, the carved price path (two-pass engraved), labels (name, birth/death,
  cause), and the `Ghost`. Tappable; calls `onOpen(death)` and exposes an accessible
  name (asset, peak, end value) per NFR-2.3.
- **`Ghost.tsx`** — an SVG/CSS sheet behind the tombstone, `transform: scale()` and
  `opacity` from `ghostScale(declinePct)`. No animation under reduced motion.
- **`CryptOverlay.tsx`** — full-screen modal (`role="dialog"`, `aria-modal`). Enlarged
  SVG chart of the asset, timeline-note markers + a notes list, sources citation,
  close button (44px target). Manages focus: on open focuses the dialog/close, on
  close (Escape or button) returns focus to the originating tombstone.
- **`BuryView.tsx`** — form (coin ticker, start date, end date) with inline validation;
  on submit calls `lib/coingecko.ts`. On success renders a `PersonalTombstone`
  (reuses `Tombstone` rendering with a synthetic `Death` entry). On failure renders the
  roster picker (lists `deaths.json` coins; user picks one + writes an epitaph). Both
  paths render an `ExportTombstone` and an "Export image" control.
- **`ExportTombstone.tsx`** — a standalone `<svg>` (portrait, e.g. 1080×1350) with
  inline styles, system serif font, and all data baked in. Used only as the source for
  PNG export (not displayed in the page flow).

## 4. Data model

```ts
// src/types.ts
export interface PricePoint { t: number; p: number } // t = unix ms, p = usd price
export interface TimelineNote { t: number; label: string } // dated event on the chart
export interface Death {
  id: string                 // stable slug, e.g. "luna"
  name: string               // display name, e.g. "Terra (LUNA)"
  symbol: string             // ticker, e.g. "LUNA"
  category: "crypto" | "fraud" | "bankruptcy" | "meme-stock"
  birth: string              // ISO date, first listed point
  death: string              // ISO date, last point or delisting
  cause: string              // one-line cause of death
  points: PricePoint[]       // downsampled ~100 points, peak-to-end
  peak: number               // max price (precomputed for speed)
  trough: number             // min price after peak
  end: number                // last price
  notes?: TimelineNote[]     // optional dated events for the crypt
  sources: string[]          // citations; may be empty
}
export interface BuryResult {
  kind: "live" | "fallback"
  symbol: string
  start: string; end: string
  points: PricePoint[]
  returnPct: number | null    // null on fallback path
  epitaph: string            // user-editable
}
```

`data/deaths.json` is an array of `Death` objects (20–30 entries), imported by Vite as
a JSON module. `data/deaths.ts` validates each entry and drops malformed ones (req 8.3),
returning the clean list.

## 5. Rendering layers and z-order

| Layer | Element | z-index | Notes |
|---|---|---|---|
| Sky | CSS on `CemeteryScene` | 0 (bg) | gradient + stars |
| Atmosphere | `AtmosphereCanvas` | 1 | fixed, full-screen, pointer-events:none |
| Tombstones | column container | 2 | scrollable; SVG |
| Ghosts | inside `Tombstone` SVG | within 2 | behind the stone face |
| Crypt overlay | `CryptOverlay` | 1000 | modal; traps focus |
| Bury view | `BuryView` | replaces scene | full view swap |

## 6. Tombstone and carved chart (SVG)

- **Silhouette as clip mask:** a tombstone outline path is defined once per width as a
  `<clipPath id="stone-{id}">`. The chart path is clipped to it so the line only shows
  within the stone, reading as carved rather than printed.
- **Chart scaling (`lib/chart.ts`):** for points of length `n` within a chart box
  `[x0, y0, w, h]`:
  - `pmin = min(p)`, `pmax = max(p)`; if `pmax === pmin`, treat as a flat line at the
    vertical midpoint.
  - `x(i) = x0 + (i / (n - 1)) * w` (guard `n === 1`).
  - `y(i) = y0 + (1 - (p - pmin) / (pmax - pmin)) * h` — peak at top, trough at bottom.
  - Build an SVG path string (`M ... L ...`) from the points.
- **Engraved look:** draw the path twice — a dark stroke (the recess) then a 1px
  offset lighter stroke (the raised bevel edge). Reliable across renderers, no filter
  needed. Optionally a subtle inner shadow via an SVG `filter` is layered on desktop only.
- **End value near zero:** when `end / peak < 0.05`, the path is extended to the stone
  base so it "dies into the ground" (req 2.3).

## 7. Ghost scaling

```ts
// lib/chart.ts
export function declinePct(d: { peak: number; trough: number }): number {
  if (d.peak <= 0) return 0
  return ((d.peak - d.trough) / d.peak) * 100 // 0..100
}
export function ghostScale(decline: number): { scale: number; opacity: number } {
  const s = Math.min(Math.max(0.4 + (decline / 100) * 0.8, 0.4), 1.2) // 50%->0.8, 90%->1.12, 100%->1.2
  return { scale: s, opacity: Math.min(Math.max(0.25 + (decline / 100) * 0.55, 0.25), 0.8) }
}
```

`Ghost` reads `ghostScale(declinePct(death))`, so a 90% crash renders a larger, more
opaque ghost than a 50% one (req 3.1–3.2).

## 8. Atmosphere (Canvas 2D)

One canvas, one `requestAnimationFrame` loop. Each frame: clear, draw moon glow
(radial gradient), draw 3–5 fog blobs (large soft radial gradients drifting on sine
paths), draw 0–3 crows (simple bezier silhouettes crossing the viewport). When a
hovered tombstone rect is present, add a brighter fog puff at that rect and launch one
crow across it. Frame cost is low: a handful of radial-gradient fills and a few small
paths — fine on mid-range phones (NFR-1.1).

Under `prefers-reduced-motion` the loop draws exactly one static frame and stops
(req 1.3, NFR-2.2). On touch devices hover is absent, so the canvas runs ambient only
(req 4.3). The canvas uses `pointer-events: none` so taps reach the tombstones.

> **Open design decision (confirm at review):** this uses **Canvas 2D**, no heavy
> dependency. It keeps the bundle small and mobile perf high. PixiJS/WebGL is richer
> for many particles but adds a large dependency and learning curve for little gain
> here (fog + a few crows). See the `atmosphere-tech` decision.

## 9. Crypt overlay

`CryptOverlay` mounts when a tombstone is opened. It renders the same asset's chart
enlarged (reuses `lib/chart.ts` scaling at a larger box), draws `TimelineNote` markers
as labeled ticks on the chart with a notes list beside it, shows `sources`, and a close
control. Focus: on open, focus moves into the dialog; Escape or the close button
returns focus to the source tombstone (req 5.4, NFR-2.1). If `notes` is empty, the
notes section is omitted (req 5.5).

## 10. Bury your own trade

Flow (req 6, 7):

```mermaid
flowchart TD
  A[Submit ticker + start + end] --> B{Validate fields}
  B -- invalid --> Z[Inline errors, no fetch]
  B -- valid --> C[resolve CoinGecko id]
  C --> D[GET market_chart/range]
  D --> E{Got prices?}
  E -- yes --> F[Downsample ~100 pts + returnPct]
  F --> G[Render PersonalTombstone + epitaph]
  E -- no / 429 / network / CORS --> H[Roster picker fallback]
  H --> I[Pick dead coin + custom epitaph]
  I --> J[Render tombstone, no % return]
  G --> K[Export image]
  J --> K
  K --> L[ExportTombstone SVG → PNG download]
```

- **% return** (`lib/chart.ts`): `returnPct = (endPrice - startPrice) / startPrice * 100`
  using the first and last fetched points in range.
- **Downsample:** if CoinGecko returns more than ~100 points, take every k-th point.
- **Personal tombstone:** reuse `Tombstone` rendering with a synthetic `Death`
  (`points` = fetched curve, `peak`/`trough`/`end` computed, `cause` = the % return line,
  `sources = ["CoinGecko"]`).
- **Fallback (req 6.4):** any fetch failure (network, 429 rate limit, CORS, empty
  result, unknown coin) switches to the roster picker — no live data, no % return,
  custom epitaph allowed, export still works (req 7.3).

## 11. Image export

`ExportTombstone` is a standalone `<svg>` (portrait 1080×1350, share-friendly) with
all styles inline and a system serif font (no web-font dependency, so serialization is
reliable). `lib/export.ts`:

```ts
export async function svgToPngDownload(svg: SVGSVGElement, filename: string) {
  const xml = new XMLSerializer().serializeToString(svg)
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }))
  const img = new Image()
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
  const canvas = document.createElement("canvas")
  canvas.width = 1080; canvas.height = 1350
  canvas.getContext("2d")!.drawImage(img, 0, 0, 1080, 1350)
  URL.revokeObjectURL(url)
  canvas.toBlob((b) => { if (b) downloadBlob(b, filename) }, "image/png")
}
```

The PNG is self-contained (req 7.2): carved chart, coin, dates, % return (live path)
or epitaph (fallback path), all rasterized into one image. No `html-to-image`
dependency needed because the export source is a fully self-contained SVG.

## 12. CoinGecko integration (`lib/coingecko.ts`)

- **Resolve id:** look up `data/tickerMap.ts` (common coins, e.g. `btc → "bitcoin"`).
  If absent, call `GET /search?query={ticker}` and read `coins[0].id`. If still none,
  trigger the fallback path.
- **Fetch range:** `GET https://api.coingecko.com/api/v3/coins/{id}/market_chart/range?vs_currency=usd&from={startUnix}&to={endUnix}`
  → `{ prices: [[ts, price], ...] }`. Map to `PricePoint[]`.
- **Failure triggers:** non-2xx, network error, CORS rejection, 429 rate limit, empty
  `prices`, or an unresolvable id → all route to the roster fallback (req 6.4,
  NFR-3.1). A short timeout (e.g. 8s) aborts the request into the fallback.
- No API key is used (CoinGecko free tier). Call volume is low (one per bury attempt).

## 13. Error handling

- **Malformed dataset entry:** `data/deaths.ts` drops it and logs a console warning;
  the rest render (req 8.3).
- **CoinGecko failure:** swallowed into the roster fallback; the user is shown a brief
  "couldn't reach the live morgue" note then the picker (req 6.4).
- **Export failure:** if `drawImage`/`toBlob` throws (e.g. tainted canvas, though there
  is none here), show an inline "export failed, try again" message.
- **Reduced motion / offline:** the cemetery works fully offline (NFR-3.2); reduced
  motion disables all animation (req 1.3, NFR-2.2).

## 14. Testing strategy

- **Unit tests (Vitest, added as a devDependency — verify Vite 8 compatibility at
  install):**
  - `lib/chart.ts`: `scalePoints` produces correct coords; `pmax === pmin` flat-line
    guard; single-point guard; `declinePct` and `ghostScale` bounds; `returnPct`.
  - `lib/coingecko.ts`: resolve-id map hit; resolve-id search fallback; failure →
    fallback result (with `fetch` mocked).
  - `data/deaths.ts`: a malformed entry is skipped, valid ones kept.
- **Build/lint gates:** `npm run build` (`tsc -b && vite build`) and `npm run lint`
  (oxlint) must pass (NFR-4.1).
- **Manual visual (via `npm run dev`):** scene renders, hover stirs fog/crows on
  pointer devices, tap opens crypt, Escape closes, bury live path + fallback path both
  export a valid PNG.

## 15. Key decisions and rationale

| Decision | Choice | Why |
|---|---|---|
| View switching | state in `App`, no router | only two views; a router is unneeded scope |
| Atmosphere | **Canvas 2D**, no heavy dep (open decision) | best mobile perf, small bundle; fog + a few crows don't need WebGL |
| Carved chart | SVG `clipPath` + two-pass engraved stroke | scales crisply, reads as carved, reliable across renderers |
| Image export | standalone inline SVG → canvas → PNG, no lib | self-contained, no web-font/tainted-canvas risk, no extra dep |
| Tombstone layout | single wide strip you walk along sideways, max ~520px on desktop | preserves the graveyard procession mood; mobile-first |
| Testing | Vitest for pure logic + build/lint + manual | deterministic coverage of the chart/export math where bugs hide |
| Fonts | system serif on tombstones | serializes cleanly for export; no web-font dependency |

## 16. File / module layout

```
src/
  main.tsx
  App.tsx                  # view switch: 'cemetery' | 'bury'
  App.css / index.css      # night-sky theme
  types.ts                 # Death, PricePoint, TimelineNote, BuryResult
  data/
    deaths.json            # baked dataset (20–30 entries)
    deaths.ts              # loader + skip-malformed validation
    tickerMap.ts            # ticker -> CoinGecko id (common coins)
  lib/
    chart.ts               # scalePoints, pathFromPoints, declinePct, ghostScale, returnPct
    coingecko.ts            # resolveId, fetchHistory -> BuryResult (live | fallback)
    export.ts               # svgToPngDownload
    motion.ts               # usePrefersReducedMotion hook
  components/
    CemeteryScene.tsx
    AtmosphereCanvas.tsx
    Tombstone.tsx
    Ghost.tsx
    CryptOverlay.tsx
    BuryView.tsx
    ExportTombstone.tsx
```

## 17. Risks

- **CoinGecko free-tier limits/CORS:** 429 or CORS rejection are likely under load;
  the roster fallback absorbs both (req 6.4). Mitigated.
- **Bleeding-edge toolchain (TS ~7, Vite 8, React 19.3):** Vitest must support Vite 8;
  the install task verifies this and pins a compatible version.
- **Mobile perf:** many simultaneous fog gradients can cost fill rate; kept to 3–5
  blobs and a small crow count; reduced-motion stops the loop entirely.
- **Export font fidelity:** relying on a system serif means the exported PNG font
  varies by OS; acceptable for a shareable meme image and avoids web-font/tainted-canvas
  issues.
