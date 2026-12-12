# Superteam form text, Solana Narrative Radar

Project name:
Solana Narrative Radar

Short description:
Ranks Solana relevant narratives from CoinGecko categories, checks breadth across CoinGecko Solana ecosystem coins, maps trending Solana DEX pools to narratives by token identity (top 3 or category member) or keywords, flags composition anomalies and pool flow quality, tracks rotation against previous browser snapshots, and exports a recap with an evidence ledger.

GitHub repository:
https://github.com/achdhaw/solana-narrative-radar

Live app or demo:
https://achdhaw.github.io/solana-narrative-radar/

Demo video:
https://youtu.be/gjftv-LRPcM
The final local source file is docs/assets/demo-video-final.mp4, 112.2 seconds, uploaded on YouTube Unlisted at the link above and saved in the Superteam demo field on 2026-12-11. It is narrated over 2026-12-11 screenshots before the accessibility label batch showing Public mode with no key, it is not a live interaction recording. The earlier local file docs/assets/demo-video.mp4 is kept as history only. The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission.

How CoinGecko API is used:
CoinGecko /coins/categories ranks Solana relevant narratives with capped momentum, turnover activity, scale, anomaly penalty, subscores, and completeness. CoinGecko /coins/markets with category solana-ecosystem adds breadth across 50 Solana ecosystem coins. Optional Pro mode reads the same endpoints plus /onchain/networks/solana/trending_pools on pro-api.coingecko.com with a visitor supplied key in tab memory only. Validated live with hackathon Analyst access on 2026-12-11, 785 categories, 50 Solana coins, and 20 trending pools in that dated check. The current app merges three trending pool pages into a sample of up to 60 unique pools, verified in examples/live-check-20261211-round2.md. Data powered by CoinGecko.

How Solana is used:
GeckoTerminal Solana trending pools, three pages merged and deduplicated by pool address (up to 60 pools), provide read only pool, DEX, base token, reserve, volume, turnover, age, h24 buy and sell flow, unique traders, and risk flags, with Solscan links. Pools are matched to narratives first by token identity, the base token mint backed CoinGecko coin id against the category top 3 coin ids, labelled identity, then against up to 50 category member coin ids after a Top coins drilldown, labelled identity-member, and otherwise by keywords, labelled keyword, with matched reserve and volume. In the 2026-12-11 round 2 live check, Solana Meme matched pools rose from 8 to 23 after member identity, 17 of them by member identity. Generic meme keywords only match the generic meme category; meme subcategories require a subcategory specific keyword. SOL, wrapped SOL, and stablecoin base tokens never match a narrative, by keyword or by identity. Solana matched requires at least USD 10,000 of weighted matched reserve. Solana pool evidence strength comes mainly from matched reserve and pool quality, not global market cap or volume. No wallet or transaction.

Team X handle:
@DhannyWaluyo

Notes for reviewers:
Static site, no build step, no embedded API key. Public mode needs no key. Optional Pro mode uses a visitor supplied CoinGecko Pro key held in tab memory only, sent as a header, never stored or exported. Run node --test tests/*.test.js for the 78 unit tests, plus node tests/dom-smoke.mjs for the DOM contract check. Historical rotation validation over browser snapshots reports rank persistence and lagged evidence association only after 3 snapshots span 1 hour with at least 8 lagged category observations across at least 8 distinct categories, otherwise insufficient history, with no predictive claim. Recorded real data checks are in examples/recorded-validation-20261211.md, guard calibration on a recorded CoinGecko daily series with derived aggregates only, and a comparison of two recorded live snapshots where definitions match. Screenshots and the demo video show Public mode with no key, not Analyst data; Analyst access was used only for the dated server side live check. The 3 screenshots were regenerated on 2026-12-11 from the 2026-12-11 build before the accessibility label batch, screenshots predate that batch in Public mode with no key, data fetched 2026-12-11T08:54:49.053Z. The narrated demo video over those screenshots is in docs/assets/demo-video-final.mp4, uploaded on YouTube Unlisted at https://youtu.be/gjftv-LRPcM , and the Superteam demo field points to it, verified 2026-12-11. The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission. Dated live checks are in examples/live-check-20261210.md and examples/live-check-20261211.md, the second validated server side with hackathon Analyst access. Research and paper only, not financial advice.

Final features: Solana native, Solana matched, and global context tiers, deduplicated tokenized categories, top 3 identity, member identity, and keyword pool matching with shared pool weighting and a stated match reason per pool, three page trending pool sample deduplicated by pool address, pool flow quality flags, rotation delta and history against previous browser snapshots with stated windows, 13 method self checks and weight sensitivity on the current snapshot, breadth excluding stablecoins for 24h and 7d, and top coin drilldown per category that also expands identity matching. Latest dated live check: examples/live-check-20261211-round2.md.
