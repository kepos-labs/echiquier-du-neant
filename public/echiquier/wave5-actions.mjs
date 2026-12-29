import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,blessedAt,trinityLinked,boardMap,immolationActive} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIR=[...ORTH,[1,1],[1,-1],[-1,1],[-1,-1]];
export const WAVE5_SINGLE=new Set(['sonar','penance','splinter','halo','elude','lull']);
export const WAVE5_GLOBAL=new Set(['silence']);
export const WAVE5_MODES={probe:['file','rank']};
// Only directly selected enemy units count, not incidental area effects or a model that is merely copied.
const directFrom=new Set(['pull','immolate','wyrd','doom','banish','spores','rest','mend','ensnare','petrify','reap','vampire','darkverse','lantern','enchant','smite','sonar','tharros','mindcontrol','thrall','rotor','seasnares','remedium']);
const directTo=new Set(['blind','blade','terror','soulpunch','whip','sleep','artemis','gallery','staff','lost','shuriken','fatalteleport','condemn','ophidian','shatter','axios','balefire','pillage','devour','feast','seek','neutralize','naraemagi','fusionstrike','deadhand','corebreaker','airburst','rhinocharge']);
export function bansheeTax(g,id,a){const c=g.chess.turn(),enemy=other(c);if(g.frames[enemy]!=='banshee')return 0;const pos=boardMap(g.chess),targets=[...(a.directTargets||[])];if(directFrom.has(id))targets.push(a.from);if(directTo.has(id))targets.push(a.to);if(['crush','curse','bolts','talons'].includes(id))targets.push(a.from,a.to);if(id==='chakram')targets.push(a.from.split(':')[2]);return targets.some(s=>pos[s]?.color===enemy&&Object.keys(pos).some(t=>pos[t].color===enemy&&['b','q'].includes(pieceKind(g,t,pos[t]))&&cheb(s,t)<=1))?1:0;}
export function wave5Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),free=s=>open(s)&&!g.terrain[s],patch=(s,data)=>({id:g.ids[s],...data}),freeze=(s,n=1)=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+n}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 const wallCells=SQ.filter(s=>g.terrain[s]?.kind==='glass'&&g.terrain[s].owner===c),fire=s=>({kind:'fire',owner:c,until:g.ply+2}),canTrail=s=>!g.terrain[s]||g.terrain[s].kind==='fire'&&g.terrain[s].owner===c;
 const direction=(a,b,diagonal=false)=>{const [x,y]=delta(a,b);return (x||y)&&(x===0||y===0||diagonal&&Math.abs(x)===Math.abs(y))?[Math.sign(x),Math.sign(y)]:null;};
 function pushTargets(cells,step,n,freezeBlocked=false){const board={...pos},transfers=[],fr=[];for(const s of cells){const p=board[s];if(!p||!foe(s))continue;let dest=s,path=[];if(!forceImmune(g,p,s,c))for(let i=1;i<=n;i++){const t=at(s,step[0]*i,step[1]*i);if(!open(t,p.color,board)||!allowedLanding(p,t)||!cageAllows(g,s,t,p.color))break;dest=t;path.push(t);if(['mine','alchemical'].includes(g.terrain[t]?.kind)&&g.terrain[t].owner!==p.color)break;}
  if(dest!==s){delete board[s];board[dest]=p;transfers.push({from:s,to:dest,path,force:true});}if(freezeBlocked&&path.length<n)fr.push(freeze(s,2));}return {transfers,freeze:fr};}
 if(id==='silence'){add('global','global',{team:[{color:enemy,abilitiesDisabled:g.turns[enemy]+2}]});return out;}
 if(id==='probe'){
  const step=[0,enemy==='w'?-1:1];for(const mode of ['file','rank'])for(const s of SQ){const cells=SQ.filter(t=>mode==='file'?t[0]===s[0]:t[1]===s[1]);if(!cells.some(t=>own(t)&&!royal(pos[t]))||cells.some(t=>pos[t]?.color===enemy&&royal(pos[t])))continue;
   const foes=cells.filter(foe).sort((a,b)=>(Number(b[1])-Number(a[1]))*step[1]||a.localeCompare(b));const m=pushTargets(foes,step,1);add('mode:'+mode,s,{...m,resetCD:true,refundOphidian:true});}return out;
 }
 if(id==='shatter'){
  function resolve(key,cells,remove){const neighbors=SQ.filter(s=>foe(s)&&cells.some(t=>man(s,t)===1)),pawns=neighbors.filter(s=>pos[s].type==='p');for(const t of pawns.length?pawns:[cells[0]]){const d={removeTerrain:remove,glassBroken:remove,destroy:pawns.length?[t]:[],freeze:neighbors.filter(s=>s!==t||!pawns.length).map(s=>freeze(s)),directTargets:pawns.length?[t]:[]};add(key==='wall'?t:key,t,d);}}
  if(wallCells.length){resolve('wall',wallCells,wallCells);return out;}
  for(const a of SQ)if(own(a)){for(const [dx,dy] of ORTH){const cells=[at(a,dx,dy),at(a,2*dx,2*dy)];if(cells.every(t=>t&&!blocks(g,t,c)&&!royal(pos[t])&&(!pos[t]||foe(t))))resolve('cut:'+a+':'+cells[0],cells,[]);}}return out;
 }
 if(id==='chakram'){
  for(const a of SQ)if(own(a)&&nonQueen(a))for(const b of SQ)if(foe(b)&&cheb(a,b)<=3&&direction(a,b,true)&&rayClear(g,pos,a,b,c))for(const [dx,dy] of ORTH){const t=at(b,dx,dy);if(open(t)&&allowedLanding(pos[a],t))add('chakra:'+a+':'+b,t,{teleport:true,transfers:[{from:a,to:t}],fx:[patch(b,{silence:g.turns[enemy]+1})],directTargets:[b]});}return out;
 }
 if(WAVE5_SINGLE.has(id)){
  for(const s of from?[from]:SQ){if(!SQ.includes(s))continue;const p=pos[s];let d=null;
   if(id==='sonar'&&foe(s))d={fx:[patch(s,{sonar:g.ply+4,sonarOwner:c})]};
   else if(id==='penance'&&own(s)&&p.type==='p')d={destroy:[s],penance:true};
   else if(id==='splinter'&&own(s)&&nonQueen(s))d={fx:[patch(s,{splinter:g.ply+4})]};
   else if(id==='halo'&&own(s)&&nonQueen(s)&&!Object.keys(pos).some(t=>own(t)&&fxAt(g,t).halo&&fxAt(g,t).shield))d={fx:[patch(s,{halo:true,shield:true,shieldUntil:g.ply+6})]};
   else if(id==='elude'&&own(s)&&nonQueen(s))d={fx:[patch(s,{elude:g.ply+4})],restraintCost:1};
   else if(id==='lull'&&own(s)){const targets=ORTH.map(([dx,dy])=>at(s,dx,dy)).filter(t=>t&&foe(t)&&!trinityLinked(g,pos[t],t)&&!blessedAt(g,t,enemy)&&!(g.frames[enemy]==='equinox'&&'abcd'.includes(t[0]))&&!(fxAt(g,t).furyUntil>g.ply)&&!(fxAt(g,t).chromaEffigy>g.ply)&&!immolationActive(g,t,pos[t])).slice(0,2);if(targets.length)d={freeze:targets.map(t=>freeze(t)),restraintCost:targets.length===2?2:1};}
   if(d)add(s,s,d);
  }return out;
 }
 if(id==='serenestorm'&&g.team[c].restraint!==0)return out;
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a))continue;const p=pos[a],q=pos[b];let d=null;
  if(id==='sonicboom'&&own(a)&&!royal(p)&&man(a,b)===1){const dir=direction(a,b),cells=[at(a,2*dir[0],2*dir[1]),b].filter(s=>s&&foe(s));const m=pushTargets(cells,dir,1);if(m.transfers.length)d=m;}
  else if(id==='condemn'&&own(a)&&!royal(p)&&foe(b)&&man(a,b)<=3&&direction(a,b)&&rayClear(g,pos,a,b,c))d={freeze:[freeze(b)]};
  else if(id==='pact'&&own(a)&&own(b)&&nonQueen(a)&&nonQueen(b)&&cheb(a,b)<=2)d={fx:[...new Set([a,b])].map(s=>patch(s,{defy:g.ply+2,silence:g.turns[c]+2}))};
  else if(id==='ophidian'&&own(a)&&foe(b)&&cheb(a,b)<=2&&Math.abs(delta(a,b)[0])===Math.abs(delta(a,b)[1])&&rayClear(g,pos,a,b,c))d={fx:[patch(b,{silence:g.turns[enemy]+1})],vialCD:true};
  else if(['vial','firewalker'].includes(id)&&own(a)&&nonQueen(a)&&man(a,b)===2&&direction(a,b)&&open(b)&&allowedLanding(p,b)){const [dx,dy]=direction(a,b),mid=at(a,dx,dy);if(open(mid)&&[a,mid].every(t=>id==='vial'?!g.terrain[t]:canTrail(t)))d={transfers:[{from:a,to:b}],terrain:Object.fromEntries([a,mid].map(t=>[t,id==='vial'?{kind:'alchemical',owner:c,until:g.ply+4}:fire(t)]))};}
  else if(id==='vitrify'&&a!==b&&free(a)&&free(b)&&wallCells.length===0&&SQ.some(t=>own(t)&&man(t,a)===1&&man(t,b)===1))d={terrain:Object.fromEntries([a,b].map(t=>[t,{kind:'glass',owner:c,until:g.ply+4}]))};
  else if(id==='serenestorm'&&own(a)&&!royal(p)&&adjacent(a,b)){const dir=direction(a,b,true),cells=[3,2,1].map(n=>at(a,n*dir[0],n*dir[1])).filter(s=>s&&foe(s));const m=pushTargets(cells,[0,enemy==='w'?-1:1],2,true);if(m.transfers.length||m.freeze.length)d=m;}
  if(d)add(a,b,d);
 }return out;
}
