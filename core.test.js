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
