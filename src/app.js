import { rankCategories, poolRisk, poolQuality, buildRecap, summarizePools, solanaBreadth, rankedToCsv, mergePoolPages, makeSnapshot, rotationDelta, appendSnapshotHistory, rotationHistory, validateRanked, rankStability, historicalRotationValidation, historicalValidationLine } from "./core.js";
import { coinGeckoRequest, onchainRequest, dataModeLabel } from "./api.js";
let userKey=""; const apiMode=()=>userKey?"pro":"public";
const $=(id)=>document.getElementById(id);
const money=(v)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v).toLocaleString("en-US",{maximumFractionDigits:0}):"n/a";
const pct=(v)=>v!=null&&v!==""&&Number.isFinite(Number(v))?`${Number(v)>=0?"+":""}${Number(v).toFixed(2)}%`:"n/a";
const esc=(v)=>String(v??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let state={ranked:[],pools:[],breadth:null,fetchedAt:"",sources:{},delta:null,history:null,historicalValidation:null,validation:null,stability:null,poolSample:null,categories:[],tokenById:{},memberIdsByCategory:{}};
async function getJson(url,headers={}){
  const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),12000);
  try{const r=await fetch(url,{headers,signal:controller.signal}); if(!r.ok) throw new Error(`${r.status} from ${new URL(url).hostname}`); return await r.json();}
  finally{clearTimeout(timer);}
}
async function loadSource(key,url,headers,fetchedAt,validate=()=>true){
  try{const data=await getJson(url,headers); if(!validate(data)) throw new Error("malformed payload from "+new URL(url).hostname); try{localStorage.setItem(key,JSON.stringify({fetchedAt,data}));}catch{}
    return {data,stale:false,error:null};}
  catch(error){
    try{const cached=JSON.parse(localStorage.getItem(key)||"null"); if(cached?.data && validate(cached.data) && Date.now()-Date.parse(cached.fetchedAt)<6*3600*1000) return {data:cached.data,stale:true,cachedAt:cached.fetchedAt,error:error.message};}catch{}
    return {data:null,stale:false,error:error.message};
  }
}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);}
function renderCategories(){
  const q=$("search").value.trim().toLowerCase(); const signal=$("signalFilter").value; const tier=$("tierFilter")?.value||""; const sortBy=$("sortBy")?.value||"score";
  const rows=state.ranked.filter((i)=>(!q||i.name.toLowerCase().includes(q))&&(!signal||i.signal===signal)&&(!tier||i.tier===tier)).sort((x,y)=>sortBy==="change"?y.market_cap_change_24h-x.market_cap_change_24h:sortBy==="matched"?y.matchedReserve-x.matchedReserve:sortBy==="score"?(({"Solana native":0,"Solana matched":1,"Global context":2}[x.tier]-{"Solana native":0,"Solana matched":1,"Global context":2}[y.tier])||y.score-x.score):y.score-x.score).slice(0,14);
  $("categories").innerHTML=rows.length?rows.map((item)=>`
    <div class="row"><div><strong>${esc(item.name)}</strong>
    <small class="${item.signal.startsWith("Composition")?"warn":item.market_cap_change_24h>=0?"pos":"neg"}">${esc(item.signal)}, ${pct(item.market_cap_change_24h)} market cap, turnover ${item.turnover==null?"n/a":(item.turnover*100).toFixed(2)+"%"}</small>
    <small>Market cap USD ${money(item.market_cap)}, volume USD ${money(item.volume_24h)}, completeness ${item.completeness}/100, Solana pool evidence ${item.evidenceStrength}/100 (from matched reserve and pool quality, not global category size)</small>
    <small>${esc(item.tier)}. Matched Solana pools ${item.matchedPools.length} (${item.identityMatchedPools||0} by top 3 identity, ${item.memberIdentityMatchedPools||0} by member identity, ${item.sharedMatchedPools||0} shared, weighted), matched reserve USD ${money(item.matchedReserve)}, matched volume USD ${money(item.matchedVolume)}</small>${item.delta&&!item.delta.isNew?`<small>Since snapshot ${esc(item.snapshotAt)}: score ${item.delta.scoreDelta>=0?"+":""}${item.delta.scoreDelta}, rank change ${item.delta.rankDelta>=0?"+":""}${item.delta.rankDelta} from #${item.delta.prevRank}, matched reserve ${item.delta.matchedReserveDelta>=0?"+":""}USD ${money(item.delta.matchedReserveDelta)}${item.delta.tierChanged?", tier changed from "+esc(item.delta.prevTier):""}</small>`:item.delta?.isNew?`<small>New in tracked set since snapshot ${esc(item.snapshotAt)}</small>`:""}${state.history?.byId?.[item.id]?`<small>History in this browser: present in ${state.history.byId[item.id].appearances}/${state.history.snapshots} stored snapshots, top 10 in ${state.history.byId[item.id].topAppearances}/${state.history.snapshots}</small>`:""}<small class="matched">${item.matchedPools.length?item.matchedPools.slice(0,3).map((p,i)=>esc(p.attributes?.name||"pool")+((item.matchedReasons?.[i]?.length)?" ("+esc(item.matchedDetails?.[i]?.matchType==="identity"?"identity top 3, mint backed CoinGecko coin id":item.matchedDetails?.[i]?.matchType==="identity-member"?"identity member, mint backed CoinGecko coin id":"keyword")+": "+esc(item.matchedReasons[i].join(", "))+")":"")).join(", "):"No matched pool in trending set"}</small><button type="button" class="secondary drill" aria-label="Load top coins for ${esc(item.name)}" data-category="${esc(item.id)}" data-name="${esc(item.name)}">Top coins</button>
    <small>Subscores momentum ${item.breakdown.momentum}, activity ${item.breakdown.activity}, scale ${item.breakdown.scale}${item.breakdown.anomalyPenalty?", anomaly penalty "+item.breakdown.anomalyPenalty:""}</small></div>
    <div class="bar" role="meter" aria-label="Score for ${esc(item.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.score}" aria-valuetext="${item.score} of 100"><i style="width:${item.score}%"></i></div><div class="score">${item.score}</div></div>`).join("")
    :state.ranked.length?"<p class='muted' role='status'>No narrative matches this filter. Clear the filter to see the tracked set.</p>":"<p class='muted' role='status'>Category source unavailable. No substitute ranking is shown. Use Refresh live data to retry.</p>";
}
let loadSeq=0;
async function load(){
  const seq=++loadSeq; drillSeq++;
  $("refresh").disabled=true; $("status").textContent="Loading live sources independently";
  const fetchedAt=new Date().toISOString(); state.fetchedAt=fetchedAt;
  const catReq=coinGeckoRequest("/coins/categories",userKey);
  const coinReq=coinGeckoRequest("/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=50&page=1&price_change_percentage=24h,7d",userKey);
  const poolReq=onchainRequest("/networks/solana/trending_pools?include=base_token,dex",userKey);
  const poolReq2=onchainRequest("/networks/solana/trending_pools?include=base_token,dex&page=2",userKey);
  const poolReq3=onchainRequest("/networks/solana/trending_pools?include=base_token,dex&page=3",userKey);
  const [catRes,coinRes,poolRes,poolRes2,poolRes3]=await Promise.all([
    loadSource("narrative-categories-"+apiMode(),catReq.url,catReq.headers,fetchedAt,Array.isArray),
    loadSource("narrative-solana-coins-"+apiMode(),coinReq.url,coinReq.headers,fetchedAt,Array.isArray),
    loadSource("narrative-pools-"+apiMode(),poolReq.url,poolReq.headers,fetchedAt,(d)=>Array.isArray(d?.data)),
    loadSource("narrative-pools-p2-"+apiMode(),poolReq2.url,poolReq2.headers,fetchedAt,(d)=>Array.isArray(d?.data)),
    loadSource("narrative-pools-p3-"+apiMode(),poolReq3.url,poolReq3.headers,fetchedAt,(d)=>Array.isArray(d?.data))
  ]);
  if(seq!==loadSeq) return;
  state.sources={categories:catRes,solanaCoins:coinRes,pools:poolRes,poolsPage2:poolRes2,poolsPage3:poolRes3};
  const merged=mergePoolPages([poolRes.data?.data||[],poolRes2.data?.data||[],poolRes3.data?.data||[]]);
  const pools=merged.pools;
  state.poolSample={inputCount:merged.inputCount,duplicatesRemoved:merged.duplicatesRemoved,sampled:pools.length,pagesLoaded:[poolRes,poolRes2,poolRes3].filter(r=>r.data).length};
  const included=[poolRes,poolRes2,poolRes3].flatMap(r=>Array.isArray(r.data?.included)?r.data.included:[]);
  const tokenById=Object.fromEntries(included.filter(i=>i.type==="token").map(i=>[i.id,i]));
  const dexById=Object.fromEntries(included.filter(i=>i.type==="dex").map(i=>[i.id,i.attributes?.name||i.id]));
  state.pools=pools; state.categories=catRes.data||[]; state.tokenById=tokenById;
  state.ranked=rankCategories(state.categories,500,pools,tokenById,{memberIdsByCategory:state.memberIdsByCategory});
  state.validation=validateRanked(state.ranked);
  state.stability=rankStability(catRes.data||[]);
  const snapshotKey="narrative-snapshot-v1-"+apiMode();
  let previousSnapshot=null;
  try{previousSnapshot=JSON.parse(localStorage.getItem(snapshotKey)||"null");}catch{}
  state.delta=rotationDelta(state.ranked,previousSnapshot,fetchedAt);
  if(state.delta){for(const item of state.ranked){item.delta=state.delta.byId[item.id]||null;item.snapshotAt=state.delta.previousFetchedAt;}}
  if(catRes.data&&!catRes.stale&&(!previousSnapshot||Date.parse(fetchedAt)-Date.parse(previousSnapshot.fetchedAt)>=5*60*1000)){
    const snapshot=makeSnapshot(state.ranked,fetchedAt);
    if(snapshot){try{localStorage.setItem(snapshotKey,JSON.stringify(snapshot));}catch{}}
  }
  const historyKey="narrative-history-v1-"+apiMode();
  let storedHistory=[]; try{storedHistory=JSON.parse(localStorage.getItem(historyKey)||"[]");}catch{}
  state.history=rotationHistory(state.ranked,storedHistory,fetchedAt);
  state.historicalValidation=historicalRotationValidation([...storedHistory,makeSnapshot(state.ranked,fetchedAt)].filter(Boolean),10,Date.parse(fetchedAt));
  if(catRes.data&&!catRes.stale){const snap=makeSnapshot(state.ranked,fetchedAt); if(snap){try{localStorage.setItem(historyKey,JSON.stringify(appendSnapshotHistory(storedHistory,snap,Date.parse(fetchedAt))));}catch{}}}
  state.breadth=solanaBreadth(coinRes.data||[]);
  const summary=summarizePools(pools);
  const anomalies=state.ranked.filter(i=>i.signal.startsWith("Composition")).length;
  const leader=state.ranked.find(i=>i.tier!=="Global context"&&!i.signal.startsWith("Composition"));
  const nativeLeader=state.ranked.find(i=>i.tier==="Solana native"&&!i.signal.startsWith("Composition"));
  const matchedLeader=state.ranked.find(i=>i.tier==="Solana matched"&&!i.signal.startsWith("Composition"));
  $("kpis").innerHTML=[
    ["Solana native leader",nativeLeader?`${nativeLeader.name} ${nativeLeader.score}/100`:"Unavailable"],
    ["Solana matched leader",matchedLeader?`${matchedLeader.name} ${matchedLeader.score}/100`:"Unavailable"],
    ["Global context leader",(()=>{const g=state.ranked.find(i=>i.tier==="Global context"&&!i.signal.startsWith("Composition"));return g?`${g.name} ${g.score}/100`:"Unavailable";})()],
    ["Anomalies flagged",String(anomalies)],
    ["Solana breadth",state.breadth?`${state.breadth.positive}/${state.breadth.count} positive`:"Unavailable"],
    ["Tracked pool reserve",`USD ${money(summary.reserve)} (${state.poolSample?.sampled||pools.length} pools, median USD ${money(summary.medianReserve)})`],
    ["Flagged pools",`${summary.flagged}/${summary.count}`]
  ].map(([k,v])=>`<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("");
  renderCategories();
  $("pools").innerHTML=pools.length?pools.slice(0,20).map((pool)=>{
    const a=pool.attributes||{}; const flags=poolRisk(pool);
    const ageHours=(Date.now()-Date.parse(a.pool_created_at))/36e5;
    const age=Number.isFinite(ageHours)?(ageHours<48?`${ageHours.toFixed(1)}h`:`${(ageHours/24).toFixed(1)}d`):"n/a";
    const turnover=Number(a.reserve_in_usd)>0?Number(a.volume_usd?.h24)/Number(a.reserve_in_usd):null;
    const baseId=pool.relationships?.base_token?.data?.id; const mint=tokenById[baseId]?.attributes?.address;
    return `<tr><td><strong>${esc(String(a.name||"Unnamed pool").replace(/\s+/g," "))}</strong><br><small>${a.address?`<a href="https://www.geckoterminal.com/solana/pools/${esc(a.address)}" target="_blank" rel="noreferrer">GeckoTerminal</a> · <a href="https://solscan.io/account/${esc(a.address)}" target="_blank" rel="noreferrer">Solscan pool</a>`:"No pool address"}${mint?` · <a href="https://solscan.io/token/${esc(mint)}" target="_blank" rel="noreferrer">Solscan token</a>`:""}</small></td>
    <td>${esc(dexById[pool.relationships?.dex?.data?.id]||"Solana DEX")}</td><td>${money(a.reserve_in_usd)}</td><td>${money(a.volume_usd?.h24)}</td>
    <td>${turnover==null?"n/a":turnover.toFixed(2)+"x"}</td><td class="${Number(a.price_change_percentage?.h24)>=0?"pos":"neg"}">${pct(a.price_change_percentage?.h24)}</td><td>${age}</td>
    <td>${(()=>{const q=poolQuality(pool);return q.trades24h==null?"n/a":`${q.buys24h} buys / ${q.sells24h} sells, buy share ${Math.round(q.buyShare24h*100)}%, ${q.uniqueTraders24h??"n/a"} traders`;})()}</td>
    <td class="${flags.length?"warn":"pos"}">${flags.length?esc(flags.join(", ")):"No basic flag"}</td></tr>`;
  }).join(""):"<tr><td colspan='9' role='status'>Pool source unavailable. No substitute numbers are shown. Use Refresh live data to retry.</td></tr>";
  const b=state.breadth;
  $("breadth").innerHTML=b?`<div>${b.positive}/${b.count} non-stable Solana ecosystem coins positive in 24h, ${b.positive7d}/${b.count7d} positive in 7d.</div><div>Median 24h ${pct(b.medianChange24h)}, median 7d ${pct(b.medianChange7d)}, tracked volume USD ${money(b.volume24h)}.</div><div>Top mover ${esc(b.topMover.name)} ${pct(b.topMover.price_change_percentage_24h)}. Stablecoins excluded: ${b.excludedStablecoins}.</div>`:"CoinGecko Solana ecosystem source unavailable.";
  $("insight").textContent=leader?`${leader.name} leads the Solana evidenced tracked set at ${leader.score}/100 with completeness ${leader.completeness}/100 and Solana pool evidence strength ${leader.evidenceStrength}/100, driven by matched Solana pool reserve and pool quality, not global category size. ${leader.matchedPools.length} trending Solana pools match its keywords, with USD ${money(leader.matchedReserve)} matched reserve. Matching is context, not causal proof.`:"No clean category signal is available from the loaded sources.";
  const staleTimes=[catRes,coinRes,poolRes,poolRes2,poolRes3].filter(r=>r.stale).map(r=>r.cachedAt).sort(); $("recap").textContent=buildRecap(state.ranked,pools,staleTimes.length?fetchedAt+" (includes labelled cache from "+staleTimes[0]+")":fetchedAt,b,state.delta,state.history,state.historicalValidation);
  const sourceLine=(label,res,endpoint,count)=>`${label}: ${endpoint}, ${res.data?count+" records":"unavailable"}${res.stale?", labelled cache from "+res.cachedAt+" (age "+Math.max(0,Math.round((Date.now()-Date.parse(res.cachedAt))/60000))+" min)":""}${res.error?", error "+res.error:""}.`;
  $("evidence").innerHTML=[
    sourceLine("CoinGecko categories",catRes,catReq.url,Array.isArray(catRes.data)?catRes.data.length:0),
    sourceLine("CoinGecko Solana ecosystem",coinRes,coinReq.url,Array.isArray(coinRes.data)?coinRes.data.length:0),
    sourceLine("Solana onchain pools page 1",poolRes,poolReq.url,poolRes.data?.data?.length||0),
    sourceLine("Solana onchain pools page 2",poolRes2,poolReq2.url,poolRes2.data?.data?.length||0),
    sourceLine("Solana onchain pools page 3",poolRes3,poolReq3.url,poolRes3.data?.data?.length||0),
    `Pool sample: ${state.poolSample.sampled} unique trending pools from ${state.poolSample.pagesLoaded} page(s), ${state.poolSample.duplicatesRemoved} duplicate(s) removed. Table shows the first 20, matching uses the full sample.`,
    state.history?`Rotation history in this browser: ${state.history.snapshots} stored snapshot(s) since ${state.history.oldestFetchedAt}, entrants since previous snapshot ${state.history.entrants.join(", ")||"none"}, exits ${state.history.exits.join(", ")||"none"}. Browser local only, capped at 12 snapshots, pruned after 7 days, not a CoinGecko historical series.`:"Rotation history: no stored snapshot at least 5 minutes old in this browser yet.",
    `Pool quality from the same pool payload: ${summary.trades24h.toLocaleString("en-US")} h24 trades across sampled pools, ${summary.sellHeavy} sell heavy pool(s) by the stated rule, median reserve USD ${money(summary.medianReserve)}. Quality flags are context, they do not change scores.`,
    state.delta?`Rotation delta versus snapshot ${state.delta.previousFetchedAt}, ${state.delta.comparedCount} categories compared. Snapshot is stored in this browser only, replaced at most every 5 minutes, ignored after 7 days.`:"Rotation delta: no previous snapshot at least 5 minutes old in this browser yet, so no delta is shown or exported as zero.",
    historicalValidationLine(state.historicalValidation),
    state.validation?`Method self checks on this snapshot: ${state.validation.passed}/${state.validation.total} passed (${state.validation.checks.map(c=>c.name+": "+(c.pass?"pass":"FAIL")).join("; ")}).`:"Method self checks unavailable.",
    state.stability?`Weight sensitivity on this snapshot, ${state.stability.count} clean relevant categories, top ${state.stability.topN}: ${state.stability.variants.map(v=>v.label+" overlap "+v.topOverlap+"/"+v.topN+", Spearman "+v.spearman).join("; ")}. Sensitivity check only, not a backtest and not a forecast.`:"Weight sensitivity unavailable, too few clean categories.",
    `Data mode: ${dataModeLabel(apiMode())}. Fetched at ${fetchedAt}. Scores cap 24h change at plus or minus 15% and penalize moves beyond 20%.`,
    "Pool to narrative matching first tries token identity: the base token mint backed CoinGecko coin id from GeckoTerminal against the category top 3 coin ids from CoinGecko, labelled identity, then against up to 50 category member coin ids after a Top coins drilldown, labelled identity-member. Otherwise it falls back to pool and base token name keywords, labelled keyword. Identity coverage grows only for categories the visitor drills into, so most matches stay keyword. Generic meme keywords only match the generic meme category; meme subcategories need a subcategory specific keyword or an identity match. Solana matched requires at least USD 10,000 of weighted matched reserve. Evidence strength comes mainly from matched reserve and pool quality, not global market cap or volume. Matching does not prove causality.",
    "No wallet, trade, or transaction is requested."
  ].map(i=>`<li>${esc(i)}</li>`).join("");
  const poolPagesLoaded=[poolRes,poolRes2,poolRes3].filter(r=>r.data).length; const failed=[catRes,coinRes].filter(r=>!r.data).length+(poolPagesLoaded===0?1:poolPagesLoaded<3?0.5:0);
  const stale=[catRes,coinRes,poolRes,poolRes2,poolRes3].filter(r=>r.stale).length;
  $("status").textContent=failed>=1?`Partial live load, ${Math.floor(failed)} source unavailable${failed%1?", pool sample reduced, "+poolPagesLoaded+" of 3 pages":""}`:(failed>0?`Loaded with reduced pool sample, ${poolPagesLoaded} of 3 trending pages`:(stale?`Loaded with ${stale} labelled cache source`:"All live sources loaded"));
  $("fetched").textContent=stale?`${fetchedAt} (includes labelled cache, see evidence age)`:fetchedAt;
  if(seq===loadSeq) $("refresh").disabled=false;
}
$("applyKey").addEventListener("click",()=>{userKey=$("apiKey").value.trim();$("apiKey").value="";$("keyStatus").textContent=userKey?"Pro mode on, key held in tab memory only":"Public mode, no key";load();});
$("clearKey").addEventListener("click",()=>{userKey="";$("apiKey").value="";$("keyStatus").textContent="Public mode, no key";load();});
$("refresh").addEventListener("click",load);
$("search").addEventListener("input",renderCategories);
$("signalFilter").addEventListener("change",renderCategories); $("tierFilter").addEventListener("change",renderCategories); $("sortBy").addEventListener("change",renderCategories);
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("recap").textContent);$("copy").textContent="Copied";}catch{$("copy").textContent="Copy failed, select recap text";}setTimeout(()=>$("copy").textContent="Copy recap",1600);});
$("exportJson").addEventListener("click",()=>download("solana-narrative-radar.json",JSON.stringify({fetchedAt:state.fetchedAt,dataMode:dataModeLabel(apiMode()),sourceStatus:$("status").textContent,recap:$("recap").textContent,pools:state.pools,ranked:state.ranked.map(({matchedPools,...rest})=>({...rest,matchedPoolCount:matchedPools.length,matchedPools:matchedPools.map(p=>({name:p.attributes?.name,address:p.attributes?.address,reserveUsd:p.attributes?.reserve_in_usd,volume24hUsd:p.attributes?.volume_usd?.h24}))})),breadth:state.breadth,poolSummary:summarizePools(state.pools),poolSample:state.poolSample,rotationDelta:state.delta?{previousFetchedAt:state.delta.previousFetchedAt,comparedCount:state.delta.comparedCount,movers:state.delta.movers}:null,rotationHistory:state.history?{snapshots:state.history.snapshots,oldestFetchedAt:state.history.oldestFetchedAt,entrants:state.history.entrants,exits:state.history.exits,byId:state.history.byId}:null,memberIdentityCategories:Object.keys(state.memberIdsByCategory),methodValidation:state.validation,weightSensitivity:state.stability,historicalValidation:state.historicalValidation,attribution:"Data powered by CoinGecko. On-chain data powered by GeckoTerminal."},null,2),"application/json"));
$("exportCsv").addEventListener("click",()=>download("solana-narrative-radar.csv",rankedToCsv(state.ranked.map(i=>({...i,fetchedAt:state.fetchedAt}))),"text/csv"));
let drillSeq=0; const drillCache=new Map();
document.addEventListener("click",async(event)=>{
  const btn=event.target.closest(".drill"); if(!btn) return;
  const seq=++drillSeq; const title=`<div><strong>${esc(btn.dataset.name)} top coins</strong></div>`;
  $("drilldown").innerHTML=title+"Loading from CoinGecko...";
  try{
    let cached=drillCache.get(btn.dataset.category); let coins=cached&&Date.now()-cached.at<5*60*1000?cached.coins:null; const drillAt=cached&&coins?cached.at:Date.now();
    if(!coins){const req=coinGeckoRequest(`/coins/markets?vs_currency=usd&category=${encodeURIComponent(btn.dataset.category)}&order=volume_desc&per_page=50&page=1&price_change_percentage=24h,7d`,userKey); coins=await getJson(req.url,req.headers); if(!Array.isArray(coins)) throw new Error("malformed CoinGecko payload"); drillCache.set(btn.dataset.category,{coins,at:drillAt});}
    if(seq!==drillSeq) return;
    const memberIds=coins.map(c=>c.id).filter(Boolean);
    state.memberIdsByCategory[btn.dataset.category]=memberIds;
    const before=state.ranked.find(i=>i.id===btn.dataset.category);
    state.ranked=rankCategories(state.categories,500,state.pools,state.tokenById,{memberIdsByCategory:state.memberIdsByCategory});
    if(state.delta){for(const item of state.ranked){item.delta=state.delta.byId[item.id]||null;item.snapshotAt=state.delta.previousFetchedAt;}}
    state.validation=validateRanked(state.ranked);
    renderCategories();
    const after=state.ranked.find(i=>i.id===btn.dataset.category);
    const memberBreadth=solanaBreadth(coins);
    const price=(v)=>v==null||!Number.isFinite(Number(v))?"n/a":Number(v)>=1?Number(v).toLocaleString("en-US",{maximumFractionDigits:2}):Number(v).toFixed(10).replace(/0+$/,"").replace(/\.$/,"");
     $("drilldown").innerHTML=title+`<div>Data powered by CoinGecko, fetched ${new Date(drillAt).toISOString()}. Identity matching for this category now also checks ${memberIds.length} member coin ids, labelled identity-member: ${after?.memberIdentityMatchedPools||0} pool(s) matched that way, tier ${esc(after?.tier||"n/a")}${before&&after&&before.tier!==after.tier?", changed from "+esc(before.tier):""}.</div>`+(memberBreadth?`<div>Member breadth excluding stablecoins: ${memberBreadth.positive}/${memberBreadth.count} positive in 24h, median ${pct(memberBreadth.medianChange24h)}, 7d median ${pct(memberBreadth.medianChange7d)}.</div>`:"")+(Array.isArray(coins)&&coins.length?coins.slice(0,8).map(c=>`<div><strong><a href="https://www.coingecko.com/en/coins/${encodeURIComponent(c.id)}" target="_blank" rel="noreferrer">${esc(c.name)} (${esc(String(c.symbol).toUpperCase())})</a></strong> USD ${price(c.current_price)}, 24h ${pct(c.price_change_percentage_24h)}, 7d ${pct(c.price_change_percentage_7d_in_currency)}, market cap USD ${money(c.market_cap)}, volume USD ${money(c.total_volume)}</div>`).join(""):"No coins returned for this category.");
  }catch(error){if(seq===drillSeq)$("drilldown").innerHTML=title+`Drilldown unavailable: ${esc(error.message)}. No substitute numbers shown.`;}
});
load();
