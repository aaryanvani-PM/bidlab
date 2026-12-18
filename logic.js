// BidLab core logic. OpenRTB auction SIMULATOR with synthetic demand partners.
// No real bidding, partners, or exchange. Browser + Node compatible.
(function (global) {
  "use strict";
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Normal sample via Box-Muller.
  function normal(rand, mean, sd) {
    const u = Math.max(1e-9, rand()), v = rand();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  const PRESETS = {
    ctv: { label: "CTV live event", floor: 12, timeoutMs: 800, auctionType: "first", partners: [
      { name: "DemandPartner A (synthetic)", meanBid: 18, sd: 5, meanLatency: 320, participation: 0.9 },
      { name: "DemandPartner B (synthetic)", meanBid: 15, sd: 6, meanLatency: 520, participation: 0.8 },
      { name: "DemandPartner C (synthetic)", meanBid: 22, sd: 7, meanLatency: 760, participation: 0.65 },
      { name: "DemandPartner D (synthetic)", meanBid: 11, sd: 4, meanLatency: 210, participation: 0.95 }] },
    display: { label: "Display remnant", floor: 0.4, timeoutMs: 300, auctionType: "second", partners: [
      { name: "DemandPartner A (synthetic)", meanBid: 1.1, sd: 0.5, meanLatency: 140, participation: 0.9 },
      { name: "DemandPartner B (synthetic)", meanBid: 0.8, sd: 0.4, meanLatency: 220, participation: 0.85 },
      { name: "DemandPartner C (synthetic)", meanBid: 1.6, sd: 0.7, meanLatency: 380, participation: 0.6 },
      { name: "DemandPartner D (synthetic)", meanBid: 0.55, sd: 0.3, meanLatency: 90, participation: 0.97 }] },
    instream: { label: "In-stream video", floor: 6, timeoutMs: 600, auctionType: "first", partners: [
      { name: "DemandPartner A (synthetic)", meanBid: 10, sd: 3.5, meanLatency: 260, participation: 0.88 },
      { name: "DemandPartner B (synthetic)", meanBid: 8.5, sd: 3, meanLatency: 430, participation: 0.78 },
      { name: "DemandPartner C (synthetic)", meanBid: 13, sd: 4.5, meanLatency: 640, participation: 0.62 },
      { name: "DemandPartner D (synthetic)", meanBid: 6.5, sd: 2.5, meanLatency: 180, participation: 0.94 }] },
  };

  // Simulate `impressions` auctions. Bids are CPM (USD). A partner's bid counts
  // only if it participates, responds within timeout, and clears the floor.
  function simulate({ impressions = 2000, floor, timeoutMs, auctionType = "first", partners, seed = 1234 }) {
    if (!(impressions > 0)) throw new Error("impressions must be positive");
    if (floor < 0) throw new Error("floor cannot be negative");
    if (!(timeoutMs > 0)) throw new Error("timeoutMs must be positive");
    if (!["first", "second"].includes(auctionType)) throw new Error("auctionType must be first or second");
    const rand = mulberry32(seed);
    let filled = 0, revenue = 0, timedOut = 0, belowFloor = 0;
    const wins = {}, latencySum = {}, responses = {};
    partners.forEach(p => { wins[p.name] = 0; latencySum[p.name] = 0; responses[p.name] = 0; });
    for (let i = 0; i < impressions; i++) {
      const bids = [];
      for (const p of partners) {
        if (rand() > p.participation) continue;
        const latency = Math.max(20, normal(rand, p.meanLatency, p.meanLatency * 0.35));
        if (latency > timeoutMs) { timedOut++; continue; }
        responses[p.name]++; latencySum[p.name] += latency;
        const bid = Math.max(0.01, normal(rand, p.meanBid, p.sd));
        if (bid < floor) { belowFloor++; continue; }
        bids.push({ partner: p.name, bid, latency });
      }
      if (!bids.length) continue;
      bids.sort((a, b) => b.bid - a.bid);
      filled++; wins[bids[0].partner]++;
      const price = auctionType === "first" ? bids[0].bid : Math.max(floor, bids[1] ? bids[1].bid : floor);
      revenue += price / 1000; // CPM -> per impression
    }
    return {
      synthetic: true, impressions, filled,
      fillRate: +(filled / impressions).toFixed(4),
      revenueUsd: +revenue.toFixed(2),
      ecpmUsd: filled ? +(revenue / filled * 1000).toFixed(2) : 0,
      timedOutBids: timedOut, belowFloorBids: belowFloor,
      partners: partners.map(p => ({
        name: p.name, wins: wins[p.name],
        winRate: filled ? +(wins[p.name] / filled).toFixed(4) : 0,
        avgLatencyMs: responses[p.name] ? Math.round(latencySum[p.name] / responses[p.name]) : 0,
        responses: responses[p.name],
      })),
    };
  }

  function floorSweep(base, floors) {
    return floors.map(floor => { const r = simulate({ ...base, floor }); return { floor, fillRate: r.fillRate, ecpmUsd: r.ecpmUsd, revenueUsd: r.revenueUsd }; });
  }
  function timeoutSweep(base, timeouts) {
    return timeouts.map(timeoutMs => { const r = simulate({ ...base, timeoutMs }); return { timeoutMs, fillRate: r.fillRate, revenueUsd: r.revenueUsd }; });
  }

  // Illustrative OpenRTB 2.x-style payloads generated from settings.
  function samplePayloads({ floor, timeoutMs, auctionType, presetKey }) {
    const isVideo = presetKey !== "display";
    const request = {
      id: "sim-req-0001", at: auctionType === "first" ? 1 : 2, tmax: timeoutMs,
      imp: [{ id: "1", bidfloor: floor, bidfloorcur: "USD",
        ...(isVideo
          ? { video: { mimes: ["video/mp4"], minduration: 5, maxduration: 30, protocols: [2, 3, 5, 6], w: 1280, h: 720, linearity: 1 } }
          : { banner: { w: 300, h: 250, format: [{ w: 300, h: 250 }, { w: 336, h: 280 }] } }) }],
      site: { id: "synthetic-publisher", domain: "example.invalid", cat: ["IAB1"] },
      device: { ua: "Mozilla/5.0 (simulated)", ip: "203.0.113.10", geo: { country: "IND" } },
      user: { id: "simulated-user" },
    };
    const winBid = +(floor * 1.35 + 0.42).toFixed(2);
    const response = {
      id: "sim-req-0001", bidid: "sim-bid-0001", cur: "USD",
      seatbid: [{ seat: "DemandPartner A (synthetic)", bid: [{
        id: "1", impid: "1", price: winBid, adid: "sim-ad-1", crid: "sim-creative-1",
        adm: isVideo ? "<VAST version=\"4.2\"><!-- simulated --></VAST>" : "<!-- simulated banner markup -->",
        adomain: ["advertiser.example.invalid"],
      }] }],
    };
    return { request, response, synthetic: true };
  }

  const FIELD_NOTES = [
    ["imp", "Impression objects being auctioned; one per ad slot."],
    ["bidfloor", "Minimum CPM the publisher accepts; bids below it are discarded."],
    ["tmax", "Auction timeout in ms; late bids do not count, however high."],
    ["at", "Auction type: 1 = first price, 2 = second price."],
    ["seatbid", "Bids grouped by buyer seat in the response."],
    ["price", "Bid CPM in the response currency (cur)."],
    ["adm", "Ad markup - VAST XML for video, HTML/JS for display."],
    ["adomain", "Advertiser domains, used for brand-safety checks."],
  ];

  const api = { mulberry32, PRESETS, simulate, floorSweep, timeoutSweep, samplePayloads, FIELD_NOTES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.BidLab = api;
})(typeof window !== "undefined" ? window : globalThis);
