// Optional documented provider integration. Do not enable without display rights.
const ALLOWED=new Set(["DAX","MDAX","TDXP","SDXP","ADS","AIR","ALV","BAS","BAYN","BMW","BEI","BNR","CBK","CON","DTG","DBK","DB1","DHL","DTE","EOAN","FME","FRE","G1A","HNR1","HEI","HEN3","HOT","IFX","MBG","MRK","MTX","MUV2","QIA","RHM","RWE","SAP","G24","SIE","ENR","SHL","SY1","VOW3","VNA","ZAL","P911","TLX","8TRA","KBX","DWS","SRT3","DHER","HAG","LHA","NDX1","NEM","KWS","WAF","VBK","SFQ","SZU"]);
const INDEX={DAX:'GDAXI.INDX',MDAX:'MDAXI.INDX',TDXP:'TECDAX.INDX',SDXP:'SDAXI.INDX'};
const BASE='https://api.leeway.tech/api/v1/public/';
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
function date(v){if(typeof v==='number')v=new Date(v<1e12?v*1000:v).toISOString();if(typeof v!=='string')return null;if(!/^\d{4}-\d{2}-\d{2}(?:$|T.*(?:Z|[+-]\d\d:\d\d)$)/.test(v))return null;const t=Date.parse(v);return Number.isFinite(t)&&t<=Date.now()+60000?new Date(t).toISOString():null;}
function normalize(raw){const a=Array.isArray(raw)?raw:raw?.data??raw?.quotes??raw?.results;if(!Array.isArray(a))throw Error('Schema');const m=new Map();for(const p of a){const t=date(p.date??p.datetime??p.timestamp),v=num(p.close??p.c);if(t&&v!==null)m.set(t,v);}return [...m].sort((a,b)=>a[0].localeCompare(b[0])).map(([time,price])=>({time,price}));}
async function request(path,token){const res=await fetch(BASE+path,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(!res.ok)throw Error('Provider '+res.status);return res.json();}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 const symbol=String(req.query.symbol||''),range=String(req.query.range||'1J');
 if(!ALLOWED.has(symbol)||!['1T','1W','1J'].includes(range))return res.status(400).json({error:'invalid_symbol_or_range'});
 const token=process.env.LEEWAY_API_TOKEN;
 if(!token||process.env.LEEWAY_DISPLAY_ALLOWED!=='1')return res.status(503).json({error:'provider_not_configured',source:'Leeway'});
 const code=INDEX[symbol]||symbol+'.XETRA';
 const from=new Date(Date.now()-(range==='1J'?366:range==='1W'?14:7)*86400000).toISOString().slice(0,10);
 try{
 const raw=await request((range==='1T'?'intraday/':'historicalquotes/')+encodeURIComponent(code)+'?from='+from,token);
 let points=normalize(raw);
 if(range==='1T'&&points.length){const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'});const last=day.format(new Date(points.at(-1).time));points=points.filter(p=>day.format(new Date(p.time))===last);if(points.some(p=>p.time.endsWith('T00:00:00.000Z')))throw Error('not intraday');}
 if(range==='1W')points=points.slice(-5);
 if(points.length<2)throw Error('insufficient data');
 const last=points.at(-1);const ageHours=(Date.now()-Date.parse(last.time))/3600000;
 res.setHeader('Cache-Control','public, s-maxage=900, max-age=0');
 return res.status(200).json({source:'Leeway',symbol,providerSymbol:code,range,kind:range==='1T'?'intraday':'daily-close',asOf:last.time,ageHours,points});
 }catch(e){return res.status(502).json({error:'data_unavailable',source:'Leeway'});}
};
