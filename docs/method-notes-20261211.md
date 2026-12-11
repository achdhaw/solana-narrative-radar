# Method notes, improvement round 2026-12-11

Baseline before this round: 37 unit tests passing locally, identity matching
limited to category top 3 coin ids, two trending pool pages merged (up to 40
pools), single previous snapshot rotation delta, 7 method self checks.
Published repo and live app still show the earlier build; this round is local
only until the parent publishes once.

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
    112.2 seconds, from the regenerated screenshots. Uploading it and updating
    the Superteam demo field remain open. The current video link stays on
    Superteam until a replacement is verified.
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
- Historical rotation validation (local batch, 2026-12-11 evening, not yet
  published): rank persistence, top 10 overlap, and lagged evidence strength
  versus next score change over browser snapshots, reported only after
  3 snapshots span 1 hour with at least 8 category observations, otherwise
  insufficient history. Descriptive only, no significance test, no causal
  or predictive claim. DOM contract smoke test and CI steps added with it.
