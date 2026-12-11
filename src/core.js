export const RELEVANT = [
  "solana", "defi", "decentralized-finance", "artificial-intelligence", "ai-",
  "depin", "gaming", "meme", "real-world-assets", "rwa", "payments",
  "liquid-staking", "decentralized-exchange", "lending", "perpetuals",
  "tokenized", "infrastructure", "oracle", "yield"
];

const NARRATIVE_KEYWORDS = [
  [/meme/i, ["meme", "doge", "pepe", "bonk", "wif", "popcat", "cat", "dog", "frog", "inu", "trump", "ai16z"]],
  [/artificial|ai/i, ["ai", "agent", "gpt", "neural", "compute", "render", "gpu"]],
  [/depin/i, ["depin", "helium", "hivemapper", "iot", "wireless", "sensor"]],
  [/gaming/i, ["game", "gaming", "play", "quest", "metaverse"]],
  [/real.world|rwa|tokenized/i, ["rwa", "real", "estate", "treasury", "gold", "stock"]],
  [/liquid.staking|staking/i, ["stake", "staking", "msol", "jitosol", "bsol", "lst"]],
  [/decentralized.exchange|dex/i, ["swap", "dex", "amm", "raydium", "orca", "jupiter", "jup"]],
  [/lending|yield/i, ["lend", "yield", "vault", "kamino", "marginfi"]],
  [/perpetual/i, ["perp", "perpetual", "drift", "futures"]],
  [/payment/i, ["pay", "payment", "usd", "stable"]],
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
export function scoreBreakdown(category) {
  const change = num(category?.market_cap_change_24h);
  const marketCap = num(category?.market_cap);
  const volume = num(category?.volume_24h);
  if (![change, marketCap, volume].every(Number.isFinite) || marketCap <= 0 || volume < 0) return null;
  const cappedChange = Math.max(-15, Math.min(15, change));
  const turnover = volume / marketCap;
  const momentum = ((cappedChange + 15) / 30) * 55;
  const activity = Math.min(1, Math.log10(1 + turnover * 100) / 2) * 30;
  const scale = Math.min(1, Math.max(0, (Math.log10(marketCap) - 7) / 5)) * 15;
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
export function evidenceStrengthFor(category, matchedPools = []) {
  const change = num(category?.market_cap_change_24h);
  let score = 30;
  if (Number.isFinite(change) && Math.abs(change) <= 20) score += 25;
  if (num(category?.market_cap) > 1e9) score += 15;
  if (num(category?.volume_24h) > 1e8) score += 15;
  if (matchedPools.length) score += Math.min(15, matchedPools.length * 5);
  if (Math.abs(change) > 20) score -= 30;
  return Math.max(0, Math.min(100, score));
}
export function confidenceFor(category, matchedPools = []) { return evidenceStrengthFor(category, matchedPools); }

function poolText(pool, tokenById = {}) {
  const parts = String(pool?.attributes?.name || "").split("/").map((x) => x.trim());
  const texts = ["base_token"].map((side, index) => {
    const token = tokenById[pool?.relationships?.[side]?.data?.id]?.attributes || {};
    return { name: `${token.name || parts[index] || ""}`.toLowerCase(), symbol: String(token.symbol || parts[index] || "").toLowerCase() };
  });
  return texts;
}
function keywordMatches(text, keyword) {
  if (text.symbol === keyword) return true;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(text.name);
}

export function matchPoolsToCategory(category, pools, tokenById = {}) {
  const label = `${category?.id || ""} ${category?.name || ""}`;
  const keywords = NARRATIVE_KEYWORDS.filter(([pattern]) => pattern.test(label)).flatMap(([, words]) => words);
  if (!keywords.length) return [];
  return pools.filter((pool) => poolText(pool, tokenById).some((text) => {
    if (["sol", "usdc", "usdt"].includes(text.symbol)) return false;
    return keywords.some((word) => keywordMatches(text, word));
  }));
}

export function matchReasonsFor(category, pool, tokenById = {}) {
  const label = `${category?.id || ""} ${category?.name || ""}`;
  const keywords = NARRATIVE_KEYWORDS.filter(([pattern]) => pattern.test(label)).flatMap(([, words]) => words);
  const texts = poolText(pool, tokenById).filter((text) => !["sol", "usdc", "usdt"].includes(text.symbol));
  return [...new Set(keywords.filter((word) => texts.some((text) => keywordMatches(text, word))))];
}

export function rankCategories(categories, limit = 12, pools = [], tokenById = {}) {
  if (!Array.isArray(categories)) return [];
  return categories
    .filter(isRelevantCategory)
    .map((category) => {
      const breakdown = scoreBreakdown(category);
      const matchedPools = matchPoolsToCategory(category, pools, tokenById);
      const matchedReserve = matchedPools.reduce((sum, p) => sum + (Number(p.attributes?.reserve_in_usd) || 0), 0);
      const matchedVolume = matchedPools.reduce((sum, p) => sum + (Number(p.attributes?.volume_usd?.h24) || 0), 0);
      return {
        ...category,
        turnover: breakdown?.turnover ?? null,
        score: breakdown?.total ?? null,
        breakdown,
        signal: categorySignal(category),
        matchedPools,
        matchedReasons: matchedPools.map((pool) => matchReasonsFor(category, pool, tokenById)),
        matchedReserve,
        matchedVolume,
        confidence: evidenceStrengthFor(category, matchedPools),
        evidenceStrength: evidenceStrengthFor(category, matchedPools),
        completeness: completenessFor(category),
        tier: /solana/i.test(`${category.id} ${category.name}`) ? "Solana native" : (matchedPools.length ? "Solana matched" : "Global context"),
        family: /solana/i.test(`${category.id} ${category.name}`) ? category.id : /tokenized|rwa|real.world|etf|etp|rstock/i.test(`${category.id} ${category.name}`) ? "tokenized-assets" : /artificial|ai.agent|\bai\b/i.test(`${category.id} ${category.name}`) ? "ai" : /defi|decentralized.finance/i.test(`${category.id} ${category.name}`) ? "defi" : category.id
      };
    })
    .map((category, _, arr) => {
      const usage = new Map();
      for (const item of arr) for (const pool of item.matchedPools) usage.set((pool.attributes?.address || pool.id || pool.attributes?.name || pool), (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 0) + 1);
      const shared = category.matchedPools.filter((pool) => (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 0) > 1).length;
      const weightedReserve = category.matchedPools.reduce((sum, pool) => sum + (Number(pool.attributes?.reserve_in_usd) || 0) / (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 1), 0);
      const weightedVolume = category.matchedPools.reduce((sum, pool) => sum + (Number(pool.attributes?.volume_usd?.h24) || 0) / (usage.get((pool.attributes?.address || pool.id || pool.attributes?.name || pool)) || 1), 0);
      return { ...category, sharedMatchedPools: shared, matchedReserve: weightedReserve, matchedVolume: weightedVolume };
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
  return flags;
}

export function summarizePools(pools) {
  const valid = (pools || []).filter((p) => Number(p.attributes?.reserve_in_usd) > 0);
  const reserve = valid.reduce((s, p) => s + Number(p.attributes.reserve_in_usd), 0);
  const volume = valid.reduce((s, p) => s + (Number(p.attributes.volume_usd?.h24) || 0), 0);
  const flagged = valid.filter((p) => poolRisk(p).length).length;
  return { count: valid.length, reserve, volume, turnover: reserve ? volume / reserve : null, flagged };
}

const STABLE_SYMBOLS = new Set(["usdt","usdc","dai","usds","usde","fdusd","pyusd","usdg"]);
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
  const volume = valid.reduce((s, c) => s + (Number(c.total_volume) || 0), 0);
  const topMover = [...valid].sort((a, b) => num(b.price_change_percentage_24h) - num(a.price_change_percentage_24h))[0];
  return { count: valid.length, positive, positiveShare: positive / valid.length, medianChange24h: median, medianChange7d, positive7d, volume24h: volume, topMover, excludedStablecoins: (coins || []).filter((c)=>STABLE_SYMBOLS.has(String(c.symbol||"").toLowerCase())).length, excludedMissingData: (coins || []).filter((c)=>!STABLE_SYMBOLS.has(String(c.symbol||"").toLowerCase())&&!Number.isFinite(num(c.price_change_percentage_24h))).length, count7d: changes7d.length };
}

export function buildRecap(ranked, pools, fetchedAt, breadth = null) {
  const clean = ranked.filter((item) => !item.signal.startsWith("Composition"));
  const leader = clean.find((item) => item.tier !== "Global context") || null;
  const globalLeader = clean.find((item) => item.tier === "Global context") || null;
  const laggard = [...clean].sort((a, b) => a.market_cap_change_24h - b.market_cap_change_24h)[0];
  const pool = pools[0]?.attributes;
  const summary = summarizePools(pools);
  const lines = [
    `Solana narrative radar, ${fetchedAt}`,
    leader ? `Solana evidenced leader: ${leader.name} (${leader.tier}), score ${leader.score}/100, completeness ${leader.completeness}/100, evidence strength ${leader.evidenceStrength}/100, market cap change ${Number(leader.market_cap_change_24h).toFixed(2)}% in 24h, matched Solana pools ${leader.matchedPools?.length || 0}.` : "Solana evidenced leader: unavailable in the tracked set.",
    globalLeader ? `Global context leader, not Solana evidence: ${globalLeader.name}, score ${globalLeader.score}/100, matched Solana pools ${globalLeader.matchedPools?.length || 0}.` : "Global context leader: unavailable.",
    laggard ? `Weakest tracked narrative: ${laggard.name}, ${Number(laggard.market_cap_change_24h).toFixed(2)}% in 24h.` : "Weakest narrative: unavailable.",
    breadth ? `Solana ecosystem breadth excluding stablecoins: ${breadth.positive}/${breadth.count} tracked coins positive in 24h, median ${breadth.medianChange24h.toFixed(2)}%, 7d median ${breadth.medianChange7d == null ? "n/a" : breadth.medianChange7d.toFixed(2) + "%"}.` : "Solana ecosystem breadth: unavailable.",
    pool ? `Top trending Solana pool: ${String(pool.name || "Unnamed pool").replace(/\s+/g, " ")}, reserve USD ${Number(pool.reserve_in_usd || 0).toLocaleString("en-US", {maximumFractionDigits: 0})}, 24h volume USD ${Number(pool.volume_usd?.h24 || 0).toLocaleString("en-US", {maximumFractionDigits: 0})}. Tracked pool reserve USD ${summary.reserve.toLocaleString("en-US", {maximumFractionDigits: 0})}.` : "Trending pool: unavailable.",
    "Data powered by CoinGecko. On-chain data powered by GeckoTerminal. Research only, not financial advice."
  ];
  return lines.join("\n");
}

export function rankedToCsv(ranked) {
  const esc = (v) => { const text = String(v ?? ""); const safe = /^[=+\-@]/.test(text) ? "'" + text : text; return `"${safe.replace(/"/g, '""')}"`; };
  const rows = [["name","tier","signal","score","completeness","evidence_strength","momentum","activity","scale","anomaly_penalty","market_cap_change_24h_pct","turnover","market_cap_usd","volume_24h_usd","matched_pools","shared_matched_pools","matched_pool_names","matched_reserve_weighted_usd","matched_volume_weighted_usd","fetched_at","attribution"]];
  for (const item of ranked) rows.push([item.name,item.tier,item.signal,item.score,item.completeness,item.evidenceStrength,item.breakdown?.momentum,item.breakdown?.activity,item.breakdown?.scale,item.breakdown?.anomalyPenalty,item.market_cap_change_24h,item.turnover,item.market_cap,item.volume_24h,item.matchedPools?.length || 0,item.sharedMatchedPools || 0,(item.matchedPools||[]).map(p=>p.attributes?.name).join("; "),item.matchedReserve || 0,item.matchedVolume || 0,item.fetchedAt || "","Data powered by CoinGecko. On-chain data powered by GeckoTerminal."]);
  return rows.map((row) => row.map(esc).join(",")).join("\n");
}
