// Robustness regressions, 2026-12-12 audit batch. Each test pins a defect
// found by probing the previous build with malformed or adversarial input:
// stablecoin and wrapped SOL base pools creating narrative evidence,
// duplicate pools and categories double counting, negative or empty pool
// values producing impossible quality numbers, corrupted stored snapshots
// passing validation, repeated categories inflating historical validation
// breadth, and CSV export corrupting negative numbers while letting a
// whitespace prefixed formula through. Fixtures are synthetic arithmetic
// checks only, not market data.
import test from "node:test";
import assert from "node:assert/strict";
import {
  rankCategories, matchPoolsToCategory, matchReasonsFor, identityMatchFor,
  poolQuality, summarizePools, solanaBreadth, evidenceStrengthFor,
  validSnapshot, historicalRotationValidation, rankedToCsv, validateRanked
} from "../src/core.js";

const pool = (name, address, reserve = "500000") => ({
  attributes: { name, address, reserve_in_usd: reserve, volume_usd: { h24: "1000" } },
  relationships: { base_token: { data: { id: "t" } } }
});
const token = (name, symbol, coinId) => ({
  t: { attributes: { name, symbol, address: "mint-" + symbol, coingecko_coin_id: coinId } }
});
const payments = { id: "payment-solutions", name: "Payment Solutions", top_3_coins_id: ["paypal-usd"] };

test("stablecoin base pool creates no payment evidence by keyword or identity", () => {
  const p = pool("PYUSD / SOL", "p-pyusd");
  const tokens = token("PayPal USD", "PYUSD", "paypal-usd");
  assert.equal(matchPoolsToCategory(payments, [p], tokens).length, 0);
  assert.equal(identityMatchFor(payments, p, tokens), null);
  assert.deepEqual(matchReasonsFor(payments, p, tokens), []);
});

test("wrapped SOL base pool creates no Solana narrative evidence", () => {
  const category = { id: "solana-ecosystem", name: "Solana Ecosystem", top_3_coins_id: ["wrapped-solana"] };
  const p = pool("WSOL / USDC", "p-wsol");
  const tokens = token("Wrapped Solana", "WSOL", "wrapped-solana");
  assert.equal(matchPoolsToCategory(category, [p], tokens).length, 0);
  assert.equal(identityMatchFor(category, p, tokens), null);
});

test("duplicate pools and duplicate categories count once in ranking", () => {
  const category = { id: "meme-token", name: "Meme", market_cap: 1e9, volume_24h: 1e8, market_cap_change_24h: 2, top_3_coins_id: ["bonk"] };
  const p = pool("BONK / SOL", "p-bonk", "100000");
  const ranked = rankCategories([category, { ...category }], 12, [p, p], token("Bonk", "BONK", "bonk"));
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].matchedPools.length, 1);
  assert.equal(ranked[0].matchedReserve, 100000);
  assert.equal(validateRanked(ranked).passed, validateRanked(ranked).total);
});

test("negative reserve and volume never subtract matched evidence", () => {
  const category = { id: "meme-token", name: "Meme", market_cap: 1e9, volume_24h: 1e8, market_cap_change_24h: 2, top_3_coins_id: [] };
  const bad = { attributes: { name: "BONK / SOL", address: "p-bad", reserve_in_usd: "-50000", volume_usd: { h24: "-9000" } }, relationships: { base_token: { data: { id: "t" } } } };
  const ranked = rankCategories([category], 12, [bad], token("Bonk", "BONK", "bonk"));
  assert.equal(ranked[0].matchedReserve, 0);
  assert.equal(ranked[0].matchedVolume, 0);
  assert.equal(ranked[0].tier, "Global context");
  assert.ok(evidenceStrengthFor(category, [], { matchedReserve: -5, poolReserves: [-5] }) <= 20);
});

test("pool quality nulls negative and empty counts instead of impossible shares", () => {
  const q = poolQuality({ attributes: { reserve_in_usd: "1000", fdv_usd: "-5000", transactions: { h24: { buys: -5, sells: 10, unique_traders: -3 } } } });
  assert.equal(q.buys24h, null);
  assert.equal(q.trades24h, null);
  assert.equal(q.buyShare24h, null);
  assert.equal(q.uniqueTraders24h, null);
  assert.equal(q.fdvReserveRatio, null);
  const empty = poolQuality({ attributes: { transactions: { h24: { buys: "", sells: "", unique_traders: "" } } } });
  assert.equal(empty.buys24h, null);
  assert.equal(empty.uniqueTraders24h, null);
});

test("summaries ignore negative volume instead of reporting negative turnover", () => {
  const summary = summarizePools([{ attributes: { reserve_in_usd: "100000", volume_usd: { h24: "-50000" }, address: "a", pool_created_at: "2020-01-01T00:00:00Z" } }]);
  assert.equal(summary.volume, 0);
  assert.equal(summary.turnover, 0);
  const breadth = solanaBreadth([{ symbol: "AAA", price_change_percentage_24h: 5, total_volume: -100 }]);
  assert.equal(breadth.volume24h, 0);
});

test("stored snapshot validation rejects out of scale scores and duplicates", () => {
  const now = Date.parse("2026-12-12T00:00:00Z");
  const snap = (items) => ({ version: 1, fetchedAt: "2026-12-11T23:00:00Z", items });
  assert.equal(validSnapshot(snap([{ id: "a", rank: 1, score: 999 }]), now), false);
  assert.equal(validSnapshot(snap([{ id: "a", rank: 1, score: -1 }]), now), false);
  assert.equal(validSnapshot(snap([{ id: "a", rank: 0, score: 50 }]), now), false);
  assert.equal(validSnapshot(snap([{ id: "a", rank: 1, score: 50 }, { id: "a", rank: 2, score: 40 }]), now), false);
  assert.equal(validSnapshot(snap([{ id: "a", rank: 1, score: 50 }, { id: "b", rank: 1, score: 40 }]), now), false);
  assert.equal(validSnapshot(snap([{ id: "a", rank: 1, score: 50, evidenceStrength: 10 }]), now), true);
});

function seriesAt(times, count, bump = 1) {
  return times.map((fetchedAt, step) => ({
    version: 1,
    fetchedAt,
    items: Array.from({ length: count }, (_, i) => ({
      id: "c" + i, rank: i + 1, score: 40 + i + step * bump, evidenceStrength: 10 + i * 10
    }))
  }));
}

test("historical validation drops future snapshots when given a clock", () => {
  const future = seriesAt(["2999-01-01T00:00:00Z", "2999-01-01T02:00:00Z", "2999-01-01T04:00:00Z"], 10);
  const v = historicalRotationValidation(future, 10, Date.parse("2026-12-12T00:00:00Z"));
  assert.equal(v.snapshots, 0);
  assert.equal(v.verdict, "insufficient history");
});

test("repeated observations of few categories do not pass as breadth", () => {
  const narrow = seriesAt(["2026-12-11T00:00:00Z", "2026-12-11T02:00:00Z", "2026-12-11T04:00:00Z"], 4);
  const v = historicalRotationValidation(narrow);
  assert.equal(v.lagged.observations, 8);
  assert.equal(v.lagged.distinctCategories, 4);
  assert.equal(v.verdict, "insufficient history");
  assert.equal(v.lagged.evidenceVsNextScoreDelta, null);
});

test("historical validation dedupes ids and drops out of scale items", () => {
  const wide = seriesAt(["2026-12-11T00:00:00Z", "2026-12-11T02:00:00Z", "2026-12-11T04:00:00Z"], 10);
  wide[0].items.push({ id: "c0", rank: 99, score: 999, evidenceStrength: 999 });
  wide[1].items.push({ id: "bad", rank: 98, score: 500, evidenceStrength: 50 });
  const v = historicalRotationValidation(wide);
  assert.equal(v.lagged.distinctCategories, 10);
  assert.equal(v.verdict, "limited descriptive history, not predictive proof");
});

test("csv keeps negative numbers numeric and neutralizes whitespace formulas", () => {
  const csv = rankedToCsv([{ name: " \t=HYPERLINK(x)", tier: "Global context", signal: "Flat", score: 1, completeness: 1, evidenceStrength: 1, breakdown: {}, market_cap_change_24h: -2.5, matchedPools: [] }]);
  assert.ok(csv.includes('"-2.5"'), csv);
  assert.ok(!csv.includes("'-2.5"), csv);
  assert.match(csv, /"'=HYPERLINK/);
});
