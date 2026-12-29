import {SQ,other,delta,adjacent,man,at,wrapAt,royal,empty,blocks,fxAt,tokenAt,forceImmune,inRift,rayClear,attacked,allowedLanding,pieceKind,cheb,noStop,cageAllows,reserved} from './terrain.mjs?v=21.1';
export const WAVE4_SINGLE=new Set(['smoke','well','warcry','smite','hallowed','reckoning','vampire','reap','gloom','summonshadow','lightverse','darkverse','lantern','razorwing']);
export const WAVE4_GLOBAL=new Set(['blessing']);
export const WAVE4_MODES={tornado:['left','right']};
export function wave4Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),clear=(s,color=c)=>empty(pos,s)&&!blocks(g,s,color),open=(s,color=c)=>clear(s,color)&&!noStop(g,s,color),free=s=>open(s)&&!g.terrain[s],patch=(s,data)=>({id:g.ids[s],...data}),near=(s,n,filter=own)=>Object.keys(pos).some(a=>filter(a)&&cheb(a,s)<=n),minor=s=>['n','b','venari','sentient','demon','laika'].includes(pieceKind(g,s,pos[s]));
 const freeze=(s,n=1)=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+n}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 if(id==='reckoning'){
  const zone=SQ.filter(s=>g.terrain[s]?.kind==='blessed'&&g.terrain[s].owner===c);
  if(zone.length){const cells=SQ.filter(s=>foe(s)&&(zone.includes(s)||zone.some(t=>own(t)&&man(s,t)===1)));if(cells.length)add('global','global',{freeze:cells.map(s=>freeze(s))});return out;}
  for(const s of SQ)if(own(s)){const cells=SQ.filter(t=>foe(t)&&man(s,t)===1);if(cells.length)add(s,s,{freeze:cells.map(t=>freeze(t))});}return out;
 }
 if(id==='blessing'){add('global','global',{team:[{color:c,blessing:g.ply+2}]});return out;}
 if(id==='finalverse'&&g.team[c].lastVerse==='dark'){
  const cells=Object.keys(pos).filter(s=>foe(s)&&(fxAt(g,s).darkVerse>g.turns[enemy]||fxAt(g,s).stillTurns>=2));if(cells.length)add('global','global',{freeze:cells.map(s=>freeze(s))});return out;
 }
 if(id==='finalverse'&&g.team[c].lastVerse!=='light')return out;
 if(id==='tornado'){
  for(const [mode,dir] of [['left',-1],['right',1]])for(let rank=1;rank<=8;rank++){
   const row=Array.from('abcdefgh',f=>f+rank);if(row.some(s=>royal(pos[s])))continue;
   const cells=row.filter(s=>!g.corrosion[s]&&!reserved(g,s)&&!['wall','glass','anvil','pillar','fire','bastille','cage','noStop','mine'].includes(g.terrain[s]?.kind)&&(!pos[s]||!tokenAt(g,s)&&!inRift(g,s)&&!forceImmune(g,pos[s],s,c)&&!(g.frozen[g.ids[s]]?.until>g.turns[pos[s].color])&&!(fxAt(g,s).aegisUntil>g.ply)&&g.stun?.square!==s));if(cells.length<2)continue;
   const trs=cells.flatMap((s,i)=>pos[s]?[{from:s,to:cells[(i+dir+cells.length)%cells.length],force:true}]:[]);if(!trs.length)continue;
   for(const s of row)add('mode:'+mode,s,{transfers:trs,teleport:true,rotation:true});
  }return out;
 }
 if(WAVE4_SINGLE.has(id)){
  for(const s of from?[from]:SQ){if(!SQ.includes(s))continue;const p=pos[s],kind=pieceKind(g,s,p);let d=null;
   if(id==='smoke'&&own(s)&&nonQueen(s))d={fx:[patch(s,{smoke:g.ply+4})]};
   else if(id==='well'&&own(s)&&p.type==='p')d={fx:[patch(s,{wellGuard:g.ply+4})]};
   else if(id==='warcry'&&own(s)&&!royal(p)){const cells=SQ.filter(t=>foe(t)&&man(s,t)===1);if(cells.length)d={fx:cells.map(t=>patch(t,{slow:g.turns[enemy]+1}))};}
   else if(id==='smite'&&foe(s)&&near(s,2)){const dest=at(s,0,p.color==='w'?-1:1);if(open(dest,p.color)&&allowedLanding(p,dest))d={transfers:[{from:s,to:dest,force:true}]};}
   else if(id==='hallowed'){
    const zone=[at(s,-1,0),s,at(s,1,0)];if(zone.every(t=>t&&!(pos[t]?.color===enemy&&royal(pos[t]))&&(!g.terrain[t]||g.terrain[t].kind==='blessed'&&g.terrain[t].owner===c||g.terrain[t].owner!==c&&['fire','ice','mine'].includes(g.terrain[t].kind))))d={terrain:Object.fromEntries(zone.map(t=>[t,{kind:'blessed',owner:c,until:g.ply+6}])),removeTerrain:SQ.filter(t=>!zone.includes(t)&&g.terrain[t]?.kind==='blessed'&&g.terrain[t].owner===c),removeCorrosion:zone.filter(t=>g.corrosion[t]?.owner!==c)};
   }
   else if(id==='vampire'&&foe(s))d={fx:[patch(s,{vampire:g.ply+4,vampireOwner:c})]};
   else if(id==='reap'&&free(s)&&near(s,3))d={terrain:{[s]:{kind:'reap',owner:c,until:g.ply+4}}};
   else if(id==='gloom'&&own(s)&&!royal(p))d={fx:[patch(s,{gloom:g.ply+4,gloomOwner:c})]};
   else if(id==='summonshadow'&&open(s)&&Object.keys(pos).some(k=>own(k)&&royal(pos[k])&&adjacent(s,k))){const key='shadow:'+c+':'+g.ply+':'+s;d={transfers:[{from:key,to:s,p:{type:'n',color:c},id:key,revive:true}],fx:[{id:key,sevaShadow:true,expires:g.ply+8}]};}
   else if(id==='lightverse'&&own(s)&&['p','n','venari'].includes(kind))d={fx:[patch(s,{guard:g.ply+4})],team:[{color:c,lastVerse:'light'}]};
   else if(id==='darkverse'&&foe(s)&&nonQueen(s)&&near(s,3))d={fx:[patch(s,{darkVerse:g.turns[enemy]+2})],team:[{color:c,lastVerse:'dark'}]};
   else if(id==='lantern'&&foe(s)&&kind==='p')d={fx:[patch(s,{lantern:g.ply+4})],freeze:[freeze(s,2)]};
   else if(id==='razorwing'&&own(s)&&kind==='q')d={fx:[patch(s,{razor:g.ply+4,razorGuardUntil:g.ply+4})]};
   if(d)add(s,s,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a))continue;const p=pos[a],q=pos[b];let d=null;
  if(id==='shuriken'&&a!==b&&own(a)&&foe(b)&&q.type==='p'&&cheb(a,b)<=3&&rayClear(g,pos,a,b,c))d={fx:[patch(b,{noAdvanceUntil:g.turns[enemy]+2})]};
  else if(id==='fatalteleport'&&own(a)&&nonQueen(a)&&foe(b)&&cheb(a,b)<=3){const dest=at(b,0,c==='w'?1:-1);if(open(dest)&&allowedLanding(p,dest))d={teleport:true,transfers:[{from:a,to:dest}],freeze:[freeze(b)]};}
  else if(id==='ripline'&&own(a)&&!royal(p)&&open(b)&&allowedLanding(p,b)){const [dx,dy]=delta(a,b),n=cheb(a,b);if(n>=1&&n<=3&&(dx===0||dy===0||Math.abs(dx)===Math.abs(dy))){const dir=[Math.sign(dx),Math.sign(dy)],stop=at(a,dir[0]*(n+1),dir[1]*(n+1));if(stop&&pos[stop]&&rayClear(g,pos,a,b,c))d={transfers:[{from:a,to:b}]};}}
  else if(id==='hysteria'&&own(a)&&nonQueen(a)&&adjacent(a,b)&&open(b)&&allowedLanding(p,b))d={transfers:[{from:a,to:b}],fx:[patch(a,{defy:g.ply+4})]};
  else if(id==='finalverse'&&own(a)&&own(b)&&nonQueen(a)&&nonQueen(b))d={fx:[...new Set([a,b])].map(s=>patch(s,{triumph:g.ply+2}))};
  else if(id==='enchant'&&foe(a)&&near(a,3)&&adjacent(a,b)&&open(b,p.color)&&allowedLanding(p,b))d={transfers:[{from:a,to:b,force:true}],fx:[patch(a,{silence:g.turns[enemy]+1})]};
  else if(id==='wrath'&&own(a)&&minor(a)&&open(b)&&Object.keys(pos).some(s=>foe(s)&&cheb(a,s)<=3&&adjacent(b,s)))d={teleport:true,transfers:[{from:a,to:b}]};
  else if(id==='recompense'&&own(a)&&p.type==='p'&&own(b)&&minor(b)&&!Object.keys(pos).some(s=>own(s)&&fxAt(g,s).shield))d={destroy:[a],fx:[patch(b,{shield:true,shieldUntil:g.ply+6})]};
  else if(id==='curse'&&a!==b&&foe(a)&&foe(b)&&nonQueen(a)&&nonQueen(b)&&cheb(a,b)<=2)d={fx:[patch(a,{curseId:g.ids[b],curseUntil:g.ply+6,curseOwner:c}),patch(b,{curseId:g.ids[a],curseUntil:g.ply+6,curseOwner:c})]};
  else if(id==='tailwind'&&own(a)&&!royal(p)&&open(b)&&a[1]===b[1]){for(const dir of [-1,1]){const path=[];for(let i=1;i<=3;i++){const t=wrapAt(a,dir*i,0);if(!clear(t,p.color))break;path.push(t);if(t===b)d={transfers:[{from:a,to:b,path:[...path]}]};}}}
  else if(id==='airburst'&&own(a)&&foe(b)&&a[1]===b[1]){for(const dir of [-1,1]){for(let i=1;i<=3;i++){const t=wrapAt(a,dir*i,0);if(t===b){const path=[];for(let step=1;step<=2;step++){const dest=wrapAt(b,dir*step,0);if(!clear(dest,q.color))break;path.push(dest);}while(path.length&&noStop(g,path.at(-1),q.color))path.pop();if(path.length)d={transfers:[{from:b,to:path.at(-1),path,force:true}]};break;}if(!clear(t))break;}}}
  if(d)add(a,b,d);
 }return out;
}
