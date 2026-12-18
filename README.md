# BidLab - OpenRTB Auction Simulator (Prototype)

[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://aaryanvani-pm.github.io/bidlab/) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Live demo:** https://aaryanvani-pm.github.io/bidlab/

Interactive simulator of an SSP auction: configurable floor price, timeout (tmax), first/second-price, synthetic demand partners with bid/latency distributions, floor and timeout sweep charts, partner win/latency table, and annotated OpenRTB 2.x-style bid request/response payloads that stay in sync with settings. Presets: CTV live event, display remnant, in-stream video.

**Honesty note:** simulator for learning/demo with fictional partners and seeded randomness. No real bidding, demand, or exchange ownership claimed.

## Run
Open `index.html` in a browser (no build step), or `npx serve .`
## Test
```bash
node --test test/logic.test.js
# 8 tests: seeding, floor/timeout monotonicity, second-price <= first-price,
# payload/settings sync, validation, yield-per-1k-requests, uncensored latency
```
`logic.js` is shared between page and tests.

## Talking points
- Raising the floor trades fill for eCPM; revenue has an interior optimum - find it on the annotated dual-axis sweep (fill % left, revenue $ right, data table included).
- eCPM is per filled impression; yield per 1,000 requests (= fill x eCPM) is shown alongside so a high floor cannot flatter the number by filling almost nothing.
- Win share denominator is filled impressions. Latency p50/p95 are uncensored (include timed-out attempts); the in-time average flatters slow partners.
- Model limits are stated on the page: independent normal bid/latency, no pacing/budget/frequency/viewability/consent (TCF/GPP/schain) modelling.
- Longer timeouts admit slow, high bidders but cost page/player latency; timed-out bid count is shown explicitly.
- Second price pays max(floor, second bid); compare revenue against first price at the same seed.
- Standards panel: VAST/VMAP, ads.txt/sellers.json, OMID.

## Why / how / design (Dec 2026 redesign)
Live: https://aaryanvani-pm.github.io/bidlab/
Why: floor/timeout auction trade-offs from programmatic ad delivery are hard to show in an interview; this slows the auction down so the trade-off is manipulable. Fictional partners, seeded, no exchange claimed.
How: pick a preset, drag floor/timeout, read the live takeaway (including where the revenue peak sits), then inspect the OpenRTB payloads the settings produce.
Design token plan v2 (design-unslop sibling-difference test): pole = dark trading terminal. Near-black #06080b, amber #ffb000, signal green #2ee66b, red #ff7a6e, cyan #35c4e8; type JetBrains Mono only; sharp 0px radius, dense 1px grid, sticky ticker, terminal line charts, terse uppercase instrument labels. Opposite pole from EngageLab (warm peach/plum, pill radius, spacious story scroll) on background value, hue, type classification, layout, radius, density, charts, voice.

UX fix (18 Dec 2026, Aryan: "UX/UI is not good"): fixed hero grid that squeezed what/why/how into one column beside empty space; plain-language headline ("Who wins the ad auction — and what does the publisher earn?") with what/why/how + synthetic label above the fold; three guided scenarios (healthy CTV baseline / floor priced itself out / best bidder too late) each with settings, what-to-notice, and a takeaway that rewrites on every lever move; base type 15.5px, muted text lightened to #a8b6c2 (>9:1 on panel), every control labelled with a plain-English help line and units, floor slider rescaled per preset so $0.40 display floors are draggable; stats carry plain-English sublabels; charts drawn at real canvas width with HTML legend, unit-labelled axes and axis titles; tap targets >=44px, visible focus, reduced-motion, mobile single-column with tables scrolling inside their containers. Logic unchanged; 8/8 tests pass.

Screenshot: none captured yet — use the live demo above (it is the product, one click, no install). License: MIT.
