# Historical validation example output, Solana Narrative Radar, generated locally 2026-12-11, regenerated 2026-12-12

Command: `node examples/historical-validation.mjs`. CI runs the same command so this output cannot silently drift from the code. The fixture is illustrative and labelled as such in the output. It is not live data and not a result for any real category or pool.

```text
Illustrative fixture only, not CoinGecko data and not a market result.
Historical validation, limited descriptive only: 6 snapshots over 10h, mean rank Spearman 0.947, mean top 10 overlap 10/10, evidence strength versus next score change correlation 0.662 over 60 category observations across 12 distinct categories. Association in this short browser local sample is not causal proof and not a forecast.
{
  "snapshots": 6,
  "spanHours": 10,
  "pairs": [
    {
      "from": "2026-12-11T00:00:00.000Z",
      "to": "2026-12-11T02:00:00.000Z",
      "gapHours": 2,
      "common": 12,
      "entrants": 0,
      "exits": 0,
      "spearman": 0.853,
      "topOverlap": 10,
      "meanAbsScoreDelta": 2.15
    },
    {
      "from": "2026-12-11T02:00:00.000Z",
      "to": "2026-12-11T04:00:00.000Z",
      "gapHours": 2,
      "common": 12,
      "entrants": 0,
      "exits": 0,
      "spearman": 0.881,
      "topOverlap": 10,
      "meanAbsScoreDelta": 1.78
    },
    {
      "from": "2026-12-11T04:00:00.000Z",
      "to": "2026-12-11T06:00:00.000Z",
      "gapHours": 2,
      "common": 12,
      "entrants": 0,
      "exits": 0,
      "spearman": 1,
      "topOverlap": 10,
      "meanAbsScoreDelta": 3
    },
    {
      "from": "2026-12-11T06:00:00.000Z",
      "to": "2026-12-11T08:00:00.000Z",
      "gapHours": 2,
      "common": 12,
      "entrants": 0,
      "exits": 0,
      "spearman": 1,
      "topOverlap": 10,
      "meanAbsScoreDelta": 3.61
    },
    {
      "from": "2026-12-11T08:00:00.000Z",
      "to": "2026-12-11T10:00:00.000Z",
      "gapHours": 2,
      "common": 12,
      "entrants": 0,
      "exits": 0,
      "spearman": 1,
      "topOverlap": 10,
      "meanAbsScoreDelta": 3.62
    }
  ],
  "meanSpearman": 0.947,
  "meanTopOverlap": 10,
  "topN": 10,
  "lagged": {
    "observations": 60,
    "distinctCategories": 12,
    "evidenceVsNextScoreDelta": 0.662,
    "scoreVsNextScoreDelta": 0.629
  },
  "verdict": "limited descriptive history, not predictive proof",
  "limits": [
    "Snapshots are browser local and capped at 12 with 7 day pruning, so the window is short and visitor dependent.",
    "Category scores are global CoinGecko context, so score persistence is not Solana return evidence.",
    "Lagged association is descriptive in this sample only, with no significance test and no causal claim.",
    "Trending pool matching is biased to pools that are already active, and keyword matches can misclassify."
  ]
}
Recorded local history check: the dated live checks in examples/ are single snapshots minutes apart, so they are insufficient history for a lagged claim. The app therefore starts from insufficient history for a new visitor.
```
