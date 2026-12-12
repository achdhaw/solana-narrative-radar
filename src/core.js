export const RELEVANT = [
  "solana", "defi", "decentralized-finance", "artificial-intelligence", "ai-",
  "depin", "gaming", "meme", "real-world-assets", "rwa", "payments",
  "liquid-staking", "decentralized-exchange", "lending", "perpetuals",
  "tokenized", "infrastructure", "oracle", "yield"
];

// Generic meme keywords only ever match the generic meme category (and the
// Solana meme category). A meme subcategory such as Chinese Meme or Desci
// Meme must match a keyword specific to that subcategory, listed below, so a
// generic meme pool can never create Solana evidence for every subcategory.
const MEME_GENERIC_KEYWORDS = ["meme", "doge", "pepe", "bonk", "wif", "popcat", "cat", "dog", "frog", "inu", "trump", "ai16z"];
const MEME_SUBCATEGORY_KEYWORDS = [
  [/chinese|china/i, ["chinese", "china", "panda", "dragon"]],
  [/desci|decentralized.science/i, ["desci", "science", "bio", "lab", "research", "cure", "dna"]],
  [/commodit/i, ["commodity", "commodities", "gold", "silver", "oil", "wheat", "copper", "coffee"]],
  [/country/i, ["country", "usa", "america", "india", "japan", "korea", "brazil", "france", "germany", "italy", "spain", "canada", "mexico", "turkey", "indonesia"]],
  [/political|politic|election/i, ["trump", "biden", "maga", "election", "president", "political"]],
  [/animal|pet/i, ["cat", "dog", "frog", "popcat", "bonk", "wif", "doge", "inu", "panda"]],
  [/celebrity|famous/i, ["celebrity", "star", "famous"]],
  [/sports?/i, ["sport", "sports", "football", "soccer", "basketball"]],
  [/anime/i, ["anime", "manga", "kawaii"]],
  [/food/i, ["food", "pizza", "burger", "sushi", "ramen"]]
];
const MEME_GENERIC_TOKENS = new Set(["meme", "memes", "token", "tokens", "coin", "coins", "solana", "themed", "theme"]);
export function isMemeSubcategory(category) {
  const tokens = `${category?.id || ""} ${category?.name || ""}`.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.includes("meme") && tokens.some((token) => !MEME_GENERIC_TOKENS.has(token));
}
function memeKeywordsFor(category) {
  if (!isMemeSubcategory(category)) return MEME_GENERIC_KEYWORDS;
  const label = `${category?.id || ""} ${category?.name || ""}`;
  const specific = MEME_SUBCATEGORY_KEYWORDS.filter(([pattern]) => pattern.test(label)).flatMap(([, words]) => words);
  if (specific.length) return specific;
  // Unknown subcategory: only the qualifier words themselves count, never
  // the generic meme keywords.
  return label.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token && !MEME_GENERIC_TOKENS.has(token));
}

const NARRATIVE_KEYWORDS = [
  [/artificial|ai/i, ["ai", "agent", "gpt", "neural", "compute", "render", "gpu"]],
  [/depin/i, ["depin", "helium", "hivemapper", "iot", "wireless", "sensor"]],
  [/gaming/i, ["game", "gaming", "play", "quest", "metaverse"]],
  [/real.world|rwa|tokenized/i, ["rwa", "real", "estate", "treasury", "gold", "stock"]],
  [/liquid.staking|staking/i, ["stake", "staking", "msol", "jitosol", "bsol", "lst"]],
  [/decentralized.exchange|dex/i, ["swap", "dex", "amm", "raydium", "orca", "jupiter", "jup"]],
  [/lending|yield/i, ["lend", "yield", "vault", "kamino", "marginfi"]],
  [/perpetual/i, ["perp", "perpetual", "drift", "futures"]],
  [/payment/i, ["pay", "payment"]],
  [/oracle/i, ["oracle", "pyth", "switchboard"]],
  [/infrastructure/i, ["infra", "rpc", "node", "bridge", "wormhole"]],
  [/defi|decentralized.finance/i, ["defi", "swap", "lend", "yield", "vault", "perp"]],
  [/solana/i, ["sol", "solana"]]
];

const NON_SOLANA_CHAINS = ["robinhood","ethereum","bnb","arbitrum","polygon","avalanche","aptos","tron","bitcoin","base","sui","near","cardano","polkadot","cosmos","ton","sei","mantle","scroll","linea","zksync","starknet","optimism","fantom","harmony","celo","algorand","tezos","near-protocol"];
export function isRelevantCategory(category) {
  const haystack = `${category?.id || ""} ${category?.name || ""}`.toLowerCase();
  const tokens = haystack.split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.includes("solana") && NON_SOLANA_CHAINS.some((term) => tokens.includes(term))) return false;
  if (!tokens.includes("solana") && ["bridged","stablecoin","stablecoins","dai","usdc","usdt"].some((term) => tokens.includes(term))) return false;
  return RELEVANT.some((term) => tokens.includes(term) || haystack.includes(term.replaceAll("-", " ")));
}

export function num(value) {
  if (value === null || value === undefined || value === "") return NaN;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}
export const DEFAULT_WEIGHTS = { momentum: 55, activity: 30, scale: 15 };
export function scoreBreakdown(category, weights = DEFAULT_WEIGHTS) {
  const change = num(category?.market_cap_change_24h);
  const marketCap = num(category?.market_cap);
  const volume = num(category?.volume_24h);
  if (![change, marketCap, volume].every(Number.isFinite) || marketCap <= 0 || volume < 0) return null;
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  if (![w.momentum, w.activity, w.scale].every((v) => Number.isFinite(v) && v >= 0)) return null;
  const cappedChange = Math.max(-15, Math.min(15, change));
  const turnover = volume / marketCap;
  const momentum = ((cappedChange + 15) / 30) * w.momentum;
  const activity = Math.min(1, Math.log10(1 + turnover * 100) / 2) * w.activity;
  const scale = Math.min(1, Math.max(0, (Math.log10(marketCap) - 7) / 5)) * w.scale;
  const anomalyPenalty = Math.abs(change) > 20 ? 18 : 0;
  const total = Math.max(0, Math.min(100, momentum + activity + scale - anomalyPenalty));
  const round = (v) => Math.round(v * 10) / 10;
  return { momentum: round(momentum), activity: round(activity), scale: round(scale), anomalyPenalty, total: round(total), turnover };
}

export function rotationScore(category) {
  return scoreBreakdown(category)?.total ?? null;
}

export function categorySignal(category) {
  const change = num(category?.market_cap_change_24h);
  if (!Number.isFinite(change)) return "Data missing";
  if (Math.abs(change) > 20) return "Composition anomaly, verify before use";
  if (change >= 3) return "Leading";
  if (change >= 0.5) return "Improving";
  if (change <= -3) return "Lagging";
  if (change <= -0.5) return "Cooling";
  return "Flat";
}

export function completenessFor(category) {
  const fields = [category?.id, category?.name, category?.market_cap, category?.volume_24h, category?.market_cap_change_24h, category?.updated_at, Array.isArray(category?.top_3_coins_id)&&category.top_3_coins_id.length?category.top_3_coins_id:null];
  const present = fields.filter((v) => v !== null && v !== undefined && v !== "" && (typeof v === "string" || Array.isArray(v) || Number.isFinite(num(v)))).length;
  return Math.round((present / fields.length) * 100);
}
// Evidence strength measures Solana pool evidence, not category size. It is
// driven by matched Solana pool reserve (log scale, shared pools weighted by
// the caller through options.matchedReserve and options.poolReserves) and by
// the number and quality of matched pools. Global market cap and volume size
// add nothing, so a huge global category with no strong Solana pool stays
// low. A small data sanity part rewards a complete, non-anomalous category
// record, and a Solana native category gets a modest base because the
// category itself is Solana specific. Composition anomalies are penalized.
export const MIN_MATCHED_RESERVE_USD = 10000;
export function evidenceStrengthFor(category, matchedPools = [], options = {}) {
  const pools = Array.isArray(matchedPools) ? matchedPools : [];
  const nonNeg = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0;
  const poolReserves = Array.isArray(options.poolReserves)
    ? options.poolReserves.map(nonNeg)
    : pools.map((pool) => nonNeg(pool?.attributes?.reserve_in_usd));
  const matchedReserve = Number.isFinite(Number(options.matchedReserve))
    ? nonNeg(options.matchedReserve)
    : poolReserves.reduce((sum, value) => sum + value, 0);
  const reserveScore = matchedReserve > 1000
    ? Math.min(1, (Math.log10(matchedReserve) - 3) / 4) * 55
    : 0;
  const qualityScore = Math.min(25, poolReserves.reduce((sum, reserve) => {
    if (reserve >= 50000) return sum + 8;
    if (reserve >= MIN_MATCHED_RESERVE_USD) return sum + 4;
    if (reserve > 0) return sum + 1;
    return sum;
  }, 0));
  const change = num(category?.market_cap_change_24h);
  const sanityScore = (Number.isFinite(change) && Math.abs(change) <= 20 ? 10 : 0)
    + (completenessFor(category) / 100) * 10;
  const nativeScore = /solana/i.test(`${category?.id || ""} ${category?.name || ""}`) ? 10 : 0;
  const anomalyPenalty = Number.isFinite(change) && Math.abs(change) > 20 ? 25 : 0;
  const score = reserveScore + qualityScore + sanityScore + nativeScore - anomalyPenalty;
  return Math.round(Math.max(0, Math.min(100, score)));
}
export function confidenceFor(category, matchedPools = [], options = {}) { return evidenceStrengthFor(category, matchedPools, options); }

function poolText(pool, tokenById = {}) {
  const parts = String(pool?.attributes?.name || "").split("/").map((x) => x.trim());
  const texts = ["base_token"].map((side, index) => {
    const token = tokenById[pool?.relationships?.[side]?.data?.id]?.attributes || {};
    return { name: `${token.name || parts[index] || ""}`.toLowerCase(), symbol: String(token.symbol || parts[index] || "").toLowerCase() };
  });
  return texts;
}
// Identity match: GeckoTerminal token records carry the Solana mint in
// attributes.address and, when known, attributes.coingecko_coin_id.
// CoinGecko category records carry top_3_coins_id. When the base token
// coingecko_coin_id is one of the category top 3 coin ids, the pool is
// matched by token identity (mint plus CoinGecko coin id), not by name
// keywords. This only covers a category top 3 coins, so it is sparse by
// design and never replaces the keyword fallback. It is labelled
// separately everywhere so a reader can tell identity evidence from
// keyword context. SOL, wrapped SOL, and stablecoin base tokens never
// match, by keyword or by identity, so a SOL or stablecoin base pool
// cannot create narrative evidence through the solana or a stablecoin
// coin id that appears in many categories. The stablecoin symbol list is
// the same one breadth exclusion uses, so both panels agree on what a
// stablecoin is.
export const STABLE_SYMBOLS = new Set(["usdt","usdc","dai","usds","usde","fdusd","pyusd","usdg"]);
const NEVER_MATCH_SYMBOLS = new Set(["sol", "wsol", ...STABLE_SYMBOLS]);
const NEVER_MATCH_COIN_IDS = new Set(["solana", "wrapped-solana"]);
export function isNeverMatchBase(pool, tokenById = {}) {
  const base = baseTokenOf(pool, tokenById);
  const symbol = String(base.symbol || poolText(pool, tokenById)[0]?.symbol || "").toLowerCase();
  return NEVER_MATCH_SYMBOLS.has(symbol) || NEVER_MATCH_COIN_IDS.has(base.coingeckoCoinId);
}
export function baseTokenOf(pool, tokenById = {}) {
  const token = tokenById[pool?.relationships?.base_token?.data?.id]?.attributes || {};
  return {
    mint: typeof token.address === "string" && token.address ? token.address : null,
    coingeckoCoinId: typeof token.coingecko_coin_id === "string" && token.coingecko_coin_id ? token.coingecko_coin_id : null,
    name: token.name || null,
    symbol: token.symbol || null
  };
}
export function identityMatchFor(category, pool, tokenById = {}, memberIds = null) {
  const topIds = Array.isArray(category?.top_3_coins_id) ? category.top_3_coins_id : [];
  const members = Array.isArray(memberIds) ? memberIds : [];
  if (!topIds.length && !members.length) return null;
  const base = baseTokenOf(pool, tokenById);
  if (!base.coingeckoCoinId) return null;
  const source = topIds.includes(base.coingeckoCoinId) ? "top3" : members.includes(base.coingeckoCoinId) ? "member" : null;
  if (!source) return null;
  if (isNeverMatchBase(pool, tokenById)) return null;
  return { type: source === "top3" ? "identity" : "identity-member", source, coingeckoCoinId: base.coingeckoCoinId, mint: base.mint };
}
function memberIdsFor(category, options) {
  const map = options?.memberIdsByCategory;
  if (!map || !category?.id) return null;
  const ids = typeof map.get === "function" ? map.get(category.id) : map[category.id];
  return Array.isArray(ids) ? ids : null;
}
function keywordMatches(text, keyword) {
  if (text.symbol === keyword) return true;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(text.name);
}

function keywordsFor(category) {
  const label = `${category?.id || ""} ${category?.name || ""}`;
  const keywords = NARRATIVE_KEYWORDS.filter(([pattern]) => pattern.test(label)).flatMap(([, words]) => words);
  if (/meme/i.test(label)) keywords.push(...memeKeywordsFor(category));
  return [...new Set(keywords)];
}

export function matchPoolsToCategory(category, pools, tokenById = {}, options = {}) {
  const keywords = keywordsFor(category);
  const memberIds = memberIdsFor(category, options);
  return (pools || []).filter((pool) => {
    if (isNeverMatchBase(pool, tokenById)) return false;
    if (identityMatchFor(category, pool, tokenById, memberIds)) return true;
    if (!keywords.length) return false;
    return poolText(pool, tokenById).some((text) =>
      keywords.some((word) => keywordMatches(text, word)));
  });
}

export function matchReasonsFor(category, pool, tokenById = {}, options = {}) {
  const keywords = keywordsFor(category);
  const texts = isNeverMatchBase(pool, tokenById) ? [] : poolText(pool, tokenById);
  const reasons = keywords.filter((word) => texts.some((text) => keywordMatches(text, word)));
  const identity = identityMatchFor(category, pool, tokenById, memberIdsFor(category, options));
  if (identity) reasons.unshift(`${identity.type}:coingecko_coin_id=${identity.coingeckoCoinId}`);
  return [...new Set(reasons)];
}

// One detail record per matched pool, aligned with matchedPools order.
// matchType is "identity" when the mint backed CoinGecko coin id is in the
// category top 3, otherwise "keyword". The mint is reported when the
// source provides it, never inferred from the pool name.
export function matchDetailsFor(category, pool, tokenById = {}, options = {}) {
  const identity = identityMatchFor(category, pool, tokenById, memberIdsFor(category, options));
  const base = baseTokenOf(pool, tokenById);
  return {
    poolAddress: pool?.attributes?.address || null,
    poolName: pool?.attributes?.name || null,
    matchType: identity ? identity.type : "keyword",
    identitySource: identity ? identity.source : null,
    coingeckoCoinId: identity ? identity.coingeckoCoinId : base.coingeckoCoinId,
    mint: base.mint,
    reasons: matchReasonsFor(category, pool, tokenById, options)
  };
}

// Merge trending pool pages into one wider sample. Pages can overlap as
// trending order shifts between requests, so pools are deduplicated by
// pool address (falling back to record id), keeping the earliest, highest
// ranked occurrence. Nothing is fabricated: the result is only pools the
// source returned.
export function mergePoolPages(pages) {
  const seen = new Set();
  const pools = [];
  let inputCount = 0;
  for (const page of pages || []) {
    for (const pool of Array.isArray(page) ? page : []) {
      inputCount += 1;
      const key = pool?.attributes?.address || pool?.id || null;
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      pools.push(pool);
    }
  }
  return { pools, inputCount, duplicatesRemoved: inputCount - pools.length };
}

export function rankCategories(categories, limit = 12, pools = [], tokenById = {}, options = {}) {
  if (!Array.isArray(categories)) return [];
  // Defence in depth against a malformed or overlapping payload: duplicate
  // category ids keep the first record, duplicate pools (same address or
  // id) keep the first occurrence, and negative reserve or volume values
  // count as zero instead of subtracting from matched evidence.
  const seenCategoryIds = new Set();
  const uniqueCategories = categories.filter((category) => {
    if (!category?.id) return true;
    if (seenCategoryIds.has(category.id)) return false;
    seenCategoryIds.add(category.id);
    return true;
  });
  pools = mergePoolPages([Array.isArray(pools) ? pools : []]).pools;
  const nonNeg = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0;
  return uniqueCategories
    .filter(isRelevantCategory)
    .map((category) => {
      const breakdown = scoreBreakdown(category);
      const matchedPools = matchPoolsToCategory(category, pools, tokenById, options);
      const matchedReserve = matchedPools.reduce((sum, p) => sum + nonNeg(p.attributes?.reserve_in_usd), 0);
      const matchedVolume = matchedPools.reduce((sum, p) => sum + nonNeg(p.attributes?.volume_usd?.h24), 0);
      return {
        ...category,
        turnover: breakdown?.turnover ?? null,
        score: breakdown?.total ?? null,
        breakdown,
        signal: categorySignal(category),
        matchedPools,
        matchedReasons: matchedPools.map((pool) => matchReasonsFor(category, pool, tokenById, options)),
        matchedDetails: matchedPools.map((pool) => matchDetailsFor(category, pool, tokenById, options)),
        identityMatchedPools: matchedPools.filter((pool) => identityMatchFor(category, pool, tokenById, memberIdsFor(category, options))?.source === "top3").length,
        memberIdentityMatchedPools: matchedPools.filter((pool) => identityMatchFor(category, pool, tokenById, memberIdsFor(category, options))?.source === "member").length,
        unweightedMatchedReserve: matchedReserve,
        matchedReserve,
        matchedVolume,
        confidence: evidenceStrengthFor(category, matchedPools),
        evidenceStrength: evidenceStrengthFor(category, matchedPools),
        completeness: completenessFor(category),
        tier: /solana/i.test(`${category.id} ${category.name}`) ? "Solana native" : (matchedPools.length && matchedReserve >= MIN_MATCHED_RESERVE_USD ? "Solana matched" : "Global context"),
        family: /solana/i.test(`${category.id} ${category.name}`) ? category.id : /tokenized|rwa|real.world|etf|etp|rstock/i.test(`${category.id} ${category.name}`) ? "tokenized-assets" : /artificial|ai.agent|\bai\b/i.test(`${category.id} ${category.name}`) ? "ai" : /defi|decentralized.finance/i.test(`${category.id} ${category.name}`) ? "defi" : category.id
      };
    })
    .map((category, _, arr) => {
      const usage = new Map();
      for (const item of arr) for (const pool of item.matchedPools) usage.set((pool.attributes?.address || pool.id || pool.attributes?.name || pool), (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 0) + 1);
      const shared = category.matchedPools.filter((pool) => (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 0) > 1).length;
      const weightedReserve = category.matchedPools.reduce((sum, pool) => sum + nonNeg(pool.attributes?.reserve_in_usd) / (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 1), 0);
      const weightedVolume = category.matchedPools.reduce((sum, pool) => sum + nonNeg(pool.attributes?.volume_usd?.h24) / (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 1), 0);
      const poolReserves = category.matchedPools.map((pool) => nonNeg(pool.attributes?.reserve_in_usd) / (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 1));
      const evidenceStrength = evidenceStrengthFor(category, category.matchedPools, { matchedReserve: weightedReserve, poolReserves });
      // A dust pool is context only. Solana matched requires at least
      // MIN_MATCHED_RESERVE_USD of weighted matched reserve.
      const tier = /solana/i.test(`${category.id} ${category.name}`) ? "Solana native" : (category.matchedPools.length && weightedReserve >= MIN_MATCHED_RESERVE_USD ? "Solana matched" : "Global context");
      return { ...category, sharedMatchedPools: shared, matchedReserve: weightedReserve, matchedVolume: weightedVolume, evidenceStrength, confidence: evidenceStrength, tier };
    })
    .filter((category) => category.score !== null)
    .sort((a, b) => {
      const aAnomaly = a.signal.startsWith("Composition") ? 1 : 0;
      const bAnomaly = b.signal.startsWith("Composition") ? 1 : 0;
      return aAnomaly - bAnomaly || b.score - a.score;
    })
    .filter((item, index, arr) => item.family === item.id || arr.findIndex((x) => x.family === item.family) === index)
    .slice(0, limit);
}

export function poolQuality(pool) {
  const a = pool?.attributes || {};
  const tx = a.transactions?.h24 || {};
  // Counts are only meaningful when present and nonnegative. Empty strings,
  // negatives, and other malformed values become null, never a zero or a
  // buy share outside 0 to 1.
  const count = (value) => Number.isFinite(num(value)) && num(value) >= 0 ? num(value) : null;
  const buys = count(tx.buys), sells = count(tx.sells);
  const trades = buys !== null && sells !== null ? buys + sells : null;
  const reserve = num(a.reserve_in_usd), fdv = num(a.fdv_usd);
  return {
    buys24h: buys,
    sells24h: sells,
    trades24h: trades,
    buyShare24h: trades > 0 ? Math.round((buys / trades) * 1000) / 1000 : null,
    uniqueTraders24h: count(tx.unique_traders),
    fdvUsd: Number.isFinite(fdv) && fdv > 0 ? fdv : null,
    fdvReserveRatio: Number.isFinite(fdv) && fdv > 0 && reserve > 0 ? Math.round((fdv / reserve) * 10) / 10 : null
  };
}
export function poolRisk(pool, now = Date.now()) {
  const a = pool?.attributes || {};
  const reserve = Number(a.reserve_in_usd);
  const volume = Number(a.volume_usd?.h24);
  const change = Number(a.price_change_percentage?.h24);
  const created = Date.parse(a.pool_created_at);
  const ageHours = Number.isFinite(created) ? (now - created) / 36e5 : null;
  const flags = [];
  if (!Number.isFinite(reserve) || reserve < 50000) flags.push("thin reserve");
  if (Number.isFinite(volume) && Number.isFinite(reserve) && reserve > 0 && volume / reserve > 10) flags.push("extreme turnover");
  if (Number.isFinite(change) && Math.abs(change) > 100) flags.push("extreme 24h move");
  if (ageHours !== null && ageHours < 48) flags.push("new pool");
  if (!a.address) flags.push("missing pool address");
  const quality = poolQuality(pool);
  if (quality.trades24h >= 100 && quality.buyShare24h !== null && quality.buyShare24h < 0.4) flags.push("sell heavy flow");
  if (quality.fdvReserveRatio !== null && quality.fdvReserveRatio > 50 && reserve < 50000) flags.push("fdv far above reserve");
  return flags;
}

export function summarizePools(pools) {
  const valid = (pools || []).filter((p) => Number(p.attributes?.reserve_in_usd) > 0);
  const reserve = valid.reduce((s, p) => s + Number(p.attributes.reserve_in_usd), 0);
  const volume = valid.reduce((s, p) => s + (Number(p.attributes.volume_usd?.h24) > 0 ? Number(p.attributes.volume_usd.h24) : 0), 0);
  const flagged = valid.filter((p) => poolRisk(p).length).length;
  const reserves = valid.map((p) => Number(p.attributes.reserve_in_usd)).sort((a, b) => a - b);
  const mid = Math.floor(reserves.length / 2);
  const medianReserve = reserves.length ? (reserves.length % 2 ? reserves[mid] : (reserves[mid - 1] + reserves[mid]) / 2) : null;
  const qualities = valid.map(poolQuality);
  const withTrades = qualities.filter((q) => q.trades24h !== null);
  return { count: valid.length, reserve, medianReserve, volume, turnover: reserve ? volume / reserve : null, flagged,
    trades24h: withTrades.reduce((sum, q) => sum + q.trades24h, 0),
    sellHeavy: qualities.filter((q) => q.trades24h >= 100 && q.buyShare24h !== null && q.buyShare24h < 0.4).length };
}

export function solanaBreadth(coins) {
  const valid = (coins || []).filter((c) => Number.isFinite(num(c.price_change_percentage_24h)) && !STABLE_SYMBOLS.has(String(c.symbol || "").toLowerCase()));
  if (!valid.length) return null;
  const changes = valid.map((c) => num(c.price_change_percentage_24h)).sort((a, b) => a - b);
  const positive = valid.filter((c) => num(c.price_change_percentage_24h) > 0).length;
  const mid = Math.floor(changes.length / 2);
  const median = changes.length % 2 ? changes[mid] : (changes[mid - 1] + changes[mid]) / 2;
  const changes7d = valid.map((c) => num(c.price_change_percentage_7d_in_currency)).filter(Number.isFinite).sort((a,b)=>a-b);
  const mid7 = Math.floor(changes7d.length / 2);
  const medianChange7d = changes7d.length ? (changes7d.length % 2 ? changes7d[mid7] : (changes7d[mid7-1]+changes7d[mid7])/2) : null;
  const positive7d = valid.filter((c) => num(c.price_change_percentage_7d_in_currency) > 0).length;
  const volume = valid.reduce((s, c) => s + (Number(c.total_volume) > 0 ? Number(c.total_volume) : 0), 0);
  const topMover = [...valid].sort((a, b) => num(b.price_change_percentage_24h) - num(a.price_change_percentage_24h))[0];
  return { count: valid.length, positive, positiveShare: positive / valid.length, medianChange24h: median, medianChange7d, positive7d, volume24h: volume, topMover, excludedStablecoins: (coins || []).filter((c)=>STABLE_SYMBOLS.has(String(c.symbol||"").toLowerCase())).length, excludedMissingData: (coins || []).filter((c)=>!STABLE_SYMBOLS.has(String(c.symbol||"").toLowerCase())&&!Number.isFinite(num(c.price_change_percentage_24h))).length, count7d: changes7d.length };
}

// Rotation delta between snapshots. A snapshot is a small, validated
// record of one ranked load. Delta compares the current ranked set with a
// previous snapshot from the same browser, so it shows how scores, ranks,
// tiers, and matched reserve moved over a stated window. It is not a
// historical series and says nothing about periods before the snapshot.
export const SNAPSHOT_MIN_GAP_MS = 5 * 60 * 1000;
export const SNAPSHOT_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
export function makeSnapshot(ranked, fetchedAt, limit = 60) {
  const at = Date.parse(fetchedAt);
  if (!Number.isFinite(at) || !Array.isArray(ranked)) return null;
  return {
    version: 1,
    fetchedAt: new Date(at).toISOString(),
    items: ranked.slice(0, limit).map((item, index) => ({
      id: item.id,
      rank: index + 1,
      score: item.score,
      tier: item.tier,
      marketCapChange24h: num(item.market_cap_change_24h),
      matchedReserve: Number(item.matchedReserve) || 0,
      evidenceStrength: item.evidenceStrength
    })).filter((item) => item.id && Number.isFinite(item.score))
  };
}
export function validSnapshot(snapshot, now = Date.now()) {
  if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.items) || !snapshot.items.length) return false;
  const at = Date.parse(snapshot.fetchedAt);
  if (!Number.isFinite(at) || at > now || now - at > SNAPSHOT_MAX_AGE_MS) return false;
  // A stored snapshot is untrusted input on the next visit. Scores must be
  // inside the 0 to 100 scale the app itself writes, ranks positive
  // integers, and ids and ranks unique, otherwise one corrupted or edited
  // record could fabricate a delta or inflate validation observations.
  const ids = new Set(), ranks = new Set();
  return snapshot.items.every((item) => {
    if (!item || typeof item.id !== "string" || !item.id) return false;
    if (!Number.isFinite(item.score) || item.score < 0 || item.score > 100) return false;
    if (!Number.isInteger(item.rank) || item.rank < 1) return false;
    if (item.evidenceStrength != null && (!Number.isFinite(item.evidenceStrength) || item.evidenceStrength < 0 || item.evidenceStrength > 100)) return false;
    if (ids.has(item.id) || ranks.has(item.rank)) return false;
    ids.add(item.id); ranks.add(item.rank);
    return true;
  });
}
// Returns null when there is no usable previous snapshot, otherwise a map
// by category id plus window metadata. Categories absent from the
// previous snapshot get delta null with isNew true, never a zero delta.
export function rotationDelta(ranked, previous, fetchedAt) {
  const now = Date.parse(fetchedAt);
  if (!Number.isFinite(now) || !validSnapshot(previous, now)) return null;
  const ageMs = now - Date.parse(previous.fetchedAt);
  if (ageMs < SNAPSHOT_MIN_GAP_MS) return null;
  const prevById = new Map(previous.items.map((item) => [item.id, item]));
  const byId = {};
  (ranked || []).forEach((item, index) => {
    const prev = prevById.get(item.id);
    if (!prev) { byId[item.id] = { isNew: true, scoreDelta: null, rankDelta: null, prevRank: null, prevScore: null, tierChanged: false, matchedReserveDelta: null }; return; }
    byId[item.id] = {
      isNew: false,
      prevScore: prev.score,
      scoreDelta: Math.round((item.score - prev.score) * 10) / 10,
      prevRank: prev.rank,
      rankDelta: prev.rank - (index + 1),
      prevTier: prev.tier,
      tierChanged: prev.tier !== item.tier,
      matchedReserveDelta: Math.round((Number(item.matchedReserve) || 0) - (Number(prev.matchedReserve) || 0))
    };
  });
  const movers = Object.entries(byId)
    .filter(([, delta]) => !delta.isNew)
    .sort((a, b) => Math.abs(b[1].scoreDelta) - Math.abs(a[1].scoreDelta))
    .slice(0, 3)
    .map(([id, delta]) => ({ id, scoreDelta: delta.scoreDelta, rankDelta: delta.rankDelta }));
  return { previousFetchedAt: previous.fetchedAt, ageMs, byId, movers, comparedCount: Object.values(byId).filter((d) => !d.isNew).length };
}

export const HISTORY_MAX_SNAPSHOTS = 12;
export function appendSnapshotHistory(history, snapshot, now = Date.now()) {
  const kept = (Array.isArray(history) ? history : []).filter((entry) => validSnapshot(entry, now));
  if (!validSnapshot(snapshot, now)) return kept.slice(-HISTORY_MAX_SNAPSHOTS);
  const last = kept[kept.length - 1];
  if (last && Date.parse(snapshot.fetchedAt) - Date.parse(last.fetchedAt) < SNAPSHOT_MIN_GAP_MS) return kept.slice(-HISTORY_MAX_SNAPSHOTS);
  return [...kept, snapshot].slice(-HISTORY_MAX_SNAPSHOTS);
}
// Persistence and entrants or exits across stored browser snapshots.
// Denominator is always stated; with fewer than two usable snapshots the
// result is null, never a fabricated zero history.
export function rotationHistory(ranked, history, fetchedAt, topN = 10) {
  const now = Date.parse(fetchedAt);
  if (!Number.isFinite(now)) return null;
  const usable = (Array.isArray(history) ? history : []).filter((entry) => validSnapshot(entry, now) && now - Date.parse(entry.fetchedAt) >= SNAPSHOT_MIN_GAP_MS);
  if (!usable.length) return null;
  const previous = usable[usable.length - 1];
  const currentIds = new Set((ranked || []).map((item) => item.id));
  const prevIds = new Set(previous.items.map((item) => item.id));
  const byId = {};
  for (const item of ranked || []) {
    const appearances = usable.filter((entry) => entry.items.some((x) => x.id === item.id)).length;
    const topAppearances = usable.filter((entry) => entry.items.some((x) => x.id === item.id && x.rank <= topN)).length;
    byId[item.id] = { appearances, topAppearances, snapshots: usable.length };
  }
  return {
    snapshots: usable.length,
    oldestFetchedAt: usable[0].fetchedAt,
    previousFetchedAt: previous.fetchedAt,
    entrants: [...currentIds].filter((id) => !prevIds.has(id)),
    exits: [...prevIds].filter((id) => !currentIds.has(id)),
    byId
  };
}

// Method validation on the current snapshot only. These are deterministic
// self checks plus a weight sensitivity check: how much the top of the
// ranking moves when momentum, activity, and scale weights change. This
// is not a backtest and not evidence that scores predict returns, because
// no historical outcome data is used.
export function validateRanked(ranked) {
  const items = Array.isArray(ranked) ? ranked : [];
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), detail });
  add("scores within 0 to 100", items.every((i) => Number.isFinite(i.score) && i.score >= 0 && i.score <= 100), `${items.length} ranked categories`);
  add("breakdown sums to total", items.every((i) => {
    if (!i.breakdown) return false;
    const raw = i.breakdown.momentum + i.breakdown.activity + i.breakdown.scale - i.breakdown.anomalyPenalty;
    return Math.abs(Math.max(0, Math.min(100, raw)) - i.score) <= 0.31;
  }), "momentum plus activity plus scale minus anomaly penalty, clamped");
  add("Solana matched reserve floor", items.filter((i) => i.tier === "Solana matched").every((i) => i.matchedReserve >= MIN_MATCHED_RESERVE_USD), `weighted matched reserve at least USD ${MIN_MATCHED_RESERVE_USD}`);
  add("evidence strength within 0 to 100", items.every((i) => Number.isFinite(i.evidenceStrength) && i.evidenceStrength >= 0 && i.evidenceStrength <= 100), "matched reserve and pool quality driven");
  add("every matched pool has a stated reason", items.every((i) => (i.matchedReasons || []).length === (i.matchedPools || []).length && (i.matchedReasons || []).every((r) => r.length > 0)), "keyword or identity reason per pool");
  add("no duplicate category ids", new Set(items.map((i) => i.id)).size === items.length, `${items.length} unique ids`);
  const firstAnomaly = items.findIndex((i) => i.signal?.startsWith("Composition"));
  add("composition anomalies ranked after clean categories", firstAnomaly === -1 || items.slice(firstAnomaly).every((i) => i.signal?.startsWith("Composition")), firstAnomaly === -1 ? "no anomalies in set" : `first anomaly at rank ${firstAnomaly + 1}`);
  add("identity matches carry a coin id", items.every((i) => (i.matchedDetails || []).filter((d) => d.matchType !== "keyword").every((d) => Boolean(d.coingeckoCoinId))), "top3 and member identity are mint backed");
  add("weighted reserve never exceeds unweighted", items.every((i) => (i.matchedReserve || 0) <= (i.unweightedMatchedReserve ?? i.matchedReserve ?? 0) + 0.01), "shared pools are split, never double counted");
  add("tier agrees with reserve floor", items.every((i) => i.tier !== "Solana matched" || (i.matchedPools || []).length > 0), "Solana matched needs matched pools and the reserve floor");
  add("delta values finite or explicitly new", items.every((i) => !i.delta || i.delta.isNew || Number.isFinite(i.delta.scoreDelta)), "no fabricated zero delta");
  add("no duplicate matched pool per category", items.every((i) => {
    const keys = (i.matchedPools || []).map((p) => p.attributes?.address || p.id).filter(Boolean);
    return new Set(keys).size === keys.length;
  }), "one pool record counts once per category");
  add("matched reserve and volume nonnegative", items.every((i) => (i.matchedReserve || 0) >= 0 && (i.matchedVolume || 0) >= 0 && (i.unweightedMatchedReserve || 0) >= 0), "malformed negative pool values count as zero, never subtract evidence");
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}
function spearman(rankA, rankB) {
  // Pearson correlation of the rank values themselves. Identical to the
  // classic d squared formula when ranks are untied, and still defined
  // when stored ranks tie, where the classic formula overstates it.
  const pairs = [...rankA.keys()].filter((id) => rankB.has(id)).map((id) => [rankA.get(id), rankB.get(id)]);
  if (pairs.length < 3) return null;
  const meanA = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
  const meanB = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
  const cov = pairs.reduce((s, p) => s + (p[0] - meanA) * (p[1] - meanB), 0);
  const varA = pairs.reduce((s, p) => s + (p[0] - meanA) ** 2, 0);
  const varB = pairs.reduce((s, p) => s + (p[1] - meanB) ** 2, 0);
  if (varA <= 0 || varB <= 0) return null;
  return Math.round((cov / Math.sqrt(varA * varB)) * 1000) / 1000;
}
export function rankStability(categories, topN = 10) {
  const scored = (categories || []).filter(isRelevantCategory)
    .map((category) => ({ category, base: scoreBreakdown(category) }))
    .filter((entry) => entry.base && !categorySignal(entry.category).startsWith("Composition"));
  if (scored.length < 3) return null;
  const rankWith = (weights) => new Map(
    scored.map((entry) => ({ id: entry.category.id, total: scoreBreakdown(entry.category, weights)?.total ?? -1 }))
      .sort((a, b) => b.total - a.total)
      .map((entry, index) => [entry.id, index + 1])
  );
  const baseRanks = rankWith(DEFAULT_WEIGHTS);
  const baseTop = new Set([...baseRanks.entries()].filter(([, rank]) => rank <= topN).map(([id]) => id));
  const variants = [
    { label: "activity heavier 45/40/15", weights: { momentum: 45, activity: 40, scale: 15 } },
    { label: "momentum heavier 65/20/15", weights: { momentum: 65, activity: 20, scale: 15 } },
    { label: "equal thirds 34/33/33", weights: { momentum: 34, activity: 33, scale: 33 } }
  ].map((variant) => {
    const ranks = rankWith(variant.weights);
    const overlap = [...baseTop].filter((id) => (ranks.get(id) || Infinity) <= topN).length;
    return { label: variant.label, weights: variant.weights, topOverlap: overlap, topN: Math.min(topN, scored.length), spearman: spearman(baseRanks, ranks) };
  });
  return { count: scored.length, topN: Math.min(topN, scored.length), baseWeights: { ...DEFAULT_WEIGHTS }, variants };
}

export function buildRecap(ranked, pools, fetchedAt, breadth = null, delta = null, history = null, historicalValidation = null) {
  const clean = ranked.filter((item) => !item.signal.startsWith("Composition"));
  const leader = clean.find((item) => item.tier !== "Global context") || null;
  const globalLeader = clean.find((item) => item.tier === "Global context") || null;
  const laggard = [...clean].sort((a, b) => a.market_cap_change_24h - b.market_cap_change_24h)[0];
  const pool = pools[0]?.attributes;
  const summary = summarizePools(pools);
  const lines = [
    `Solana narrative radar, ${fetchedAt}`,
    leader ? `Solana evidenced leader: ${leader.name} (${leader.tier}), score ${leader.score}/100, completeness ${leader.completeness}/100, Solana pool evidence strength ${leader.evidenceStrength}/100, market cap change ${Number(leader.market_cap_change_24h).toFixed(2)}% in 24h, matched Solana pools ${leader.matchedPools?.length || 0}.` : "Solana evidenced leader: unavailable in the tracked set.",
    globalLeader ? `Global context leader, not Solana evidence: ${globalLeader.name}, score ${globalLeader.score}/100, matched Solana pools ${globalLeader.matchedPools?.length || 0}.` : "Global context leader: unavailable.",
    laggard ? `Weakest tracked narrative: ${laggard.name}, ${Number(laggard.market_cap_change_24h).toFixed(2)}% in 24h.` : "Weakest narrative: unavailable.",
    breadth ? `Solana ecosystem breadth excluding stablecoins: ${breadth.positive}/${breadth.count} tracked coins positive in 24h, median ${breadth.medianChange24h.toFixed(2)}%, 7d median ${breadth.medianChange7d == null ? "n/a" : breadth.medianChange7d.toFixed(2) + "%"}.` : "Solana ecosystem breadth: unavailable.",
    pool ? `Top trending Solana pool: ${String(pool.name || "Unnamed pool").replace(/\s+/g, " ")}, reserve USD ${Number(pool.reserve_in_usd || 0).toLocaleString("en-US", {maximumFractionDigits: 0})}, 24h volume USD ${Number(pool.volume_usd?.h24 || 0).toLocaleString("en-US", {maximumFractionDigits: 0})}. Tracked pool reserve USD ${summary.reserve.toLocaleString("en-US", {maximumFractionDigits: 0})} across ${summary.count} sampled pools.` : "Trending pool: unavailable.",
    delta ? `Rotation since previous snapshot ${delta.previousFetchedAt}: ${delta.comparedCount} categories compared, largest score moves ${delta.movers.map((m) => `${m.id} ${m.scoreDelta >= 0 ? "+" : ""}${m.scoreDelta}`).join(", ") || "none"}.` : "Rotation delta: no previous snapshot at least 5 minutes old in this browser yet.",
    ...(historicalValidation ? [historicalValidationLine(historicalValidation)] : []),
    ...(history ? [`Rotation history in this browser: ${history.snapshots} stored snapshot(s) since ${history.oldestFetchedAt}, entrants since previous snapshot ${history.entrants.length}, exits ${history.exits.length}. Browser local only, not a CoinGecko historical series.`] : []),
    "Data powered by CoinGecko. On-chain data powered by GeckoTerminal. Research only, not financial advice."
  ];
  return lines.join("\n");
}

export function rankedToCsv(ranked) {
  // Numbers stay numbers, so a negative change exports as -2.5, not as
  // text. Strings that a spreadsheet could read as a formula, including
  // after leading spaces or tabs, are neutralized with a leading quote.
  const esc = (v) => {
    if (typeof v === "number" && Number.isFinite(v)) return `"${v}"`;
    const text = String(v ?? "");
    const safe = /^[ \t\r\n]*[=+\-@|%]/.test(text) ? "'" + text.trimStart() : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = [["name","tier","signal","score","completeness","evidence_strength","momentum","activity","scale","anomaly_penalty","market_cap_change_24h_pct","turnover","market_cap_usd","volume_24h_usd","matched_pools","identity_matched_pools","member_identity_matched_pools","shared_matched_pools","matched_pool_names","matched_match_types","matched_mints","matched_reserve_weighted_usd","matched_volume_weighted_usd","prev_score","score_delta","prev_rank","rank_delta","snapshot_at","fetched_at","attribution"]];
  for (const item of ranked) rows.push([item.name,item.tier,item.signal,item.score,item.completeness,item.evidenceStrength,item.breakdown?.momentum,item.breakdown?.activity,item.breakdown?.scale,item.breakdown?.anomalyPenalty,item.market_cap_change_24h,item.turnover,item.market_cap,item.volume_24h,item.matchedPools?.length || 0,item.identityMatchedPools || 0,item.memberIdentityMatchedPools || 0,item.sharedMatchedPools || 0,(item.matchedPools||[]).map(p=>p.attributes?.name).join("; "),(item.matchedDetails||[]).map(d=>d.matchType).join("; "),(item.matchedDetails||[]).map(d=>d.mint||"").join("; "),item.matchedReserve || 0,item.matchedVolume || 0,item.delta?.prevScore ?? "",item.delta?.scoreDelta ?? "",item.delta?.prevRank ?? "",item.delta?.rankDelta ?? "",item.snapshotAt || "",item.fetchedAt || "","Data powered by CoinGecko. On-chain data powered by GeckoTerminal."]);
  return rows.map((row) => row.map(esc).join(",")).join("\n");
}

// Limited historical validation over stored snapshots. This is descriptive
// only: it measures rank persistence and whether evidence strength at time t
// was associated with the score change to the next snapshot in this sample.
// It is not a backtest of returns, not causal proof, and not a forecast.
// With fewer than 3 snapshots, a span under 1 hour, fewer than 8 lagged
// category observations, or fewer than 8 distinct categories behind those
// observations, the verdict stays insufficient history and the lagged
// correlation is null instead of a noisy number. Repeated observations of
// the same few categories across pairs do not count as breadth.
function pearson(pairs) {
  if (pairs.length < 8) return null;
  const meanX = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
  const meanY = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
  const cov = pairs.reduce((s, p) => s + (p[0] - meanX) * (p[1] - meanY), 0);
  const varX = pairs.reduce((s, p) => s + (p[0] - meanX) ** 2, 0);
  const varY = pairs.reduce((s, p) => s + (p[1] - meanY) ** 2, 0);
  if (varX <= 0 || varY <= 0) return null;
  return Math.round((cov / Math.sqrt(varX * varY)) * 1000) / 1000;
}
// now is optional so the labelled illustrative fixture stays reproducible
// whenever it is rerun. The live app passes Date.now(), which drops future
// dated and older than 7 day snapshots before any association is reported.
export function historicalRotationValidation(snapshots, topN = 10, now = null) {
  const byTime = new Map();
  for (const snap of Array.isArray(snapshots) ? snapshots : []) {
    const at = Date.parse(snap?.fetchedAt);
    if (!Number.isFinite(at) || !Array.isArray(snap.items) || !snap.items.length) continue;
    if (Number.isFinite(now) && (at > now || now - at > SNAPSHOT_MAX_AGE_MS)) continue;
    const seenIds = new Set();
    const items = [];
    for (const i of snap.items) {
      if (!i || typeof i.id !== "string" || !i.id || seenIds.has(i.id)) continue;
      if (!Number.isFinite(i.score) || i.score < 0 || i.score > 100) continue;
      if (!Number.isInteger(i.rank) || i.rank < 1) continue;
      seenIds.add(i.id);
      items.push({ ...i, evidenceStrength: Number.isFinite(i.evidenceStrength) && i.evidenceStrength >= 0 && i.evidenceStrength <= 100 ? i.evidenceStrength : null });
    }
    if (items.length) byTime.set(at, { fetchedAt: new Date(at).toISOString(), at, items });
  }
  const series = [...byTime.values()].sort((a, b) => a.at - b.at);
  const limits = [
    "Snapshots are browser local and capped at 12 with 7 day pruning, so the window is short and visitor dependent.",
    "Category scores are global CoinGecko context, so score persistence is not Solana return evidence.",
    "Lagged association is descriptive in this sample only, with no significance test and no causal claim.",
    "Trending pool matching is biased to pools that are already active, and keyword matches can misclassify."
  ];
  if (series.length < 2) {
    return { snapshots: series.length, spanHours: 0, pairs: [], meanSpearman: null, meanTopOverlap: null, topN, lagged: { observations: 0, distinctCategories: 0, evidenceVsNextScoreDelta: null, scoreVsNextScoreDelta: null }, verdict: "insufficient history", limits };
  }
  const pairs = [];
  const evidenceLagged = [];
  const scoreLagged = [];
  const laggedCategoryIds = new Set();
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1];
    const next = series[i];
    const prevById = new Map(prev.items.map((item) => [item.id, item]));
    const nextById = new Map(next.items.map((item) => [item.id, item]));
    const common = [...prevById.keys()].filter((id) => nextById.has(id));
    const rankPrev = new Map(prev.items.map((item) => [item.id, item.rank]));
    const rankNext = new Map(next.items.map((item) => [item.id, item.rank]));
    const prevTop = new Set(prev.items.filter((item) => item.rank <= topN).map((item) => item.id));
    const nextTop = new Set(next.items.filter((item) => item.rank <= topN).map((item) => item.id));
    const deltas = common.map((id) => nextById.get(id).score - prevById.get(id).score);
    for (const id of common) {
      const before = prevById.get(id);
      const delta = nextById.get(id).score - before.score;
      if (Number.isFinite(before.evidenceStrength)) { evidenceLagged.push([before.evidenceStrength, delta]); laggedCategoryIds.add(id); }
      scoreLagged.push([before.score, delta]);
    }
    pairs.push({
      from: prev.fetchedAt,
      to: next.fetchedAt,
      gapHours: Math.round(((next.at - prev.at) / 3600000) * 100) / 100,
      common: common.length,
      entrants: [...nextById.keys()].filter((id) => !prevById.has(id)).length,
      exits: [...prevById.keys()].filter((id) => !nextById.has(id)).length,
      spearman: spearman(rankPrev, rankNext),
      topOverlap: [...prevTop].filter((id) => nextTop.has(id)).length,
      meanAbsScoreDelta: deltas.length ? Math.round((deltas.reduce((s, d) => s + Math.abs(d), 0) / deltas.length) * 100) / 100 : null
    });
  }
  const spanHours = Math.round(((series.at(-1).at - series[0].at) / 3600000) * 100) / 100;
  const spearmans = pairs.map((p) => p.spearman).filter(Number.isFinite);
  const sufficient = series.length >= 3 && spanHours >= 1 && evidenceLagged.length >= 8 && laggedCategoryIds.size >= 8;
  return {
    snapshots: series.length,
    spanHours,
    pairs,
    meanSpearman: spearmans.length ? Math.round((spearmans.reduce((a, b) => a + b, 0) / spearmans.length) * 1000) / 1000 : null,
    meanTopOverlap: Math.round((pairs.reduce((s, p) => s + p.topOverlap, 0) / pairs.length) * 100) / 100,
    topN,
    lagged: {
      observations: evidenceLagged.length,
      distinctCategories: laggedCategoryIds.size,
      evidenceVsNextScoreDelta: sufficient ? pearson(evidenceLagged) : null,
      scoreVsNextScoreDelta: sufficient ? pearson(scoreLagged) : null
    },
    verdict: sufficient ? "limited descriptive history, not predictive proof" : "insufficient history",
    limits
  };
}
export function historicalValidationLine(validation) {
  if (!validation) return "Historical validation: unavailable.";
  if (validation.verdict === "insufficient history") {
    return `Historical validation: insufficient history (${validation.snapshots} snapshot(s), span ${validation.spanHours}h). At least 3 snapshots spanning 1 hour with 8 lagged observations across 8 distinct categories are required before any lagged association is reported. No predictive claim is made.`;
  }
  const lag = validation.lagged.evidenceVsNextScoreDelta;
  return `Historical validation, limited descriptive only: ${validation.snapshots} snapshots over ${validation.spanHours}h, mean rank Spearman ${validation.meanSpearman ?? "n/a"}, mean top ${validation.topN} overlap ${validation.meanTopOverlap}/${validation.topN}, evidence strength versus next score change correlation ${lag ?? "n/a"} over ${validation.lagged.observations} category observations across ${validation.lagged.distinctCategories ?? "n/a"} distinct categories. Association in this short browser local sample is not causal proof and not a forecast.`;
}

// Daily return guard calibration. Input is an ordered list of daily close
// prices from a recorded dataset. Output is descriptive only: how often a
// daily move would have hit the plus or minus 15 percent scoring cap or the
// 20 percent composition anomaly threshold, plus median, spread, positive
// share, and lag 1 autocorrelation. It does not validate narrative scores,
// because category history is not in the price series, and it is not a
// forecast. Non finite and non positive prices are dropped, and fewer than
// 30 returns returns null instead of a noisy calibration.
export function dailyReturnGuardStats(prices) {
  const clean = (Array.isArray(prices) ? prices : []).map(Number).filter((v) => Number.isFinite(v) && v > 0);
  if (clean.length < 31) return null;
  const returns = [];
  for (let i = 1; i < clean.length; i++) returns.push((clean[i] / clean[i - 1] - 1) * 100);
  const sorted = [...returns].sort((a, b) => a - b);
  const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  const lagPairs = returns.slice(1).map((v, i) => [returns[i], v]);
  const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
  const exceed = (t) => returns.filter((v) => Math.abs(v) > t).length;
  return {
    closes: clean.length,
    returns: returns.length,
    positiveSharePct: round(returns.filter((v) => v > 0).length / returns.length * 100, 1),
    medianPct: round(median),
    stdevPct: round(Math.sqrt(variance)),
    minPct: round(sorted[0], 2),
    maxPct: round(sorted.at(-1), 2),
    cap15Exceedances: exceed(15),
    cap15SharePct: round(exceed(15) / returns.length * 100, 2),
    anomaly20Exceedances: exceed(20),
    anomaly20SharePct: round(exceed(20) / returns.length * 100, 2),
    lag1Autocorrelation: pearson(lagPairs),
    verdict: "descriptive guard calibration only, not score validation and not a forecast"
  };
}
