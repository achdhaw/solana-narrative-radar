# Solana Narrative Radar

Long Tail Analytics, Data and Media entry. Solana Narrative Radar ranks Solana relevant narratives from CoinGecko category data, checks breadth across CoinGecko Solana ecosystem coins, maps trending Solana DEX pools to narratives by pool and base token keywords, flags category composition anomalies, separates Solana native, Solana matched, and global context tiers with Solana evidenced narratives listed first by default, states the keyword match reason per matched pool, deduplicates overlapping tokenized categories, offers top coin drilldown per category, and generates a shareable recap with an evidence ledger and JSON or CSV export.

> Repository: https://github.com/achdhaw/solana-narrative-radar
> Live app: https://achdhaw.github.io/solana-narrative-radar/
> The screenshots and the narrated demo video in docs/assets show Public mode with no key. They do not show Analyst data. Analyst access was used only for the dated server side live check in examples/live-check-20261211.md. Narrated demo video on YouTube: https://youtu.be/tt-Z3D_sNFU . The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission. The 3 screenshots were regenerated on 2026-12-11 from the current local build in Public mode with no key, data fetched 2026-12-11T07:50:19.786Z, and show the collapsed optional key panel and current evidence wording. The narrated demo video was published on YouTube and the Superteam demo field was updated to that link on 2026-12-11.

![Solana Narrative Radar overview](docs/assets/screenshot-1-overview.png)
![Narrative ranking and breadth](docs/assets/screenshot-2-ranking.png)
![Solana pool context and evidence](docs/assets/screenshot-3-pools.png)

Built for the Long Tail hackathon in December 2026 as a new project for this track. It is not an existing project with a later feature added.

## Demo

Live app: https://achdhaw.github.io/solana-narrative-radar/
Repository: https://github.com/achdhaw/solana-narrative-radar

Video file: `docs/assets/demo-video.mp4` in this repository, under 3 minutes, showing Public mode with no key. Narrated demo video on YouTube: https://youtu.be/tt-Z3D_sNFU . The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission.

Run locally:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Test

```bash
node --test tests/*.test.js
```

27 tests cover scoring, breadth, pool matching, CSV safety, and the public versus Pro request builder, including that a visitor key never enters a URL.

## How CoinGecko API is used

Data powered by CoinGecko.

- `/coins/categories` is the core narrative dataset. The app filters Solana relevant categories, caps 24h market cap change at plus or minus 15% for scoring, combines momentum, turnover activity, and scale, penalizes moves beyond 20% as possible composition changes, and shows every subscore plus a completeness score.
- `/coins/markets?category=solana-ecosystem` adds Solana breadth: positive share and median change for 24h and 7d, tracked volume, and top mover across 50 coins ordered by volume, excluding stablecoins from breadth.

## How Solana is used

Data by GeckoTerminal in public mode, and by the CoinGecko onchain mirror in optional Pro mode.

Solana trending pools provide read only onchain context: pool address, DEX, base token, reserve, 24h volume, turnover, 24h change, age, risk flags, GeckoTerminal links, and Solscan pool and token links. Pools are matched to narratives by pool and base token keywords, with matched pool count, reserve, and volume shown per narrative. Matching is context, not causal proof. No wallet or transaction is requested.

## Reliability

Each source loads independently with a 12 second timeout. If one source fails, the other panels still render. A labelled last good browser cache is used per source when available. No substitute numbers are invented when a source is unavailable.

## Limits

Category data is not Solana only, so the product labels it as narrative context and uses Solana ecosystem breadth plus Solana pools as checks. Keyword matching can miss or misclassify pools. Solana pool evidence strength is driven mainly by weighted matched Solana pool reserve on a log scale plus the number and quality of matched pools, with a small data sanity part. Global market cap and volume size add nothing to evidence strength, so a large global category with no strong Solana pool scores low. Generic meme keywords only match the generic meme category. Meme subcategories such as Chinese Meme, Desci Meme, Commodities Meme, and Country-Themed Meme require a subcategory specific keyword. Solana matched requires at least USD 10,000 of weighted matched reserve; a dust pool stays global context. Scores are deterministic research aids, not financial advice or a forecast.

## Deploy

This is a static site with no build step and no embedded API key. Public mode needs no key. Optional Pro mode lets a visitor paste their own CoinGecko Pro key into the page, held in tab memory only and sent as a header to pro-api.coingecko.com, which raises rate limits and reads the CoinGecko onchain mirror. A dated server side validation with hackathon Analyst access is in examples/live-check-20261211.md. Published as the public GitHub repository https://github.com/achdhaw/solana-narrative-radar with GitHub Pages live at https://achdhaw.github.io/solana-narrative-radar/ . See `docs/submission-checklist.md`.
