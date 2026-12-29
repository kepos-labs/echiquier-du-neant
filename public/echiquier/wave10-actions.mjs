import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,unitBlocks,fxAt,tokenAt,forceImmune,inRift,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,sourceCanAct,minorKind,heavyImmune,immolationActive,defyCaptureBlocked} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIR=[...ORTH,[1,1],[-1,1],[1,-1],[-1,-1]];
const MALUS=['silence','defySilenceAt','slow','darkVerse','noAdvanceUntil','spores','sporeOwner','idle','mark','markOwner','ashThreatTurn','vampire','vampireOwner','curseId','curseOwner','curseUntil','rift','riftOwner','riftGroup','petrified','givre','givreOwner','sulfurMark','sulfurOwner','nyxRange','talons','talonsOwner','cyteMark','cyteOwner'];
export const WAVE10_SINGLE=new Set(['progeny','seasnares','aquablades','riptide','judgment','web','remedium','sulfur']);
export function wave10Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),kind=s=>pieceKind(g,s,pos[s]),mine=s=>own(s)&&!royal(pos[s]),nonQueen=s=>!['k','q'].includes(kind(s)),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),patch=(s,data)=>({id:g.ids[s],...data}),freeze=(s,n=1)=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+n}),silence=s=>patch(s,{silence:Math.max(fxAt(g,s).silence||0,g.turns[enemy]+1)}),slow=(s,n=1)=>patch(s,{slow:Math.max(fxAt(g,s).slow||0,g.turns[enemy]+n)}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);},anchor=(s,n,filter=own)=>SQ.some(t=>filter(t)&&cheb(t,s)<=n);
 const units=k=>SQ.filter(s=>own(s)&&kind(s)===k),home=s=>c==='w'?Number(s[1])<=2:Number(s[1])>=7,aligned=(a,b)=>{if(a===b)return false;const [dx,dy]=delta(a,b);return !dx||!dy||Math.abs(dx)===Math.abs(dy);},
 area=s=>[s,...DIR.map(([x,y])=>at(s,x,y)).filter(Boolean)],purge=(s)=>{const r=protectionPurge(g,pos,s,other(pos[s].color));return {clearFx:{id:g.ids[s],keys:r.keys},fx:patch(s,r.extras)};},
 push=(s,dest,board=pos)=>!inRift(g,s)&&!forceImmune(g,pos[s],s,c)&&open(dest,enemy,board)&&allowedLanding(pos[s],dest)&&cageAllows(g,s,dest,enemy)?{from:s,to:dest,force:true}:null;
 const summon=(p,s,k)=>({revive:p,shadow:true,transfers:[{from:'grave:'+p.id,to:s,p,id:p.id,revive:true}],fx:[{id:p.id,special:k,...(p.demonName?{demonName:p.demonName}:{})}]});
 const revive=(k,max,mode)=>{const list=g.grave[c].filter(p=>p.special===k),stock=Object.values(g.offboard||{}).filter(x=>x.p.color===c&&x.fx.special===k);if(!list.length||units(k).length+stock.length>=max)return false;for(const s of SQ)if(home(s)&&open(s))add(s,s,summon(list.at(-1),s,k));return true;};
 const webEdit=(cells,duration)=>{const existing=Object.entries(g.terrain).filter(([,t])=>t.kind==='web'&&t.owner===c).sort((a,b)=>(a[1].born||0)-(b[1].born||0)||a[0].localeCompare(b[0]));return {terrain:Object.fromEntries(cells.map(s=>[s,{kind:'web',owner:c,until:g.ply+2*duration,born:g.ply}])),removeTerrain:existing.slice(0,Math.max(0,existing.length+cells.length-2)).map(([s])=>s)};};
 if(id==='progeny'||id==='remedium'){
   const k=id==='progeny'?'sentient':'demon',max=id==='progeny'?2:3;
   if(revive(k,max,'revive:'+k))return out;
   if(id==='progeny'){for(const s of units(k))add(s,s,{fx:[patch(s,{triumph:g.ply+4})]});}
   else for(const s of SQ)if(foe(s)&&anchor(s,2,t=>own(t)&&kind(t)===k)){const dem=units(k);add(s,s,{clearFx:dem.map(t=>({id:g.ids[t],keys:MALUS})),purgeIds:dem.map(t=>g.ids[t]),fx:[patch(s,{sulfurMark:g.ply+4,sulfurOwner:c,silence:g.turns[enemy]+1})]});}
   return out;
 }
 if(id==='takedown'){
  const laika=units('laika')[0],away=Object.values(g.offboard||{}).some(x=>x.p.color===c&&x.fx.special==='laika');
  const link=(a,b)=>[patch(a,{laikaLink:g.ids[b],laikaLinkUntil:g.ply+4,laikaLinkOwner:c}),patch(b,{laikaLink:g.ids[a],laikaLinkUntil:g.ply+4,laikaLinkOwner:c})];
  if(laika){const targets=SQ.filter(s=>foe(s)&&cheb(s,laika)<=2);for(const a of targets)for(const b of targets)if(a!==b)add(a,b,{fx:link(a,b),directTargets:[a,b]});}
  else if(!away){const last=g.grave[c].filter(p=>p.special==='laika').at(-1),p=last||{color:c,type:'n',id:c+':laika-return'};for(const s of SQ)if(home(s)&&open(s)){const d=summon(p,s,'laika'),targets=SQ.filter(t=>foe(t)&&cheb(t,s)<=2);for(const a of targets)for(const b of targets)if(a!==b)add('summon:'+s+':'+a,b,{...d,fx:[...d.fx,...link(a,b)],team:[{color:c,laikaPending:0}],directTargets:[a,b]});add('summon:'+s+':'+s,s,{...d,team:[{color:c,laikaPending:0}]});}}
  return out;
 }
 if(id==='razorwhirl'||id==='mercy'||id==='hakchum'){
  for(const a of SQ)if(mine(a)&&sourceCanAct(g,a,pos[a])&&(id==='razorwhirl'?kind(a)==='sentient':id==='mercy'?['weaver','n'].includes(kind(a)):nonQueen(a))){
   if(id==='razorwhirl'){for(const [x,y] of DIR){const b=at(a,x*2,y*2);if(!b||!open(b)||!rayClear(g,pos,a,b,c))continue;const targets=ORTH.map(([dx,dy])=>at(b,dx,dy)).filter(t=>t&&foe(t));if(!targets.length)add('whirl:'+a+':'+b,b,{transfers:[{from:a,to:b}]});for(const t of targets)add('whirl:'+a+':'+b,t,{transfers:[{from:a,to:b}],razorTarget:t,directTargets:[t]});}}
   else if(id==='mercy'){for(const b of SQ)if(foe(b)&&kind(b)!=='q'&&!inRift(g,b)&&cheb(a,b)<=3&&(!sourceCanAct(g,b,pos[b])||(fxAt(g,b).silence>g.turns[enemy]||defyCaptureBlocked(g,b))&&!heavyImmune(g,pos[b])&&!immolationActive(g,b,pos[b])||fxAt(g,b).petrified>g.turns[enemy]))for(const [x,y] of ORTH){const t=at(b,x,y);if(!t||!open(t))continue;if(minorKind(kind(b)))add('mercy:'+a+':'+b,t,{transfers:[{from:a,to:t}],jumpPath:true,destroy:[b],directTargets:[b]});else if(kind(b)==='r'){const r=purge(b);add('mercy:'+a+':'+b,t,{transfers:[{from:a,to:t}],jumpPath:true,clearFx:[r.clearFx],fx:[r.fx],freeze:[freeze(b,2)],directTargets:[b]});}}}
   else for(const b of SQ)if(open(b)&&cheb(a,b)<=3&&allowedLanding(pos[a],b)){const charged=(g.team[c].ice||0)>=3,targets=charged?SQ.filter(t=>foe(t)&&minorKind(kind(t))&&fxAt(g,t).givre>g.ply&&fxAt(g,t).givreOwner===c&&cheb(b,t)<=2):[],d={transfers:[{from:a,to:b}],teleport:true,hakchum:true,iceSpend:charged};if(!targets.length)add('frost:'+a+':'+b,b,d);else for(const t of targets)add('frost:'+a+':'+b,t,{...d,destroy:[t],directTargets:[t]});}
  }return out;
 }
 if(WAVE10_SINGLE.has(id)){
  for(const a of from?[from]:SQ){if(!SQ.includes(a))continue;let d;
   if(id==='seasnares'&&foe(a)&&anchor(a,3,t=>mine(t)&&(g.team[c].merulinaDissipated||kind(t)==='merulina'))){const r=purge(a);d={clearFx:[r.clearFx],fx:[r.fx],freeze:[freeze(a)]};}
   else if(id==='aquablades'&&own(a)&&(kind(a)==='merulina'||g.team[c].merulinaDissipated&&nonQueen(a)))d={fx:[patch(a,{aqualames:g.ply+2})]};
   else if(id==='riptide'&&open(a)&&anchor(a,3,t=>own(t)&&kind(t)==='merulina')&&!area(a).some(t=>royal(pos[t]))){const cells=DIR.map(([x,y])=>at(a,x,y)).filter(t=>t&&foe(t));const t=cells.find(s=>push(s,a));if(t)d={transfers:[push(t,a)],freeze:[freeze(t)]};}
   else if(id==='judgment'&&open(a)&&!g.terrain[a]&&anchor(a,3,t=>own(t)&&kind(t)==='seraph')){const old=Object.entries(g.terrain).filter(([,t])=>t.kind==='jadeWell'&&t.owner===c).sort((a,b)=>(a[1].born||0)-(b[1].born||0));d={terrain:{[a]:{kind:'jadeWell',owner:c,born:g.ply,until:g.ply+4}},removeTerrain:old.length>=2?[old[0][0]]:[]};}
   else if(id==='web'&&open(a)&&!g.terrain[a]&&anchor(a,3,t=>own(t)&&kind(t)==='weaver'))d=webEdit([a],3);
   else if(id==='sulfur'&&!area(a).some(t=>royal(pos[t]))&&anchor(a,1,t=>own(t)&&kind(t)==='demon')){const cells=area(a),targets=cells.filter(foe),destroy=targets.filter(t=>pos[t].type==='p'&&fxAt(g,t).sulfurMark>g.ply&&fxAt(g,t).sulfurOwner===c);d={terrain:Object.fromEntries(cells.filter(t=>!g.terrain[t]&&!noStop(g,t,enemy)).map(t=>[t,{kind:'fire',owner:c,until:g.ply+4}])),destroy,freeze:targets.filter(t=>!destroy.includes(t)).map(t=>freeze(t)),team:[{color:c,sulfur:0}]};}
   if(d)add(a,a,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a)||a===b)continue;const p=pos[a],q=pos[b];let d;const [dx,dy]=delta(a,b),n=cheb(a,b);
   if(id==='fusionstrike'&&own(a)&&kind(a)==='sentient'&&foe(b)&&n<=4&&(dx===0||dy===0)&&minorKind(kind(b))){const cells=SQ.filter(s=>dx===0?s[0]===a[0]:s[1]===a[1]);if(cells.some(t=>pos[t]?.color===enemy&&royal(pos[t])))continue;const walls=cells.filter(t=>['wall','glass','anvil','pillar'].includes(g.terrain[t]?.kind)),terrain={...g.terrain};for(const t of walls)delete terrain[t];if(!rayClear(g,pos,a,b,c,terrain))continue;const guards=cells.filter(t=>pos[t]&&!royal(pos[t])).map(purge);d={removeTerrain:walls,glassBroken:walls.filter(t=>g.terrain[t].kind==='glass'),clearFx:guards.map(r=>r.clearFx),fx:guards.map(r=>r.fx),destroy:q.type==='p'?[b]:[],freeze:q.type==='p'?[]:[freeze(b,2)]};}
   else if(id==='symphony'&&own(a)&&kind(a)==='seraph'&&n<=2&&aligned(a,b)&&open(b)){const mid=n===2?at(a,Math.sign(dx),Math.sign(dy)):null;if(mid&&(blocks(g,mid,c)||pos[mid]&&pos[mid].color!==c||!cageAllows(g,a,mid,c)))continue;d={transfers:[{from:a,to:b}],team:[{color:c,jadeSong:g.team[c].jadeSong==='fury'?'grace':'fury'}]};}
   else if(id==='ophanim'&&own(a)&&kind(a)==='seraph'&&n===3&&aligned(a,b)){const line=[1,2,3].map(i=>at(a,Math.sign(dx)*i,Math.sign(dy)*i));if(line.some(t=>pos[t]?.color===enemy&&royal(pos[t])))continue;const cells=line.filter(foe),guards=cells.map(purge);if(cells.length)d={clearFx:guards.map(r=>r.clearFx),fx:[...guards.map(r=>r.fx),...cells.map(t=>slow(t,2))]};}
   else if(id==='silky'&&own(a)&&kind(a)==='weaver'&&['a','h'].includes(b[0])&&Number(b[1])>=2&&Number(b[1])<=7&&open(b)){const cells=ORTH.map(([x,y])=>at(a,x,y)).filter(t=>t&&t!==b&&open(t)&&!g.terrain[t]).slice(0,2);d={transfers:[{from:a,to:b}],teleport:true,...webEdit(cells,2)};}
   else if(id==='infernalis'&&own(a)&&kind(a)==='demon'&&n===2&&(dx===0||dy===0)&&empty(pos,b)&&!unitBlocks(g,b,p,a)&&!noStop(g,b,c)&&rayClear(g,pos,a,b,c)){d={transfers:[{from:a,to:b}],infernalisMark:true,terrain:g.terrain[a]?{}:{[a]:{kind:'fire',owner:c,until:g.ply+2}}};}
   else if(id==='deadhand'&&mine(a)&&foe(b)&&n<=3&&aligned(a,b)&&rayClear(g,pos,a,b,c)){const t=ORTH.map(([x,y])=>at(b,x,y)).find(t=>t&&foe(t));d={fx:[silence(b),...(t?[silence(t)]:[])]};}
   else if(id==='corebreaker'&&mine(a)&&sourceCanAct(g,a,p)&&foe(b)&&!inRift(g,b)&&minorKind(kind(b))&&n<=3&&aligned(a,b)&&rayClear(g,pos,a,b,c)){const token='oversphere:'+c+':'+g.ply+':'+b;d={destroy:[b],transfers:[{from:token,id:token,to:b,p:{type:'n',color:c},revive:true}],fx:[{id:token,token:'oversphere',expires:g.ply+4}]};}
   else if(id==='neote'&&mine(a)&&nonQueen(a)&&dx===0&&dy*(c==='w'?1:-1)>0&&n<=2&&open(b)&&allowedLanding(p,b)&&rayClear(g,pos,a,b,c))d={transfers:[{from:a,to:b}],neote:true};
   else if(id==='naraemagi'&&mine(a)&&nonQueen(a)&&foe(b)&&n<=2&&fxAt(g,b).givre>g.ply&&fxAt(g,b).givreOwner===c){d={clearFx:[{id:g.ids[b],keys:['givre','givreOwner']},...SQ.filter(t=>t!==a&&own(t)&&fxAt(g,t).shield).map(t=>({id:g.ids[t],keys:['shield','shieldUntil','halo']}))],fx:[patch(a,{shield:true,shieldUntil:g.ply+4})],team:[{color:c,ice:Math.min(4,(g.team[c].ice||0)+1)}]};}
   if(d)add(a,b,d);
 }return out;
}
export {MALUS as NEW_MALUS};