const K='https://api.kraken.com/0/public/Ticker?pair=';
const pairs={btc:'XBTEUR',eth:'ETHEUR',sol:'SOLEUR',xrp:'XRPEUR',ada:'ADAEUR',link:'LINKEUR',dot:'DOTEUR',avax:'AVAXEUR',doge:'XDGEUR'};
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('HTTP '+r.status);return r;}
async function crypto(){const d=await (await get(K+Object.values(pairs).join(','))).json();if(d.error?.length)throw Error(d.error.join());const out={};for(const [id,p] of Object.entries(pairs)){const key=Object.keys(d.result||{}).find(k=>k===p||k.replace(/^X(?=XBT|ETH|XDG)/,'').replace(/ZEUR$/,'EUR')===p);const t=d.result?.[key];const price=Number(t?.c?.[0]),open=Number(t?.o);if(price>0&&open>0)out[id]={price,pct:(price/open-1)*100,source:'Kraken',asOf:new Date().toISOString(),period:'seit 00:00 UTC'};}return out;}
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

module.exports=async(req,res)=>{if(req.method!=='GET')return res.status(405).end();const r=await Promise.allSettled([crypto(),fx(),dax()]);const quotes=Object.assign({},...r.filter(x=>x.status==='fulfilled').map(x=>x.value));const errors=r.flatMap((x,i)=>x.status==='rejected'?[['Kraken','EZB','DAX'][i]]:[]);res.setHeader('Cache-Control',errors.length?'no-store':'public, s-maxage=300');return res.status(Object.keys(quotes).length?200:503).json({quotes,errors,fetchedAt:new Date().toISOString()});};