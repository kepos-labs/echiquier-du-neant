import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,inRift,tokenAt,forceImmune,day,rayClear,allowedLanding,pieceKind,specialLimit,cageAllows} from './terrain.mjs?v=22.0';
export const WAVE_SINGLE=new Set(['wyrd','doom','decoy','disarm','ironskin','stomp','banish','stasis','cataclysm','spores','miasma','mine','photon','larva','ravenous','rest','mend','sleight','eclipse','ensnare','strangledome','petrify','vast']);
export const GLOBAL=new Set(['disarm','stasis','miasma','vast']);
export const MODES={molecular:['slow','speed'],bastille:['bastille','vortex'],lost:['silence','retreat']};
export const ORB_MOVE={id:'orbmove',name:'Déplacer l’orbe',en:'Antimatter Drop',uses:1,cd:0,desc:'Déplace l’orbe d’une case gratuitement avant ton coup ; il détruit un pion adverse percuté.'};
const range=(a,b)=>Math.max(...delta(a,b).map(Math.abs));
const zone=(s,n)=>SQ.filter(t=>range(s,t)<=n);
const frozen=(g,s,c)=>({id:g.ids[s],color:c,until:g.turns[c]+(c===g.chess.turn()?1:0)+1});
const canMove=(g,s,c)=>!g.frozen[g.ids[s]]||g.frozen[g.ids[s]].until<=g.turns[c];
const anchor=(g,p,c,s)=>forceImmune(g,p,s,c);
const min=(pos,s,c,type)=>Math.min(Infinity,...Object.entries(pos).filter(([,p])=>p.color===c&&(!type||p.type===type)).map(([t])=>range(s,t)));
const retreat=(s,p)=>at(s,0,p.color==='w'?-1:1);
const patch=(g,s,data)=>({id:g.ids[s],...data});
function token(g,c,s,kind){const id=kind+':'+c+':'+g.ply+':'+s;return {transfer:{from:id,to:s,p:{type:'n',color:c},id,revive:true},fx:{id,token:kind,expires:g.ply+4}};}
export function waveActions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],valid=s=>SQ.includes(s),free=s=>empty(pos,s)&&!g.terrain[s],open=(s,color)=>empty(pos,s)&&!blocks(g,s,color),own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s);
 const add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 if(GLOBAL.has(id)){
   let d;
   if(id==='vast')d={team:[{color:enemy,xakuSlow:g.turns[enemy]+2}],reduceCD:true};
   if(id==='disarm')d={team:[{color:enemy,disarm:g.turns[enemy]+2}]};
   if(id==='stasis'){const freeze=Object.keys(pos).filter(s=>foe(s)&&inRift(g,s)).map(s=>({...frozen(g,s,enemy),until:g.turns[enemy]+2}));if(freeze.length)d={freeze};}
   if(id==='miasma'){const cells=Object.keys(pos).filter(s=>foe(s)&&fxAt(g,s).sporeOwner===c&&fxAt(g,s).spores>0),destroy=cells.filter(s=>pos[s].type==='p'&&fxAt(g,s).spores>=2),freeze=cells.filter(s=>!destroy.includes(s)).map(s=>frozen(g,s,enemy));if(cells.length)d={destroy,freeze};}
   if(d)add('global','global',d);return out;
 }
 if(id==='molecular'){add('mode:slow','mode:slow',{team:[{color:enemy,slow:g.turns[enemy]+2}]});add('mode:speed','mode:speed',{team:[{color:c,speed:g.turns[c]+3}]});return out;}
 if(id==='bastille'){
  for(const s of SQ){const z=zone(s,1);if(z.length!==9||z.some(t=>royal(pos[t])))continue;
   if(z.every(t=>!g.terrain[t]))add('mode:bastille',s,{terrain:Object.fromEntries(z.map(t=>[t,{kind:'bastille',owner:c,until:g.ply+4}]))});
   const moves=[];for(const t of z){const p=pos[t];if(!p||royal(p)||tokenAt(g,t)||anchor(g,p,c,t)||s===t)continue;const [dx,dy]=delta(t,s),to=at(t,Math.sign(dx),Math.sign(dy));if(open(to,p.color)&&cageAllows(g,t,to,p.color))moves.push({from:t,to,force:true});}
   // Center is a single square: N/S/E/W then diagonals, first eligible only.
   const priority=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].map(([x,y])=>at(s,x,y));
   moves.sort((a,b)=>priority.indexOf(a.from)-priority.indexOf(b.from));const first=moves.find(m=>allowedLanding(pos[m.from],m.to));if(first)add('mode:vortex',s,{transfers:[first]});
  }return out;
 }
 if(id==='lost'){for(const s of SQ)if(foe(s)&&min(pos,s,c)<=2){add('mode:silence',s,{fx:[patch(g,s,{silence:g.turns[enemy]+1})]});const p=pos[s],t=retreat(s,p);if(open(t,enemy)&&!anchor(g,p,c,s))add('mode:retreat',s,{transfers:[{from:s,to:t,force:true}]});}return out;}
 if(id==='grasp'){
  for(const a of SQ)if(own(a)&&pos[a].type==='p'&&canMove(g,a,c))for(const model of SQ)if(foe(model)&&range(a,model)<=2){
   const key='copy:'+a+':'+model;if(from&&from!==key)continue;
   const q=pos[model],golem=fxAt(g,model).golem;
   for(const to of SQ)if(open(to,c)){
      const [dx,dy]=delta(a,to),x=Math.abs(dx),y=Math.abs(dy);
      const brother=fxAt(g,model).brother;const special=fxAt(g,model).special;let ok=special&&special!=='laika'?(Math.max(x,y)<=specialLimit(special,dx,dy)&&rayClear(g,pos,a,to,c)):brother?((brother==='sirius'?(x===y||x+y===1):(x*y===0||x===1&&y===1))&&rayClear(g,pos,a,to,c)):fxAt(g,model).razor>g.ply?(Math.max(x,y)===1||x*y===2):fxAt(g,model).twin?((x*y===0&&Math.max(x,y)<=3||x===y&&x<=2)&&rayClear(g,pos,a,to,c)):golem?Math.max(x,y)===1:q.type==='n'?x*y===2:q.type==='p'?dx===0&&dy===(c==='w'?1:-1):((q.type==='q'&&(x===y||x*y===0)||q.type==='r'&&x*y===0||q.type==='b'&&x===y)&&rayClear(g,pos,a,to,c));
      if(ok&&Math.max(x,y)<=3&&allowedLanding(pos[a],to))add(key,to,{transfers:[{from:a,to}]});
   }
  }return out;
 }
 if(id==='shadows'){
  const p=[...g.grave[c]].reverse().find(p=>p.type!=='q'&&p.type!=='k');
  if(p)for(const t of SQ)if(free(t)&&((p.type==='p'?t[1]===(c==='w'?'2':'7'):(c==='w'?['1','2']:['7','8']).includes(t[1]))))add('grave:'+p.id,t,{revive:p,shadow:true,transfers:[{from:'grave:'+p.id,to:t,p,id:p.id,revive:true}],fx:[{id:p.id,shadow:g.ply+8}]});
  return out;
 }
 if(id==='orbmove'){const o=Object.entries(g.terrain).find(([,v])=>v.kind==='orb'&&v.owner===c&&v.ready===g.turns[c]);if(o){const [s]=o;for(const t of SQ)if(adjacent(s,t)&&!g.terrain[t]&&(!pos[t]||foe(t)&&pos[t].type==='p'))add(s,t,{bonus:true,bonusKind:'orb',removeTerrain:[s],destroy:pos[t]?[t]:[]});}return out;}
 if(id==='mend'&&Object.keys(pos).filter(s=>own(s)&&day(s)).length<=Object.keys(pos).filter(s=>own(s)&&!day(s)).length){add('global','global',{team:[{color:c,nightShield:g.ply+2}]});return out;}
 if(id==='virulence'){
  for(const a of from?[from]:SQ)if(own(a)&&pos[a].type==='p'&&canMove(g,a,c)){
   const d=c==='w'?1:-1,t=at(a,0,d);if(!open(t,c))continue;add(a,a,{transfers:[{from:a,to:t}]});
   for(const b of SQ)if(b!==a&&a[0]===b[0]&&own(b)&&pos[b].type==='p'&&canMove(g,b,c)){
     const u=at(b,0,d);if(open(u,c))add(a,b,{transfers:[{from:a,to:t},{from:b,to:u}]});
   }
  }return out;
 }
 if(WAVE_SINGLE.has(id)){
  for(const s of SQ){let d=null,p=pos[s];
   if(id==='wyrd'&&foe(s)&&min(pos,s,c,'n')<=2)d={fx:[patch(g,s,{silence:g.turns[enemy]+1})]};
   else if(id==='doom'&&foe(s))d={fx:[patch(g,s,{markOwner:c,mark:g.ply+6})]};
   else if(id==='decoy'&&free(s)){const a=token(g,c,s,'decoy');d={transfers:[a.transfer],fx:[a.fx]};}
   else if(id==='ironskin'&&own(s)&&!royal(p)&&p.type!=='q'&&!Object.keys(pos).some(t=>pos[t].color===c&&fxAt(g,t).shield))d={fx:[patch(g,s,{shield:true,shieldUntil:g.ply+6})]};
   else if(id==='stomp'&&own(s)){const freeze=zone(s,2).filter(foe).map(t=>frozen(g,t,enemy));if(freeze.length)d={freeze};}
   else if(id==='banish'&&p&&!royal(p)&&!tokenAt(g,s))d={fx:[patch(g,s,{rift:g.ply+6+(p.color===c?0:1),riftOwner:p.color})]};
   else if(id==='cataclysm'){const z=zone(s,1);if(z.length===9&&!z.some(t=>royal(pos[t]))){const fx=z.filter(t=>pos[t]&&!tokenAt(g,t)).map(t=>patch(g,t,{rift:g.ply+6,riftOwner:c,riftGroup:c+":"+g.ply}));if(fx.length)d={fx};}}
   else if(id==='spores'&&foe(s))d={infect:[{id:g.ids[s],owner:c}]};
   else if(id==='mine'&&free(s)&&Object.values(g.terrain).filter(t=>t.kind==='mine'&&t.owner===c).length<2)d={terrain:{[s]:{kind:'mine',owner:c,until:null}}};
   else if(id==='photon'&&!g.terrain[s])d={terrain:{[s]:{kind:'photon',owner:c,until:g.ply+2}}};
   else if(id==='larva'&&free(s)){
    const eligible=Object.keys(pos).filter(t=>adjacent(s,t)&&pos[t].type==='p'&&!tokenAt(g,t)&&!anchor(g,pos[t],c,t)&&!blocks(g,s,pos[t].color)&&cageAllows(g,t,s,pos[t].color)).sort((a,b)=>man(a,s)-man(b,s)||a.localeCompare(b));
    if(eligible.length){const t=eligible[0];d={transfers:[{from:t,to:s,force:true}],freeze:pos[t].color===enemy?[frozen(g,t,enemy)]:[]};}
   }else if(id==='ravenous'){const z=zone(s,1);if(z.length===9&&z.every(t=>!royal(pos[t])&&!g.terrain[t]))d={terrain:Object.fromEntries(z.map(t=>[t,{kind:'infested',owner:c,until:g.ply+4}]))};}
   else if(id==='rest'&&foe(s)){if(!day(s))d={freeze:[frozen(g,s,enemy)]};else if(p.type==='p'&&!anchor(g,p,c,s)){const t=at(s,0,p.color==='w'?1:-1);if(open(t,enemy))d={transfers:[{from:s,to:t,force:true}]};}}
   else if(id==='mend'&&foe(s)&&['p','n','b','venari','sentient','demon','laika'].includes(pieceKind(g,s,p))&&min(pos,s,c)<=2)d={destroy:[s]};
   else if(id==='ensnare'&&foe(s)){const t=Object.keys(pos).sort().find(t=>foe(t)&&man(s,t)===1);d={freeze:[frozen(g,s,enemy),...(t?[frozen(g,t,enemy)]:[])]};}
   else if(id==='strangledome'&&free(s)&&!zone(s,1).some(t=>royal(pos[t]))){const z=[at(s,0,1),at(s,0,-1),at(s,1,0),at(s,-1,0)];if(z.every(t=>t&&!g.terrain[t]))d={terrain:Object.fromEntries(z.map(t=>[t,{kind:'cage',owner:c,until:g.ply+4,group:s}]))};}
   else if(id==='petrify'&&foe(s)&&min(pos,s,c)<=2)d={fx:[patch(g,s,{petrified:g.turns[enemy]+2})],freeze:[{...frozen(g,s,enemy),until:g.turns[enemy]+2}]};
   else if((id==='sleight'||id==='eclipse')&&p?.color===c&&tokenAt(g,s)==='clone')d={fx:[patch(g,s,id==='sleight'?{trap:g.ply+4}:{eclipse:g.ply+4})]};

   if(d)add(s,s,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){
  if(!valid(a)||a===b)continue;const p=pos[a],q=pos[b];let d=null;
  if(id==='rakhali'&&own(a)&&p.type==='n'&&(a[0]===b[0]||a[1]===b[1])){
   const line=SQ.filter(s=>a[0]===b[0]?s[0]===a[0]:s[1]===a[1]);if(line.some(s=>pos[s]?.color===enemy&&royal(pos[s])))continue;const transfers=[],freeze=[];
   const occupied={...pos};line.sort((a,b)=>(enemy==='w'?1:-1)*(Number(a[1])-Number(b[1]))||a.localeCompare(b));
   for(const s of line)if(foe(s)&&['p','n','b','sentient','demon','laika'].includes(pieceKind(g,s,pos[s]))){const p=pos[s],t=retreat(s,p);if(empty(occupied,t)&&!blocks(g,t,enemy)&&allowedLanding(p,t)&&!anchor(g,p,c,s)){transfers.push({from:s,to:t,force:true});delete occupied[s];occupied[t]=p;}else freeze.push(frozen(g,s,enemy));}
   if(transfers.length||freeze.length)d={transfers,freeze};
  }else if(id==='transposition'&&own(a)&&own(b)&&canMove(g,a,c)&&canMove(g,b,c)&&!royal(p)&&!royal(q))d={teleport:true,transfers:[{from:a,to:b},{from:b,to:a}]};
  else if(id==='rhinocharge'&&own(a)&&['p','n'].includes(p.type)&&canMove(g,a,c)&&man(a,b)<=3&&(a[0]===b[0]||a[1]===b[1])){
   const [dx,dy]=delta(a,b),n=man(a,b),clean=Array.from({length:n-1},(_,i)=>at(a,(i+1)*Math.sign(dx),(i+1)*Math.sign(dy))).every(t=>open(t,c));if(!clean||blocks(g,b,c))continue;
   if(!q)d={transfers:[{from:a,to:b}]};
   else if(!royal(q)&&!tokenAt(g,b)&&!anchor(g,q,c,b)){const t=at(b,Math.sign(dx),Math.sign(dy));if(open(t,q.color))d={transfers:[{from:a,to:b},{from:b,to:t,force:true}]};}
  }else if(id==='wormhole'&&free(a)&&free(b))d={terrain:{[a]:{kind:'portal',owner:c,until:g.ply+4,exit:b},[b]:{kind:'portal',owner:c,until:g.ply+4,exit:a}}};
  else if(id==='antimatter'&&own(a)&&free(b)&&adjacent(a,b)&&!Object.values(g.terrain).some(t=>t.kind==='orb'&&t.owner===c))d={terrain:{[b]:{kind:'orb',owner:c,until:g.ply+3,ready:g.turns[c]+1}}};
  else if(id==='terror'&&own(a)&&foe(b)&&range(a,b)<=2&&!anchor(g,q,c,b)&&open(retreat(b,q),enemy))d={transfers:[{from:b,to:retreat(b,q),force:true}]};
  else if(id==='soulpunch'&&own(a)&&p.type==='p'&&foe(b)&&a[0]===b[0]&&man(a,b)<=3&&!anchor(g,q,c,b)){const t=retreat(b,q),u=at(b,0,q.color==='w'?-2:2);if(open(t,enemy)&&open(u,enemy)&&allowedLanding(q,u))d={destroy:[a],transfers:[{from:b,to:u,force:true}]};}
  else if(id==='whip'&&own(a)&&(p.type==='q'||fxAt(g,a).venari)&&foe(b)&&range(a,b)<=2&&(a[0]===b[0]||a[1]===b[1]||Math.abs(delta(a,b)[0])===Math.abs(delta(a,b)[1]))&&open(retreat(b,q),enemy)&&!anchor(g,q,c,b))d={transfers:[{from:b,to:retreat(b,q),force:true}]};
  else if(id==='landslide'&&own(a)&&(p.type==='p'||fxAt(g,a).golem)&&canMove(g,a,c)&&open(b,c)){const [dx,dy]=delta(a,b),x=Math.abs(dx),y=Math.abs(dy);if(Math.max(x,y)===2&&(x===y||!x||!y)&&(p.type!=='p'||dx===0&&dy===(c==='w'?2:-2))&&open(at(a,Math.sign(dx),Math.sign(dy)),c)){const t=at(b,Math.sign(dx),Math.sign(dy));d={transfers:[{from:a,to:b}],freeze:foe(t)?[frozen(g,t,enemy)]:[]};}}
  else if(id==='tectonics'&&free(a)&&free(b)&&man(a,b)===1)d={terrain:{[a]:{kind:'wall',owner:c,until:g.ply+4},[b]:{kind:'wall',owner:c,until:g.ply+4}}};
  else if(id==='pacify'&&own(a)&&own(b)&&!royal(p)&&!royal(q)&&day(a)!==day(b)&&canMove(g,a,c)&&canMove(g,b,c))d={transfers:[{from:a,to:b},{from:b,to:a}]};
  else if(id==='prism'&&own(a)&&p.type==='q'&&q?.color===c&&tokenAt(g,b)==='clone')d={transfers:[{from:a,to:b},{from:b,to:a}]};
  else if(id==='molt'&&own(a)&&!royal(p)&&canMove(g,a,c)&&free(b)&&man(a,b)===1&&!g.terrain[a]){const t=token(g,c,a,'mue');d={transfers:[{from:a,to:b},t.transfer],fx:[t.fx]};}
  if(d)add(a,b,d);
 }
 return out;
}
