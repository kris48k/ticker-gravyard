# The Ticker Graveyard 🪦

> A hackathon project for **[Kiroween 2026](https://kiroween.devpost.com/)**, the
> Halloween hackathon by [Kiro](https://kiro.dev/). Entered in the **Costume
> Contest** category, which judges a polished, haunting user interface.

A moonlit cemetery of famous dead assets: crypto collapses, frauds, bankruptcies
and meme-stock wipeouts. You walk through it sideways, from the oldest death
(2001) to the newest. Each tombstone has the asset's price curve carved into the
stone, with its birth and death dates and a one-line cause of death. Bigger
crash, bigger ghost.

- **Walk the timeline:** scroll, swipe or use the arrow keys. Year signs and a
  clickable timeline bar show when each asset died.
- **Open a crypt:** tap a stone for a full-screen chart with dated notes and sources.
- **Light a candle or leave a flower:** offerings stand in front of the stone,
  with a small counter. They are saved in your browser.
- **Sound:** sad, spooky ambient music made in the browser (off until you tap 🔇).

## Built with Kiro

The app was planned with a Kiro spec before any code was written. See
`.kiro/specs/project-the-ticker-graveyard-your/`:

- `requirements.md`: user stories and acceptance criteria
- `design.md`: architecture and key decisions
- `tasks.md`: the ordered task list the build followed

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
- SVG tombstones (6 shapes) with the price chart carved into the stone
- Canvas 2D sky: stars, moon, fog and crows
- Web Audio API ambient sound (no audio files)
- Baked JSON dataset: 24 deaths, 100 price points each, so the demo needs no network
- Vitest unit tests, oxlint

## Project structure

```
.kiro/specs/project-the-ticker-graveyard-your/   # Kiro spec: requirements, design, tasks
public/
  moon.png                      # moon photo, tinted in the canvas
  cemetery-silhouette-wide.png  # tree and grave silhouette (parallax background)
  ground-ink.png                # ground grain cut from the silhouette
  ghosts/ghost-00..29.png       # 30 ghost sprites
scripts/
  build-deaths.mjs              # makes src/data/deaths.json
  slice-ghosts.py               # cuts the ghost sheet into sprites
  make-ink-ground.py            # makes public/ground-ink.png
src/
  app/
    layout.tsx                  # page shell, title, witch font
    page.tsx                    # home page
    ClientApp.tsx               # loads the app in the browser only
  App.tsx                       # sky, cemetery and sound toggle
  App.css, index.css            # styles and theme colours
  types.ts                      # Death, PricePoint, BuryResult
  components/
    CemeteryScene.tsx           # sideways cemetery, year signs, timeline, hints
    AtmosphereCanvas.tsx        # stars, moon, fog, crows
    Tombstone.tsx               # one clickable stone
    TombstoneArt.tsx            # stone drawing, carved chart, candles, flowers
    Ghost.tsx                   # ghost sprite, sized by the crash
    CryptOverlay.tsx            # full-screen crypt with candle and flower buttons
    WalkHint.tsx                # "Walk this way" lantern sign
    SoundToggle.tsx             # sound on/off button
    BuryView.tsx                # "Bury your own trade" (hidden for now)
    ExportTombstone.tsx         # stone drawing for PNG export
  data/
    deaths.json                 # the 24 deaths
    deaths.ts                   # loads the data and skips bad entries
    tickerMap.ts                # ticker -> CoinGecko id
  lib/
    cemeteryLayout.ts           # stone positions, year signs, stone size
    chart.ts                    # price chart maths, ghost size, % return
    stoneShapes.ts              # the 6 tombstone outlines
    ghostSprites.ts             # picks a ghost for each stone
    offerings.ts                # candles and flowers, saved in the browser
    useOfferings.ts             # React hook for offerings
    ambient.ts                  # the ambient sound
    format.ts                   # price, %, date and text wrapping
    coingecko.ts                # live prices for "Bury your own trade"
    export.ts                   # SVG -> PNG download
    motion.ts                   # reduced-motion setting
    useViewportWidth.ts         # window width
    basePath.ts                 # optional sub-path for hosting
  *.test.ts                     # unit tests sit next to the code
```

## Notes

- The price curves are illustrative. They are made from each asset's real peak,
  end price and dates, not downloaded history.
- The moon, the silhouette and the ghost images come from third-party sources.
  Check their licenses before any public use.
