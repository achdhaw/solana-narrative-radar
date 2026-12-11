# Recorded real data validation, Solana Narrative Radar, 2026-12-11

This file is not a fixture. It reports two checks on real recorded CoinGecko
data, with timestamps, sources, sample sizes, and limits. It is descriptive
only. It is not a backtest of narrative scores, not causal proof, and not a
forecast. No raw dataset rows are copied into this repository. Only derived
aggregates are reported, with attribution. Data powered by CoinGecko.

## Check 1, guard calibration on a recorded daily price series

Source: CoinGecko market chart daily series fetched server side on
2026-12-11 between 13:00 and 13:01 WIB with hackathon Analyst access held in
a secure vault, the same access class as examples/live-check-20261211.md.
The key is not in this repository. Assets: SOL, BTC, ETH.

Sample rule, stated before the numbers: daily close points from
2025-12-12T00:00:00Z through 2026-12-10T00:00:00Z, 364 closes and 363 daily
returns per asset. The 2026-12-11 points are excluded, because that day had
not closed at fetch time. The running intraday point is excluded too.

Computed with dailyReturnGuardStats in src/core.js, which is unit tested for
its counting and for refusing series under 30 returns. The same function on
this recorded series gives:

| Asset | Returns | Positive share | Median daily | Stdev daily | Min daily | Max daily | Beyond 15 percent cap | Beyond 20 percent anomaly | Lag 1 autocorrelation |
|---|---|---|---|---|---|---|---|---|---|
| SOL | 363 | 47.9 percent | minus 0.079 percent | 3.322 percent | minus 16.36 percent | plus 11.27 percent | 1 of 363, 0.28 percent | 0 of 363 | 0.010 |
| BTC | 363 | 48.2 percent | minus 0.073 percent | 2.517 percent | minus 14.22 percent | plus 11.94 percent | 0 of 363 | 0 of 363 | 0.065 |
| ETH | 363 | 49.3 percent | minus 0.011 percent | 3.210 percent | minus 14.91 percent | plus 17.50 percent | 1 of 363, 0.28 percent | 0 of 363 | 0.007 |

Reading, with limits:

- The scoring cap at plus or minus 15 percent would rarely bind on a major
  asset daily move in this recorded year, 1 day in 363 for SOL. The 20
  percent composition anomaly threshold never fired for SOL, BTC, or ETH.
  That supports using 20 percent as a composition suspect flag rather than a
  normal market move, for majors. It does not prove the same for small
  categories, whose market cap can jump when constituents change, which is
  exactly why the flag says verify before use.
- Lag 1 autocorrelation of daily returns is near zero for all three assets
  in this sample, 0.010 for SOL. Yesterday direction carried almost no
  linear information about today direction here. That is a reason the app
  reports rotation as context and refuses a predictive claim, not evidence
  that scores predict anything.
- Price series alone cannot validate narrative ranking, because category
  score history is not in this dataset. Anyone claiming score validation
  from this file would be overstating it.

## Check 2, two recorded live snapshots compared where comparable

Sources: examples/live-check-20261211.md, public mode rerun fetched
2026-12-11T05:50:24Z, and examples/live-check-20261211-calibration.md,
public mode fetched 2026-12-11T08:48:15Z. Both ranked with src/core.js from
CoinGecko categories, CoinGecko Solana ecosystem markets, and GeckoTerminal
Solana trending pools. Span: 2 hours 58 minutes. Only 2 snapshots, so by the
app own guard, at least 3 snapshots spanning 1 hour with at least 8 lagged
category observations, this is insufficient history for any lagged
association. No correlation is reported.

Comparable fields, same definition in both checks:

- Solana ecosystem breadth, 50 coins ordered by volume, stablecoins
  excluded, denominator 44 both times: 9 of 44 positive in 24h at 05:50Z,
  8 of 44 at 08:48Z. Change: minus 1 coin.
- Median 24h change of that set: minus 3.37 percent, then minus 2.67
  percent. Change: plus 0.70 percentage points, still negative. Breadth
  stayed weak in both snapshots, and the recap said so both times.
- Median 7d change: minus 8.30 percent, then minus 7.82 percent.
- Solana evidenced leader changed: Solana Meme, Solana native, score 46.1
  of 100 at 05:50Z, then Infrastructure, Solana matched, score 47.1 of 100
  at 08:48Z. Leader turnover inside 3 hours is itself a caution against
  treating one snapshot ranking as durable.
- Global context leader changed too: Yield Aggregator 74.5 of 100, then
  Remora Markets Tokenized rStocks 73.1 of 100, both with no Solana pool
  evidence claimed.

Not comparable, and therefore not compared:

- Tracked pool reserve: USD 4,851,889 over the first trending page sample at
  05:50Z versus USD 36,585,604 over 40 pools from two pages at 08:48Z. The
  sample definition changed, so the difference is a sampling artifact, not
  pool growth. The later three page sample in
  examples/live-check-20261211-round2.md, USD 85,602,790 over 60 pools at
  2026-12-11T08:50:48Z, is likewise a wider sample, not growth in 2 minutes.

## What would make this stronger before the deadline

- A third recorded snapshot with the same three page pool sample and the
  same breadth definition, at least 1 hour after the round 2 check, would
  let the historical validation guard report a limited descriptive lagged
  association over real recorded snapshots instead of only a fixture.
- Until then, the honest state is: guard thresholds calibrated on a real
  recorded year, breadth and leader turnover observed across two real
  recorded snapshots, lagged score association still insufficient history.

Research only, not financial advice. Data powered by CoinGecko. On-chain
data powered by GeckoTerminal.
