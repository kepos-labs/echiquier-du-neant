import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,rayClear,attacked,allowedLanding,pieceKind} from './terrain.mjs?v=21.0';
const range=(a,b)=>Math.max(...delta(a,b).map(Math.abs));
const minor=(g,s,p)=>['p','n','b','venari','sentient','demon','laika'].includes(pieceKind(g,s,p));
export const WAVE3_SINGLE=new Set(['anchor','willo','solar','ballistic','peacemaker','kinetic','defy']);
export const WAVE3_GLOBAL=new Set(['redline']);
export const WAVE3_MODES={reservoir:['haste','vitality']};
export const ANCHOR_RECALL={id:'anchorRecall',name:'Rappel temporel',en:'Temporal Anchor recall',uses:1,cd:0,desc:'Action gratuite : rappel sur la case mémorisée, purge des malus.'};
export const WILLO_RECALL={id:'willoRecall',name:'Rappel du feu follet',en:'Wil-O-Wisp recall',uses:1,cd:0,desc:'Action gratuite : téléportation vers le marqueur.'};
export function wave3BonusSpells(g){const c=g.chess.turn(),result=[];for(const [s,id] of Object.entries(g.ids)){const p=g.chess.get(s),f=g.fx[id]||{};if(p?.color!==c)continue;if(f.anchor&&f.anchorUntil>g.turns[c]){if(!result.includes(ANCHOR_RECALL))result.push(ANCHOR_RECALL);}if(f.willoDest&&f.willoAt===g.turns[c]){if(!result.includes(WILLO_RECALL))result.push(WILLO_RECALL);}}return result;}
export function wave3Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],dir=c==='w'?1:-1;
 const free=s=>empty(pos,s)&&!g.terrain[s],open=s=>empty(pos,s)&&!blocks(g,s,c),own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),patch=(s,data)=>({id:g.ids[s],...data});
 const freeze=s=>({id:g.ids[s],color:enemy,until:g.turns[enemy]+1});
 const add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 if(id==='redline'){add('global','global',{team:[{color:c,gaussOver:g.turns[c]+3}]});return out;}
 if(id==='reservoir'){
  const existing=Object.entries(g.terrain).filter(([,t])=>t.kind==='reservoir'&&t.owner===c).sort((a,b)=>(a[1].placed||0)-(b[1].placed||0)||a[0].localeCompare(b[0]));
  for(const mode of ['haste','vitality'])for(const s of SQ)if(free(s)&&(c==='w'?Number(s[1])<=4:Number(s[1])>=5))add('mode:'+mode,s,{terrain:{[s]:{kind:'reservoir',owner:c,mode,until:null,placed:g.ply}},removeTerrain:existing.length>=2?[existing[0][0]]:[]});return out;
 }
 if(id==='anchorRecall'||id==='willoRecall'){
  for(const s of SQ)if(own(s)&&!royal(pos[s])){
   const f=fxAt(g,s),anchor=id==='anchorRecall',to=anchor?f.anchor:f.willoDest;
   if(!to||!open(to)||!allowedLanding(pos[s],to)||!(anchor?f.anchorUntil>g.turns[c]:f.willoAt===g.turns[c]))continue;
   add(s,to,{bonus:true,bonusKind:id,teleport:true,transfers:[{from:s,to}],purgeIds:anchor?[g.ids[s]]:[],clearFx:[{id:g.ids[s],keys:anchor?['anchor','anchorUntil','silence','defySilenceAt','slow','rift','riftOwner','riftGroup','mark','markOwner','spores','sporeOwner','idle','petrified']:['willoDest','willoAt']}]});
  }return out;
 }
 if(WAVE3_SINGLE.has(id)){
  for(const a of SQ)if(own(a)&&!royal(pos[a])){
   let d=null,p=pos[a],kind=pieceKind(g,a,p);
   if(id==='anchor')d={fx:[patch(a,{anchor:a,anchorUntil:g.turns[c]+4})]};
   else if(id==='willo'){const s=at(a,0,2*dir);if(s)d={fx:[patch(a,{willoDest:s,willoAt:g.turns[c]+1})]};}
   else if(id==='solar'&&!SQ.some(s=>s[0]===a[0]&&pos[s]?.color===enemy&&royal(pos[s])))d={team:[{color:c,solarFile:a[0],solarUntil:g.turns[c]+1}]};
   else if(id==='ballistic'&&!fxAt(g,a).ballistic)d={fx:[patch(a,{ballistic:true})]};
   else if(id==='peacemaker'&&['b','q'].includes(kind))d={team:[{color:c,peaceId:g.ids[a],peaceUntil:g.turns[c]+1}]};
   else if(id==='kinetic'&&kind!=='q')d={fx:[patch(a,{kinetic:g.ply+4})]};
   else if(id==='defy'&&kind==='twin')d={fx:[patch(a,{defy:g.ply+4,defySilenceAt:g.ply+4})]};
   if(d)add(a,a,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){
  if(!SQ.includes(a)||a===b)continue;const p=pos[a],q=pos[b],[dx,dy]=delta(a,b),x=Math.abs(dx),y=Math.abs(dy),n=Math.max(x,y),diagonal=x===y,straight=diagonal||!x||!y;let d=null;
  if(id==='fan'&&free(a)&&free(b)&&man(a,b)===1)d={terrain:Object.fromEntries([a,b].map(s=>[s,{kind:'noStop',owner:c,until:g.ply+4}]))};
  else if(id==='artillery'&&own(a)&&free(b)&&adjacent(a,b)){
   const key='turret:'+c+':'+g.ply+':'+b;d={transfers:[{from:key,to:b,p:{type:'n',color:c},id:key,revive:true}],fx:[{id:key,token:'turret',expires:g.ply+4}]};
  }else if(id==='sleep'&&own(a)&&foe(b)&&diagonal&&n<=3&&rayClear(g,pos,a,b,c))d={freeze:[freeze(b)]};
  else if(id==='zipline'&&free(a)&&free(b)&&(!dx||!dy)&&n<=4)d={terrain:{[a]:{kind:'zipline',owner:c,exit:b,until:g.ply+6},[b]:{kind:'zipline',owner:c,exit:a,until:g.ply+6}}};
  else if(id==='artemis'&&own(a)&&!royal(p)&&foe(b)&&minor(g,b,q)&&diagonal&&n<=3&&rayClear(g,pos,a,b,c))d={destroy:[b]};
  else if(id==='gallery'&&own(a)&&['b','q'].includes(pieceKind(g,a,p))&&foe(b)&&attacked(g,pos,b,c,g.terrain,a))d={fx:[patch(b,{silence:g.turns[enemy]+1})]};
  else if(id==='sonic'&&own(a)&&['p','n','venari'].includes(pieceKind(g,a,p))&&open(b)&&n>=2&&n<=3&&dy===dir*n&&(p.type==='p'?dx===0:straight)&&allowedLanding(p,b)&&Array.from({length:n-1},(_,i)=>at(a,(i+1)*Math.sign(dx),(i+1)*dir)).every(open))d={transfers:[{from:a,to:b}]};
  else if(id==='cloud'&&own(a)&&pieceKind(g,a,p)==='twin'&&n===2&&straight&&open(b))d={jumpPath:true,transfers:[{from:a,to:b}]};
  else if(id==='staff'&&own(a)&&pieceKind(g,a,p)==='twin'&&foe(b)&&minor(g,b,q)&&n===2&&straight&&rayClear(g,pos,a,b,c))d={destroy:[b]};
  if(d)add(a,b,d);
 }
 return out;
}
