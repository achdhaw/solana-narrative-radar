import { rankCategories, poolRisk, buildRecap, summarizePools, solanaBreadth, rankedToCsv } from "./core.js";
import { coinGeckoRequest, onchainRequest, dataModeLabel } from "./api.js";
let userKey=""; const apiMode=()=>userKey?"pro":"public";
const $=(id)=>document.getElementById(id);
const money=(v)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v).toLocaleString("en-US",{maximumFractionDigits:0}):"n/a";
const pct=(v)=>v!=null&&v!==""&&Number.isFinite(Number(v))?`${Number(v)>=0?"+":""}${Number(v).toFixed(2)}%`:"n/a";
const esc=(v)=>String(v??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let state={ranked:[],pools:[],breadth:null,fetchedAt:"",sources:{}};
async function getJson(url,headers={}){
  const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),12000);
  try{const r=await fetch(url,{headers,signal:controller.signal}); if(!r.ok) throw new Error(`${r.status} from ${new URL(url).hostname}`); return await r.json();}
  finally{clearTimeout(timer);}
}
async function loadSource(key,url,headers,fetchedAt,validate=()=>true){
  try{const data=await getJson(url,headers); if(!validate(data)) throw new Error("malformed payload from "+new URL(url).hostname); try{localStorage.setItem(key,JSON.stringify({fetchedAt,data}));}catch{}
    return {data,stale:false,error:null};}
  catch(error){
    try{const cached=JSON.parse(localStorage.getItem(key)||"null"); if(cached?.data && Date.now()-Date.parse(cached.fetchedAt)<6*3600*1000) return {data:cached.data,stale:true,cachedAt:cached.fetchedAt,error:error.message};}catch{}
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
    <small>${esc(item.tier)}. Matched Solana pools ${item.matchedPools.length} (${item.sharedMatchedPools||0} shared, weighted), matched reserve USD ${money(item.matchedReserve)}, matched volume USD ${money(item.matchedVolume)}</small><small class="matched">${item.matchedPools.length?item.matchedPools.slice(0,3).map((p,i)=>esc(p.attributes?.name||"pool")+((item.matchedReasons?.[i]?.length)?" (keyword: "+esc(item.matchedReasons[i].join(", "))+")":"")).join(", "):"No matched pool in trending set"}</small><button class="secondary drill" data-category="${esc(item.id)}" data-name="${esc(item.name)}">Top coins</button>
    <small>Subscores momentum ${item.breakdown.momentum}, activity ${item.breakdown.activity}, scale ${item.breakdown.scale}${item.breakdown.anomalyPenalty?", anomaly penalty "+item.breakdown.anomalyPenalty:""}</small></div>
    <div class="bar" aria-label="Score ${item.score}"><i style="width:${item.score}%"></i></div><div class="score">${item.score}</div></div>`).join("")
    :"<p class='muted'>No narrative matches this filter.</p>";
}
async function load(){
  $("refresh").disabled=true; $("status").textContent="Loading live sources independently";
  const fetchedAt=new Date().toISOString(); state.fetchedAt=fetchedAt;
  const catReq=coinGeckoRequest("/coins/categories",userKey);
  const coinReq=coinGeckoRequest("/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=50&page=1&price_change_percentage=24h,7d",userKey);
  const poolReq=onchainRequest("/networks/solana/trending_pools?include=base_token,dex",userKey);
  const [catRes,coinRes,poolRes]=await Promise.all([
    loadSource("narrative-categories-"+apiMode(),catReq.url,catReq.headers,fetchedAt,Array.isArray),
    loadSource("narrative-solana-coins-"+apiMode(),coinReq.url,coinReq.headers,fetchedAt,Array.isArray),
    loadSource("narrative-pools-"+apiMode(),poolReq.url,poolReq.headers,fetchedAt,(d)=>Array.isArray(d?.data))
  ]);
  state.sources={categories:catRes,solanaCoins:coinRes,pools:poolRes};
  const pools=(poolRes.data?.data||[]).slice(0,12);
  const tokenById=Object.fromEntries((poolRes.data?.included||[]).filter(i=>i.type==="token").map(i=>[i.id,i]));
  const dexById=Object.fromEntries((poolRes.data?.included||[]).filter(i=>i.type==="dex").map(i=>[i.id,i.attributes?.name||i.id]));
  state.pools=pools;
  state.ranked=rankCategories(catRes.data||[],500,pools,tokenById);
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
    ["Tracked pool reserve",`USD ${money(summary.reserve)}`],
    ["Flagged pools",`${summary.flagged}/${summary.count}`]
  ].map(([k,v])=>`<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("");
  renderCategories();
  $("pools").innerHTML=pools.length?pools.map((pool)=>{
    const a=pool.attributes||{}; const flags=poolRisk(pool);
    const ageHours=(Date.now()-Date.parse(a.pool_created_at))/36e5;
    const age=Number.isFinite(ageHours)?(ageHours<48?`${ageHours.toFixed(1)}h`:`${(ageHours/24).toFixed(1)}d`):"n/a";
    const turnover=Number(a.reserve_in_usd)>0?Number(a.volume_usd?.h24)/Number(a.reserve_in_usd):null;
    const baseId=pool.relationships?.base_token?.data?.id; const mint=tokenById[baseId]?.attributes?.address;
    return `<tr><td><strong>${esc(String(a.name||"Unnamed pool").replace(/\s+/g," "))}</strong><br><small>${a.address?`<a href="https://www.geckoterminal.com/solana/pools/${esc(a.address)}" target="_blank" rel="noreferrer">GeckoTerminal</a> · <a href="https://solscan.io/account/${esc(a.address)}" target="_blank" rel="noreferrer">Solscan pool</a>`:"No pool address"}${mint?` · <a href="https://solscan.io/token/${esc(mint)}" target="_blank" rel="noreferrer">Solscan token</a>`:""}</small></td>
    <td>${esc(dexById[pool.relationships?.dex?.data?.id]||"Solana DEX")}</td><td>${money(a.reserve_in_usd)}</td><td>${money(a.volume_usd?.h24)}</td>
    <td>${turnover==null?"n/a":turnover.toFixed(2)+"x"}</td><td class="${Number(a.price_change_percentage?.h24)>=0?"pos":"neg"}">${pct(a.price_change_percentage?.h24)}</td><td>${age}</td>
    <td class="${flags.length?"warn":"pos"}">${flags.length?esc(flags.join(", ")):"No basic flag"}</td></tr>`;
  }).join(""):"<tr><td colspan='8'>Pool source unavailable. No substitute numbers are shown.</td></tr>";
  const b=state.breadth;
  $("breadth").innerHTML=b?`<div>${b.positive}/${b.count} non-stable Solana ecosystem coins positive in 24h, ${b.positive7d}/${b.count7d} positive in 7d.</div><div>Median 24h ${pct(b.medianChange24h)}, median 7d ${pct(b.medianChange7d)}, tracked volume USD ${money(b.volume24h)}.</div><div>Top mover ${esc(b.topMover.name)} ${pct(b.topMover.price_change_percentage_24h)}. Stablecoins excluded: ${b.excludedStablecoins}.</div>`:"CoinGecko Solana ecosystem source unavailable.";
  $("insight").textContent=leader?`${leader.name} leads the Solana evidenced tracked set at ${leader.score}/100 with completeness ${leader.completeness}/100 and Solana pool evidence strength ${leader.evidenceStrength}/100, driven by matched Solana pool reserve and pool quality, not global category size. ${leader.matchedPools.length} trending Solana pools match its keywords, with USD ${money(leader.matchedReserve)} matched reserve. Matching is context, not causal proof.`:"No clean category signal is available from the loaded sources.";
  const staleTimes=[catRes,coinRes,poolRes].filter(r=>r.stale).map(r=>r.cachedAt).sort(); $("recap").textContent=buildRecap(state.ranked,pools,staleTimes.length?fetchedAt+" (includes labelled cache from "+staleTimes[0]+")":fetchedAt,b);
  const sourceLine=(label,res,endpoint,count)=>`${label}: ${endpoint}, ${res.data?count+" records":"unavailable"}${res.stale?", labelled cache from "+res.cachedAt+" (age "+Math.max(0,Math.round((Date.now()-Date.parse(res.cachedAt))/60000))+" min)":""}${res.error?", error "+res.error:""}.`;
  $("evidence").innerHTML=[
    sourceLine("CoinGecko categories",catRes,catReq.url,Array.isArray(catRes.data)?catRes.data.length:0),
    sourceLine("CoinGecko Solana ecosystem",coinRes,coinReq.url,Array.isArray(coinRes.data)?coinRes.data.length:0),
    sourceLine("Solana onchain pools",poolRes,poolReq.url,pools.length),
    `Data mode: ${dataModeLabel(apiMode())}. Fetched at ${fetchedAt}. Scores cap 24h change at plus or minus 15% and penalize moves beyond 20%.`,
    "Pool to narrative matching uses pool and base token names. Generic meme keywords only match the generic meme category; meme subcategories need a subcategory specific keyword. Solana matched requires at least USD 10,000 of weighted matched reserve. Evidence strength comes mainly from matched reserve and pool quality, not global market cap or volume. Matching does not prove causality.",
    "No wallet, trade, or transaction is requested."
  ].map(i=>`<li>${esc(i)}</li>`).join("");
  const failed=[catRes,coinRes,poolRes].filter(r=>!r.data).length;
  const stale=[catRes,coinRes,poolRes].filter(r=>r.stale).length;
  $("status").textContent=failed?`Partial live load, ${failed} source unavailable`:(stale?`Loaded with ${stale} labelled cache source`:"All live sources loaded");
  $("fetched").textContent=stale?`${fetchedAt} (includes labelled cache, see evidence age)`:fetchedAt;
  $("refresh").disabled=false;
}
$("applyKey").addEventListener("click",()=>{userKey=$("apiKey").value.trim();$("apiKey").value="";$("keyStatus").textContent=userKey?"Pro mode on, key held in tab memory only":"Public mode, no key";load();});
$("clearKey").addEventListener("click",()=>{userKey="";$("apiKey").value="";$("keyStatus").textContent="Public mode, no key";load();});
$("refresh").addEventListener("click",load);
$("search").addEventListener("input",renderCategories);
$("signalFilter").addEventListener("change",renderCategories); $("tierFilter").addEventListener("change",renderCategories); $("sortBy").addEventListener("change",renderCategories);
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("recap").textContent);$("copy").textContent="Copied";}catch{$("copy").textContent="Copy failed, select recap text";}setTimeout(()=>$("copy").textContent="Copy recap",1600);});
$("exportJson").addEventListener("click",()=>download("solana-narrative-radar.json",JSON.stringify({fetchedAt:state.fetchedAt,dataMode:dataModeLabel(apiMode()),sourceStatus:$("status").textContent,recap:$("recap").textContent,pools:state.pools,ranked:state.ranked.map(({matchedPools,...rest})=>({...rest,matchedPoolCount:matchedPools.length,matchedPools:matchedPools.map(p=>({name:p.attributes?.name,address:p.attributes?.address,reserveUsd:p.attributes?.reserve_in_usd,volume24hUsd:p.attributes?.volume_usd?.h24}))})),breadth:state.breadth,poolSummary:summarizePools(state.pools),attribution:"Data powered by CoinGecko. On-chain data powered by GeckoTerminal."},null,2),"application/json"));
$("exportCsv").addEventListener("click",()=>download("solana-narrative-radar.csv",rankedToCsv(state.ranked.map(i=>({...i,fetchedAt:state.fetchedAt}))),"text/csv"));
let drillSeq=0; const drillCache=new Map();
document.addEventListener("click",async(event)=>{
  const btn=event.target.closest(".drill"); if(!btn) return;
  const seq=++drillSeq; const title=`<div><strong>${esc(btn.dataset.name)} top coins</strong></div>`;
  $("drilldown").innerHTML=title+"Loading from CoinGecko...";
  try{
    let cached=drillCache.get(btn.dataset.category); let coins=cached&&Date.now()-cached.at<5*60*1000?cached.coins:null; const drillAt=cached&&coins?cached.at:Date.now();
    if(!coins){const req=coinGeckoRequest(`/coins/markets?vs_currency=usd&category=${encodeURIComponent(btn.dataset.category)}&order=volume_desc&per_page=8&page=1&price_change_percentage=24h,7d`,userKey); coins=await getJson(req.url,req.headers); if(!Array.isArray(coins)) throw new Error("malformed CoinGecko payload"); drillCache.set(btn.dataset.category,{coins,at:drillAt});}
    if(seq!==drillSeq) return;
    const price=(v)=>v==null||!Number.isFinite(Number(v))?"n/a":Number(v)>=1?Number(v).toLocaleString("en-US",{maximumFractionDigits:2}):Number(v).toFixed(10).replace(/0+$/,"").replace(/\.$/,"");
     $("drilldown").innerHTML=title+`<div>Data powered by CoinGecko, fetched ${new Date(drillAt).toISOString()}.</div>`+(Array.isArray(coins)&&coins.length?coins.map(c=>`<div><strong><a href="https://www.coingecko.com/en/coins/${encodeURIComponent(c.id)}" target="_blank" rel="noreferrer">${esc(c.name)} (${esc(String(c.symbol).toUpperCase())})</a></strong> USD ${price(c.current_price)}, 24h ${pct(c.price_change_percentage_24h)}, 7d ${pct(c.price_change_percentage_7d_in_currency)}, market cap USD ${money(c.market_cap)}, volume USD ${money(c.total_volume)}</div>`).join(""):"No coins returned for this category.");
  }catch(error){if(seq===drillSeq)$("drilldown").innerHTML=title+`Drilldown unavailable: ${esc(error.message)}. No substitute numbers shown.`;}
});
load();
