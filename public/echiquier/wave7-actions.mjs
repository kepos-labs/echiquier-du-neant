import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,reserved,boardMap,kingInCheck,slippery,stoppingTile,inRift} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIR=[...ORTH,[1,1],[1,-1],[-1,1],[-1,-1]];
export const WAVE7_SINGLE=new Set([]);
export const WAVE7_MODES={sketch:['effigy','spring','anvil'],ejection:['sirius','orion'],sanctuary:['light','blackhole']};
export const balloonPop={id:'balloonPop',name:'Éclater les ballons',en:'Pop Balloons',uses:1,cd:0,desc:'Action gratuite : fait retomber les pièces hors-jeu si les deux Rois restent en sécurité.'};
export function WAVE7_BONUS(g){const c=g.chess.turn();return g.frames[c]==='follie'&&Object.values(g.offboard||{}).some(p=>p.owner===c&&p.until>g.ply)?[balloonPop]:[];}
export function segment(a,b){const [dx,dy]=delta(a,b),n=Math.max(Math.abs(dx),Math.abs(dy));return Array.from({length:Math.max(0,n-1)},(_,i)=>at(a,Math.round(dx*(i+1)/n),Math.round(dy*(i+1)/n)));}
export function wave7Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),open=(s,color=c)=>empty(pos,s)&&!blocks(g,s,color)&&!noStop(g,s,color),free=s=>open(s)&&!g.terrain[s],patch=(s,data)=>({id:g.ids[s],...data}),freeze=s=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+1}),ink=s=>patch(s,{ink:g.ply+4,inkOwner:c}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 if(id==='balloonPop'){add('global','global',{bonus:true,bonusKind:id,releaseBalloons:true});return out;}
 if(id==='perspective'){
  for(const a of from?[from]:SQ)if(own(a)&&!royal(pos[a]))for(const b of SQ)if(open(b)&&cheb(a,b)<=3&&allowedLanding(pos[a],b)){const d={teleport:true,transfers:[{from:a,to:b}],perspectiveInk:true};add(a,b,d);if(g.terrain[b]?.kind==='spring'&&g.terrain[b].owner===c)for(const n of [1,2]){const x=make(g,{kind:id,from:a,to:b,power:true,...d,springRebound:n});if(x&&x.land!==b)out.push({...x,to:x.land,springEntry:b});}}
  // The UI and CPU replay a command by source and destination only.
  const commands=new Map();
  for(const action of out){
   const key=action.from+':'+action.to,prior=commands.get(key);
   if(!prior||(action.springRebound||0)<(prior.springRebound||0))commands.set(key,action);
  }
  return [...commands.values()];
 }
 if(id==='sketch'){
  const count=Object.values(g.terrain).filter(t=>t.owner===c&&['spring','anvil'].includes(t.kind)).length+Object.keys(pos).filter(s=>own(s)||pos[s]?.color===c).filter(s=>tokenAt(g,s)==='effigy').length;if(count>=2)return out;
  for(const mode of ['effigy','spring','anvil'])for(const s of SQ)if(free(s)){let d;if(mode==='effigy'){const key='effigy:'+c+':'+g.ply+':'+s;d={transfers:[{from:key,to:s,p:{type:'n',color:c},id:key,revive:true}],fx:[{id:key,token:'effigy',expires:g.ply+4}]};}else d={terrain:{[s]:{kind:mode,owner:c,until:g.ply+4}}};add('mode:'+mode,s,d);}return out;
 }
 if(id==='pleinair'){
  const sketches=SQ.filter(s=>g.terrain[s]?.owner===c&&['spring','anvil'].includes(g.terrain[s].kind)||pos[s]?.color===c&&tokenAt(g,s)==='effigy'),eligible=s=>foe(s)&&nonQueen(s)&&!forceImmune(g,pos[s],s,c)&&(fxAt(g,s).ink>g.ply&&fxAt(g,s).inkOwner===c||sketches.some(t=>adjacent(s,t)));
  for(const a of from?[from]:SQ)if(eligible(a))for(const b of SQ)if(eligible(b)){const targets=[...new Set([a,b])];add(a,b,{balloonTargets:targets,fx:targets.map(ink),directTargets:targets});}return out;
 }
 const brothers=Object.fromEntries(Object.keys(pos).filter(s=>own(s)&&fxAt(g,s).brother).map(s=>[fxAt(g,s).brother,s])),stars=g.team[c].stars||[],canStar=color=>brothers[color]&&!(stars.at(-1)===color&&stars.at(-2)===color),star=color=>({color:c,activeBrother:color,stars:[...stars,color].slice(-4)});
 function attract(center){const s=DIR.map(([x,y])=>at(center,x,y)).find(t=>t&&foe(t)&&!forceImmune(g,pos[t],t,c)&&allowedLanding(pos[t],center)&&cageAllows(g,t,center,enemy));return s?[{from:s,to:center,force:true}]:[];}
 if(id==='sanctuary'){
  for(const s of SQ)if(!g.terrain[s]&&!reserved(g,s)&&!blocks(g,s,c)){
   if(canStar('sirius')&&(!pos[s]||own(s)))add('mode:light',s,{terrain:{[s]:{kind:'lightwell',owner:c,until:g.ply+6,born:g.ply}},team:[star('sirius')],brotherPower:true});
   if(canStar('orion')&&free(s)&&!Object.values(g.terrain).some(t=>t.kind==='blackhole'&&t.owner===c))add('mode:blackhole',s,{terrain:{[s]:{kind:'blackhole',owner:c,until:g.ply+6}},transfers:attract(s),team:[star('orion')],brotherPower:true});
  }return out;
 }
 if(id==='ejection'){
  for(const brother of ['sirius','orion'])if(canStar(brother)){
   const a=brothers[brother];for(const s of SQ)if(s!==a&&cheb(a,s)<=3){const [dx,dy]=delta(a,s),diag=Math.abs(dx)===Math.abs(dy),straight=dx===0||dy===0||diag;if(!(brother==='sirius'?diag:straight)||!rayClear(g,pos,a,s,c)&&g.terrain[s]?.kind!=='blackhole')continue;
    const sign=brother==='sirius'?-1:1,dir=[Math.sign(dx)*sign,Math.sign(dy)*sign],t=g.terrain[s];
    if(t?.kind==='blackhole'&&t.owner===c){const mid=at(s,...dir),dst=at(s,dir[0]*2,dir[1]*2);if(free(mid)&&free(dst))add('mode:'+brother,s,{removeTerrain:[s],terrain:{[dst]:{...t,until:t.until+2}},transfers:attract(dst),team:[star(brother)],brotherPower:true});}
    else if(foe(s)){const dst=at(s,...dir);if(open(dst,enemy)&&allowedLanding(pos[s],dst)&&!forceImmune(g,pos[s],s,c)){const r=brother==='orion'?protectionPurge(g,pos,s,c):{keys:[],extras:{}};add('mode:'+brother,s,{transfers:[{from:s,to:dst,force:true}],clearFx:[{id:g.ids[s],keys:r.keys}],fx:[patch(s,r.extras)],team:[star(brother)],brotherPower:true,directTargets:[s]});}}
   }
  }return out;
 }
 if(id==='clash'&&stars.length>=2&&brothers.sirius&&brothers.orion){const both=brothers.sirius&&brothers.orion,targets=both?segment(brothers.sirius,brothers.orion).filter(foe):[],mixed=stars.includes('sirius')&&stars.includes('orion'),kill=mixed?targets.filter(s=>['p','n','b','golem','venari','shadow','sentient','demon','laika'].includes(pieceKind(g,s,pos[s]))):[],base={team:[{color:c,stars:[]}],brotherPower:true,teleport:true,transfers:both?[{from:brothers.sirius,to:brothers.orion},{from:brothers.orion,to:brothers.sirius}]:[]};for(const s of kill.length?kill:['global'])add(s,s,{...base,destroy:s==='global'?[]:[s],freeze:targets.filter(t=>t!==s).map(freeze),directTargets:s==='global'?[]:[s]});return out;}
 return out;
}
