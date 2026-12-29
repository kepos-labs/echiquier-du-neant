import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,inRift,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,attacked,sourceCanAct,isolated,piercePath} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIR=[...ORTH,[1,1],[-1,1],[1,-1],[-1,-1]];
const minor=k=>['p','n','b','golem','venari','shadow','sentient','demon','laika'].includes(k);
export const WAVE9_SINGLE=new Set(['resupply','spectral','thorns','effigy','rotor']);
const THORNSTEP={id:'thornstep',name:"Pas d'épines",en:'Thorn step',uses:1,cd:0,desc:'Pas libre gratuit avant le coup ; les deux Rois doivent rester en sécurité.'};
export function wave9BonusSpells(g){const c=g.chess.turn();return g.frames[c]==='chroma'&&Object.entries(g.ids).some(([s,id])=>g.chess.get(s)?.color===c&&g.fx[id]?.thornAt===g.turns[c])?[THORNSTEP]:[];}
export function wave9Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),patch=(s,data)=>({id:g.ids[s],...data}),freeze=(s,n=1)=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+n}),silence=s=>patch(s,{silence:Math.max(fxAt(g,s).silence||0,g.turns[enemy]+1)}),slow=(s,n=1)=>patch(s,{slow:Math.max(fxAt(g,s).slow||0,g.turns[enemy]+n)}),kind=s=>pieceKind(g,s,pos[s]),nonQueen=s=>!['k','q'].includes(kind(s)),anchor=(s,n)=>SQ.some(t=>own(t)&&cheb(t,s)<=n),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 const align=(a,b)=>{if(a===b)return false;const [dx,dy]=delta(a,b);return !dx||!dy||Math.abs(dx)===Math.abs(dy);};
 const push=(s,dest,board=pos)=>!inRift(g,s)&&!forceImmune(g,pos[s],s,c)&&open(dest,enemy,board)&&allowedLanding(pos[s],dest)&&cageAllows(g,s,dest,enemy)?{from:s,to:dest,force:true}:null;
 if(id==='raksh'||id==='ulfrun'){
   const knight=SQ.some(s=>own(s)&&kind(s)==='n');
   for(const a of SQ)if(own(a)&&nonQueen(a)&&sourceCanAct(g,a,pos[a])&&(id==='raksh'||kind(a)===(knight?'n':'b')))for(const b of SQ)if(foe(b)&&!inRift(g,b)&&(id==='raksh'?cheb(a,b)<=2:minor(kind(b))))for(const [dx,dy] of ORTH){
     const t=at(b,dx,dy);if(!t||!open(t)||!allowedLanding(pos[a],t)||id==='ulfrun'&&cheb(a,t)>2)continue;
     const f='hunt:'+a+':'+b;if(id==='raksh'){const neighbor=ORTH.map(([x,y])=>at(b,x,y)).find(s=>s&&foe(s)&&!inRift(g,s));add(f,t,{transfers:[{from:a,to:t}],jumpPath:true,fx:[silence(b),...(neighbor?[silence(neighbor)]:[])],directTargets:[b]});}
     else add(f,t,{transfers:[{from:a,to:t}],jumpPath:true,destroy:[b],fx:isolated(pos,b)?[patch(a,{defy:g.ply+4})]:[],directTargets:[b]});
   }return out;
 }
 if(WAVE9_SINGLE.has(id)){
  for(const a of from?[from]:SQ){if(!SQ.includes(a))continue;let d;
   if(id==='resupply'&&own(a)&&nonQueen(a))d={fx:[patch(a,{ammoUntil:g.ply+5})]};
   else if(id==='spectral'&&own(a)&&!royal(pos[a])){const cells=[1,2].map(n=>at(a,0,n*(c==='w'?1:-1))).filter(t=>t&&foe(t));if(cells.length)d={fx:cells.map(t=>slow(t))};}
   else if(id==='thorns'&&own(a)&&nonQueen(a))d={fx:[patch(a,{triumph:g.ply+4,thornAt:g.turns[c]+1})]};
   else if(id==='effigy'&&own(a)&&['r','q'].includes(kind(a))){const trs=[],freezes=[],board={...pos};for(const [dx,dy] of DIR){const s=at(a,dx,dy);if(!s||!foe(s))continue;const m=push(s,at(s,dx,dy),board);if(m){delete board[s];board[m.to]=pos[s];trs.push(m);}else freezes.push(freeze(s));}d={transfers:trs,freeze:freezes,fx:[patch(a,{chromaEffigy:g.ply+6})]};}
   else if(id==='rotor'&&foe(a)&&anchor(a,3)){const chain=[a];while(chain.length<3){const last=chain.at(-1),rank=t=>{const [x,y]=delta(last,t);return DIR.findIndex(([dx,dy])=>dx===Math.sign(x)&&dy===Math.sign(y));},t=SQ.filter(s=>foe(s)&&!chain.includes(s)&&cheb(s,last)<=2).sort((u,v)=>cheb(last,u)-cheb(last,v)||rank(u)-rank(v)||u.localeCompare(v))[0];if(!t)break;chain.push(t);}d={freeze:[freeze(a)],fx:chain.slice(1).map(silence)};}
   if(d)add(a,a,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a)||a===b)continue;const p=pos[a],q=pos[b];let d;
   if(id==='seek'&&own(a)&&foe(b)&&align(a,b)&&cheb(a,b)<=4)d={fx:[patch(b,{cyteMark:g.ply+4,cyteOwner:c})]};
   else if(id==='neutralize'&&own(a)&&sourceCanAct(g,a,p)&&foe(b)&&!inRift(g,b)&&align(a,b)&&cheb(a,b)<=4&&piercePath(g,pos,a,b,c,1)){if(minor(kind(b)))d={destroy:[b]};else if(kind(b)==='r'){const r=protectionPurge(g,pos,b,c);d={clearFx:[{id:g.ids[b],keys:r.keys}],fx:[patch(b,r.extras)],freeze:[freeze(b,2)]};}}
   else if(id==='thornstep'&&own(a)&&!royal(p)&&fxAt(g,a).thornAt===g.turns[c]&&attacked(g,pos,a,enemy)&&adjacent(a,b)&&open(b)&&allowedLanding(p,b))d={bonus:true,bonusKind:id,transfers:[{from:a,to:b}],clearFx:[{id:g.ids[a],keys:['thornAt']}]};
   else if(id==='coil'&&open(a,enemy)&&foe(b)&&man(a,b)===1&&SQ.some(t=>own(t)&&t!==a&&cheb(t,a)<=3&&align(t,a)&&rayClear(g,pos,t,a,c))){const m=push(b,a);if(m)d={transfers:[m],directTargets:[b]};}
   else if(id==='cathode'&&own(a)&&['p','n','b'].includes(kind(a))&&man(a,b)===1&&open(b)&&allowedLanding(p,b))d={transfers:[{from:a,to:b}],fx:[patch(a,{cathodeUntil:g.ply+5})]};
   else if(id==='dynar'&&own(a)&&['p','n'].includes(kind(a))&&adjacent(a,b)&&man(a,b)===2&&open(b)&&allowedLanding(p,b))d={transfers:[{from:a,to:b}],fx:[patch(a,{dynarGuard:g.ply+4})]};
   if(d)add(a,b,d);
 }return out;
}