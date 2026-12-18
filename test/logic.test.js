const { test } = require("node:test");
const assert = require("node:assert");
const B = require("../logic.js");

const base = { impressions: 3000, ...B.PRESETS.ctv };

test("simulation is seeded and reproducible", () => {
  assert.deepStrictEqual(B.simulate(base), B.simulate(base));
  const r = B.simulate(base);
  assert.ok(r.filled > 0 && r.filled <= r.impressions);
  assert.ok(r.fillRate > 0 && r.fillRate <= 1);
  assert.ok(Math.abs(r.ecpmUsd - r.revenueUsd / r.filled * 1000) < 0.02);
  assert.strictEqual(r.partners.reduce((s, p) => s + p.wins, 0), r.filled);
});

test("higher floor: fill falls or holds, eCPM rises or holds", () => {
  const sweep = B.floorSweep(base, [2, 8, 14, 20, 28]);
  for (let i = 1; i < sweep.length; i++) {
    assert.ok(sweep[i].fillRate <= sweep[i - 1].fillRate + 0.001, JSON.stringify(sweep));
  }
  assert.ok(sweep[sweep.length - 1].ecpmUsd >= sweep[0].ecpmUsd);
});

test("longer timeout never hurts fill (same seed)", () => {
  const sweep = B.timeoutSweep(base, [150, 400, 800, 1500]);
  for (let i = 1; i < sweep.length; i++) assert.ok(sweep[i].fillRate >= sweep[i - 1].fillRate - 0.001);
  assert.ok(sweep[3].revenueUsd >= sweep[0].revenueUsd);
});

test("second price pays no more than first price", () => {
  const first = B.simulate({ ...base, auctionType: "first" });
  const second = B.simulate({ ...base, auctionType: "second" });
  assert.strictEqual(first.filled, second.filled);
  assert.ok(second.revenueUsd <= first.revenueUsd);
});

test("payloads reflect settings and stay synthetic", () => {
  const { request, response } = B.samplePayloads({ floor: 12, timeoutMs: 800, auctionType: "first", presetKey: "ctv" });
  assert.strictEqual(request.tmax, 800);
  assert.strictEqual(request.at, 1);
  assert.strictEqual(request.imp[0].bidfloor, 12);
  assert.ok(request.imp[0].video);
  assert.ok(response.seatbid[0].bid[0].price > 12);
  const disp = B.samplePayloads({ floor: 0.4, timeoutMs: 300, auctionType: "second", presetKey: "display" });
  assert.ok(disp.request.imp[0].banner);
  assert.strictEqual(disp.request.at, 2);
});

test("validation errors", () => {
  assert.throws(() => B.simulate({ ...base, impressions: 0 }), /positive/);
  assert.throws(() => B.simulate({ ...base, floor: -1 }), /negative/);
  assert.throws(() => B.simulate({ ...base, auctionType: "third" }), /first or second/);
});

test("yield per 1k requests = revenue/requests and fill x eCPM", () => {
  const r = B.simulate(base);
  assert.ok(Math.abs(r.yieldPer1kRequestsUsd - r.revenueUsd / r.impressions * 1000) < 0.02);
  assert.ok(Math.abs(r.yieldPer1kRequestsUsd - r.fillRate * r.ecpmUsd) < 0.05);
  assert.ok(r.yieldPer1kRequestsUsd <= r.ecpmUsd);
  const sweep = B.floorSweep(base, [2, 12, 24]);
  for (const s of sweep) assert.ok(Math.abs(s.yieldPer1kRequestsUsd - s.fillRate * s.ecpmUsd) < 0.05);
});

test("latency p50/p95 are uncensored; win rate denominator is filled", () => {
  const r = B.simulate(base); // CTV, 800ms timeout; partner C mean latency 760ms
  const c = r.partners[2];
  assert.ok(c.timedOut > 0 && c.attempts > c.responses);
  assert.ok(c.avgLatencyAllMs > c.avgLatencyMs, `${c.avgLatencyAllMs} vs censored ${c.avgLatencyMs}`);
  assert.ok(c.latencyP95Ms > 800); // tail beyond timeout is visible, not censored away
  assert.ok(c.latencyP50Ms <= c.latencyP95Ms);
  for (const p of r.partners) {
    assert.strictEqual(p.winRate, p.winRateOfFilled);
    assert.ok(Math.abs(p.winRateOfFilled - p.wins / r.filled) < 0.001);
    assert.ok(Math.abs(p.winRateOfRequests - p.wins / r.impressions) < 0.001);
  }
  assert.strictEqual(B.percentile([10, 20, 30, 40], 50), 20);
  assert.strictEqual(B.percentile([], 95), 0);
});
