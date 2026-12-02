// OpenLigaDB data (ODbL 1.0): https://www.openligadb.de/lizenz
const BASE='https://api.openligadb.de/';
const leagues={bl1:'1. Bundesliga',bl2:'2. Bundesliga',bl3:'3. Liga',dfb:'DFB-Pokal',ucl:'Champions League',nat:'Nationalmannschaft'};
async function get(path){const r=await fetch(BASE+path,{signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
const text=(v)=>typeof v==='string'?v:'';
function match(m,k){
 const d=new Date(m.matchDateTimeUTC || m.matchDateTime);
 const date=Number.isFinite(+d)?new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'short',hour:'2-digit',minute:'2-digit'}).format(d).replace(',',''):'Termin offen';
 const goals=Array.isArray(m.goals)?m.goals:[];
 const results=Array.isArray(m.matchResults)?m.matchResults:[];
 const final=results.find(r=>r.resultTypeID===2)||results.find(r=>/end/i.test(r.resultName||''));
 const half=results.find(r=>r.resultTypeID===1)||results.find(r=>/halb/i.test(r.resultName||''));
 const valid=r=>r&&Number.isFinite(r.pointsTeam1)&&Number.isFinite(r.pointsTeam2);
 const last=goals.at(-1);
 let score='-:-';
 if(m.matchIsFinished&&valid(final))score=final.pointsTeam1+':'+final.pointsTeam2;
 else if(last&&Number.isFinite(last.scoreTeam1)&&Number.isFinite(last.scoreTeam2))score=last.scoreTeam1+':'+last.scoreTeam2;
 else if(valid(half))score=half.pointsTeam1+':'+half.pointsTeam2;
 if(!Number.isSafeInteger(m.matchID))throw Error('Match-ID fehlt');
 return {id:k+'-'+m.matchID,kickoff:Number.isFinite(+d)?d.toISOString():null,finished:m.matchIsFinished===true,home:text(m.team1?.teamName),away:text(m.team2?.teamName),homeS:text(m.team1?.shortName||m.team1?.teamName),awayS:text(m.team2?.shortName||m.team2?.teamName),score,ht:valid(half)?half.pointsTeam1+':'+half.pointsTeam2:'',status:m.matchIsFinished?'Ende':+d<=Date.now()?'Offen':date,live:false,stadion:text(m.location?.locationStadium),events:goals.map(g=>[Number.isFinite(g.matchMinute)?g.matchMinute+"'":'?',g.scoreTeam1+':'+g.scoreTeam2,text(g.goalGetterName), 'c'])};
}
async function cup(){
 const now=new Date(),season=now.getUTCMonth()>=6?now.getUTCFullYear():now.getUTCFullYear()-1;
 const all=await get('getmatchdata/dfb/'+season);
 if(!Array.isArray(all)||!all.length)throw Error('Pokal fehlt');
 const groups=new Map();
 for(const m of all){const g=m.group?.groupOrderID;if(Number.isInteger(g)){if(!groups.has(g))groups.set(g,[]);groups.get(g).push(m);}}
 const rounds=[...groups].sort((a,b)=>a[0]-b[0]);
 const started=rounds.filter(([g,ms])=>ms.some(m=>Date.parse(m.matchDateTimeUTC||m.matchDateTime)<=Date.now()));
 const [round,ms]=started.at(-1)||rounds[0]||[];
 if(!ms?.length)throw Error('Pokalrunde fehlt');
 const matches=ms.sort((a,b)=>Date.parse(a.matchDateTimeUTC)-Date.parse(b.matchDateTimeUTC)).map(m=>{
  const v=match(m,'dfb'); const results=Array.isArray(m.matchResults)?m.matchResults:[];
  const final=results.find(r=>r.resultTypeID===2)||results.find(r=>/end/i.test(r.resultName||''));
  if(m.matchIsFinished&&(!final||!Number.isFinite(final.pointsTeam1)||!Number.isFinite(final.pointsTeam2))){v.score='-:-';v.status='Prüfen';}
  if(!m.matchIsFinished){v.status=Date.parse(m.matchDateTimeUTC||m.matchDateTime)<=Date.now()?'Offen':v.status;}
  if(m.matchIsFinished&&final&&/elfmeter/i.test(final.resultName||''))v.status='i.E.';
  if(m.matchIsFinished&&final&&/verlängerung/i.test(final.resultName||''))v.status='n.V.';
  // A regulation-time result is not necessarily the final cup result.
  // Never publish contradictory final scores as confirmed.
  const late=(m.goals||[]).filter(g=>Number(g.matchMinute)>90);
  const lastGoal=(m.goals||[]).at(-1);
  const goalScore=lastGoal&&Number.isFinite(lastGoal.scoreTeam1)&&Number.isFinite(lastGoal.scoreTeam2)?lastGoal.scoreTeam1+':'+lastGoal.scoreTeam2:null;
  if(m.matchIsFinished && (v.score.split(':')[0]===v.score.split(':')[1] || (goalScore&&v.score!==goalScore&&!/elfmeter/i.test(final?.resultName||'')))){
    const extra=results.find(r=>/verlängerung|elfmeter/i.test(r.resultName||'')&&Number.isFinite(r.pointsTeam1)&&Number.isFinite(r.pointsTeam2)&&r.pointsTeam1!==r.pointsTeam2);
    if(extra && (!goalScore||goalScore===extra.pointsTeam1+':'+extra.pointsTeam2||/elfmeter/i.test(extra.resultName||''))){v.score=extra.pointsTeam1+':'+extra.pointsTeam2;v.status=/elfmeter/i.test(extra.resultName||'')?'i.E.':'n.V.';}
    else {v.score='-:-';v.status='Prüfen';v.events=[];}
  }
  v.kickoff=m.matchDateTimeUTC;v.updatedAt=m.lastUpdateDateTime||null;
  return v;
 });
 return {name:'DFB-Pokal',season,roundCur:round,roundName:ms[0].group?.groupName||'Runde '+round,matchesCur:matches,matchesNext:[],table:[],scorers:[]};
}
async function international(k,name){
 const now=new Date(),season=k==='nat'?now.getUTCFullYear():now.getUTCMonth()>=6?now.getUTCFullYear():now.getUTCFullYear()-1;
 const raw=await get('getmatchdata/'+(k==='nat'?'DFBN':'ucl')+'/'+season);
 if(!Array.isArray(raw)||!raw.length)throw Error('Wettbewerb fehlt');
 const all=raw.filter(m=>Number.isSafeInteger(m.matchID)&&m.team1?.teamName&&m.team2?.teamName&&Number.isFinite(Date.parse(m.matchDateTimeUTC||m.matchDateTime)));
 if(k==='nat'){
  const germany=all.filter(m=>[m.team1.teamName,m.team2.teamName].some(n=>/^(Deutschland|Germany|DFB)$/i.test(n)));
  if(!germany.length)throw Error('Keine Deutschland-Spiele');
  const matches=germany.map(m=>match(m,k)).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff));
  return {name,season,roundCur:1,roundName:String(season),matchesCur:matches,table:[],scorers:[]};
 }
 const groups=new Map();
 for(const m of all){const n=m.group?.groupOrderID;if(!Number.isInteger(n))continue;if(!groups.has(n))groups.set(n,[]);groups.get(n).push(m);}
 const rounds=[...groups].sort((a,b)=>a[0]-b[0]),started=rounds.filter(([n,ms])=>ms.some(m=>Date.parse(m.matchDateTimeUTC||m.matchDateTime)<=Date.now()));
 const [round,ms]=started.at(-1)||rounds[0]||[];if(!ms?.length)throw Error('CL Runde fehlt');
 const matches=ms.map(m=>match(m,k)).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff));
 return {name,season,roundCur:round,roundName:ms[0].group?.groupName||round+'. Spieltag',matchesCur:matches,table:[],scorers:[]};
}
async function league(k,name){
 if(k==='ucl'||k==='nat')return international(k,name);
 if(k==='dfb')return cup();
 const cur=await get('getmatchdata/'+k);
 if(!Array.isArray(cur)||!cur.length)throw Error('Kein Spieltag');
 const season=Number(cur[0].leagueSeason),round=Number(cur[0].group?.groupOrderID);
 if(!Number.isInteger(season)||!Number.isInteger(round)||round<1)throw Error('Unbekannter Spieltag');
 const max=k==='bl3'?38:34;
 const [prev,next,table,scorers]=await Promise.all([round>1?get(`getmatchdata/${k}/${season}/${round-1}`).catch(()=>null):Promise.resolve([]),round<max?get(`getmatchdata/${k}/${season}/${round+1}`).catch(()=>null):Promise.resolve([]),get(`getbltable/${k}/${season}`),get(`getgoalgetters/${k}/${season}`).catch(()=>[])]);
 if(!Array.isArray(table)||!table.length)throw Error('Tabelle fehlt');
 return {name,season,roundCur:round,roundPrev:round>1?round-1:null,roundNext:round<max?round+1:null,matchesCur:cur.map(m=>match(m,k)),matchesPrev:Array.isArray(prev)?prev.map(m=>match(m,k)):null,matchesNext:Array.isArray(next)?next.map(m=>match(m,k)):null,table:table.map(t=>[text(t.teamName),t.matches,t.goals+':'+t.opponentGoals,t.goalDiff,t.points]),scorers:Array.isArray(scorers)?scorers.filter(s=>typeof s.goalGetterName==='string'&&Number.isFinite(s.goalCount)).sort((a,b)=>b.goalCount-a.goalCount).map(s=>[s.goalGetterName,'—',s.goalCount,null]):[]};
}
let cache=null, pending=null;
async function load(){if(cache&&Date.now()-Date.parse(cache.fetchedAt)<300000)return cache;if(!pending)pending=(async()=>{const result=await Promise.allSettled(Object.entries(leagues).map(([k,n])=>league(k,n)));const data={fetchedAt:new Date().toISOString(),leagues:{},errors:[]};Object.keys(leagues).forEach((k,i)=>{if(result[i].status==='fulfilled')data.leagues[k]=result[i].value;else data.errors.push(k);});if(!data.errors.length)cache=data;return data;})().finally(()=>pending=null);return pending;}
const roundCache=new Map();
async function getRound(k,season,round){
 const max=k==='bl3'?38:34;
 const now=new Date(),current=now.getUTCMonth()>=6?now.getUTCFullYear():now.getUTCFullYear()-1;
 if(!['bl1','bl2','bl3'].includes(k)||!Number.isInteger(season)||season<current-1||season>current||!Number.isInteger(round)||round<1||round>max)throw Error('invalid_round');
 const key=k+':'+season+':'+round,c=roundCache.get(key);if(c&&Date.now()-c.at<300000)return c.value;
 const raw=await get('getmatchdata/'+k+'/'+season+'/'+round);
 if(!Array.isArray(raw)||raw.some(m=>Number(m.group?.groupOrderID)!==round||Number(m.leagueSeason)!==season))throw Error('round_mismatch');
 const value={league:k,season,round,matches:raw.map(m=>match(m,k)),fetchedAt:new Date().toISOString()};
 if(roundCache.size>100)roundCache.clear();roundCache.set(key,{at:Date.now(),value});return value;
}
module.exports=async(req,res)=>{if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Nur GET'});}
 if(req.query?.league!==undefined||req.query?.round!==undefined){try{const result=await getRound(String(req.query.league),Number(req.query.season),Number(req.query.round));res.setHeader('Cache-Control','public, s-maxage=300');return res.status(200).json(result);}catch(e){return res.status(e.message==='invalid_round'?400:503).json({error:'Spieltag nicht verfügbar'});}}
 try{const data=await load();res.setHeader('Cache-Control',data.errors.length?'no-store':'public, s-maxage=300');return res.status(Object.keys(data.leagues).length?200:503).json(data);}catch(e){return res.status(503).json({error:'Datenquelle nicht erreichbar'});}};
