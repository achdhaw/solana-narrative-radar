# Superteam form text, Solana Narrative Radar

Project name:
Solana Narrative Radar

Short description:
Ranks Solana relevant narratives from CoinGecko categories, checks breadth across CoinGecko Solana ecosystem coins, maps trending Solana DEX pools to narratives, flags composition anomalies, and exports a recap with an evidence ledger.

GitHub repository:
REPLACE_WITH_PUBLIC_GITHUB_REPO_URL

Live app or demo:
REPLACE_WITH_LIVE_APP_URL

Demo video:
REPLACE_WITH_PUBLIC_VIDEO_URL_ON_YOUTUBE_LOOM_OR_X (listing requirement, viewable by anyone with the link; the local file docs/assets/demo-video.mp4 is only the source to upload)

How CoinGecko API is used:
CoinGecko /coins/categories ranks Solana relevant narratives with capped momentum, turnover activity, scale, anomaly penalty, subscores, and completeness. CoinGecko /coins/markets with category solana-ecosystem adds breadth across 50 Solana ecosystem coins. Optional Pro mode reads the same endpoints plus /onchain/networks/solana/trending_pools on pro-api.coingecko.com with a visitor supplied key in tab memory only. Validated live with hackathon Analyst access on 2026-12-11, 785 categories, 50 Solana coins, 20 trending pools. Data powered by CoinGecko.

How Solana is used:
GeckoTerminal Solana trending pools provide read only pool, DEX, base token, reserve, volume, turnover, age, and risk flags, with Solscan links. Pools are matched to narratives by keywords with matched reserve and volume. No wallet or transaction.

Team X handle:
@DhannyWaluyo

Notes for reviewers:
Static site, no build step, no embedded API key. Public mode needs no key. Optional Pro mode uses a visitor supplied CoinGecko Pro key held in tab memory only, sent as a header, never stored or exported. Run node --test tests/*.test.js for unit tests. Dated live checks are in examples/live-check-20261210.md and examples/live-check-20261211.md, the second validated server side with hackathon Analyst access. Research and paper only, not financial advice.

Final features: Solana native, Solana matched, and global context tiers, deduplicated tokenized categories, keyword pool matching with shared pool weighting and a stated match reason per pool, breadth excluding stablecoins for 24h and 7d, and top coin drilldown per category.
