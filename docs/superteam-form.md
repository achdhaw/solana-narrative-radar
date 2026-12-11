# Superteam form text, Solana Narrative Radar

Project name:
Solana Narrative Radar

Short description:
Ranks Solana relevant narratives from CoinGecko categories, checks breadth across CoinGecko Solana ecosystem coins, maps trending Solana DEX pools to narratives, flags composition anomalies, and exports a recap with an evidence ledger.

GitHub repository:
https://github.com/achdhaw/solana-narrative-radar

Live app or demo:
https://achdhaw.github.io/solana-narrative-radar/

Demo video:
https://youtu.be/tt-Z3D_sNFU
The local source file is docs/assets/demo-video.mp4, showing Public mode with no key. The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission.

How CoinGecko API is used:
CoinGecko /coins/categories ranks Solana relevant narratives with capped momentum, turnover activity, scale, anomaly penalty, subscores, and completeness. CoinGecko /coins/markets with category solana-ecosystem adds breadth across 50 Solana ecosystem coins. Optional Pro mode reads the same endpoints plus /onchain/networks/solana/trending_pools on pro-api.coingecko.com with a visitor supplied key in tab memory only. Validated live with hackathon Analyst access on 2026-12-11, 785 categories, 50 Solana coins, 20 trending pools. Data powered by CoinGecko.

How Solana is used:
GeckoTerminal Solana trending pools provide read only pool, DEX, base token, reserve, volume, turnover, age, and risk flags, with Solscan links. Pools are matched to narratives by keywords with matched reserve and volume. Generic meme keywords only match the generic meme category; meme subcategories require a subcategory specific keyword. Solana matched requires at least USD 10,000 of weighted matched reserve. Solana pool evidence strength comes mainly from matched reserve and pool quality, not global market cap or volume. No wallet or transaction.

Team X handle:
@DhannyWaluyo

Notes for reviewers:
Static site, no build step, no embedded API key. Public mode needs no key. Optional Pro mode uses a visitor supplied CoinGecko Pro key held in tab memory only, sent as a header, never stored or exported. Run node --test tests/*.test.js for the 27 unit tests. Screenshots and the demo video show Public mode with no key, not Analyst data; Analyst access was used only for the dated server side live check. The 3 screenshots were regenerated on 2026-12-11 from the current build in Public mode with no key. The narrated demo video is on YouTube and the Superteam demo field points to it. Narrated demo video on YouTube: https://youtu.be/tt-Z3D_sNFU . The entry was submitted on Superteam on 2026-12-11 and shows Edit Submission. Dated live checks are in examples/live-check-20261210.md and examples/live-check-20261211.md, the second validated server side with hackathon Analyst access. Research and paper only, not financial advice.

Final features: Solana native, Solana matched, and global context tiers, deduplicated tokenized categories, keyword pool matching with shared pool weighting and a stated match reason per pool, breadth excluding stablecoins for 24h and 7d, and top coin drilldown per category.
