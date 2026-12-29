import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,inRift,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,sourceCanAct,kingInCheck,blessedAt,trinityLinked,day,immolationActive} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIR=[...ORTH,[1,1],[-1,1],[1,-1],[-1,-1]];
const minor=k=>['p','n','b','golem','venari','shadow','sentient','demon','laika'].includes(k);
const mushrooms=new Set(['mushroom_amanite','mushroom_dawn']);
export const WAVE11_SINGLE=new Set(['fractured','prismgem','tentacledeluge','mallet','amp','chyrinka','ripper','amanite','dawncap']);
const direction=(a,b)=>{if(!a||!b||a===b)return null;const [dx,dy]=delta(a,b);return !dx||!dy||Math.abs(dx)===Math.abs(dy)?[Math.sign(dx),Math.sign(dy)]:null;};
const order=(root,list)=>[...list].sort((a,b)=>cheb(root,a)-cheb(root,b)||rank(root,a)-rank(root,b)||a.localeCompare(b));
function rank(root,s){const [x,y]=delta(root,s);return DIR.findIndex(([dx,dy])=>dx===Math.sign(x)&&dy===Math.sign(y));}
const area=s=>[s,...DIR.map(([x,y])=>at(s,x,y)).filter(Boolean)];
const cellsOn=(a,dir,n)=>Array.from({length:n},(_,i)=>at(a,(i+1)*dir[0],(i+1)*dir[1])).filter(Boolean);
const ownerUntil=(g,c,n)=>g.ply+2*n+(g.chess.turn()===c?0:1);
const patch=(g,s,data)=>({id:g.ids[s],...data});
function purge(g,pos,s,c,patchData={}){const r=protectionPurge(g,pos,s,c);return {fx:patch(g,s,{...r.extras,...patchData}),clear:{id:g.ids[s],keys:r.keys}};}
const MALUS=['silence','defySilenceAt','slow','nyxRange','darkVerse','floodSlow','noAdvanceUntil','spores','sporeOwner','idle','mark','markOwner','ashThreatTurn','vampire','vampireOwner','curseId','curseOwner','curseUntil','cyteMark','cyteOwner','talons','talonsOwner','sonar','sonarOwner','ink','inkOwner','thrall','thrallOwner','givre','givreOwner','sulfurMark','sulfurOwner','crystalUntil','crystalOwner','crystallizedUntil','radiationUntil','lantern','gloom','gloomOwner','rift','riftOwner','riftGroup','petrified'];
function clearMalus(f){for(const k of MALUS)if(!['rift','riftOwner','riftGroup','petrified','noAdvanceUntil','lantern'].includes(k))delete f[k];}
function tagSilence(fx,id,until){fx[id]={...fx[id],silence:Math.max(fx[id]?.silence||0,until)};}
const specialFreeze=(g,s,p,n=1)=>({id:g.ids[s],color:p.color,until:g.turns[p.color]+n+(p.color===g.chess.turn()?1:0)});
export function wave11Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>!!s&&pos[s]?.color===c&&!tokenAt(g,s),foe=s=>!!s&&pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),free=s=>open(s)&&!g.terrain[s],nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),anchor=(s,n)=>SQ.some(t=>own(t)&&cheb(t,s)<=n),freeze=(s,n=1)=>specialFreeze(g,s,pos[s],n),silence=s=>patch(g,s,{silence:Math.max(fxAt(g,s).silence||0,g.turns[enemy]+1)}),crystal=(s,major=false)=>purge(g,pos,s,c,{crystalUntil:g.ply+4,crystalOwner:c,...(major?{crystallizedUntil:g.ply+4}:{})}),radiation=s=>patch(g,s,{radiationUntil:g.ply+4}),add=(a,b,d)=>{if(from&&from!==a)return null;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);return x;};
 const owned=(kind)=>SQ.filter(s=>pos[s]?.color===c&&tokenAt(g,s)===kind),activeMushrooms=SQ.filter(s=>pos[s]?.color===c&&mushrooms.has(tokenAt(g,s))),tileOf=kind=>SQ.filter(s=>g.terrain[s]?.kind===kind&&g.terrain[s].owner===c);
 const push=(s,dest,board=pos)=>foe(s)&&!inRift(g,s)&&!forceImmune(g,pos[s],s,c)&&open(dest,enemy,board)&&allowedLanding(pos[s],dest)&&cageAllows(g,s,dest,enemy)?{from:s,to:dest,force:true}:null;
 const summon=(s,token,duration)=>{const uid=token+':'+c+':'+g.ply+':'+s;return {transfers:[{from:uid,id:uid,to:s,p:{type:'n',color:c},revive:true}],fx:[{id:uid,token,expires:g.ply+2*duration}]};};
 const fire=s=>[s,{kind:'fire',owner:c,until:g.ply+2}],flood=(targets,n,cap=Infinity)=>{const terrain=Object.fromEntries(targets.map(s=>[s,{kind:'flood',owner:c,until:g.ply+2*n,placed:g.ply}]));const excess=Math.max(0,new Set([...tileOf('flood'),...targets]).size-cap),removeTerrain=tileOf('flood').filter(s=>!targets.includes(s)).sort((a,b)=>(g.terrain[a].placed||0)-(g.terrain[b].placed||0)||a.localeCompare(b)).slice(0,excess);return {terrain,removeTerrain};};
 const sameLine=(a,b)=>!!direction(a,b);
 if(WAVE11_SINGLE.has(id)){
  for(const s of from?[from]:SQ){if(!SQ.includes(s))continue;let d;const p=pos[s];
   if(id==='fractured'&&own(s)&&!royal(p)){const dy=c==='w'?1:-1,center=at(s,0,dy),targets=[-1,0,1].map(x=>at(s,x,dy)).filter(foe),cp=targets.map(t=>crystal(t)),m=foe(center)&&pos[center].type==='p'?push(center,at(center,0,dy)):null;if(targets.length)d={fx:cp.map(x=>x.fx),clearFx:cp.map(x=>x.clear),transfers:m?[m]:[]};}
   else if(id==='prismgem'&&free(s)&&anchor(s,3)&&!owned('prism').length)d=summon(s,'prism',4);
   else if(id==='tentacledeluge'&&anchor(s,3)&&area(s).length===9&&!area(s).some(t=>royal(pos[t]))){const cells=area(s),targets=cells.filter(foe),destroy=targets.filter(t=>pos[t].type==='p'&&g.terrain[t]?.kind==='flood'&&g.terrain[t].owner===c&&!inRift(g,t));d={...flood(cells.filter(free),2),destroy,freeze:targets.filter(t=>!destroy.includes(t)).map(t=>freeze(t))};}
   else if(id==='mallet'&&free(s)&&anchor(s,3)&&!owned('mallet').length)d=summon(s,'mallet',3);
   else if(id==='amp'&&area(s).length===9&&!area(s).some(t=>royal(pos[t]))&&(owned('mallet').length?owned('mallet').includes(s):free(s)&&anchor(s,3)))d={team:[{color:c,ampliCenter:s,ampliUntil:g.ply+4}]};
   else if(id==='chyrinka'&&free(s)&&anchor(s,3)&&tileOf('pillar').length<2)d={terrain:{[s]:{kind:'pillar',owner:c,until:g.ply+6}},fx:ORTH.map(([x,y])=>at(s,x,y)).filter(foe).map(radiation)};
   else if(id==='ripper'&&own(s)&&nonQueen(s)){const sync=g.team[c].lastActionWasMove===true;d={fx:[patch(g,s,sync?{defy:g.ply+4}:{triumph:g.ply+4})],clearFx:sync?[{id:g.ids[s],keys:MALUS}]:[],purgeIds:sync?[g.ids[s]]:[],sync};}
   else if(['amanite','dawncap'].includes(id)&&free(s)&&anchor(s,3)&&activeMushrooms.length<2)d=summon(s,id==='amanite'?'mushroom_amanite':'mushroom_dawn',3);
   if(d)add(s,s,d);
  }return out;
 }
 if(id==='crucible'){
   for(const a of SQ)if(own(a)&&!royal(pos[a]))for(const dir of ORTH){const line=cellsOn(a,dir,4);if(!line.length||line.some(t=>royal(pos[t])&&pos[t].color===enemy))continue;const first=line[0],base=tileOf('pillar').filter(t=>line.includes(t)),pillars=[...base];if(base.length)for(const t of tileOf('pillar'))if(!pillars.includes(t)&&base.some(s=>sameLine(s,t)||cheb(s,t)<=3))pillars.push(t);
     const targets=new Set(line.filter(foe));if(base.length)for(const t of pillars)for(const [x,y] of ORTH){const u=at(t,x,y);if(foe(u))targets.add(u);}
     const candidates=base.length?[...targets].filter(t=>pos[t].type==='p'&&fxAt(g,t).radiationUntil>g.ply&&pillars.some(p=>man(t,p)===1)&&!inRift(g,t)):[];
     for(const victim of candidates.length?candidates:[first]){const destroy=candidates.length?[victim]:[];add('creuset:'+a+':'+first,victim,{destroy,freeze:[...targets].filter(s=>!destroy.includes(s)).map(s=>freeze(s)),directTargets:destroy});}
   }return out;
 }
 if(id==='sporesource'){
  for(const a of from?[from]:SQ)if(own(a)&&!royal(pos[a]))for(const b of SQ)if(foe(b)&&cheb(a,b)<=3){const chain=[b];while(chain.length<3){const t=order(chain.at(-1),SQ.filter(s=>(foe(s)||activeMushrooms.includes(s))&&!chain.includes(s)&&cheb(s,chain.at(-1))<=2))[0];if(!t)break;chain.push(t);}const hits=chain.slice(1).filter(foe),shrooms=chain.slice(1).filter(t=>activeMushrooms.includes(t)),wasFrozen=t=>{const p=pos[t],f=g.frozen[g.ids[t]];return (!immolationActive(g,t,p)||fxAt(g,t).petrified>g.turns[p.color])&&(f?.until>g.turns[p.color]||g.stun?.square===t||fxAt(g,t).aegisUntil>g.ply)&&!(g.frames[p.color]==='equinox'&&day(t))&&!trinityLinked(g,p,t)&&!blessedAt(g,t,p.color)&&!(fxAt(g,t).furyUntil>g.ply)&&!(fxAt(g,t).chromaEffigy>g.ply);},destroy=hits.filter(t=>pos[t].type==='p'&&wasFrozen(t)&&!inRift(g,t));add(a,b,{fx:[silence(b),...shrooms.map(t=>patch(g,t,{expires:g.ply+6,amaniteUsed:false}))],freeze:hits.filter(t=>!destroy.includes(t)).map(t=>freeze(t)),destroy,directTargets:[b]});}return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a))continue;let d;const p=pos[a],dir=direction(a,b);
  if(id==='crystallize'&&(own(a)&&!royal(p)||owned('prism').includes(a))&&foe(b)&&cheb(a,b)<=3){const boosted=(g.team[c].shards||0)>=3,targets=[b,...order(a,SQ.filter(t=>t!==b&&foe(t)&&cheb(a,t)<=3)).slice(0,boosted?2:1)],cp=targets.map(t=>crystal(t,true));d={fx:cp.map(x=>x.fx),clearFx:cp.map(x=>x.clear),freeze:targets.map(t=>freeze(t)),directTargets:[b],team:boosted?[{color:c,shards:0}]:[]};}
  else if(id==='tempest'&&free(a)&&free(b)&&man(a,b)===1&&anchor(a,3)&&anchor(b,3)&&tileOf('flood').length<=2)d=flood([a,b],3,4);
  else if(id==='tidalsurge'&&own(a)&&nonQueen(a)&&dir&&(!dir[0]||!dir[1])&&man(a,b)===2&&open(b)&&allowedLanding(p,b)){const mid=at(a,...dir);if(open(mid)&&[a,mid].every(s=>!g.terrain[s]||g.terrain[s].kind==='flood'&&g.terrain[s].owner===c)){const target=at(b,...dir),m=push(target,at(target,...dir));d={transfers:[{from:a,to:b},...(m?[m]:[])],...flood([a,mid],2,4),wave11Land:m?b:null};}}
  else if(id==='resonator'&&(owned('mallet').length?owned('mallet').includes(a):own(a)&&nonQueen(a))&&dir&&cheb(a,b)===2&&open(b)&&allowedLanding(p,b)&&open(at(a,...dir))){const candidates=ORTH.map(([x,y])=>at(b,2*x,2*y)).filter(foe),board={...pos};delete board[a];board[b]=p;for(const t of candidates){const step=direction(t,b),mid=at(t,...step),m=push(t,mid,board);if(m&&rayClear(g,board,t,b,enemy)){d={transfers:[{from:a,to:b},m],wave11Land:b,purgeIds:tokenAt(g,a)==='mallet'?[g.ids[a]]:[]};break;}}if(!d)d={transfers:[{from:a,to:b}],purgeIds:tokenAt(g,a)==='mallet'?[g.ids[a]]:[]};}
  else if(id==='containment'&&own(a)&&!royal(p)&&man(a,b)===1){const central=cellsOn(a,dir,3),perp=dir[0]?[0,1]:[-1,0],band=central.flatMap(t=>[at(t,...perp),t,at(t,-perp[0],-perp[1])]);if(central.length===3&&band.every(Boolean)&&!band.some(t=>royal(pos[t]))){const board={...pos},transfers=[],marks=[];for(const center of central)for(const sign of [1,-1]){const t=at(center,sign*perp[0],sign*perp[1]),m=push(t,center,board);if(m){delete board[t];board[center]=pos[t];transfers.push(m);marks.push(radiation(t));}}if(transfers.length)d={transfers,fx:marks};}}
  else if(id==='pyrotechnics'&&free(a)&&anchor(a,3)&&tileOf('fire').length<2){const sync=g.team[c].lastActionWasMove===true,possible=SQ.filter(t=>t!==a&&free(t)&&cheb(a,t)<=2);if(sync&&tileOf('fire').length===0&&possible.length?possible.includes(b):a===b){const target=ORTH.map(([x,y])=>at(a,x,y)).find(foe);d={terrain:Object.fromEntries([fire(a),...(b!==a?[fire(b)]:[])]),fx:target?[silence(target)]:[],sync};}}
  else if(id==='templeSolo'&&own(a)&&!royal(p)&&man(a,b)===1){const direction=[0,c==='w'?1:-1];if(b===at(a,...direction)){const line=cellsOn(a,direction,3);if(line.length===3&&!line.some(t=>royal(pos[t])&&pos[t].color===enemy)){const targets=line.filter(foe),boosted=(g.team[c].lizzie||0)>=3,victim=boosted?targets.find(t=>minor(pieceKind(g,t,pos[t]))&&!inRift(g,t)):null,cp=targets.filter(t=>t!==victim).map(s=>purge(g,pos,s,c));d={terrain:Object.fromEntries(line.filter(free).map(fire)),fx:cp.map(x=>x.fx),clearFx:cp.map(x=>x.clear),freeze:targets.filter(t=>t!==victim).map(s=>freeze(s)),destroy:victim?[victim]:[],team:[{color:c,lizzie:0}]};}}}
  if(d)add(a,b,d);
 }return out;
}

// Hooks operate only on the proposed action state; never mutate the original board.
export function wave11RestoreCaptured({g,desc,pos,ids,fx,team,terrain,captures,affected,remove,c}){
 if(desc.kind!=='normal')return;
 const view={...g,ids,fx,team,terrain};
 for(const cap of captures){const owner=cap.color;if(g.frames[owner]!=='nokko'||team[owner].decompositionUsed||cap.saved||cap.token||cap.shadow||['q','k','seraph','sirius','orion'].includes(cap.logical))continue;
  const s=order(cap.oldSquare,SQ.filter(t=>pos[t]?.color===owner&&mushrooms.has(fx[ids[t]]?.token)))[0];if(!s||!allowedLanding(cap,s)||blocks(view,s,owner,terrain)||noStop(view,s,owner,terrain))continue;
  const old=pos[s],oldId=ids[s],oldFx=fx[oldId],returned={type:cap.type,color:owner};pos[s]=returned;ids[s]=cap.id;fx[cap.id]={...g.fx[cap.id],...(['p','r','k'].includes(cap.type)?{hasMoved:true}:{})};
  const safe=!kingInCheck(view,pos,c,terrain);pos[s]=old;ids[s]=oldId;fx[oldId]=oldFx;
  if(!safe){delete fx[cap.id];continue;}
  const restored=fx[cap.id];remove(s);pos[s]=returned;ids[s]=cap.id;fx[cap.id]=restored;affected.push(s);cap.saved=true;team[owner].decompositionUsed=true;
 }
}
export function wave11OnCapture({g,desc,pos,ids,fx,team,c,cap,actual,attacker,attackPiece,freeze,state}){
 if(desc.kind!=='normal')return;
 const enemy=other(c),view={...g,ids,fx,team};
 if(cap.token==='mallet'&&attacker&&!royal(attackPiece))freeze.push({id:attacker,color:c,until:g.turns[c]+2});
 if(!actual)return;
 if(g.frames[c]==='citrine'){
  const prism=SQ.find(s=>pos[s]?.color===c&&fx[ids[s]]?.token==='prism'),near=!!prism&&cheb(prism,cap.oldSquare)<=2;
  if(near||cap.crystalUntil>g.ply&&cap.crystalOwner===c){team[c].shards=Math.min(3,(team[c].shards||0)+1);state.cd++;}
  if(near){const target=order(prism,SQ.filter(s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(view,s)&&cheb(prism,s)<=2))[0];if(target)tagSilence(fx,ids[target],g.turns[enemy]+1);}
  if(attacker&&!royal(attackPiece)&&cap.crystallizedUntil>g.ply&&cap.crystalOwner===c)fx[attacker]={...fx[attacker],parade:Math.max(fx[attacker]?.parade||0,g.turns[enemy]+1)};
 }
 if(g.frames[c]==='nokko'&&desc.from&&SQ.some(s=>pos[s]?.color===c&&fx[ids[s]]?.token==='mushroom_dawn'&&man(s,desc.from)===1)&&!state.dawnRefunded){state.cd++;state.dawnRefunded=true;}
}
// Check arrivals independently of end-of-move passives, including forced moves and returns.
export function floodArrivals(view,pos,terrain,previousIds,turnsAfter){
 for(const [s,tile] of Object.entries(terrain)){
  if(tile.kind!=='flood'||previousIds[s]===view.ids[s])continue;
  const p=pos[s],id=view.ids[s];
  if(!p||royal(p)||tokenAt(view,s)||p.color===tile.owner||view.frames[p.color]==='hydroid')continue;
  const f=(view.fx[id]??={}),purge=protectionPurge(view,pos,s,tile.owner);
  for(const key of purge.keys)delete f[key];
  Object.assign(f,purge.extras);
  if(!['n','venari','laika','shadow'].includes(pieceKind(view,s,p)))f.floodSlow=Math.max(f.floodSlow||0,turnsAfter[p.color]+1);
 }
}
export function wave11AfterMoves({g,desc,pos,ids,fx,team,terrain,c,moving,captures,freeze}){
 const frame=g.frames[c],view={...g,ids,fx,team,terrain};
 if(desc.kind==='normal'&&frame==='octavia'&&(g.turns[c]+1)%2===0&&!captures.length)for(const m of moving)if(m.p.color===c&&minor(pieceKind(g,m.from,m.p))&&fx[m.id])clearMalus(fx[m.id]);
 for(const m of moving){const s=Object.keys(ids).find(t=>ids[t]===m.id),p=pos[s];if(!s||!p||royal(p)||tokenAt(view,s)||m.revive)continue;
  // Resonator may pull an enemy into the Mallet aura during Octavia's own turn.
  // Such an arrival affects the immediately upcoming opposing turn, not two turns later.
  if(p.color!==c){if(desc.kind==='resonator'&&m.force&&frame==='octavia'&&SQ.some(t=>pos[t]?.color===c&&fx[ids[t]]?.token==='mallet'&&(team[c].ampliUntil>g.ply?cheb(s,t)===1:man(s,t)===1)))tagSilence(fx,m.id,g.turns[p.color]+1);continue;}
  const f=fx[m.id]||{},enemy=other(c);
  if(g.frames[enemy]==='qorvex'&&Object.entries(terrain).some(([t,v])=>v.owner===enemy&&v.kind==='pillar'&&man(s,t)===1))f.radiationUntil=Math.max(f.radiationUntil||0,ownerUntil(g,enemy,2));
  // A free move has not spent the upcoming main action; a paid move has.
  if(g.frames[enemy]==='octavia'&&SQ.some(t=>pos[t]?.color===enemy&&fx[ids[t]]?.token==='mallet'&&(team[enemy].ampliUntil>g.ply?cheb(s,t)===1:man(s,t)===1)))f.silence=Math.max(f.silence||0,g.turns[c]+(desc.bonus?1:2));
  fx[m.id]=f;
  if(g.frames[enemy]==='nokko'){
   const nearby=SQ.filter(t=>pos[t]?.color===enemy&&fx[ids[t]]?.token==='mushroom_amanite'&&!fx[ids[t]].amaniteUsed&&man(s,t)===1);if(nearby.length){for(const mushroom of nearby)fx[ids[mushroom]].amaniteUsed=true;freeze.push({id:m.id,color:c,until:g.turns[c]+2});}
  }
 }
}
export function wave11Start(g,pos,next,c){
 const side=other(c),frame=g.frames[side];if(!['octavia','nokko'].includes(frame))return;
 for(const [s,p] of Object.entries(pos)){if(p.color!==side||royal(p)||tokenAt(g,s))continue;const id=g.ids[s],buff=frame==='octavia'?g.team[side].ampliUntil>g.ply&&g.team[side].ampliCenter&&cheb(s,g.team[side].ampliCenter)<=1:SQ.some(t=>pos[t]?.color===side&&fxAt(g,t).token==='mushroom_dawn'&&man(s,t)===1);if(!buff)continue;const f=g.fx[id]||{},old=f.specialistAt;g.fx[id]={...f,specialistAt:g.turns[side]};if(kingInCheck(g,pos,c,next)){if(old===undefined)delete g.fx[id].specialistAt;else g.fx[id].specialistAt=old;}}
}
export function wave11Commit(g,a,c,entry){
 const reduce=(id,n)=>{const s=g.slots[c][id];if(s)s.readyAt=Math.max(s.unlockAt,g.turns[c]+1,s.readyAt-n);};
 if(a.wave11State?.cd)for(const id of Object.keys(g.slots[c]))reduce(id,a.wave11State.cd);
 if(a.bonus)return;
 if(g.frames[c]==='octavia'&&entry.type==='spell'&&(g.turns[c]+1)%2===1)for(const id of Object.keys(g.slots[c]))if(id!==entry.id)reduce(id,1);
 if(g.frames[c]==='temple'){
  if(a.sync&&['pyrotechnics','ripper'].includes(entry.id)){reduce(entry.id,1);g.team[c].lizzie=Math.min(3,(g.team[c].lizzie||0)+1);if(g.team[c].lizzie>=3){const s=g.slots[c].templeSolo;s.unlockAt=Math.min(s.unlockAt,9);s.readyAt=Math.min(s.readyAt,9);}}
  g.team[c].lastActionWasMove=entry.type==='move';
 }
}
