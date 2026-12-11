import test from "node:test";
import assert from "node:assert/strict";
import { rankCategories, categorySignal, poolRisk, buildRecap, scoreBreakdown, matchPoolsToCategory, summarizePools, solanaBreadth, rankedToCsv, confidenceFor, isRelevantCategory } from "../src/core.js";

const categories=[
 {id:"solana-ecosystem",name:"Solana Ecosystem",market_cap:1e10,volume_24h:1e9,market_cap_change_24h:4},
 {id:"meme-token",name:"Meme",market_cap:1e9,volume_24h:1e8,market_cap_change_24h:80},
 {id:"unrelated",name:"Unrelated",market_cap:1e12,volume_24h:1e11,market_cap_change_24h:10}
];
test("ranks relevant categories and puts anomalies last",()=>{
  const ranked=rankCategories(categories);
  assert.equal(ranked.length,2);
  assert.equal(ranked[0].name,"Solana Ecosystem");
  assert.match(ranked[1].signal,/Composition anomaly/);
});
test("score breakdown exposes subscores and anomaly penalty",()=>{
  const b=scoreBreakdown(categories[1]);
  assert.equal(b.anomalyPenalty,18);
  assert.ok(b.momentum<=55&&b.activity<=30&&b.scale<=15&&b.total<=100);
});
test("flags composition anomaly",()=>assert.match(categorySignal({market_cap_change_24h:74}),/Composition anomaly/));
test("matches pools to meme narrative by base token",()=>{
  const pools=[{attributes:{name:"BONK / SOL",reserve_in_usd:"100000",volume_usd:{h24:"50000"}},relationships:{base_token:{data:{id:"t1"}}}}];
  const tokens={t1:{attributes:{name:"Bonk",symbol:"BONK"}}};
  assert.equal(matchPoolsToCategory({id:"meme",name:"Meme"},pools,tokens).length,1);
  assert.equal(matchPoolsToCategory({id:"oracle",name:"Oracle"},pools,tokens).length,0);
});
test("flags thin and extreme pools",()=>{
  const flags=poolRisk({attributes:{address:"x",reserve_in_usd:"10000",volume_usd:{h24:"500000"},price_change_percentage:{h24:"200"},pool_created_at:new Date().toISOString()}});
  assert.deepEqual(flags,["thin reserve","extreme turnover","extreme 24h move","new pool"]);
});
test("pool summary aggregates reserve volume and flags",()=>{
  const s=summarizePools([{attributes:{address:"a",reserve_in_usd:"100000",volume_usd:{h24:"50000"},price_change_percentage:{h24:"1"},pool_created_at:"2020-01-01"}}]);
  assert.equal(s.reserve,100000); assert.equal(s.turnover,0.5); assert.equal(s.flagged,0);
});
test("breadth computes positive share and median",()=>{
  const b=solanaBreadth([{name:"A",price_change_percentage_24h:2,total_volume:10},{name:"B",price_change_percentage_24h:-1,total_volume:20},{name:"C",price_change_percentage_24h:5,total_volume:30}]);
  assert.equal(b.positive,2); assert.equal(b.medianChange24h,2); assert.equal(b.topMover.name,"C");
});
test("confidence drops for anomalies and rises with matched pools",()=>{
  assert.ok(confidenceFor(categories[0],[{},{}])>confidenceFor(categories[1],[]));
});
test("recap and csv carry attribution and evidence fields",()=>{
  const ranked=rankCategories(categories);
  const recap=buildRecap(ranked,[],"2026-12-10T11:34:00Z",solanaBreadth([{name:"A",price_change_percentage_24h:1,total_volume:1}]));
  assert.match(recap,/Data powered by CoinGecko/);
  assert.match(rankedToCsv(ranked),/matched_pools/);
});
test("invalid category data returns no score",()=>{
  assert.equal(scoreBreakdown({market_cap:"x",volume_24h:1,market_cap_change_24h:1}),null);
  assert.deepEqual(rankCategories(null),[]);
});

test("excludes non-Solana chain categories",()=>{assert.equal(isRelevantCategory({id:"robinhood-chain-meme",name:"Robinhood Chain Meme"}),false);assert.equal(isRelevantCategory({id:"solana-meme",name:"Solana Meme"}),true);});
test("matching avoids substring false positives",()=>{
  const pools=[{attributes:{name:"RAIN / SOL",reserve_in_usd:"100000",volume_usd:{h24:"1"}},relationships:{base_token:{data:{id:"t"}}}},{attributes:{name:"Caterpillar / SOL",reserve_in_usd:"100000",volume_usd:{h24:"1"}},relationships:{base_token:{data:{id:"t2"}}}}];
  const tokens={t:{attributes:{name:"Rain",symbol:"RAIN"}},t2:{attributes:{name:"Caterpillar",symbol:"CATERPILLAR"}}};
  assert.equal(matchPoolsToCategory({id:"artificial-intelligence",name:"Artificial Intelligence"},pools,tokens).length,0);
  assert.equal(matchPoolsToCategory({id:"meme",name:"Meme"},pools,tokens).length,0);
});
test("breadth median even count and stable exclusion",()=>{
  const b=solanaBreadth([{name:"A",symbol:"a",price_change_percentage_24h:0,price_change_percentage_7d_in_currency:0,total_volume:1},{name:"B",symbol:"b",price_change_percentage_24h:10,price_change_percentage_7d_in_currency:20,total_volume:1},{name:"Tether",symbol:"usdt",price_change_percentage_24h:0,total_volume:999}]);
  assert.equal(b.medianChange24h,5); assert.equal(b.count,2); assert.equal(b.excludedStablecoins,1);
});
test("null values are missing data, not zero",()=>{
  assert.equal(scoreBreakdown({market_cap_change_24h:null,market_cap:1e9,volume_24h:1e8}),null);
  assert.equal(categorySignal({market_cap_change_24h:""}),"Data missing");
  assert.equal(solanaBreadth([{symbol:"a",price_change_percentage_24h:null,total_volume:1}]),null);
});
test("non-Solana chains excluded",()=>{
  assert.equal(isRelevantCategory({id:"sui-meme",name:"Sui Meme"}),false);
  assert.equal(isRelevantCategory({id:"near-defi",name:"NEAR DeFi"}),false);
});
test("chain exclusion token boundary",()=>{
  assert.equal(isRelevantCategory({id:"base-meme",name:"Base Meme"}),false);
  assert.equal(isRelevantCategory({id:"stone-defi",name:"Stone DeFi"}),true);
  assert.equal(isRelevantCategory({id:"nearby-gaming",name:"Nearby Gaming"}),true);
});

test("bridged stablecoin categories excluded and recap separates global leader",()=>{
  assert.equal(isRelevantCategory({id:"bridged-dai",name:"Bridged DAI"}),false);
  const ranked=rankCategories([{id:"tokenized",name:"Tokenized Assets",market_cap:1e10,volume_24h:1e9,market_cap_change_24h:10},{id:"solana-ecosystem",name:"Solana Ecosystem",market_cap:1e10,volume_24h:1e9,market_cap_change_24h:1}]);
  const recap=buildRecap(ranked,[],"2026-12-10T00:00:00Z",null);
  assert.match(recap,/Solana evidenced leader: Solana Ecosystem/);
  assert.match(recap,/Global context leader, not Solana evidence: Tokenized Assets/);
});
test("csv neutralizes formula injection",()=>{
  assert.match(rankedToCsv([{name:"=HYPERLINK(x)",tier:"Global context",signal:"Flat",score:1,completeness:1,evidenceStrength:1,breakdown:{},matchedPools:[]}]),/"'=HYPERLINK/);
});

test("pool matching uses base token only, never quote SOL",()=>{
  const mk=(name,base,quote)=>({attributes:{name},relationships:{base_token:{data:{id:"b"}},quote_token:{data:{id:"q"}}}});
  const toks=(b,q)=>({b:{attributes:b},q:{attributes:q}});
  const solanaCat={id:"solana-ecosystem",name:"Solana Ecosystem"};
  const memeCat={id:"solana-meme-coins",name:"Solana Meme Coins"};
  assert.equal(matchPoolsToCategory(solanaCat,[mk("XYZ / SOL",{name:"XYZ",symbol:"xyz"},{name:"Solana",symbol:"sol"})],toks({name:"XYZ",symbol:"xyz"},{name:"Solana",symbol:"sol"})).length,0);
  assert.equal(matchPoolsToCategory(memeCat,[mk("SOL / BONK",{name:"Solana",symbol:"sol"},{name:"Bonk",symbol:"bonk"})],toks({name:"Solana",symbol:"sol"},{name:"Bonk",symbol:"bonk"})).length,0);
});

import { matchReasonsFor, evidenceStrengthFor } from "../src/core.js";
test("match reasons state the keyword and evidence strength needs strong Solana pools",()=>{
  const pool={attributes:{name:"BONK / SOL"},relationships:{base_token:{data:{id:"solana_bonk"}}}};
  assert.ok(matchReasonsFor({id:"meme",name:"Meme"},pool).includes("bonk"));
  const complete={id:"meme",name:"Meme",market_cap_change_24h:1,market_cap:2e9,volume_24h:2e8,updated_at:"2026-12-11",top_3_coins_id:["a"]};
  const strong=[0,1,2,3].map(()=>({attributes:{reserve_in_usd:"3000000"}}));
  assert.equal(evidenceStrengthFor(complete,strong),100);
  assert.ok(evidenceStrengthFor(complete,[{},{},{}])<=25);
});
test("family dedup never drops Solana native categories",()=>{
  const cats=[
    {id:"solana-defi",name:"Solana DeFi",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["a"]},
    {id:"decentralized-finance-defi",name:"DeFi",market_cap:9e10,volume_24h:9e9,market_cap_change_24h:3,updated_at:"2026-12-11",top_3_coins_id:["b"]}
  ];
  const ranked=rankCategories(cats,10,[],{});
  assert.ok(ranked.some(i=>i.id==="solana-defi"));
});

test("regression: generic pepe dust pool gives no meme subcategory Solana evidence",()=>{
  // QEPE/WBTC style pool. The base token name carries the generic keyword
  // pepe. Total reserve USD 14.044, so shared across four subcategories the
  // old weighted matched reserve was USD 3.511 each, yet all four were
  // labelled Solana matched with evidence 60. That must never recur.
  const pool={attributes:{name:"QEPE / WBTC",address:"qepepool",reserve_in_usd:"14.044",volume_usd:{h24:"100"}},relationships:{base_token:{data:{id:"qepe"}}}};
  const tokens={qepe:{attributes:{name:"QEPE Pepe",symbol:"QEPE"}}};
  const subcategories=[
    {id:"chinese-meme",name:"Chinese Meme"},
    {id:"desci-meme",name:"Desci Meme"},
    {id:"commodities-meme",name:"Commodities Meme"},
    {id:"country-themed-meme",name:"Country-Themed Meme"}
  ].map((c)=>({...c,market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["a"]}));
  for(const category of subcategories){
    assert.equal(matchPoolsToCategory(category,[pool],tokens).length,0,category.id);
    assert.deepEqual(matchReasonsFor(category,pool,tokens),[],category.id);
  }
  const generic={id:"meme-token",name:"Meme",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["a"]};
  assert.equal(matchPoolsToCategory(generic,[pool],tokens).length,1);
  const ranked=rankCategories([...subcategories,generic],10,[pool],tokens);
  for(const item of ranked){
    assert.notEqual(item.tier,"Solana matched",item.id);
    assert.ok(item.evidenceStrength<=25,`${item.id} evidence ${item.evidenceStrength}`);
  }
});
test("meme subcategories match only subcategory specific keywords",()=>{
  const mk=(name,symbol)=>({attributes:{name:`${symbol} / SOL`,reserve_in_usd:"200000"},relationships:{base_token:{data:{id:symbol}}}});
  const panda=mk("Panda Coin","PANDA"); const gold=mk("Gold Reserve","GOLD");
  const tokens={PANDA:{attributes:{name:"Panda Coin",symbol:"PANDA"}},GOLD:{attributes:{name:"Gold Reserve",symbol:"GOLD"}}};
  assert.equal(matchPoolsToCategory({id:"chinese-meme",name:"Chinese Meme"},[panda],tokens).length,1);
  assert.equal(matchPoolsToCategory({id:"desci-meme",name:"Desci Meme"},[panda],tokens).length,0);
  assert.equal(matchPoolsToCategory({id:"commodities-meme",name:"Commodities Meme"},[gold],tokens).length,1);
  assert.equal(matchPoolsToCategory({id:"chinese-meme",name:"Chinese Meme"},[gold],tokens).length,0);
});
test("evidence strength ignores global size and follows matched reserve",()=>{
  const huge={id:"meme-token",name:"Meme",market_cap:1e12,volume_24h:1e11,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["a"]};
  assert.ok(evidenceStrengthFor(huge,[])<=25);
  const dust=[{attributes:{reserve_in_usd:"3.511"}}];
  const thin=[{attributes:{reserve_in_usd:"20000"}}];
  const deep=[{attributes:{reserve_in_usd:"2000000"}},{attributes:{reserve_in_usd:"2000000"}}];
  assert.ok(evidenceStrengthFor(huge,dust)<=25);
  assert.ok(evidenceStrengthFor(huge,thin)>evidenceStrengthFor(huge,dust));
  assert.ok(evidenceStrengthFor(huge,deep)>evidenceStrengthFor(huge,thin));
  assert.ok(evidenceStrengthFor(huge,deep)>=70);
});
test("dust matched pool stays global context, meaningful reserve is Solana matched",()=>{
  const category={id:"meme-token",name:"Meme",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["a"]};
  const mkPool=(reserve)=>({attributes:{name:"BONK / SOL",address:"bonkpool",reserve_in_usd:String(reserve),volume_usd:{h24:"1000"}},relationships:{base_token:{data:{id:"bonk"}}}});
  const tokens={bonk:{attributes:{name:"Bonk",symbol:"BONK"}}};
  assert.equal(rankCategories([category],10,[mkPool(500)],tokens)[0].tier,"Global context");
  assert.equal(rankCategories([category],10,[mkPool(250000)],tokens)[0].tier,"Solana matched");
});

import { identityMatchFor, matchDetailsFor, mergePoolPages, makeSnapshot, validSnapshot, rotationDelta, validateRanked, rankStability } from "../src/core.js";
test("identity match uses mint backed coingecko coin id in category top 3",()=>{
  const pool={attributes:{name:"BONK / SOL",address:"pooladdr",reserve_in_usd:"500000",volume_usd:{h24:"1000"}},relationships:{base_token:{data:{id:"solana_bonk"}}}};
  const tokens={solana_bonk:{attributes:{name:"Bonk",symbol:"BONK",address:"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",coingecko_coin_id:"bonk"}}};
  const category={id:"solana-meme-coins",name:"Solana Meme Coins",top_3_coins_id:["bonk","dogwifcoin","popcat"]};
  const identity=identityMatchFor(category,pool,tokens);
  assert.equal(identity.type,"identity");
  assert.equal(identity.mint,"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
  assert.equal(matchPoolsToCategory(category,[pool],tokens).length,1);
  assert.ok(matchReasonsFor(category,pool,tokens)[0].startsWith("identity:coingecko_coin_id=bonk"));
  assert.equal(matchDetailsFor(category,pool,tokens).matchType,"identity");
});
test("identity match requires top 3 membership and never matches SOL base",()=>{
  const bonkPool={attributes:{name:"BONK / SOL"},relationships:{base_token:{data:{id:"b"}}}};
  const bonkTokens={b:{attributes:{name:"Bonk",symbol:"BONK",address:"mintbonk",coingecko_coin_id:"bonk"}}};
  assert.equal(identityMatchFor({id:"chinese-meme",name:"Chinese Meme",top_3_coins_id:["a","b2","c"]},bonkPool,bonkTokens),null);
  assert.equal(identityMatchFor({id:"meme",name:"Meme"},bonkPool,bonkTokens),null);
  const solPool={attributes:{name:"SOL / USDC"},relationships:{base_token:{data:{id:"s"}}}};
  const solTokens={s:{attributes:{name:"Solana",symbol:"SOL",address:"So11111111111111111111111111111111111111112",coingecko_coin_id:"solana"}}};
  assert.equal(identityMatchFor({id:"solana-ecosystem",name:"Solana Ecosystem",top_3_coins_id:["solana"]},solPool,solTokens),null);
  assert.equal(matchPoolsToCategory({id:"solana-ecosystem",name:"Solana Ecosystem",top_3_coins_id:["solana"]},[solPool],solTokens).length,0);
});
test("identity match can evidence a meme subcategory, keyword alone cannot",()=>{
  const pool={attributes:{name:"XYZ / SOL",address:"p1",reserve_in_usd:"400000",volume_usd:{h24:"1000"}},relationships:{base_token:{data:{id:"x"}}}};
  const tokens={x:{attributes:{name:"Xyz",symbol:"XYZ",address:"mintxyz",coingecko_coin_id:"xyz-coin"}}};
  const subcategory={id:"desci-meme",name:"Desci Meme",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["xyz-coin"]};
  const ranked=rankCategories([subcategory],10,[pool],tokens);
  assert.equal(ranked[0].identityMatchedPools,1);
  assert.equal(ranked[0].tier,"Solana matched");
  const noTop3={...subcategory,top_3_coins_id:["other"]};
  assert.equal(matchPoolsToCategory(noTop3,[pool],tokens).length,0);
});
test("mergePoolPages deduplicates overlapping trending pages",()=>{
  const mk=(address)=>({id:address,attributes:{address,name:address}});
  const merged=mergePoolPages([[mk("a"),mk("b"),mk("c")],[mk("c"),mk("d")],null,[]]);
  assert.deepEqual(merged.pools.map((p)=>p.attributes.address),["a","b","c","d"]);
  assert.equal(merged.inputCount,5);
  assert.equal(merged.duplicatesRemoved,1);
  assert.deepEqual(mergePoolPages(null),{pools:[],inputCount:0,duplicatesRemoved:0});
});
test("snapshot delta compares score rank tier and reserve, new entries stay null",()=>{
  const prevRanked=[
    {id:"a",score:50,tier:"Global context",market_cap_change_24h:1,matchedReserve:0,evidenceStrength:20},
    {id:"b",score:60,tier:"Solana native",market_cap_change_24h:2,matchedReserve:100000,evidenceStrength:50}
  ];
  const snapshot=makeSnapshot(prevRanked,"2026-12-11T00:00:00Z");
  const current=[
    {id:"b",score:66.5,tier:"Solana native",matchedReserve:150000},
    {id:"a",score:48,tier:"Solana matched",matchedReserve:20000},
    {id:"c",score:40,tier:"Global context",matchedReserve:0}
  ];
  const delta=rotationDelta(current,snapshot,"2026-12-11T01:00:00Z");
  assert.equal(delta.comparedCount,2);
  assert.equal(delta.byId.b.scoreDelta,6.5);
  assert.equal(delta.byId.b.rankDelta,1);
  assert.equal(delta.byId.b.matchedReserveDelta,50000);
  assert.equal(delta.byId.a.tierChanged,true);
  assert.equal(delta.byId.c.isNew,true);
  assert.equal(delta.byId.c.scoreDelta,null);
  assert.equal(delta.movers[0].id,"b");
});
test("snapshot guards reject fresh, stale, future, and malformed snapshots",()=>{
  const snapshot=makeSnapshot([{id:"a",score:50,tier:"Global context",matchedReserve:0,evidenceStrength:10}],"2026-12-11T00:00:00Z");
  const ranked=[{id:"a",score:55,tier:"Global context",matchedReserve:0}];
  assert.equal(rotationDelta(ranked,snapshot,"2026-12-11T00:02:00Z"),null);
  assert.equal(rotationDelta(ranked,snapshot,"2026-12-20T00:00:00Z"),null);
  assert.equal(validSnapshot(snapshot,Date.parse("2026-12-10T00:00:00Z")),false);
  assert.equal(validSnapshot({version:1,fetchedAt:"2026-12-11T00:00:00Z",items:[{id:"a"}]},Date.parse("2026-12-11T01:00:00Z")),false);
  assert.equal(makeSnapshot(ranked,"not-a-date"),null);
});
test("validateRanked passes a sound ranking and catches a tier floor violation",()=>{
  const category={id:"meme-token",name:"Meme",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["bonk"]};
  const pool={attributes:{name:"BONK / SOL",address:"p",reserve_in_usd:"250000",volume_usd:{h24:"1000"}},relationships:{base_token:{data:{id:"bonk"}}}};
  const tokens={bonk:{attributes:{name:"Bonk",symbol:"BONK",address:"mintbonk",coingecko_coin_id:"bonk"}}};
  const ranked=rankCategories([category],10,[pool],tokens);
  const good=validateRanked(ranked);
  assert.equal(good.passed,good.total);
  const bad=validateRanked([{...ranked[0],matchedReserve:500}]);
  assert.ok(bad.passed<bad.total);
  assert.equal(bad.checks.find((c)=>c.name==="Solana matched reserve floor").pass,false);
});
test("rankStability reports top overlap and spearman under weight variants",()=>{
  const cats=Array.from({length:12},(_,i)=>({id:`solana-cat-${i}`,name:`Solana Cat ${i}`,market_cap:1e9*(i+1),volume_24h:1e8*(12-i),market_cap_change_24h:i-5}));
  const stability=rankStability(cats,5);
  assert.equal(stability.count,12);
  assert.equal(stability.variants.length,3);
  for(const variant of stability.variants){
    assert.ok(variant.topOverlap>=0&&variant.topOverlap<=5);
    assert.ok(variant.spearman>=-1&&variant.spearman<=1);
  }
  assert.equal(rankStability(cats.slice(0,2)),null);
  const same=rankStability(cats.map((c)=>({...c,market_cap_change_24h:2,volume_24h:c.market_cap/10})),5);
  assert.ok(same.variants.every((v)=>v.spearman===1&&v.topOverlap===5));
});
test("scoreBreakdown default weights unchanged, alternate weights rescale parts",()=>{
  const category={market_cap:1e10,volume_24h:1e9,market_cap_change_24h:4};
  const base=scoreBreakdown(category);
  assert.deepEqual(scoreBreakdown(category,{momentum:55,activity:30,scale:15}),base);
  const alt=scoreBreakdown(category,{momentum:45,activity:40,scale:15});
  assert.ok(alt.momentum<base.momentum&&alt.activity>base.activity);
  assert.equal(scoreBreakdown(category,{momentum:-1}),null);
});
test("csv carries identity, mint, and delta columns",()=>{
  const csv=rankedToCsv([{name:"Meme",tier:"Solana matched",signal:"Improving",score:50,completeness:100,evidenceStrength:60,breakdown:{momentum:30,activity:10,scale:10,anomalyPenalty:0},matchedPools:[{attributes:{name:"BONK / SOL"}}],identityMatchedPools:1,matchedDetails:[{matchType:"identity",mint:"mintbonk"}],delta:{prevScore:45,scoreDelta:5,prevRank:3,rankDelta:2},snapshotAt:"2026-12-11T00:00:00Z"}]);
  assert.match(csv,/identity_matched_pools/);
  assert.match(csv,/"identity"/);
  assert.match(csv,/"mintbonk"/);
  assert.match(csv,/score_delta/);
});
import { poolQuality, appendSnapshotHistory, rotationHistory } from "../src/core.js";
test("member identity widens matching beyond top 3 and stays labelled",()=>{
  const category={id:"parody-meme-coins",name:"Parody Meme Coins",market_cap:2e9,volume_24h:2e8,market_cap_change_24h:1,updated_at:"2026-12-11",top_3_coins_id:["other-coin"]};
  const pool={attributes:{name:"TROLL / SOL",address:"p1",reserve_in_usd:"1500000",volume_usd:{h24:"90000"}},relationships:{base_token:{data:{id:"troll"}}}};
  const tokens={troll:{attributes:{name:"Troll",symbol:"TROLL",address:"minttroll",coingecko_coin_id:"troll-2"}}};
  assert.equal(matchPoolsToCategory(category,[pool],tokens).length,0);
  const options={memberIdsByCategory:{"parody-meme-coins":["troll-2","solana","usd-coin"]}};
  assert.equal(matchPoolsToCategory(category,[pool],tokens,options).length,1);
  const detail=matchDetailsFor(category,pool,tokens,options);
  assert.equal(detail.matchType,"identity-member");
  assert.equal(detail.identitySource,"member");
  assert.match(detail.reasons[0],/identity-member:coingecko_coin_id=troll-2/);
  const ranked=rankCategories([category],10,[pool],tokens,options);
  assert.equal(ranked[0].memberIdentityMatchedPools,1);
  assert.equal(ranked[0].identityMatchedPools,0);
  assert.equal(ranked[0].tier,"Solana matched");
  const solPool={attributes:{name:"SOL / USDC",address:"p2",reserve_in_usd:"9000000",volume_usd:{h24:"1"}},relationships:{base_token:{data:{id:"sol"}}}};
  const solTokens={sol:{attributes:{name:"Solana",symbol:"SOL",address:"mintsol",coingecko_coin_id:"solana"}}};
  assert.equal(identityMatchFor(category,solPool,solTokens,["solana"]),null);
});
test("pool quality reads buy share, traders, and fdv ratio",()=>{
  const pool={attributes:{address:"a",reserve_in_usd:"20000",fdv_usd:"2000000",volume_usd:{h24:"1000"},price_change_percentage:{h24:"1"},pool_created_at:"2020-01-01",transactions:{h24:{buys:30,sells:170,unique_traders:88}}}};
  const q=poolQuality(pool);
  assert.equal(q.trades24h,200);
  assert.equal(q.buyShare24h,0.15);
  assert.equal(q.uniqueTraders24h,88);
  assert.equal(q.fdvReserveRatio,100);
  const flags=poolRisk(pool);
  assert.ok(flags.includes("sell heavy flow"));
  assert.ok(flags.includes("fdv far above reserve"));
  const quiet=poolQuality({attributes:{reserve_in_usd:"100000"}});
  assert.equal(quiet.buyShare24h,null);
  assert.equal(quiet.trades24h,null);
});
test("pool summary reports median reserve and sell heavy count",()=>{
  const mk=(reserve,buys,sells)=>({attributes:{address:String(reserve),reserve_in_usd:String(reserve),volume_usd:{h24:"10"},price_change_percentage:{h24:"0"},pool_created_at:"2020-01-01",transactions:{h24:{buys,sells}}}});
  const s=summarizePools([mk(10000,10,190),mk(30000,60,40),mk(200000,50,50)]);
  assert.equal(s.medianReserve,30000);
  assert.equal(s.trades24h,400);
  assert.equal(s.sellHeavy,1);
});
test("snapshot history caps, prunes, and reports entrants exits persistence",()=>{
  const snap=(at,items)=>makeSnapshot(items,at);
  const a=snap("2026-12-11T00:00:00Z",[{id:"x",score:50,tier:"Global context",matchedReserve:0,evidenceStrength:1},{id:"y",score:40,tier:"Global context",matchedReserve:0,evidenceStrength:1}]);
  const b=snap("2026-12-11T01:00:00Z",[{id:"x",score:55,tier:"Global context",matchedReserve:0,evidenceStrength:1},{id:"z",score:45,tier:"Global context",matchedReserve:0,evidenceStrength:1}]);
  let history=appendSnapshotHistory([],a,Date.parse("2026-12-11T00:01:00Z"));
  history=appendSnapshotHistory(history,a,Date.parse("2026-12-11T00:02:00Z"));
  assert.equal(history.length,1);
  history=appendSnapshotHistory(history,b,Date.parse("2026-12-11T01:01:00Z"));
  assert.equal(history.length,2);
  const current=[{id:"x",score:60},{id:"w",score:30}];
  const result=rotationHistory(current,history,"2026-12-11T02:00:00Z");
  assert.equal(result.snapshots,2);
  assert.deepEqual(result.entrants,["w"]);
  assert.deepEqual(result.exits,["z"]);
  assert.equal(result.byId.x.appearances,2);
  assert.equal(result.byId.x.topAppearances,2);
  assert.equal(rotationHistory(current,[],"2026-12-11T02:00:00Z"),null);
  assert.equal(appendSnapshotHistory([a],b,Date.parse("2026-12-25T00:00:00Z")).length,0);
});
test("validateRanked expanded checks catch double counted reserve",()=>{
  const category={id:"meme-token",name:"Meme",market_cap:5e9,volume_24h:5e8,market_cap_change_24h:2,updated_at:"2026-12-11",top_3_coins_id:["bonk"]};
  const pool={attributes:{name:"BONK / SOL",address:"p",reserve_in_usd:"250000",volume_usd:{h24:"1000"}},relationships:{base_token:{data:{id:"bonk"}}}};
  const tokens={bonk:{attributes:{name:"Bonk",symbol:"BONK",address:"mintbonk",coingecko_coin_id:"bonk"}}};
  const ranked=rankCategories([category],10,[pool],tokens);
  assert.equal(validateRanked(ranked).total,11);
  assert.equal(validateRanked(ranked).passed,11);
  const bad=validateRanked([{...ranked[0],matchedReserve:999999}]);
  assert.equal(bad.checks.find((c)=>c.name==="weighted reserve never exceeds unweighted").pass,false);
});
test("recap history line only when history exists",()=>{
  const ranked=[{name:"Solana Ecosystem",tier:"Solana native",signal:"Improving",score:50,completeness:100,evidenceStrength:60,market_cap_change_24h:2,matchedPools:[]}];
  assert.doesNotMatch(buildRecap(ranked,[],"2026-12-11T00:00:00Z"),/Rotation history/);
  const withHistory=buildRecap(ranked,[],"2026-12-11T00:00:00Z",null,null,{snapshots:3,oldestFetchedAt:"2026-12-10T00:00:00Z",entrants:["a"],exits:[]});
  assert.match(withHistory,/Rotation history in this browser: 3 stored snapshot/);
  assert.match(withHistory,/not a CoinGecko historical series/);
});
