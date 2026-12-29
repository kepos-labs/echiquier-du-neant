import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,inRift,rayClear,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,terrainPseudoMoves,attacked,stoppingTile} from './terrain.mjs?v=21.0';
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],RING=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
export const WAVE6_SINGLE=new Set(['tharros','laststand','aegis','thrall','danse','desiccate','sandstorm']);
export const WAVE6_GLOBAL=new Set(['chaos']);
export function wave6Actions(g,id,from,pos,make){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),patch=(s,data)=>({id:g.ids[s],...data}),freeze=s=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+1}),silence=s=>patch(s,{silence:g.turns[enemy]+1}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 const retreat=s=>at(s,0,enemy==='w'?-1:1),near=(s,n)=>SQ.some(t=>own(t)&&cheb(s,t)<=n),purge=s=>{const p=protectionPurge(g,pos,s,c);return {active:p.active,clearFx:[{id:g.ids[s],keys:p.keys}],fx:[patch(s,p.extras)]};};
 function push(s,dest,board=pos){const p=pos[s];return !forceImmune(g,p,s,c)&&open(dest,p.color,board)&&allowedLanding(p,dest)&&cageAllows(g,s,dest,p.color)?{from:s,to:dest,force:true}:null;}
 if(id==='chaos'){const cells=SQ.filter(s=>foe(s)&&SQ.some(t=>pos[t]?.color===enemy&&man(s,t)===1));if(cells.length)add('global','global',{fx:cells.map(silence)});return out;}
 if(id==='bloodletting'){
  const moves=terrainPseudoMoves(g,null,()=>false).filter(m=>own(m.from)&&!royal(pos[m.from])&&m.flags!=='k'&&m.flags!=='q'&&!pos[m.to]&&!m.captured&&!m.teleport&&cheb(m.from,m.to)<=2&&allowedLanding(pos[m.from],m.to));
  for(const s of SQ)if(own(s)&&pos[s].type==='p')for(const m of moves)if(m.from!==s)add('blood:'+s+':'+m.from,m.to,{destroy:[s],transfers:[{from:m.from,to:m.to,path:m.path}],jumpPath:!!m.jumpPath});return out;
 }
 if(WAVE6_SINGLE.has(id)){
  for(const s of from?[from]:SQ){if(!SQ.includes(s))continue;const p=pos[s];let d=null;
   if(id==='tharros'&&foe(s)&&SQ.some(t=>own(t)&&man(s,t)===1)){const r=purge(s),m=push(s,retreat(s));d={clearFx:r.clearFx,fx:[...r.fx,...(m?[]:[silence(s)])],transfers:m?[m]:[]};}
   else if(id==='laststand'){
    const cells=SQ.filter(t=>t[0]===s[0]);if(cells.filter(own).length<2||cells.some(t=>pos[t]?.color===enemy&&royal(pos[t])))continue;
    const pawn=cells.filter(t=>foe(t)&&pos[t].type==='p'&&cells.some(a=>own(a)&&cheb(a,t)<=3&&rayClear(g,pos,a,t,c))).sort((a,b)=>(Number(a[1])-Number(b[1]))*(c==='w'?1:-1))[0],board={...pos},trs=[];if(pawn)delete board[pawn];const foes=cells.filter(t=>t!==pawn&&foe(t)).sort((a,b)=>(Number(b[1])-Number(a[1]))*(enemy==='w'?-1:1));for(const t of foes){const m=push(t,retreat(t),board);if(m){delete board[t];board[m.to]=pos[t];trs.push(m);}}if(pawn||trs.length)d={destroy:pawn?[pawn]:[],transfers:trs};
   }
   else if(id==='aegis'&&own(s)&&nonQueen(s))d={fx:[patch(s,{defy:g.ply+4,aegisUntil:g.ply+4}),...SQ.filter(t=>foe(t)&&cheb(s,t)<=2).map(t=>patch(t,{slow:g.turns[enemy]+1}))]};
   else if(id==='thrall'&&foe(s)&&p.type==='p'&&near(s,2))d={fx:[patch(s,{thrall:g.ply+4,thrallOwner:c})]};
   else if(id==='danse'&&own(s)&&nonQueen(s)){
    const trs=[],destroy=[],board={...pos};for(const [dx,dy] of ORTH){const targets=[];for(let i=1;i<=2;i++){const t=at(s,dx*i,dy*i);if(!t||blocks(g,t,c)||stoppingTile(g.terrain,t,c)||pos[t]&&!foe(t))break;if(foe(t))targets.push(t);}for(const t of targets.reverse()){const m=push(t,at(t,dx,dy),board);if(m){delete board[t];board[m.to]=pos[t];trs.push(m);}else if(pos[t].type==='p'){delete board[t];destroy.push(t);}}}if(trs.length||destroy.length)d={transfers:trs,destroy};
   }
   else if(id==='desiccate'&&own(s)&&!royal(p)){const cells=[-1,0,1].map(x=>at(s,x,c==='w'?1:-1)).filter(t=>t&&foe(t));if(cells.length)d={fx:cells.map(silence)};}
   else if(id==='sandstorm'&&own(s)&&nonQueen(s)&&Number(s[1])>=3&&Number(s[1])<=6){const ring=RING.map(([x,y])=>at(s,x,y)).filter(Boolean),cells=ring.filter(t=>!g.corrosion[t]&&!['wall','glass','pillar','anvil','fire','bastille','cage','noStop','mine','alchemical'].includes(g.terrain[t]?.kind)&&!noStop(g,t,enemy)&&!stoppingTile(g.terrain,t,c)&&!stoppingTile(g.terrain,t,enemy)&&(!pos[t]||foe(t)&&!inRift(g,t)&&!forceImmune(g,pos[t],t,c))),targets=ring.filter(foe);if(targets.length&&cells.length>=2)d={rotation:true,teleport:true,transfers:cells.flatMap((t,i)=>foe(t)?[{from:t,to:cells[(i+1)%cells.length],force:true}]:[]),freeze:targets.map(freeze)};}
   if(d)add(s,s,d);
  }return out;
 }
 for(const a of from?[from]:SQ)for(const b of SQ){if(!SQ.includes(a))continue;const p=pos[a],q=pos[b];let d=null;const [dx,dy]=delta(a,b),straight=dx===0||dy===0||Math.abs(dx)===Math.abs(dy);
  if(['axios','balefire'].includes(id)&&a!==b&&own(a)&&foe(b)&&straight&&cheb(a,b)<=(id==='axios'?3:2)&&rayClear(g,pos,a,b,c)){const m=push(b,retreat(b));d=m?{transfers:[m]}:id==='axios'?{freeze:[freeze(b)]}:{fx:[silence(b)]};}
  else if(id==='mindcontrol'&&foe(a)&&p.type==='p'&&man(a,b)===1&&(dy===0||dy===(enemy==='w'?1:-1))&&open(b,enemy)&&allowedLanding(p,b))d={transfers:[{from:a,to:b,force:true}]};
  else if(id==='bolts'&&foe(a)&&foe(b)&&SQ.some(t=>own(t)&&cheb(t,a)<=3&&cheb(t,b)<=3)){const targets=[...new Set([a,b])],rs=targets.map(purge);d={clearFx:rs.flatMap(r=>r.clearFx),fx:[...rs.flatMap(r=>r.fx),...targets.map(t=>patch(t,{nyxRange:g.turns[enemy]+1}))]};}
  else if(id==='mirror'&&own(a)&&nonQueen(a)&&dx===0&&dy*(c==='w'?1:-1)>=1&&Math.abs(dy)<=2&&open(b)&&allowedLanding(p,b)&&rayClear(g,pos,a,b,c))d={transfers:[{from:a,to:b}],fx:[patch(a,{frontGuard:g.ply+4})]};
  else if(id==='talons'&&foe(a)&&foe(b)&&[a,b].every(t=>SQ.some(s=>own(s)&&!royal(pos[s])&&attacked(g,pos,t,c,g.terrain,s))))d={fx:[...new Set([a,b])].map(t=>patch(t,{talons:g.ply+4,talonsOwner:c}))};
  else if(id==='pillage'&&own(a)&&nonQueen(a)&&foe(b)&&cheb(a,b)<=3){const r=purge(b);d={clearFx:r.clearFx,fx:[...r.fx,patch(a,{triumph:g.ply+4,...(r.active?{pillageHeavy:g.ply+4}:{})})]};}
  else if(id==='reave'&&own(a)&&nonQueen(a)&&man(a,b)===2&&(dx===0||dy===0)&&open(b)&&allowedLanding(p,b)){const t=at(a,Math.sign(dx),Math.sign(dy));if(pos[t]&&!royal(pos[t])&&!blocks(g,t,c))d={transfers:[{from:a,to:b}],jumpPath:true,fx:foe(t)?[silence(t)]:[],directTargets:foe(t)?[t]:[]};}
  else if(id==='devour'&&own(a)&&foe(b)&&man(a,b)===2&&(dx===0||dy===0)){const t=at(b,-Math.sign(dx),-Math.sign(dy)),m=push(b,t);if(m&&rayClear(g,pos,a,b,c))d={transfers:[m],freeze:[freeze(b)]};}
  if(d)add(a,b,d);
 }return out;
}
