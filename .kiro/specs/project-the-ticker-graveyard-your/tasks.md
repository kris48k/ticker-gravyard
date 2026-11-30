# Tasks — The Ticker Graveyard

Ordered, incremental coding tasks. Each references the requirement(s) it implements,
builds on prior tasks, and includes its own verification. Check a box off as it is
done. All work lives in `/Users/kristinakurshakova/Documents/code/kiro-hackathon`.

> The scaffold is a fresh Vite + React 19 + TypeScript starter (`TS ~7`, `Vite 8`,
> `React 19.3`, `oxlint`). The default template is still in `src/App.tsx` and unused
> starter assets remain. Task 1 clears these.

---

- [x] **1. Clear starter template and add the type model**
  _Requirements: 8, NFR-4.1, NFR-4.2_
  - [x] 1.1 Replace `src/App.tsx` with a minimal placeholder that renders "The Ticker Graveyard"; remove the unused starter sections and imports. Delete unused `src/assets` logos and `public/icons.svg` if referenced only by the removed template.
  - [x] 1.2 Create `src/types.ts` with `PricePoint`, `TimelineNote`, `Death`, and `BuryResult` exactly as defined in design §4.
  - [x] 1.3 Verify: `npm run build` (tsc -b + vite build) and `npm run lint` (oxlint) both pass with no errors.

- [x] **2. Set up Vitest for pure-logic tests**
  _Requirements: NFR-4.1_
  - [x] 2.1 Add `vitest` as a devDependency. Verify it is compatible with Vite 8 at install (check `vitest` peer range against `vite@8`); pin a working version. Add a `test` script (`vitest run`) to `package.json`.
  - [x] 2.2 Add a smoke test (e.g. `src/__tests__/smoke.test.ts` asserting `1+1===2`) to confirm the runner wires up.
  - [x] 2.3 Verify: `npm test` runs and the smoke test passes.

- [x] **3. Add the baked cemetery dataset, loader, and ticker map**
  _Requirements: 8.1, 8.3_
  - [x] 3.1 Create `src/data/deaths.json` with 20–30 hand-picked dead assets (crypto collapses, frauds, bankruptcies, meme-stock wipeouts). Each entry has `id`, `name`, `symbol`, `category`, `birth`, `death`, `cause`, a `points` array of ~100 downsampled `{t,p}` values, `peak`, `trough`, `end`, optional `notes`, and a `sources` array citing where each curve came from.
  - [x] 3.2 Create `src/data/deaths.ts` exporting `loadDeaths(): Death[]` that imports the JSON, validates each entry's required fields, drops malformed entries (console warning), and returns the clean list.
  - [x] 3.3 Create `src/data/tickerMap.ts` mapping common tickers to CoinGecko coin ids (e.g. `btc → "bitcoin"`, `eth → "ethereum"`, `doge → "dogecoin"`).
  - [x] 3.4 Verify: a unit test asserts `loadDeaths()` returns the expected count and skips an intentionally malformed fixture entry; `npm test` passes; `npm run build` passes.

- [x] **4. Implement the chart math library**
  _Requirements: 2.2, 2.3, 3.1, 6.2_
  - [x] 4.1 Create `src/lib/chart.ts` with: `scalePoints(points, box)` → `{x,y}[]` (peak at top, trough at bottom; flat-line guard when `maxP===minP`; single-point guard), `pathFromPoints(coords)` → SVG path string, `declinePct({peak,trough})`, `ghostScale(decline)` → `{scale,opacity}`, `returnPct(points)` (first-vs-last in range), and `downsample(pointsArray, n)` to ~100 points.
  - [x] 4.2 Verify: unit tests cover `scalePoints` correctness, the two degenerate guards, `declinePct`/`ghostScale` bounds (50%→~0.8, 90%→~1.12), and `returnPct` on a known series; `npm test` passes.

- [x] **5. Build the Tombstone and Ghost SVG components**
  _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, NFR-2.3_
  - [x] 5.1 Create `src/components/Ghost.tsx`: an SVG sheet whose `transform: scale()` and `opacity` come from `ghostScale(declinePct(death))`; no animation when reduced motion is requested (prop-driven).
  - [x] 5.2 Create `src/components/Tombstone.tsx`: an SVG group rendering a tombstone silhouette as a `clipPath`, the carved price path (two-pass engraved stroke — dark recess + offset lighter bevel) clipped to the silhouette, labels (name, birth, death, cause), and the `Ghost` behind the face. Extend the path to the stone base when `end/peak < 0.05`. Add an accessible name/caption (asset, peak, end value) per NFR-2.3. Accept `onOpen` and be keyboard-activatable (Enter/Space).
  - [x] 5.3 Render one tombstone in `App.tsx` from a sample `Death` to confirm it draws.
  - [x] 5.4 Verify: `npm run dev` shows a tombstone with a carved chart and a ghost; `npm run build` passes.

- [x] **6. Add the reduced-motion hook and the Atmosphere canvas**
  _Requirements: 1.1, 1.2, 1.3, 4.1, 4.2, NFR-2.2_
  - [x] 6.1 Create `src/lib/motion.ts` exporting `usePrefersReducedMotion()` (matchMedia listener, SSR-safe default false).
  - [x] 6.2 Create `src/components/AtmosphereCanvas.tsx`: one full-screen `position: fixed` canvas (`pointer-events: none`, `z-index` behind tombstones) drawn each `requestAnimationFrame` frame — moon glow, 3–5 drifting fog blobs on sine paths, 0–3 crows. When a hovered tombstone rect prop is present, add a brighter local fog puff and launch one crow across it. Resize to `devicePixelRatio` and viewport. Under reduced motion, draw exactly one static frame and stop the loop. Clean up the rAF and listeners on unmount.
  - [x] 6.3 Mount `AtmosphereCanvas` behind the sample tombstone in `App.tsx`.
  - [x] 6.4 Verify: `npm run dev` shows animated fog, moon, and crows; enabling reduced-motion (OS setting or DevTools emulation) freezes them.

- [x] **7. Assemble the CemeteryScene**
  _Requirements: 1.1, 2.1, 4.1, 4.2, 4.3, 8.2, NFR-1.2_
  - [x] 7.1 Create `src/components/CemeteryScene.tsx`: night-sky CSS background, a single centered scrolling column (mobile-first, max ~520px on desktop) rendering one `Tombstone` per `loadDeaths()` entry, a header with a "Bury your own trade" button (no-op for now), and the shared `AtmosphereCanvas`. Track the hovered tombstone's screen rect on pointer enter/leave and pass it to `AtmosphereCanvas`; emit `onOpen(death)` on tap.
  - [x] 7.2 Render `CemeteryScene` in `App.tsx` (replacing the sample tombstone).
  - [x] 7.3 Verify: `npm run dev` shows the scrolling cemetery; hovering a tombstone stirs local fog/crows on pointer devices; labels are visible without hovering; all tombstones render from JSON with no network request (DevTools offline still works).

- [x] **8. Build the full-screen Crypt overlay**
  _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, NFR-2.1, NFR-2.3_
  - [x] 8.1 Create `src/components/CryptOverlay.tsx`: a full-screen `role="dialog"` `aria-modal` modal rendering the asset's enlarged chart (reuse `lib/chart.ts` at a larger box), `TimelineNote` markers as labeled ticks with a notes list beside them, the `sources` citation, and a close control. Omit the notes section when `notes` is empty.
  - [x] 8.2 Wire focus management: on open, move focus into the dialog (close button or dialog); on Escape or close-button, return focus to the originating tombstone.
  - [x] 8.3 Wire `CemeteryScene`'s `onOpen` to mount `CryptOverlay`.
  - [x] 8.4 Verify: `npm run dev` — tapping a tombstone opens the crypt with the chart, notes, and sources; Escape closes it and focus returns to the tombstone; an entry with no notes shows no notes section; `npm run build` passes.

- [x] **9. Add App view switching and the Bury entry point**
  _Requirements: 6 (navigation), NFR-4.2_
  - [x] 9.1 In `src/App.tsx`, hold `view` state (`'cemetery' | 'bury'`); the header "Bury your own trade" button sets `view='bury'`; a back control sets `view='cemetery'`. Keep `AtmosphereCanvas` shared across both views.
  - [x] 9.2 Render a placeholder `BuryView` when `view==='bury'`.
  - [x] 9.3 Verify: `npm run dev` — the button switches to the bury placeholder and back; `npm run build` passes.

- [x] **10. Implement the CoinGecko client with fallback**
  _Requirements: 6.2, 6.4, NFR-3.1_
  - [x] 10.1 Create `src/lib/coingecko.ts` exporting `buryTrade({symbol, start, end}): Promise<BuryResult>`. Resolve the CoinGecko id from `tickerMap.ts`; on miss, call `GET /search?query={symbol}` and read `coins[0].id`. Fetch `GET .../coins/{id}/market_chart/range?vs_currency=usd&from={startUnix}&to={endUnix}` with an 8s `AbortController` timeout, map `prices` to `PricePoint[]`, downsample to ~100, compute `returnPct`. On any failure (non-2xx, network, CORS, 429, empty prices, unresolvable id) return a `BuryResult` of `kind:"fallback"` with `returnPct:null`.
  - [x] 10.2 Verify: unit tests with mocked `fetch` cover the success (live) path and each failure (429, network error, empty prices, unknown coin) routing to the fallback result; `npm test` passes.

- [x] **11. Build the Bury your own trade view**
  _Requirements: 6.1, 6.3, 6.4, 6.5_
  - [x] 11.1 Create `src/components/BuryView.tsx` with a form: coin ticker, start date, end date, plus inline validation (req 6.5 — empty/malformed shows errors and does not fetch).
  - [x] 11.2 On valid submit, call `lib/coingecko.ts`; show a brief loading state. On the live result, render a personal `Tombstone` from a synthetic `Death` (`points`=fetched curve, computed `peak`/`trough`/`end`, `cause`=the % return line, `sources=["CoinGecko"]`) plus an editable epitaph field.
  - [x] 11.3 On the fallback result, render a roster picker (lists `loadDeaths()` coins), let the user pick one and write a custom epitaph, with no live data and no % return.
  - [x] 11.4 Wire `BuryView` into `App`'s `view==='bury'` branch (replacing the placeholder).
  - [x] 11.5 Verify: `npm run dev` — submitting a known coin renders a personal tombstone with % return; toggling DevTools offline (or an unknown ticker) shows the roster picker; `npm run build` passes.

- [x] **12. Add the exportable tombstone and PNG export**
  _Requirements: 7.1, 7.2, 7.3_
  - [x] 12.1 Create `src/components/ExportTombstone.tsx`: a standalone `<svg>` (portrait 1080×1350) with all styles inline and a system serif font, containing the carved chart, coin, dates, % return (live path) or epitaph (fallback path), sized for a shareable image.
  - [x] 12.2 Create `src/lib/export.ts` exporting `svgToPngDownload(svg, filename)` that serializes the SVG to a blob, draws it onto a 1080×1350 canvas, and triggers a PNG download (design §11). Handle `drawImage`/`toBlob` failure with an inline "export failed" message.
  - [x] 12.3 Add an "Export image" control to `BuryView` that renders an offscreen `ExportTombstone` and calls `svgToPngDownload`, available on both live and fallback paths.
  - [x] 12.4 Verify: `npm run dev` — "Export image" downloads a PNG that opens as a valid image containing the chart, coin, dates, and return/epitaph; the fallback path also exports.

- [x] **13. Accessibility and mobile-first polish**
  _Requirements: 1.3, 4.3, NFR-1.1, NFR-1.3, NFR-2.1, NFR-2.2, NFR-2.4, NFR-2.5_
  - [ ] 13.1 Ensure all interactive controls (tombstone tap area, crypt close, "Bury your own trade", back, export) are at least 44×44 CSS px touch targets.
  - [ ] 13.2 Verify tombstone label text meets WCAG AA contrast against the stone; adjust colors as needed.
  - [ ] 13.3 Confirm the single-column layout works at a 360px mobile width and scales up centered on desktop; first meaningful render of the cemetery is under ~3 s cold (local assets, offline).
  - [ ] 13.4 Confirm reduced motion disables fog/crows/ghost animation everywhere and the crypt still opens/closes by keyboard.
  - [ ] 13.5 Verify: `npm run dev` at a 360px viewport — targets ≥44px, scroll smooth (≥50 fps), reduced-motion path static; `npm run build` passes.

- [x] **14. Final verification and README**
  _Requirements: NFR-4.1, NFR-4.2, NFR-3.2_
  - [ ] 14.1 Run `npm run build`, `npm run lint`, and `npm test` — all green.
  - [ ] 14.2 Manual checklist via `npm run dev`: scene renders offline; hover stirs fog/crows (pointer); tap opens crypt, Escape closes; Bury live path renders % return; offline/unknown ticker hits the roster fallback; both paths export a valid PNG.
  - [ ] 14.3 Update `README.md` with run instructions (`npm install`, `npm run dev`, `npm run build`, `npm test`) and a one-paragraph project description.
  - [ ] 14.4 Verify: all gates green and the manual checklist fully passes.
