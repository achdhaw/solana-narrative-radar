# Method notes, improvement round 2026-12-11

Baseline before this round: 37 unit tests passing locally, identity matching
limited to category top 3 coin ids, two trending pool pages merged (up to 40
pools), single previous snapshot rotation delta, 7 method self checks.
This round was published on 2026-12-11 evening as commit b04b12b, 12 files,
CI and GitHub Pages verified, live app loaded.

## Analyses run before changing code (40)

Identity and matching:
1. Top 3 identity coverage is sparse by construction, most pools stay keyword.
2. GeckoTerminal base token records carry mint plus coingecko_coin_id, so
   identity can be widened without new data sources.
3. CoinGecko category drilldown (/coins/markets?category=...) returns member
   coin ids; 50 members per category is one extra request only on user click.
4. Member identity must be labelled apart from top 3 identity so evidence
   strength claims stay honest about coverage.
5. SOL and stablecoin base tokens must stay excluded even in member lists,
   because solana and usdc appear in many categories.
6. Re-ranking after drilldown must not fabricate a delta; existing delta is
   reattached by category id, snapshot is not rewritten by a click.
7. Member ids are session state only, never stored with any key.
8. Keyword fallback stays for pools whose token has no coingecko_coin_id
   (about a quarter of sampled base tokens in the calibration run).
9. Match reasons must state the identity source, top3 or member.
10. CSV and JSON must carry the new match type without breaking old columns.

Pool sample:
11. GeckoTerminal trending page 3 returned HTTP 200 with 20 pools in a live
    public check on 2026-12-11, so a three page sample (up to 60 pools) is
    feasible in public mode.
12. Three requests stay well inside public rate limits for a manual refresh.
13. Each page must fail independently; a missing page labels the sample
    reduced, never fails the panel.
14. Deduplication by pool address already handles page overlap.
15. Table still shows first 20; matching and summary use the full sample.
16. Wider sample raises keyword false positive risk, which is why identity
    labelling and shared pool weighting matter more, not less.
17. Reserve concentration: top pools dominate tracked reserve, so median
    reserve is a useful extra summary next to the total.

Pool quality:
18. Pool payload already carries transactions h24 buys, sells, buyers,
    sellers, unique traders; unused until now.
19. Buy share with a minimum transaction count avoids noise on quiet pools.
20. Sell heavy flow (buy share under 40 percent with at least 100 trades)
    is a context flag, not a sell signal.
21. fdv_usd versus reserve ratio flags thin backing; ratio above 50 with
    reserve under USD 50,000 is the conservative flag used here.
22. Unique traders per pool is a breadth check against wash style volume.
23. Quality flags must not change scores silently; they are displayed and
    counted, evidence strength formula is unchanged this round.

Rotation history:
24. Single snapshot delta cannot show persistence; a capped history of up to
    12 snapshots in the same browser can.
25. History appends at most every 5 minutes and prunes after 7 days, same
    guards as the single snapshot.
26. Entrants and exits versus the previous snapshot are more informative
    than score delta alone for rotation.
27. Top 10 persistence across stored snapshots states its denominator.
28. History is browser local and labelled as such; it is not a historical
    series from CoinGecko and must not be sold as one.
29. Malformed or future history entries are dropped, never repaired.
30. Recap gains one history line only when history exists.

Validation:
31. Self checks can verify identity matches carry a coin id.
32. Weighted matched reserve must never exceed unweighted matched reserve.
33. Tier labels must agree with the reserve floor rule on every row.
34. Delta values, when present, must be finite or explicitly new.
35. Weight sensitivity stays a sensitivity check, not a backtest; wording
    is kept in UI, README, and form.

Product and submission:
36. Static site, no build, no embedded key, visitor Pro key in tab memory
    only; all new features keep that contract.
37. Screenshots were regenerated from the 2026-12-11 build before the accessibility label batch, screenshots predate that batch in Public mode on
    2026-12-11, data fetched 2026-12-11T08:54:49.053Z, and published with
    the repo (commit f282119, GitHub Pages live verified 2026-12-11).
38. Final UI demo video is built locally at docs/assets/demo-video-final.mp4,
    112.2 seconds, from the regenerated screenshots. It is uploaded at
    https://youtu.be/gjftv-LRPcM and the Superteam demo field was updated
    and verified on 2026-12-11.
39. No profit, forecast, or causal claims added anywhere.
40. Deadline 16 December 2026 06:59 WIB. Any further change ships as one
    tested batch: local tests, publish, Pages and live verification, then
    Edit Submission only if a form field changed.

## Implemented this round

- Member identity matching: drilldown loads up to 50 category member coin
  ids, re-ranks, and labels matches identity (top 3) or identity-member.
- Three page trending pool sample, up to 60 unique pools, per page failure
  labelled reduced.
- Pool quality: h24 buy share, trade count, unique traders, sell heavy and
  fdv versus reserve flags, median reserve in the summary.
- Rotation history: up to 12 browser snapshots, entrants, exits, top 10
  persistence, recap and export fields.
- Method self checks expanded from 7 to 11.
- Historical rotation validation (batch of 2026-12-11 evening, published
  as commit b04b12b): rank persistence, top 10 overlap, and lagged evidence strength
  versus next score change over browser snapshots, reported only after
  3 snapshots span 1 hour with at least 8 category observations, otherwise
  insufficient history. Descriptive only, no significance test, no causal
  or predictive claim. DOM contract smoke test and CI steps added with it.

## Robustness round 2026-12-12

Probing the published build with malformed and adversarial input found
defects the earlier rounds had stated as intent but not fully enforced.
Each one is fixed in code and pinned by a regression test in
`tests/robustness.test.js`, 78 unit tests total, method self checks
expanded from 11 to 13.

- Analysis 5 above said SOL and stablecoin base tokens must stay excluded,
  but only SOL, USDC, and USDT were. A PYUSD base pool matched Payment
  Solutions through the keyword usd and through identity, and a wrapped
  SOL pool matched Solana Ecosystem. The exclusion now covers wrapped SOL
  and the same stablecoin symbol list breadth exclusion uses, by keyword
  and by identity, and the payment keywords usd and stable are removed.
- Duplicate pool records and duplicate category ids counted more than
  once in matched pool counts. Ranking now keeps the first occurrence of
  each, and a self check pins one pool record per category.
- Negative reserve, volume, buy, sell, trader, and fdv values produced
  negative matched evidence, negative turnover, and buy shares outside
  0 to 1. Malformed values now count as zero or null, never subtract.
- Stored snapshots are untrusted on the next visit, but scores of 999,
  rank 0, and duplicate ids or ranks passed validation, and historical
  validation accepted future dated snapshots. Snapshot validation now
  enforces the 0 to 100 scale, positive integer ranks, and unique ids and
  ranks, and the live app passes a clock so future or older than 7 day
  snapshots drop before any association is reported.
- Historical validation breadth could be faked by repetition: 4 categories
  over 2 snapshot pairs produced 8 observations and a sufficient verdict.
  It now also requires at least 8 distinct categories, and reports the
  distinct count next to the observation count.
- Spearman rank correlation used the classic d squared formula, which
  overstates correlation when stored ranks tie. It is now the Pearson
  correlation of the rank values, identical when ranks are untied.
- CSV export prefixed negative numbers with a quote, turning them into
  text, while a formula after leading spaces or a tab passed through.
  Numbers now export as numbers and whitespace prefixed formulas are
  neutralized.
- The app could let a slower earlier load overwrite a newer one, trusted
  cached payloads without the shape check fresh payloads get, and would
  throw if a pool payload carried a non array included field. Loads are
  sequence guarded, cache passes the same validation, and included is
  only read when it is an array.
- The docs guard now counts the test files and reads the self check total
  from the code, so a stated count in README, checklist, form, or demo
  script cannot silently go stale again.

Limits unchanged: this round hardens method integrity, it does not add
live data, a live interaction video, or independent user testing, and it
makes no predictive claim.
