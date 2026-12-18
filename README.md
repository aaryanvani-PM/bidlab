# BidLab - OpenRTB Auction Simulator (Prototype)

Interactive simulator of an SSP auction: configurable floor price, timeout (tmax), first/second-price, synthetic demand partners with bid/latency distributions, floor and timeout sweep charts, partner win/latency table, and annotated OpenRTB 2.x-style bid request/response payloads that stay in sync with settings. Presets: CTV live event, display remnant, in-stream video.

**Honesty note:** simulator for learning/demo with fictional partners and seeded randomness. No real bidding, demand, or exchange ownership claimed.

## Run
Open `index.html` in a browser (no build step), or `npx serve .`
## Test
```bash
node --test test/logic.test.js
# 6 tests: seeding, floor trade-off monotonicity, timeout monotonicity,
# second-price <= first-price, payload/settings sync, validation
```
`logic.js` is shared between page and tests.

## Talking points
- Raising the floor trades fill for eCPM; revenue has an interior optimum - find it on the sweep.
- Longer timeouts admit slow, high bidders but cost page/player latency; timed-out bid count is shown explicitly.
- Second price pays max(floor, second bid); compare revenue against first price at the same seed.
- Standards panel: VAST/VMAP, ads.txt/sellers.json, OMID.

## Why / how / design (Dec 2026 redesign)
Live: https://aaryanvani-pm.github.io/bidlab/
Why: floor/timeout auction trade-offs from programmatic ad delivery are hard to show in an interview; this slows the auction down so the trade-off is manipulable. Fictional partners, seeded, no exchange claimed.
How: pick a preset, drag floor/timeout, read the live takeaway (including where the revenue peak sits), then inspect the OpenRTB payloads the settings produce.
Design token plan v2 (design-unslop sibling-difference test): pole = dark trading terminal. Near-black #06080b, amber #ffb000, signal green #2ee66b, red #ff4d3d, cyan #35c4e8; type JetBrains Mono only; sharp 0px radius, dense 13.5px full-bleed 1px grid, sticky ticker, terminal line charts, terse uppercase instrument labels. Opposite pole from EngageLab on background value, hue, type classification, layout, radius, density, charts, voice.
