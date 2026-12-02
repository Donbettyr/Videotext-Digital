const K='https://api.kraken.com/0/public/Ticker?pair=';
const bases={btc:'XBT',eth:'ETH',sol:'SOL',xrp:'XRP',ada:'ADA',link:'LINK',dot:'DOT',avax:'AVAX',doge:'XDG'};
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('HTTP '+r.status);return r;}
async function crypto(currency){
 const d=await (await get(K+Object.values(bases).map(b=>b+currency).join(','))).json();
 if(d.error?.length||!d.result)throw Error('Kraken ticker');
 const out={};const fetchedAt=new Date().toISOString();
 for(const [id,b] of Object.entries(bases)){
  const keys=[b+currency,b+'Z'+currency,'X'+b+currency,'X'+b+'Z'+currency];
  const key=keys.find(k=>Object.hasOwn(d.result,k));const t=d.result[key];
  const price=Number(t?.c?.[0]),open=Number(t?.o);
  if(Number.isFinite(price)&&Number.isFinite(open)&&price>0&&open>0)out[id+(currency==='USD'?'_usd':'')]={price,pct:(price/open-1)*100,source:'Kraken',asOf:fetchedAt,period:'seit 00:00 UTC',pair:b+'/'+currency,currency};
 }
 if(!Object.keys(out).length)throw Error('Keine Kurse');
 return out;
}
async function fx(){const xml=await (await get('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml')).text();const days=[...xml.matchAll(/<Cube\s+time=['"]([\d-]+)['"]\s*>([\s\S]*?)<\/Cube>/g)].map(m=>({date:m[1],rates:Object.fromEntries([...m[2].matchAll(/currency=['"]([A-Z]+)['"]\s+rate=['"]([\d.]+)['"]/g)].map(v=>[v[1],Number(v[2])]))}));if(days.length<2)throw Error('ECB XML');const out={};for(const c of ['USD','CHF','GBP','JPY']){const price=days[0].rates[c],prev=days[1].rates[c];if(price>0&&prev>0)out['eur'+c.toLowerCase()]={price,pct:(price/prev-1)*100,source:'EZB',asOf:days[0].date,period:'zum Vortag',history:days.slice(0,7).reverse().map(d=>d.rates[c]).filter(Number.isFinite)};}return out;}

// Daily DAX closes, public documented API, attribution required.
// https://dax.feargreedchart.com/api-docs — underlying series Yahoo Finance ^GDAXI.
async function dax(){
 const base='https://dax.feargreedchart.com/api/?action=';
 const [quote,hist]=await Promise.all([get(base+'dax').then(r=>r.json()),get(base+'dax-history').then(r=>r.json())]);
 const day=quote.updated,price=quote.dax?.level,pct=quote.dax?.change_pct;
 if(quote.available!==true||!/^\d{4}-\d{2}-\d{2}$/.test(day||'')||!Number.isFinite(price)||price<=0||!Number.isFinite(pct)||!Array.isArray(hist.rows))throw Error('DAX schema');
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const age=(Date.parse(today)-Date.parse(day))/86400000;
 if(!Number.isFinite(age)||age<0||age>4)throw Error('DAX stale');
 const from=new Date(Date.parse(day)-366*86400000).toISOString().slice(0,10);
 const byDay=new Map();for(const p of hist.rows){if(/^\d{4}-\d{2}-\d{2}$/.test(p.date||'')&&p.date>=from&&p.date<=day&&Number.isFinite(p.dax)&&p.dax>0)byDay.set(p.date,p.dax);}
 const points=[...byDay].sort((a,b)=>a[0].localeCompare(b[0])).map(([time,price])=>({time,price}));
 if(points.length<2||points.at(-1).time!==day||Math.abs(points.at(-1).price-price)>0.1)throw Error('DAX inconsistent');
 const change=(price/points.at(-2).price-1)*100;if(Math.abs(change-pct)>0.15)throw Error('DAX pct inconsistent');
 return {dax:{price,pct:change,source:'FearGreedChart / Yahoo',sourceUrl:'https://dax.feargreedchart.com',asOf:day,period:'Schlusskurs',historyPoints:points}};
}

async function cryptoMarket(){
 const base='https://api.coingecko.com/api/v3/';
 async function read(path){const headers={Accept:'application/json'};if(process.env.COINGECKO_DEMO_KEY)headers['x-cg-demo-api-key']=process.env.COINGECKO_DEMO_KEY;const r=await fetch(base+path,{headers,signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('CoinGecko HTTP '+r.status);return r.json();}
 const [usd,global]=await Promise.all([read('coins/markets?vs_currency=usd&order=market_cap_desc&per_page=5&page=1&sparkline=false'),read('global')]);
 const valid=a=>a&&typeof a.id==='string'&&/^[a-z0-9-]+$/.test(a.id)&&typeof a.name==='string'&&Number.isFinite(a.current_price)&&a.current_price>0&&Number.isFinite(a.market_cap)&&a.market_cap>0&&Number.isFinite(Date.parse(a.last_updated))&&Date.now()-Date.parse(a.last_updated)<3600000&&Date.parse(a.last_updated)<=Date.now()+60000;
 if(!Array.isArray(usd)||usd.length!==5||!usd.every(valid)||new Set(usd.map(x=>x.id)).size!==5)throw Error('Crypto ranking unavailable');
 const eur=await read('coins/markets?vs_currency=eur&ids='+encodeURIComponent(usd.map(x=>x.id).join(','))+'&sparkline=false');
 if(!Array.isArray(eur)||!eur.every(valid))throw Error('EUR quote invalid');
 const data=global?.data,asOf=Number(data?.updated_at)*1000;
 if(!Number.isFinite(asOf)||Date.now()-asOf>3600000||asOf>Date.now()+60000||!['eur','usd'].every(c=>Number.isFinite(data?.total_market_cap?.[c])&&data.total_market_cap[c]>0))throw Error('Global data invalid');
 const rows=(list,currency)=>usd.map((u,i)=>{const a=list.find(v=>v.id===u.id);return {id:'cg-'+u.id+(currency==='USD'?'_usd':''),name:u.name.slice(0,32),symbol:String(u.symbol).toUpperCase(),unit:currency,rank:i+1,price:a?.current_price??null,pct:Number.isFinite(a?.price_change_percentage_24h)?a.price_change_percentage_24h:null,marketCap:a?.market_cap??null,source:'CoinGecko',asOf:a?.last_updated??null,period:'letzte 24 Std.',dec:a?.current_price<1?4:2};});
 return {eur:rows(eur,'EUR'),usd:rows(usd,'USD'),total:{EUR:data.total_market_cap.eur,USD:data.total_market_cap.usd,asOf:new Date(asOf).toISOString(),pctUSD:Number.isFinite(data.market_cap_change_percentage_24h_usd)?data.market_cap_change_percentage_24h_usd:null},source:'CoinGecko'};
}


// Independent fallback for the global ranking. EUR aggregate is explicitly converted,
// because the global endpoint provides USD only. Individual EUR quotes are provider values.
async function paprikaMarket(){
 const base='https://api.coinpaprika.com/v1/';
 const [list,global]=await Promise.all([get(base+'tickers?quotes=USD,EUR').then(r=>r.json()),get(base+'global').then(r=>r.json())]);
 const fresh=t=>Number.isFinite(t)&&Date.now()-t<3600000&&t<=Date.now()+60000;
 const positive=v=>Number.isFinite(v)&&v>0;
 if(!Array.isArray(list))throw Error('Paprika schema');
 const ranked=list.filter(a=>positive(a.quotes?.USD?.market_cap)).sort((a,b)=>b.quotes.USD.market_cap-a.quotes.USD.market_cap).slice(0,5);
 if(ranked.length!==5||ranked.some(a=>!fresh(Date.parse(a.last_updated))||!positive(a.quotes?.USD?.price)))throw Error('Paprika ranking invalid');
 const stamp=Number(global.last_updated)*1000;
 const totalUSD=fresh(stamp)&&positive(global.market_cap_usd)?global.market_cap_usd:null;
 const btc=ranked.find(a=>a.id==='btc-bitcoin'),ratio=positive(btc?.quotes?.EUR?.price)&&positive(btc?.quotes?.USD?.price)?btc.quotes.EUR.price/btc.quotes.USD.price:null;
 const rows=unit=>ranked.map((a,i)=>{const q=a.quotes?.[unit];return {id:'cp-'+a.id+(unit==='USD'?'_usd':''),name:String(a.name).slice(0,32),symbol:String(a.symbol),unit,rank:i+1,price:positive(q?.price)?q.price:null,pct:Number.isFinite(q?.percent_change_24h)?q.percent_change_24h:null,marketCap:positive(q?.market_cap)?q.market_cap:null,source:'CoinPaprika',asOf:a.last_updated,period:'letzte 24 Std.',dec:q?.price<1?4:2};});
 return {eur:rows('EUR'),usd:rows('USD'),total:{USD:totalUSD,EUR:totalUSD&&ratio?totalUSD*ratio:null,asOf:totalUSD?new Date(stamp).toISOString():null,convertedEUR:true},source:'CoinPaprika'};
}
async function cryptoMarketWithFallback(){try{return await cryptoMarket();}catch(e){return paprikaMarket();}}
module.exports=async(req,res)=>{if(req.method!=='GET')return res.status(405).end();const r=await Promise.allSettled([crypto('EUR'),crypto('USD'),fx(),dax(),cryptoMarketWithFallback()]);const quotes=Object.assign({},...r.slice(0,4).filter(x=>x.status==='fulfilled').map(x=>x.value));const errors=r.flatMap((x,i)=>x.status==='rejected'?[['Kraken EUR','Kraken USD','EZB','DAX','Krypto-Markt'][i]]:[]);res.setHeader('Cache-Control',errors.length?'no-store':'public, s-maxage=300');return res.status(Object.keys(quotes).length?200:503).json({quotes,cryptoMarket:r[4].status==='fulfilled'?r[4].value:null,errors,fetchedAt:new Date().toISOString()});};