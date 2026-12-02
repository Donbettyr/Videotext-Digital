// OpenLigaDB data (ODbL 1.0): https://www.openligadb.de/lizenz
const BASE='https://api.openligadb.de/';
const leagues={bl1:'1. Bundesliga',bl2:'2. Bundesliga',bl3:'3. Liga'};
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
 return {id:k+'-'+m.matchID,home:text(m.team1?.teamName),away:text(m.team2?.teamName),homeS:text(m.team1?.shortName||m.team1?.teamName),awayS:text(m.team2?.shortName||m.team2?.teamName),score,ht:valid(half)?half.pointsTeam1+':'+half.pointsTeam2:'',status:m.matchIsFinished?'Ende':+d<=Date.now()?'Offen':date,live:false,stadion:text(m.location?.locationStadium),events:goals.map(g=>[Number.isFinite(g.matchMinute)?g.matchMinute+"'":'?',g.scoreTeam1+':'+g.scoreTeam2,text(g.goalGetterName), 'c'])};
}
async function league(k,name){
 const cur=await get('getmatchdata/'+k);
 if(!Array.isArray(cur)||!cur.length)throw Error('Kein Spieltag');
 const season=Number(cur[0].leagueSeason),round=Number(cur[0].group?.groupOrderID);
 if(!Number.isInteger(season)||!Number.isInteger(round)||round<1)throw Error('Unbekannter Spieltag');
 const [next,table,scorers]=await Promise.all([get(`getmatchdata/${k}/${season}/${round+1}`),get(`getbltable/${k}/${season}`),get(`getgoalgetters/${k}/${season}`).catch(()=>[])]);
 if(!Array.isArray(next)||!Array.isArray(table)||!table.length)throw Error('Tabelle fehlt');
 return {name,season,roundCur:round,roundNext:round+1,matchesCur:cur.map(m=>match(m,k)),matchesNext:next.map(m=>match(m,k)),table:table.map(t=>[text(t.teamName),t.matches,t.goals+':'+t.opponentGoals,t.goalDiff,t.points]),scorers:Array.isArray(scorers)?scorers.filter(s=>typeof s.goalGetterName==='string'&&Number.isFinite(s.goalCount)).sort((a,b)=>b.goalCount-a.goalCount).map(s=>[s.goalGetterName,'—',s.goalCount,null]):[]};
}
let cache=null, pending=null;
async function load(){if(cache&&Date.now()-Date.parse(cache.fetchedAt)<300000)return cache;if(!pending)pending=(async()=>{const result=await Promise.allSettled(Object.entries(leagues).map(([k,n])=>league(k,n)));const data={fetchedAt:new Date().toISOString(),leagues:{},errors:[]};Object.keys(leagues).forEach((k,i)=>{if(result[i].status==='fulfilled')data.leagues[k]=result[i].value;else data.errors.push(k);});if(!data.errors.length)cache=data;return data;})().finally(()=>pending=null);return pending;}
module.exports=async(req,res)=>{if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Nur GET'});}try{const data=await load();res.setHeader('Cache-Control',data.errors.length?'no-store':'public, s-maxage=300');return res.status(Object.keys(data.leagues).length?200:503).json(data);}catch(e){return res.status(503).json({error:'Datenquelle nicht erreichbar'});}};
