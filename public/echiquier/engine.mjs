import { Chess } from './chess.mjs';

export const FRAMES={
  mag:{name:'Mag',role:'Contrôle',color:'#82c9cc',sigil:'◉',desc:'Déforme le placement adverse, attire ses pions et brise les formations.',spells:[
    {id:'pull',name:'Attraction',en:'Pull',cd:3,uses:3,desc:'Attire un pion adverse de deux cases vers ton camp, si les deux cases sont libres. Pas de promotion par pouvoir.'},
    {id:'polarize',name:'Polarisation',en:'Polarize',cd:5,uses:2,desc:'Échange deux pièces alliées non royales voisines orthogonalement.'},
    {id:'crush',name:'Écrasement',en:'Crush',cd:0,uses:1,desc:'Échange deux pièces adverses non royales voisines orthogonalement, l’une à portée 3 de tes pièces.'}
  ]},
  volt:{name:'Volt',role:'Mobilité',color:'#e4c77c',sigil:'ϟ',desc:'Change le tempo, traverse le plateau et ouvre les lignes avant l’adversaire.',spells:[
    {id:'speed',name:'Vitesse',en:'Speed',cd:3,uses:3,desc:'Avance un pion d’une case libre, puis d’une case dans n’importe quelle direction. Pas de capture, d’en passant ni de promotion.'},
    {id:'shield',name:'Bouclier électrique',en:'Electric Shield',cd:4,uses:2,desc:'Déplace une tour alliée d’une case diagonale vide. Le roque avec cette tour est perdu.'},
    {id:'discharge',name:'Décharge',en:'Discharge',cd:0,uses:1,desc:'Déplace une pièce alliée non royale de deux cases orthogonales vers une case vide, même en sautant un obstacle.'}
  ]},
  excalibur:{name:'Excalibur',role:'Offensive',color:'#c6b5ec',sigil:'✦',desc:'Propulse ses pions à l’avant, puis ouvre des menaces à distance.',spells:[
    {id:'dash',name:'Élan tranchant',en:'Slash Dash',cd:4,uses:2,desc:'Un pion allié effectue un dash de trois cases en avant, toutes libres. Pas de capture, d’en passant ni de promotion.'},
    {id:'blind',name:'Aveuglement radial',en:'Radial Blind',cd:5,uses:2,desc:'Immobilise une pièce adverse non royale à portée 2 pendant son prochain tour (elle contrôle toujours ses cases).'},
    {id:'blade',name:'Lame exaltée',en:'Exalted Blade',cd:0,uses:1,desc:'Une pièce alliée non royale élimine à distance une pièce adverse non royale à 2 cases maximum, en ligne droite et sans obstacle.'}
  ]}
};
export const SQ=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));
const other=c=>c==='w'?'b':'w';
const xy=s=>[s.charCodeAt(0)-97,Number(s[1])];
const delta=(a,b)=>{let [x,y]=xy(a),[u,v]=xy(b);return [u-x,v-y]};
const man=(a,b)=>delta(a,b).reduce((n,x)=>n+Math.abs(x),0);
const adjacent=(a,b)=>Math.max(...delta(a,b).map(Math.abs))===1;
const at=(s,dx,dy)=>{let [x,y]=xy(s);x+=dx;y+=dy;return x>=0&&x<8&&y>=1&&y<=8?'abcdefgh'[x]+y:null};
const map=ch=>Object.fromEntries(ch.board().flat().filter(Boolean).map(p=>[p.square,{type:p.type,color:p.color}]));
const royal=p=>p?.type==='k';
const allowedLanding=(p,s)=>p?.type!=='p'||(s[1]!=='1'&&s[1]!=='8');
const minDist=(pos,where,color)=>Math.min(Infinity,...Object.entries(pos).filter(([,p])=>p.color===color&&!royal(p)).map(([s])=>man(s,where)));
const empty=(pos,s)=>!pos[s];

export function newGame(w='mag',b='volt',fen){
  if(!FRAMES[w]||!FRAMES[b])throw Error('Warframe inconnue');
  const chess=new Chess(fen || startFen(w,b));
  const g={chess,frames:{w,b},turns:{w:0,b:0},slots:{},stun:null,log:[],seen:new Map(),last:null};
  for(const c of ['w','b'])g.slots[c]=Object.fromEntries(FRAMES[g.frames[c]].spells.map(sp=>[sp.id,{remaining:sp.uses,readyAt:0}]));
  record(g);return g;
}
export function info(g,sp){const c=g.chess.turn(),s=g.slots[c][sp.id];return s?{remaining:s.remaining,wait:Math.max(0,s.readyAt-g.turns[c])}:null}
const spellOf=(g,id)=>FRAMES[g.frames[g.chess.turn()]].spells.find(s=>s.id===id);
const stunned=(g,s)=>g.stun?.color===g.chess.turn()&&g.stun.square===s;
export function normalMoves(g,from){
  const options=from?{square:from,verbose:true}:{verbose:true};
  return g.chess.moves(options).filter(m=>!stunned(g,m.from)&&(!m.flags.includes('k')||!stunned(g,m.from==='e1'?'h1':'h8'))&&(!m.flags.includes('q')||!stunned(g,m.from==='e1'?'a1':'a8')));
}
function rookRight(p,s){
  if(p?.type!=='r')return '';
  return {a1:p.color==='w'?'Q':'',h1:p.color==='w'?'K':'',a8:p.color==='b'?'q':'',h8:p.color==='b'?'k':''}[s]||'';
}
function fenFor(g,pos,affected,reset){
  const old=g.chess.fen().split(' '),before=map(g.chess),c=g.chess.turn();
  let rights=old[2]==='-'?'':old[2];
  for(const s of affected){const r=rookRight(before[s],s);if(r)rights=rights.replace(r,'');}
  const board=[];
  for(let rank=8;rank>=1;rank--){let row='',n=0;for(const f of 'abcdefgh'){
    let p=pos[f+rank];if(!p)n++;else{if(n){row+=n;n=0;}row+=p.color==='w'?p.type.toUpperCase():p.type;}
  }if(n)row+=n;board.push(row);}
  return board.join('/')+' '+other(c)+' '+(rights||'-')+' - '+(reset?0:Number(old[4])+1)+' '+(Number(old[5])+(c==='b'?1:0));
}
function candidate(g,id,from,to,pos){
  if(from===to||!SQ.includes(from)||!SQ.includes(to))return null;
  let c=g.chess.turn(),p=pos[from],q=pos[to];if(!p||royal(p)||royal(q))return null;
  const mine=p.color===c, theirs=!mine,d=man(from,to),[dx,dy]=delta(from,to);
  if(mine&&stunned(g,from)||q?.color===c&&stunned(g,to))return null;
  let kind,stun=null;
  switch(id){
    case 'pull': if(theirs&&p.type==='p'&&!q&&dx===0&&dy===(c==='w'?-2:2)&&empty(pos,at(from,0,Math.sign(dy))))kind='move';break;
    case 'polarize': if(mine&&q?.color===c&&d===1)kind='swap';break;
    case 'crush': if(theirs&&q?.color===other(c)&&d===1&&Math.min(minDist(pos,from,c),minDist(pos,to,c))<=3)kind='swap';break;
    case 'speed': {const step=at(from,0,c==='w'?1:-1);if(mine&&p.type==='p'&&!q&&step&&empty(pos,step)&&adjacent(step,to))kind='move';break;}
    case 'shield': if(mine&&p.type==='r'&&!q&&Math.abs(dx)===1&&Math.abs(dy)===1)kind='move';break;
    case 'discharge': if(mine&&!q&&d===2&&(dx===0||dy===0))kind='move';break;
    case 'dash': if(mine&&p.type==='p'&&!q&&dx===0&&dy===(c==='w'?3:-3)&&empty(pos,at(from,0,Math.sign(dy)))&&empty(pos,at(from,0,2*Math.sign(dy))))kind='move';break;
    case 'blind': if(mine&&q?.color===other(c)&&d<=2){kind='stun';stun={color:other(c),square:to}}break;
    case 'blade': if(mine&&q?.color===other(c)&&Math.max(Math.abs(dx),Math.abs(dy))<=2&&(dx===0||dy===0||Math.abs(dx)===Math.abs(dy))&&(adjacent(from,to)||empty(pos,at(from,Math.sign(dx),Math.sign(dy)))))kind='remote';break;
  }
  if(!kind)return null;
  const np={...pos};let affected=[],reset=false;
  if(kind==='move'||kind==='capture'){
    if(!allowedLanding(p,to))return null;delete np[from];np[to]=p;affected=[from,to];reset=p.type==='p'||kind==='capture';
  } else if(kind==='swap'){
    if(!allowedLanding(p,to)||!allowedLanding(q,from))return null;np[from]=q;np[to]=p;affected=[from,to];reset=p.type==='p'||q.type==='p';
  } else if(kind==='remote'){delete np[to];affected=[to];reset=true;}
  // Every power advances turn and clears en passant. Never allow the acting king to remain in check.
  try{
    const ch=new Chess(fenFor(g,np,affected,reset));
    const k=Object.keys(np).find(s=>np[s].color===c&&royal(np[s]));
    if(!k||ch.isAttacked(k,other(c)))return null;
    return {from,to,kind,ch,stun};
  }catch{return null;}
}
export function spellActions(g,id,from){
  const sp=spellOf(g,id);if(!sp)return [];
  const s=info(g,sp);if(!s.remaining||s.wait)return [];
  const pos=map(g.chess),sources=from?[from]:Object.keys(pos),out=[];
  for(const f of sources)for(const t of SQ){const a=candidate(g,id,f,t,pos);if(a)out.push(a);}
  return out;
}
function positionKey(g){
 const state=g.chess.fen().split(' ').slice(0,4).join(' ');
 const powers=['w','b'].flatMap(c=>FRAMES[g.frames[c]].spells.map(sp=>{const s=g.slots[c][sp.id];return s.remaining+':'+Math.max(0,s.readyAt-g.turns[c])})).join(',');
 return state+'|'+powers+'|'+(g.stun?g.stun.color+g.stun.square:'');
}
function record(g){const k=positionKey(g);g.seen.set(k,(g.seen.get(k)||0)+1);}
function finish(g,c,entry,last,stun=null){
  g.turns[c]++;g.stun=stun;g.log.push({color:c,...entry});g.last=last;record(g);return true;
}
export function playMove(g,from,to,promotion='q'){
 if(outcome(g))return false;
 const m=normalMoves(g,from).find(m=>m.to===to&&(!m.promotion||m.promotion===promotion));
 if(!m)return false;const c=g.chess.turn();g.chess.move({from,to,promotion});
 return finish(g,c,{text:m.san,type:'move'},{from,to});
}
export function playSpell(g,id,from,to){
 if(outcome(g))return false;const sp=spellOf(g,id);if(!sp)return false;
 const a=spellActions(g,id,from).find(m=>m.to===to);if(!a)return false;
 const c=g.chess.turn(),s=g.slots[c][id];s.remaining--;s.readyAt=g.turns[c]+1+sp.cd;
 g.chess=a.ch;return finish(g,c,{text:sp.name+' · '+from+' → '+to,type:'spell'},{from,to,spell:id},a.stun);
}
export function outcome(g){
 const c=g.chess.turn();
 if(g.chess.board().flat().filter(Boolean).every(royal))return {type:'draw',reason:'Rois seuls'};
 if(Number(g.chess.fen().split(' ')[4])>=100)return {type:'draw',reason:'50 coups sans prise ni déplacement de pion'};
 if((g.seen.get(positionKey(g))||0)>=3)return {type:'draw',reason:'Triple répétition, charges et cooldowns inclus'};
 const has=normalMoves(g).length||FRAMES[g.frames[c]].spells.some(s=>spellActions(g,s.id).length>0);
 return has?null:g.chess.isCheck()?{type:'win',winner:other(c),reason:'Échec et mat'}:{type:'draw',reason:'Pat'};
}
export function snapshot(g){return {fen:g.chess.fen(),frames:g.frames,turns:g.turns,slots:g.slots,stun:g.stun,log:g.log,last:g.last};}

export const FORMATIONS={mag:'RNBQKBNR',volt:'RNBQKBNR',excalibur:'RNBQKBNR',dagath:'RNNQKNNR'};
export function startFen(w,b){
 const row=c=>FORMATIONS[c]||FORMATIONS.mag;
 return row(b).toLowerCase()+'/pppppppp/8/8/8/8/PPPPPPPP/'+row(w)+' w KQkq - 0 1';
}
function evaluate(ch,c){
 const values={p:1,n:3.1,b:3.3,r:5,q:9,k:0};
 let score=0;
 for(const p of ch.board().flat().filter(Boolean)){const [x,y]=xy(p.square);
 const sign=p.color===c?1:-1;score+=sign*(values[p.type]+(p.type==='k'?0:(3.5-Math.abs(x-3.5)+3.5-Math.abs(y-4.5))*0.025)+(p.type==='p'?(p.color==='w'?y-2:7-y)*0.09:0));
 }
 if(ch.isCheck())score+=ch.turn()===c?-0.25:0.25;
 return score;
}
// Simple sparring partner, not a ranked engine: one-ply heuristic plus exposure to captures.
export function cpuChoice(g,random=Math.random){
 const c=g.chess.turn(),choices=[];
 for(const m of normalMoves(g)){
   const ch=new Chess(g.chess.fen());ch.move({from:m.from,to:m.to,promotion:m.promotion||'q'});
   choices.push({type:'move',from:m.from,to:m.to,promotion:m.promotion,score:evaluate(ch,c),ch});
 }
 for(const s of FRAMES[g.frames[c]].spells)for(const a of spellActions(g,s.id)){
   choices.push({type:'spell',id:s.id,from:a.from,to:a.to,score:evaluate(a.ch,c)-(s.uses===1?.7:.3)+(s.id==='blind'?.08:0),ch:a.ch});
 }
 // Penalize immediately hanging material, without doing an expensive exhaustive search.
 for(const a of choices){
   let loss=0;for(const m of a.ch.moves({verbose:true}))if(m.captured){const vals={p:1,n:3,b:3.2,r:5,q:9};loss=Math.max(loss,(vals[m.captured]||0)*0.69);}
   a.score-=loss;a.score+=random()*0.06;
 }
 choices.sort((a,b)=>b.score-a.score);return choices[0]||null;
}
