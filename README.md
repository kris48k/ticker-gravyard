# The Ticker Graveyard 🪦

A moonlit, scrollable cemetery of famous dead assets — crypto collapses, frauds, bankruptcies, and meme-stock wipeouts. Each tombstone carves the asset's peak-to-zero price history into the stone, with its birth/death dates and a one-line cause of death. Bigger crash, bigger ghost. Hover stirs the fog and sends crows flying; tap opens a full-screen crypt with an annotated chart and sources. The viral hook: **Bury your own trade** — enter a coin ticker and your hold dates to generate a personal tombstone, then export it as a shareable PNG.

Built for the [Kiroween Hackathon](https://kiroween.devpost.com/) (Costume Contest category).

## Run

```bash
npm install
npm run dev        # local dev server (http://localhost:3000)
npm run build      # production build
npm start          # serve the production build
npm test           # unit tests (Vitest)
npm run lint       # oxlint
npm run typecheck  # tsc --noEmit
```

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- SVG tombstones with `clipPath` carved charts
- Canvas 2D atmosphere (fog, moon, crows) — no WebGL dependency
- Baked JSON dataset (24 hand-picked deaths, ~100 price points each)
- CoinGecko free-tier API for "Bury your own trade" (falls back to the roster when unreachable)
- PNG export via inline SVG → canvas → `toBlob`

## Project structure

```
src/
  app/                        # Next.js App Router (layout, page)
  types.ts                    # Death, PricePoint, BuryResult
  data/
    deaths.json               # baked dataset (24 entries, ~100 pts each)
    deaths.ts                 # loader + skip-malformed validation
    tickerMap.ts              # ticker -> CoinGecko id
  lib/
    chart.ts                  # scalePoints, ghostScale, returnPct, downsample
    coingecko.ts              # buryTrade (live + fallback)
    export.ts                 # svgToPngDownload
    format.ts                 # formatPrice, formatPct, formatDate
    motion.ts                 # usePrefersReducedMotion
  components/
    AtmosphereCanvas.tsx      # Canvas 2D moon/fog/crows
    CemeteryScene.tsx         # scrollable cemetery
    CryptOverlay.tsx          # full-screen crypt modal
    Tombstone.tsx             # SVG tombstone + carved chart
    Ghost.tsx                 # ghost SVG, scales with crash size
    BuryView.tsx              # "Bury your own trade" form + export
    ExportTombstone.tsx       # standalone SVG for PNG export
```
