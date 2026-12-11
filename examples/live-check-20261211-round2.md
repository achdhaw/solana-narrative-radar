# Live check, round 2, 2026-12-11

Public mode, no API key. Read only requests ranked with src/core.js.

- GET https://api.coingecko.com/api/v3/coins/categories at
  2026-12-11T08:50:48.564Z, HTTP 200, 785 categories.
- GET /coins/markets?category=solana-ecosystem, per_page 50, HTTP 200,
  50 Solana ecosystem coins.
- GET GeckoTerminal /networks/solana/trending_pools pages 1, 2, and 3,
  HTTP 200 each, 20 pools per page, merged into 60 unique pools with
  0 duplicates removed. All 60 base tokens carried a mint address and
  48 of 60 carried a coingecko_coin_id.
- Tracked pool reserve USD 85,602,790 across 60 sampled pools, median
  reserve USD 185,562, 24h volume USD 72,861,290, 1,048,948 h24 trades,
  22 pools flagged by basic risk flags, 1 sell heavy pool by the stated
  rule (buy share under 40 percent with at least 100 trades).
- 38 ranked categories. Top 3 identity matches before any drilldown:
  Solana Meme 1 pool, Parody Meme 1 pool, TikTok Meme 2 pools.

## Member identity expansion proof

Minutes later in the same session, category member lists were fetched with
/coins/markets?category=...&per_page=50, the same request the Top coins
drilldown makes, and the ranking was recomputed:

- Meme (meme-token): matched pools 8 before, 13 after, 6 by member
  identity, including CLAUDIA (claudia-2), Fartcoin (fartcoin), and
  dogwifhat (dogwifcoin), each with mint recorded in the match detail.
- Solana Meme (solana-meme-coins): matched pools 8 before, 23 after,
  1 by top 3 identity and 17 by member identity. Keyword matching alone
  had found 8; mint backed member identity found the rest, for example
  TROLL (troll-2, mint 5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2) and
  pippin (pippin, mint Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump).
- Gaming Platform drilldown returned 50 members and 0 member identity
  pools, so expansion does not invent evidence where none exists.

Member identity only applies to categories the visitor drills into, and is
labelled identity-member everywhere, apart from top 3 identity and keyword.

## Method validation on this snapshot

Self checks passed 11/11, including the new checks that identity matches
carry a coin id, weighted matched reserve never exceeds unweighted, tier
agrees with the reserve floor, and delta values are finite or explicitly
new. Weight sensitivity over 68 clean relevant categories, top 10 overlap
against default 55/30/15 weights: activity heavier 9/10, Spearman 0.948;
momentum heavier 8/10, Spearman 0.931; equal thirds 6/10, Spearman 0.86.
Sensitivity check only, not a backtest, not a forecast.

Rotation history needs stored browser snapshots, so this server side run
shows none rather than a fabricated zero history.

Data powered by CoinGecko. On-chain data powered by GeckoTerminal.
Research only, not financial advice.
