# Submission checklist, Solana Narrative Radar

Track: Long Tail Analytics, Data and Media
Listing: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/
Deadline: 15 December 2026 23:59 UTC, 16 December 2026 06:59 WIB.

## Ready in this folder

- [x] Static app, no build step, no embedded API key. Public mode needs no key, optional Pro mode uses a visitor supplied key in tab memory only.
- [x] Analyst access live validation dated 2026-12-11 in `examples/live-check-20261211.md`, endpoints and limits stated, no key recorded.
- [x] README with CoinGecko usage, Solana usage, limits, deploy steps, and screenshots.
- [x] Unit tests in `tests/core.test.js`, `tests/api.test.js`, `tests/validation.test.js`, `tests/accessibility.test.js`, `tests/docs-guard.test.js`, and `tests/robustness.test.js`, 78 tests passing with `node --test tests/*.test.js`, plus `node tests/smoke.mjs` and `node tests/dom-smoke.mjs`. CI in `.github/workflows/test.yml` runs all of them and the historical validation example. Batch of 2026-12-11 evening published as commit b04b12b, 12 files, CI and Pages verified, live app loaded.
- [x] Live check examples with timestamps in `examples/live-check-20261210.md`, `examples/live-check-20261211.md`, and `examples/live-check-20261211-calibration.md` and `examples/live-check-20261211-round2.md` (member identity expansion, three page pool sample, pool quality, 11 method self checks). Method analyses for round 2 are in `docs/method-notes-20261211.md`.
- [x] Three real browser screenshots in `docs/assets/screenshot-*.png`.
- [x] Final UI demo video under 3 minutes in `docs/assets/demo-video-final.mp4`, 112.2 seconds, uploaded on YouTube Unlisted at https://youtu.be/gjftv-LRPcM and saved in the Superteam demo field on 2026-12-11.
- [x] Attribution: Data powered by CoinGecko. On-chain data powered by GeckoTerminal in app, README, recap, and exports.
- [x] Form text ready to copy in `docs/superteam-form.md`.
- [x] Recorded real data validation in `examples/recorded-validation-20261211.md`: guard calibration on a recorded CoinGecko daily series, derived aggregates only, and a two snapshot comparison with non comparable pool reserve explicitly excluded. Lagged association stays insufficient history.
- [x] Accessibility and mobile contract tests in `tests/accessibility.test.js`, skip link, visible labels, table caption and scope, score meter, focus, touch targets, small screen layout, computed contrast.
- [x] Limited historical rotation validation in `src/core.js`, wired into recap, evidence panel, and JSON export, with insufficient history refusal and labelled illustrative example output in `examples/historical-validation-20261211.md`.
- [x] Robustness batch 2026-12-12: stablecoin and wrapped SOL base pools create no narrative evidence, duplicate pools and categories count once, negative pool values count as zero, corrupted stored snapshots are rejected, historical validation requires 8 distinct categories behind its 8 observations, CSV keeps negative numbers numeric, method self checks expanded to 13, docs guard pins stated test and self check counts to the code. Regression tests in `tests/robustness.test.js`, method notes in `docs/method-notes-20261211.md`.

- [x] The 3 screenshots were regenerated on 2026-12-11 from the 2026-12-11 build before the accessibility label batch, screenshots predate that batch and are labelled as such in Public mode with no key and no personal data, data fetched 2026-12-11T08:54:49.053Z, collapsed optional key panel visible, identity matching labels, three page 60 pool sample, and pool flow columns shown. The demo video over 2026-12-11 screenshots shows Public mode with no key from the regenerated screenshots. Neither shows Analyst data; Analyst access was used only for the dated server side live check in examples/live-check-20261211.md.
- [x] Final video uploaded, https://youtu.be/gjftv-LRPcM , Superteam demo field updated and saved on 2026-12-11. No duplicate submission. The video is built from 2026-12-11 screenshots before the accessibility label batch, it is not a live interaction recording, and the docs say so.
- [x] Public repo published: https://github.com/achdhaw/solana-narrative-radar
- [x] GitHub Pages live app published: https://achdhaw.github.io/solana-narrative-radar/
- [x] Narrated demo video on YouTube: https://youtu.be/gjftv-LRPcM . Entry submitted on Superteam on 2026-12-11, Edit Submission shown.

## Parent publish steps, exact

1. Done: public GitHub repository https://github.com/achdhaw/solana-narrative-radar exists for this folder only. Do not reuse the AI Agents repo.
2. Done: GitHub Pages live app https://achdhaw.github.io/solana-narrative-radar/ is published. Keep it in sync with this folder after every change and confirm live data loads.
3. Screenshots were regenerated on 2026-12-11 from the 2026-12-11 build before the accessibility label batch, screenshots predate that batch in Public mode with no key, data fetched 2026-12-11T08:54:49.053Z. Final UI demo video is uploaded at https://youtu.be/gjftv-LRPcM and the Superteam demo field points to it, verified 2026-12-11.
4. If a regenerated demo video replaces the current one, publish it on YouTube, Loom, or X and update docs/superteam-form.md plus the Superteam demo field with that public link. Current demo: https://youtu.be/gjftv-LRPcM
5. Done: submitted on 2026-12-11, Edit Submission shown. Before the deadline, push local changes, verify Pages, then use Edit Submission only if a form field changed.
6. After any edit, verify Edit Submission still shows and record the row in the Serah Terima Muse tab and sync the dashboard.

## Do not

- Do not put any API key, wallet, seed phrase, or credential in the repo or form.
- Do not claim profit, forecast, or causal proof.
