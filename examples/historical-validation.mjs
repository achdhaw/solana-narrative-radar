// Example output generator for historicalRotationValidation.
// The snapshot series below is an illustrative fixture built in this file so
// the arithmetic can be inspected offline. It is not CoinGecko data, not a
// market result, and must not be quoted as validation of live scores.
// Real use: the live app runs the same function over browser stored
// snapshots and reports insufficient history until 3 snapshots span 1 hour.
import { historicalRotationValidation, historicalValidationLine } from "../src/core.js";

const categories = Array.from({ length: 12 }, (_, i) => ({
  id: "fixture-category-" + i,
  score: 62 - i * 1.2,
  evidence: 85 - i * 6
}));
const snapshots = [];
for (let step = 0; step < 6; step++) {
  const rows = categories.map((c, i) => ({
    ...c,
    // Deterministic wiggle so ranks move a little between snapshots.
    score: Math.round((c.score + step * (c.evidence - 50) / 25 + Math.sin(step * 2 + i) * 3.2) * 10) / 10,
    evidence: Math.max(0, Math.min(100, c.evidence + Math.round(Math.cos(step + i) * 4)))
  }));
  const ranked = [...rows].sort((a, b) => b.score - a.score);
  snapshots.push({
    version: 1,
    fetchedAt: new Date(Date.UTC(2026, 11, 11, step * 2)).toISOString(),
    items: ranked.map((r, i) => ({ id: r.id, rank: i + 1, score: r.score, tier: "Global context", matchedReserve: 0, evidenceStrength: r.evidence }))
  });
  for (const c of categories) c.score = rows.find((r) => r.id === c.id).score;
}
const validation = historicalRotationValidation(snapshots);
console.log("Illustrative fixture only, not CoinGecko data and not a market result.");
console.log(historicalValidationLine(validation));
console.log(JSON.stringify(validation, null, 2));
console.log("Recorded local history check: the dated live checks in examples/ are single snapshots minutes apart, so they are insufficient history for a lagged claim. The app therefore starts from insufficient history for a new visitor.");
