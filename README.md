# Solana Narrative Radar

Long Tail Analytics, Data and Media entry. Solana Narrative Radar ranks Solana relevant narratives from CoinGecko category data, checks breadth across CoinGecko Solana ecosystem coins, maps trending Solana DEX pools to narratives first by token identity (base token mint backed CoinGecko coin id against the category top 3 coin ids, labelled identity, then against up to 50 category member coin ids after a Top coins drilldown, labelled identity-member) and otherwise by pool and base token keywords (labelled keyword), merges three trending pool pages into one deduplicated sample of up to 60 pools, shows pool flow quality (h24 buys, sells, buy share, unique traders, sell heavy and fdv versus reserve flags), compares rotation against previous browser snapshots with entrants, exits, and top 10 persistence, runs method self checks and weight sensitivity on the current snapshot, flags category composition anomalies, separates Solana native, Solana matched, and global context tiers with Solana evidenced narratives listed first by default, states the keyword match reason per matched pool, deduplicates overlapping tokenized categories, offers top coin drilldown per category, and generates a shareable recap with an evidence ledger and JSON or CSV export.

> Repository: https://github.com/achdhaw/solana-narrative-radar
> Live app: https://achdhaw.github.io/solana-narrative-radar/
> The screenshots and the narrated demo video in docs/assets show Public mode with no key. They do not show Analyst data. Analyst access was used only for the dated server side live check in examples/live-check-20261211.md. The 3 screenshots were regenerated on 2026-12-11 from the 2026-12-11 build before the accessibility label batch, screenshots predate that batch and are labelled as such in Public mode with no key, data fetched 2026-12-11T08:54:49.053Z, showing identity matching labels, the three page 60 pool sample, and pool flow columns. The narrated demo video over those screenshots, not a live interaction recording, 112.2 seconds, is in docs/assets/demo-video-final.mp4, uploaded on YouTube Unlisted at https://youtu.be/gjftv-LRPcM , and saved in the Superteam demo field on 2026-12-11. The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission.

![Solana Narrative Radar overview](docs/assets/screenshot-1-overview.png)
![Narrative ranking and breadth](docs/assets/screenshot-2-ranking.png)
![Solana pool context and evidence](docs/assets/screenshot-3-pools.png)

Built for the Long Tail hackathon in December 2026 as a new project for this track. It is not an existing project with a later feature added.

## Demo

Live app: https://achdhaw.github.io/solana-narrative-radar/
Repository: https://github.com/achdhaw/solana-narrative-radar

Final video file: `docs/assets/demo-video-final.mp4` in this repository, under 3 minutes, showing Public mode with no key. Narrated demo video on YouTube: https://youtu.be/gjftv-LRPcM . The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission.

Run locally:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Test

```bash
node --test tests/*.test.js
```

78 unit tests cover a docs stale claim guard (honest screenshot age label, one demo video link across README, checklist, and form, stated test and self check counts matching the code, no stale build or pending wording, no long dash), robustness regressions (stablecoin and wrapped SOL base pools create no narrative evidence, duplicate pools and categories count once, negative pool values never subtract evidence or produce impossible flow shares, corrupted stored snapshots are rejected, repeated categories do not inflate historical validation breadth), scoring, breadth, keyword, top 3 identity, and member identity pool matching, pool page merging, pool quality flags, snapshot rotation delta and history, method validation (13 self checks), weight sensitivity, limited historical rotation validation over stored snapshots, CSV safety, daily return guard calibration counting, a static accessibility and mobile contract (skip link, visible labels, table caption and column scope, score meter, focus visibility, 44px targets, 560px layout, computed colour contrast), and the public versus Pro request builder, including that a visitor key never enters a URL.
CI (`.github/workflows/test.yml`) runs the unit tests plus `node tests/smoke.mjs` (page shell references existing local assets, CoinGecko attribution, no embedded API key), `node tests/dom-smoke.mjs` (every element id app.js asks for exists in index.html, every core and api import resolves, visitor key never persisted), and `node examples/historical-validation.mjs`. The smoke checks use no network, render no page, and make no live data claim.

## How CoinGecko API is used

Data powered by CoinGecko.

- `/coins/categories` is the core narrative dataset. The app filters Solana relevant categories, caps 24h market cap change at plus or minus 15% for scoring, combines momentum, turnover activity, and scale, penalizes moves beyond 20% as possible composition changes, and shows every subscore plus a completeness score.
- `/coins/markets?category=solana-ecosystem` adds Solana breadth: positive share and median change for 24h and 7d, tracked volume, and top mover across 50 coins ordered by volume, excluding stablecoins from breadth.

## How Solana is used

Data by GeckoTerminal in public mode, and by the CoinGecko onchain mirror in optional Pro mode.

Solana trending pools provide read only onchain context: pool address, DEX, base token, reserve, 24h volume, turnover, 24h change, age, risk flags, GeckoTerminal links, and Solscan pool and token links. Three trending pages are merged and deduplicated by pool address, so matching uses up to 60 pools while the table shows the first 20. Pools are matched to narratives first by token identity, the base token mint backed CoinGecko coin id from GeckoTerminal against the category top 3 coin ids from CoinGecko, then against up to 50 category member coin ids once the visitor opens that category drilldown, and otherwise by pool and base token keywords. Every matched pool is labelled identity, identity-member, or keyword, with matched pool count, reserve, and volume shown per narrative and mint plus match type in the CSV and JSON exports. Matching is context, not causal proof. No wallet or transaction is requested.

## Reliability

Each source loads independently with a 12 second timeout. If one source fails, the other panels still render, and if a trending pool page fails the sample is labelled reduced with the page count instead of failing the pool panel. A labelled last good browser cache is used per source when available. No substitute numbers are invented when a source is unavailable. Ranked snapshots are stored in the browser at most every 5 minutes, capped at 12, and ignored after 7 days, so rotation delta and history always state their window and denominator, and a first visit shows no delta rather than a zero delta.

## Limits

Category data is not Solana only, so the product labels it as narrative context and uses Solana ecosystem breadth plus Solana pools as checks. Top 3 identity matching is sparse; member identity widens it to 50 member coin ids but only for categories the visitor drills into, so most matches remain keyword based. Pool flow flags are context from the same payload and do not change scores. Rotation history is browser local, not a CoinGecko historical series. Keyword matching can miss or misclassify pools. Rotation delta only compares two snapshots from the same browser, it is not a historical series. Method self checks and weight sensitivity describe the current snapshot only, they are not a backtest and do not show that scores predict returns. Historical rotation validation is separate and equally limited: over browser stored snapshots it reports rank persistence, top 10 overlap, and the association between evidence strength at one snapshot and the score change to the next, and it refuses to report that association until at least 3 snapshots span 1 hour with at least 8 category observations across at least 8 distinct categories, so repeated observations of a few categories cannot pass as breadth. Stored snapshots are treated as untrusted on the next visit: out of scale scores, duplicate ids or ranks, future timestamps, and snapshots older than 7 days are dropped, never repaired. A new visitor therefore sees insufficient history, which is the honest state. The association is descriptive in a short visitor dependent sample, with no significance test, no causal claim, and no return data. Example output from a labelled illustrative fixture is in examples/historical-validation-20261211.md, generated by examples/historical-validation.mjs. Recorded real data checks are separate, in examples/recorded-validation-20261211.md: guard threshold calibration on a recorded CoinGecko daily SOL, BTC, and ETH series, 364 closes per asset through 2026-12-10, derived aggregates only, plus a comparison of the two recorded 2026-12-11 live snapshots where definitions match, with pool reserve explicitly not compared across different sample sizes. That file reports insufficient history for any lagged association, because only 2 comparable snapshots exist. Solana pool evidence strength is driven mainly by weighted matched Solana pool reserve on a log scale plus the number and quality of matched pools, with a small data sanity part. Global market cap and volume size add nothing to evidence strength, so a large global category with no strong Solana pool scores low. SOL, wrapped SOL, and stablecoin base tokens never match a narrative, by keyword or by identity, using the same stablecoin symbol list as breadth exclusion. Generic meme keywords only match the generic meme category. Meme subcategories such as Chinese Meme, Desci Meme, Commodities Meme, and Country-Themed Meme require a subcategory specific keyword. Solana matched requires at least USD 10,000 of weighted matched reserve; a dust pool stays global context. Scores are deterministic research aids, not financial advice or a forecast.

## Deploy

This is a static site with no build step and no embedded API key. Public mode needs no key. Optional Pro mode lets a visitor paste their own CoinGecko Pro key into the page, held in tab memory only and sent as a header to pro-api.coingecko.com, which raises rate limits and reads the CoinGecko onchain mirror. A dated server side validation with hackathon Analyst access is in examples/live-check-20261211.md. Published as the public GitHub repository https://github.com/achdhaw/solana-narrative-radar with GitHub Pages live at https://achdhaw.github.io/solana-narrative-radar/ . See `docs/submission-checklist.md`.
