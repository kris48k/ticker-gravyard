# Requirements — The Ticker Graveyard

## Goal

The Ticker Graveyard is a moonlit, scrollable cemetery web app for the Kiroween
hackathon (Costume Contest category). Each tombstone is a famous dead asset — a
crypto collapse, fraud, bankruptcy, or meme-stock wipeout — with its peak-to-zero
price history carved into the stone as a line chart, plus name, birth/death dates,
and a one-line cause of death. The viral hook, "Bury your own trade," lets a visitor
build a personal tombstone from live price data and export it as a shareable image.

The main cemetery runs entirely on a baked JSON dataset, so the demo has no API
dependency. Only "Bury your own trade" hits a live API (CoinGecko), with a graceful
fallback when it is unreachable.

### Roles

- **Visitor** — anyone browsing the cemetery and opening crypts.
- **Sharer** — anyone using "Bury your own trade" to make and export a personal tombstone.

### In scope / out of scope

- In scope: cemetery scene, baked dataset, tombstones, hover, crypt view,
  "Bury your own trade," image export.
- Out of scope: user accounts and live data for the main cemetery. A backend is
  allowed (the app runs on Next.js); none is required yet. The design is **mobile-first**: layouts and interactions are
  built for a narrow vertical touch viewport first, then scale up to desktop where
  hover becomes a progressive enhancement.

### Confirmed decisions

- "Bury your own trade" takes a coin ticker + a hold-period date range and shows
  **% return only** (no dollar amount).
- When CoinGecko is unreachable, the bury flow **falls back to the baked cemetery
  roster** (pick a dead coin + custom epitaph, no live data).

---

## Functional requirements

### 1. Moonlit cemetery scene

**User story:** As a visitor, I want to scroll through a moonlit cemetery at night,
so that the mood matches a graveyard of dead assets.

- **1.1** WHEN the page loads THE SYSTEM SHALL render a night-sky scene with a moon
  and a horizontally scrolling strip of tombstones on three depth rows.
- **1.2** WHEN the visitor scrolls THE SYSTEM SHALL keep the moon, fog, and ambient
  particles visible while the scroll stays smooth (see NFR-1).
- **1.3** IF the visitor's device reports `prefers-reduced-motion: reduce` THEN THE
  SYSTEM SHALL disable fog drift, crows, and particle motion and render a static
  lit scene.
- **1.4** WHEN the page loads THE SYSTEM SHALL show that the cemetery scrolls sideways:
  a tombstone cut off by the right edge, a lantern "Walk this way" hint, round
  arrow buttons, and a progress bar. The hint fades after the first scroll.
- **1.5** WHEN the visitor first arrives in a session THE SYSTEM SHALL slide the
  scene sideways about 140 px and back once, and stop at the first user input.
  IF `prefers-reduced-motion: reduce` is set THEN THE SYSTEM SHALL skip this.
- **1.6** WHEN the visitor turns a mouse wheel THE SYSTEM SHALL scroll sideways, and
  WHEN the visitor presses the arrow keys or swipes THE SYSTEM SHALL do the same.

### 2. Tombstone rendering with carved price chart

**User story:** As a visitor, I want each tombstone to show the asset's name, lifespan
dates, cause of death, and its price curve carved into the stone, so that I can read
how it died at a glance.

- **2.1** WHEN a tombstone renders THE SYSTEM SHALL display the asset's display name,
  birth date (first listed price point), death date (last point or delisting), and a
  one-line cause of death.
- **2.2** WHEN a tombstone renders THE SYSTEM SHALL carve the asset's downsampled price
  curve into the stone as a line chart running from peak to its end value, using SVG
  with a clip mask so the chart reads as engraved/carved rather than printed.
- **2.3** WHEN the end value is at or near zero THE SYSTEM SHALL render the chart
  descending to the tombstone base.
- **2.4** IF the asset's `sources` field is empty or missing THEN THE SYSTEM SHALL
  still render the tombstone and omit the sources line.

### 3. Bigger crash, bigger ghost

**User story:** As a visitor, I want more catastrophic deaths to feel more present, so
that the scale of the wipeout is visceral.

- **3.1** WHEN a tombstone renders THE SYSTEM SHALL attach a ghost whose scale and
  opacity grow with the asset's total decline (peak-to-trough percentage).
- **3.2** WHEN an asset lost ≥90% of peak value THE SYSTEM SHALL render a larger, more
  opaque ghost than an asset that lost ~50%.
- **3.3** IF the visitor's device reports `prefers-reduced-motion: reduce` THEN THE
  SYSTEM SHALL render the ghost statically without float/wobble animation.

### 4. Hover interactions

**User story:** As a visitor, I want hovering a tombstone to stir the scene, so that
the cemetery feels alive and eerie.

- **4.1** WHEN a pointer-capable device hovers a tombstone THE SYSTEM SHALL intensify
  fog around it, brighten the moon glow, and trigger one or more crows to fly across.
- **4.2** WHEN the pointer leaves the tombstone THE SYSTEM SHALL settle the fog, moon,
  and crows back to ambient over a short transition.
- **4.3** THE SYSTEM SHALL treat tap/click as the primary tombstone interaction; hover
  effects are a progressive enhancement on pointer-capable devices and are never
  required to reveal any information.

### 5. Full-screen crypt view

**User story:** As a visitor, I want to click a tombstone and see its full price
history with timeline notes, so that I can understand the story behind the death.

- **5.1** WHEN a visitor clicks (or activates) a tombstone THE SYSTEM SHALL open a
  full-screen overlay ("crypt") showing an enlarged price chart of that asset.
- **5.2** WHEN the crypt is open THE SYSTEM SHALL show timeline notes — key dated
  events annotated on the chart from the dataset — and the source citation.
- **5.3** WHEN the crypt is open THE SYSTEM SHALL provide a visible close control.
- **5.4** WHEN the visitor presses Escape or activates the close control THE SYSTEM
  SHALL dismiss the crypt and return focus to the tombstone.
- **5.5** IF the dataset has no timeline notes for an asset THEN THE SYSTEM SHALL show
  the chart and sources without rendering an empty notes section.

### 6. Bury your own trade — input and live fetch

**User story:** As a sharer, I want to enter a coin and the dates I held it and see my
own tombstone, so that I can memorialize a personal losing trade.

- **6.1** WHEN the sharer opens "Bury your own trade" THE SYSTEM SHALL present a form
  asking for a coin ticker and a hold-period date range (start and end).
- **6.2** WHEN the sharer submits a valid ticker and date range THE SYSTEM SHALL fetch
  that coin's price history from CoinGecko over the date range, compute the percentage
  return across the range, and render a personal tombstone carving that curve.
- **6.3** WHEN the personal tombstone renders THE SYSTEM SHALL display the coin, the
  date range, the computed % return, and an editable epitaph field.
- **6.4** IF CoinGecko is unreachable or returns no data THEN THE SYSTEM SHALL fall
  back to the baked cemetery roster: let the sharer pick a dead coin and write a
  custom epitaph, with no live data and no % return.
- **6.5** IF the sharer submits an empty or malformed ticker/date range THEN THE
  SYSTEM SHALL show inline validation errors and not attempt the fetch.

### 7. Bury your own trade — image export

**User story:** As a sharer, I want to export my personal tombstone as an image, so
that I can share it as the viral hook.

- **7.1** WHEN the personal tombstone is rendered THE SYSTEM SHALL offer an
  "Export image" control that downloads a PNG of the tombstone.
- **7.2** WHEN the PNG is exported THE SYSTEM SHALL produce a self-contained image
  (no live data dependency) that includes the carved chart, coin, dates, % return,
  and epitaph.
- **7.3** WHEN the sharer is on the fallback (roster) path THEN THE SYSTEM SHALL still
  allow image export of the customized tombstone.

### 8. Baked cemetery dataset

**User story:** As a visitor, I want the cemetery to work without any internet
dependency, so that the demo never breaks on stage.

- **8.1** THE SYSTEM SHALL ship a JSON dataset of 20–30 hand-picked dead assets, each
  with a downsampled price curve (~100 points), peak/trough metadata, birth/death
  dates, a one-line cause of death, optional timeline notes, and a `sources` field
  citing where the data came from.
- **8.2** WHEN the app loads the main cemetery THE SYSTEM SHALL render from this
  local JSON with no network request.
- **8.3** IF a dataset entry is malformed THEN THE SYSTEM SHALL skip that single
  tombstone and render the rest.

---

## Non-functional requirements

### NFR-1 — Performance

- **NFR-1.1** THE SYSTEM SHALL maintain smooth scroll (target ≥50 fps) with fog and
  particles active, on a mid-range phone as the baseline target and a typical laptop
  as the upper bound.
- **NFR-1.2** WHEN more than ~30 tombstones are rendered or cached THEN THE SYSTEM
  SHALL virtualize or otherwise bound the rendered set so scroll stays smooth.
- **NFR-1.3** THE SYSTEM SHALL keep first meaningful render of the cemetery under ~3 s
  on a mid-range phone on a cold load (local assets, no network for the main scene).

### NFR-2 — Accessibility

- **NFR-2.1** THE SYSTEM SHALL allow opening and closing a crypt by keyboard
  (Enter/Space to open, Escape to close) and keep focus managed.
- **NFR-2.2** THE SYSTEM SHALL respect `prefers-reduced-motion` for all animation
  (fog, crows, ghosts).
- **NFR-2.3** THE SYSTEM SHALL provide a text alternative for the carved chart (an
  accessible name or caption stating the asset, peak, and end value) so the chart is
  not the sole carrier of information.
- **NFR-2.4** THE SYSTEM SHALL meet WCAG AA contrast for tombstone label text against
  the stone.
- **NFR-2.5** THE SYSTEM SHALL use touch target sizes of at least 44×44 CSS px for the
  tombstone, crypt close, and "Export image" controls.

### NFR-3 — Robustness

- **NFR-3.1** THE SYSTEM SHALL never hard-crash if CoinGecko fails; the bury flow
  falls back per requirement 6.4.
- **NFR-3.2** THE SYSTEM SHALL keep the main cemetery fully functional with the
  network entirely offline.

### NFR-4 — Build and tooling

- **NFR-4.1** THE SYSTEM SHALL build with the Next.js + React 19 + TypeScript
  toolchain (`npm run build`) and pass `npm run lint` (oxlint).
- **NFR-4.2** THE SYSTEM SHALL keep the main cemetery working with no server
  calls, so the demo never depends on a backend. (Server routes may be added
  for extra features.)

---

## Open assumptions (confirm on review)

- **Mobile-first design (confirmed):** layouts and interactions target a narrow
  vertical touch viewport first; hover is a progressive enhancement on
  pointer-capable devices.
- "Bury your own trade" uses % return only (no dollar amount). [confirmed]
- CoinGecko failure falls back to the baked roster. [confirmed]
