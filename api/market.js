// Personal, non-commercial evaluation only. Unofficial Yahoo chart endpoint,
// no contractual availability, data license/redistribution rights not established.
const SYMBOLS={"XETR:DAX":"^GDAXI","XETR:MDAX":"^MDAXI","XETR:TDXP":"^TECDAX","XETR:SDXP":"^SDAXI","XETR:ADS":"ADS.DE","XETR:AIR":"AIR.DE","XETR:ALV":"ALV.DE","XETR:BAS":"BAS.DE","XETR:BAYN":"BAYN.DE","XETR:BMW":"BMW.DE","XETR:BEI":"BEI.DE","XETR:BNR":"BNR.DE","XETR:CBK":"CBK.DE","XETR:CON":"CON.DE","XETR:DTG":"DTG.DE","XETR:DBK":"DBK.DE","XETR:DB1":"DB1.DE","XETR:DHL":"DHL.DE","XETR:DTE":"DTE.DE","XETR:EOAN":"EOAN.DE","XETR:FME":"FME.DE","XETR:FRE":"FRE.DE","XETR:G1A":"G1A.DE","XETR:HNR1":"HNR1.DE","XETR:HEI":"HEI.DE","XETR:HEN3":"HEN3.DE","XETR:HOT":"HOT.DE","XETR:IFX":"IFX.DE","XETR:MBG":"MBG.DE","XETR:MRK":"MRK.DE","XETR:MTX":"MTX.DE","XETR:MUV2":"MUV2.DE","XETR:QIA":"QIA.DE","XETR:RHM":"RHM.DE","XETR:RWE":"RWE.DE","XETR:SAP":"SAP.DE","XETR:G24":"G24.DE","XETR:SIE":"SIE.DE","XETR:ENR":"ENR.DE","XETR:SHL":"SHL.DE","XETR:SY1":"SY1.DE","XETR:VOW3":"VOW3.DE","XETR:VNA":"VNA.DE","XETR:ZAL":"ZAL.DE","XETR:P911":"P911.DE","XETR:TLX":"TLX.DE","XETR:8TRA":"8TRA.DE","XETR:KBX":"KBX.DE","XETR:DWS":"DWS.DE","XETR:SRT3":"SRT3.DE","XETR:DHER":"DHER.DE","XETR:HAG":"HAG.DE","XETR:LHA":"LHA.DE","XETR:NDX1":"NDX1.DE","XETR:NEM":"NEM.DE","XETR:KWS":"KWS.DE","XETR:WAF":"WAF.DE","XETR:VBK":"VBK.DE","XETR:SFQ":"SFQ.DE","XETR:SZU":"SZU.DE","NASDAQ:NVDA":"NVDA","NASDAQ:AAPL":"AAPL","NASDAQ:MSFT":"MSFT","NASDAQ:GOOGL":"GOOGL","NASDAQ:AMZN":"AMZN","NASDAQ:META":"META","NASDAQ:TSLA":"TSLA","NASDAQ:AVGO":"AVGO","NASDAQ:AMD":"AMD","NASDAQ:NFLX":"NFLX","INDEX:NDX":"^NDX","INDEX:DJI":"^DJI","INDEX:SPX":"^GSPC","INDEX:NKY":"^N225","INDEX:STOXX":"^STOXX50E","INDEX:FTSE":"^FTSE","INDEX:SMI":"^SSMI","EURONEXT:ASML":"ASML.AS","EURONEXT:MC":"MC.PA","OMXCOP:NOVO_B":"NOVO-B.CO","SIX:NESN":"NESN.SW","EURONEXT:TTE":"TTE.PA","EURONEXT:SAN":"SAN.PA"};
Object.assign(SYMBOLS,{"FUT:GC":"GC=F","FUT:SI":"SI=F","FUT:PL":"PL=F","FUT:BZ":"BZ=F","FUT:CL":"CL=F","FUT:NG":"NG=F","FUT:HG":"HG=F","FUT:KC":"KC=F","FUT:ZW":"ZW=F","XETR:TKA":"TKA.DE","XETR:PUM":"PUM.DE"});
Object.assign(SYMBOLS,{"FX:EURUSD":"EURUSD=X","FX:EURCHF":"EURCHF=X","FX:EURGBP":"EURGBP=X","FX:EURJPY":"EURJPY=X","CRYPTO:BTC-EUR":"BTC-EUR","CRYPTO:BTC-USD":"BTC-USD","CRYPTO:ETH-EUR":"ETH-EUR","CRYPTO:ETH-USD":"ETH-USD","CRYPTO:USDT-EUR":"USDT-EUR","CRYPTO:USDT-USD":"USDT-USD","CRYPTO:BNB-EUR":"BNB-EUR","CRYPTO:BNB-USD":"BNB-USD","CRYPTO:USDC-EUR":"USDC-EUR","CRYPTO:USDC-USD":"USDC-USD","CRYPTO:XRP-EUR":"XRP-EUR","CRYPTO:XRP-USD":"XRP-USD","CRYPTO:SOL-EUR":"SOL-EUR","CRYPTO:SOL-USD":"SOL-USD","CRYPTO:DOGE-EUR":"DOGE-EUR","CRYPTO:DOGE-USD":"DOGE-USD","CRYPTO:ADA-EUR":"ADA-EUR","CRYPTO:ADA-USD":"ADA-USD","CRYPTO:TRX-EUR":"TRX-EUR","CRYPTO:TRX-USD":"TRX-USD"});
const INDEX=new Set(Object.keys(SYMBOLS).filter(k=>SYMBOLS[k].startsWith('^')));
const cache=new Map(),pending=new Map();
async function pull(key,range){
 const symbol=SYMBOLS[key],interval=range==='MAX'?'1mo':range==='1T'?'5m':'1d',period=range==='MAX'?'max':range==='1T'?'1d':range==='1J'?'1y':'5d';
 const response=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(symbol)+'?range='+period+'&interval='+interval,{signal:AbortSignal.timeout(9000),headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('HTTP '+response.status);
 const raw=await response.json(),r=raw?.chart?.result?.[0],m=r?.meta;
 if(m?.symbol!==symbol||m.instrumentType!==(INDEX.has(key)?'INDEX':key.startsWith('FUT:')?'FUTURE':key.startsWith('FX:')?'CURRENCY':key.startsWith('CRYPTO:')?'CRYPTOCURRENCY':'EQUITY'))throw Error('Identity');
 if(key.startsWith('CRYPTO:')&&m.currency!==symbol.slice(-3))throw Error('Currency');
 if(key.startsWith('FX:')&&m.currency!==symbol.slice(3,6))throw Error('Currency');
 if(key.startsWith('FUT:')&&m.currency!=='USD')throw Error('Currency');
 if(key.startsWith('XETR:')&&(m.currency!=='EUR'||m.exchangeName!=='GER'))throw Error('Exchange');
 if(key.startsWith('NASDAQ:')&&(m.currency!=='USD'||!['NMS','NGM','NCM','NAS'].includes(m.exchangeName)))throw Error('Exchange');
 const q=r.indicators?.quote?.[0]?.close;
 if(!Array.isArray(q)||!Array.isArray(r.timestamp)||q.length!==r.timestamp.length)throw Error('Schema');
 const points=r.timestamp.map((t,i)=>({time:new Date(t*1000).toISOString(),price:q[i]})).filter(p=>Number.isFinite(p.price)&&p.price>0&&Date.parse(p.time)<=Date.now()+60000).sort((a,b)=>a.time.localeCompare(b.time));
 if(points.length<2)throw Error('Not enough observations');
 const time=m.regularMarketTime*1000,price=m.regularMarketPrice;
 if(!Number.isFinite(time)||time>Date.now()+60000||Date.now()-time>7*86400000||!Number.isFinite(price)||price<=0)throw Error('Invalid timestamp');
 const last=points.at(-1),prev=points.at(-2);
 // Do not mix the quote with an inconsistent historical observation.
 if(range==='Q'&&Math.abs(last.price-price)/price>0.015){
  const intra=await load(key,'1T');
  const end=intra.points.at(-1),it=Date.parse(intra.asOf);
  if(intra.providerSymbol!==symbol||intra.exchange!==m.exchangeName||intra.currency!==m.currency||Math.abs(intra.price-price)/price>0.002||Math.abs(it-time)>1800000||Math.abs(end.price-intra.price)/intra.price>0.002||Math.abs(Date.parse(end.time)-it)>1800000)throw Error('Quote/history mismatch');
  const zone=intra.timezone||'UTC',fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  const day=fmt.format(new Date(it)),prior=points.filter(p=>fmt.format(new Date(p.time))<day).at(-1);
  const base=intra.previousClose;
  const pct=prior&&Number.isFinite(base)&&base>0&&Math.abs(prior.price-base)/base<=0.002?(intra.price/base-1)*100:null;
  return {...intra,range:'Q',points:undefined,pct,quoteBasis:'intraday-confirmed',previousClose:undefined};
 }
 if(range!=='1T'&&range!=='MAX'&&Math.abs(last.price-price)/price>0.015)throw Error('Quote/history mismatch');
 const pct=['1T','MAX'].includes(range)?null:(price/prev.price-1)*100;
 // Use provider session metadata only for the actual date of the intraday series.
 const zone=typeof m.exchangeTimezoneName==='string'?m.exchangeTimezoneName:null;
 let timezone=null,session=null;
 try{
  if(zone){const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});timezone=zone;
   const reg=m.currentTradingPeriod?.regular, start=Number(reg?.start)*1000,end=Number(reg?.end)*1000, first=Date.parse(points[0].time),lastTime=Date.parse(last.time);
   if(range==='1T'&&Number.isFinite(start)&&Number.isFinite(end)&&end>start&&end-start<=86400000&&fmt.format(new Date(start))===fmt.format(new Date(first))&&first>=start&&lastTime<=end+300000)session={start:new Date(start).toISOString(),end:new Date(end).toISOString()};
  }
 }catch(e){timezone=null;session=null;}

 const previousClose=range==='1T'&&Number.isFinite(m.chartPreviousClose)&&m.chartPreviousClose>0?m.chartPreviousClose:null;
 return {symbol:key,providerSymbol:symbol,range,previousClose,source:'Yahoo Finance (Test)',exchange:m.exchangeName,currency:m.currency,timezone,session,asOf:new Date(time).toISOString(),price,pct,kind:range==='MAX'?'monthly-close':range==='1T'?'intraday':'daily-close',points:range==='Q'?undefined:points};
}
async function load(key,range){const k=key+':'+range;const c=cache.get(k);if(c&&Date.now()-c.at<600000)return c.value;if(pending.has(k))return pending.get(k);const p=pull(key,range).then(value=>{cache.set(k,{at:Date.now(),value});return value;}).finally(()=>pending.delete(k));pending.set(k,p);return p;}
module.exports=async(req,res)=>{
 if(req.method!=='GET')return res.status(405).end();
 const range=String(req.query.range||'Q'),symbols=String(req.query.symbols||'').split(',');
 if(!['Q','1T','1W','1J','MAX'].includes(range)||symbols.length>13||symbols.some(s=>!Object.hasOwn(SYMBOLS,s))||(range!=='Q'&&symbols.length!==1))return res.status(400).json({error:'invalid request'});
 const out={},errors={};for(let i=0;i<symbols.length;i+=4)await Promise.all(symbols.slice(i,i+4).map(async k=>{try{out[k]=await load(k,range);}catch(e){errors[k]=String(e.message).slice(0,100);}}));
 res.setHeader('Cache-Control',Object.keys(errors).length?'no-store':'public, s-maxage=600');
 return res.status(Object.keys(out).length?200:502).json({quotes:out,errors});
};