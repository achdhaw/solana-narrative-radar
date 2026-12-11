import test from "node:test";
import assert from "node:assert/strict";
import { historicalRotationValidation, historicalValidationLine, buildRecap } from "../src/core.js";

function snapshot(fetchedAt, rows) {
  const ranked = [...rows].sort((a, b) => b.score - a.score);
  return { version: 1, fetchedAt, items: ranked.map((r, i) => ({ id: r.id, rank: i + 1, score: r.score, tier: "Global context", matchedReserve: 0, evidenceStrength: r.evidence })) };
}
// 10 categories, evidence 10..100, next score delta equals evidence / 10,
// so the lagged correlation is exactly 1 by construction. This checks the
// arithmetic only, it is not market evidence.
function series() {
  const base = Array.from({ length: 10 }, (_, i) => ({ id: "c" + i, score: 40 + i, evidence: (i + 1) * 10 }));
  const step = (rows) => rows.map((r) => ({ ...r, score: r.score + r.evidence / 10 }));
  return [
    snapshot("2026-12-11T00:00:00.000Z", base),
    snapshot("2026-12-11T02:00:00.000Z", step(base)),
    snapshot("2026-12-11T04:00:00.000Z", step(step(base)))
  ];
}
test("historical validation reports persistence and lagged association", () => {
  const v = historicalRotationValidation(series());
  assert.equal(v.verdict, "limited descriptive history, not predictive proof");
  assert.equal(v.snapshots, 3);
  assert.equal(v.spanHours, 4);
  assert.equal(v.pairs.length, 2);
  assert.equal(v.meanTopOverlap, 10);
  assert.equal(v.lagged.observations, 20);
  assert.ok(Math.abs(v.lagged.evidenceVsNextScoreDelta - 1) < 0.001);
  assert.match(historicalValidationLine(v), /not causal proof/);
});
test("fewer than 3 snapshots stays insufficient with null correlation", () => {
  const v = historicalRotationValidation(series().slice(0, 2));
  assert.equal(v.verdict, "insufficient history");
  assert.equal(v.lagged.evidenceVsNextScoreDelta, null);
  assert.match(historicalValidationLine(v), /No predictive claim/);
});
test("short span stays insufficient even with 3 snapshots", () => {
  const s = series();
  s[1].fetchedAt = "2026-12-11T00:10:00.000Z";
  s[2].fetchedAt = "2026-12-11T00:20:00.000Z";
  assert.equal(historicalRotationValidation(s).verdict, "insufficient history");
});
test("malformed and duplicate snapshots are dropped, entrants counted", () => {
  const s = series();
  const withNew = snapshot("2026-12-11T06:00:00.000Z", [...s[2].items.map((i) => ({ id: i.id, score: i.score, evidence: i.evidenceStrength })), { id: "new-one", score: 99, evidence: 50 }]);
  const v = historicalRotationValidation([null, { fetchedAt: "bad", items: [] }, s[0], s[0], s[1], s[2], withNew]);
  assert.equal(v.snapshots, 4);
  assert.equal(v.pairs.at(-1).entrants, 1);
  assert.equal(v.pairs.at(-1).exits, 0);
});
test("empty input never fabricates history", () => {
  const v = historicalRotationValidation([]);
  assert.equal(v.snapshots, 0);
  assert.equal(v.meanSpearman, null);
  assert.equal(v.verdict, "insufficient history");
});
test("recap carries the historical validation line with its limits", () => {
  const ranked = [{ id: "x", name: "X", tier: "Solana matched", signal: "Watch", score: 50, completeness: 100, evidenceStrength: 40, market_cap_change_24h: 1, matchedPools: [] }];
  const recap = buildRecap(ranked, [], "2026-12-11T00:00:00.000Z", null, null, null, historicalRotationValidation([]));
  assert.match(recap, /Historical validation: insufficient history/);
});
