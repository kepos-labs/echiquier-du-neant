import { Chess } from './chess.mjs';
import {SQ,other,xy,delta,man,adjacent,at,boardMap as map,royal,allowedLanding,empty,activeTerrain,blocks,slippery,rayClear,attacked,kingInCheck,terrainPseudoMoves} from './terrain.mjs';
export {SQ} from './terrain.mjs';
export const FRAMES={
  mag:{name:'Mag',role:'Contrôle',color:'#82c9cc',sigil:'◉',desc:'Déforme le placement adverse, attire ses pions et brise les formations.',spells:[
    {id:'pull',name:'Attraction',en:'Pull',cd:3,uses:3,desc:'Attire un pion adverse de deux cases vers ton camp, si les deux cases sont libres. Pas de promotion par pouvoir.'},
    {id:'polarize',name:'Polarisation',en:'Polarize',cd:5,uses:2,desc:'Échange deux pièces alliées non royales voisines orthogonalement.'},
    {id:'crush',name:'Écrasement',en:'Crush',cd:0,uses:1,desc:'Échange deux pièces adverses non royales voisines orthogonalement, l’une à portée 3 de tes pièces.'}
  ]},
  volt:{name:'Volt',role:'Mobilité',color:'#e4c77c',sigil:'ϟ',desc:'Change le tempo, traverse le plateau et ouvre les lignes avant l’adversaire.',spells:[
    {id:'speed',name:'Vitesse',en:'Speed',cd:3,uses:3,desc:'Avance un pion d’une case libre, puis d’une case dans n’importe quelle direction. Pas de capture, d’en passant ni de promotion.'},
    {id:'shield',name:'Bouclier électrique',en:'Electric Shield',cd:4,uses:2,desc:'Déplace une tour alliée d’une case diagonale vide. Le roque avec cette tour est perdu.'},
    {id:'discharge',name:'Décharge',en:'Discharge',cd:0,uses:1,desc:'Déplace une pièce alliée non royale de deux cases orthogonales vers une case vide, même en sautant une pièce.'}
  ]},
  excalibur:{name:'Excalibur',role:'Offensive',color:'#c6b5ec',sigil:'✦',desc:'Propulse ses pions à l’avant, puis ouvre des menaces à distance.',spells:[
    {id:'dash',name:'Élan tranchant',en:'Slash Dash',cd:4,uses:2,desc:'Un pion allié effectue un dash de trois cases en avant, toutes libres. Pas de capture, d’en passant ni de promotion.'},
    {id:'blind',name:'Aveuglement radial',en:'Radial Blind',cd:5,uses:2,desc:'Immobilise une pièce adverse non royale à portée 2 pendant son prochain tour (elle contrôle toujours ses cases).'},
    {id:'blade',name:'Lame exaltée',en:'Exalted Blade',cd:0,uses:1,desc:'Une pièce alliée non royale élimine à distance une pièce adverse non royale à 2 cases maximum, en ligne droite et sans obstacle.'}
  ]},
  ember:{name:'Ember',role:'Feu · Ressources',color:'#f4a16d',sigil:'♨',desc:'Passif : ses pièces ignorent les cases en feu. Embrase les pièces pour alimenter Inferno.',spells:[
    {id:'fireball',name:'Boule de feu',en:'Fireball',cd:2,uses:3,desc:'Clique une case vide : elle bloque les pièces et les lignes d’attaque jusqu’à ton prochain tour. Après 3 embrasements, un lancer bonus gratuit.'},
    {id:'immolate',name:'Immolation',en:'Immolation',cd:0,uses:8,desc:'Embrase une pièce non royale (alliée ou ennemie) une seule fois : +1 flamme. Toutes les 3 nouvelles pièces, gagne un lancer bonus.'},
    {id:'inferno',name:'Inferno',en:'Inferno',cd:0,uses:1,desc:'Ressuscite une pièce alliée capturée sur une case libre de ton camp. Pion 1, cavalier 2, fou 3, tour 4, reine 5 flammes.'}
  ]},
  frost:{name:'Frost',role:'Glace · Terrain',color:'#95d8f6',sigil:'❄',desc:'Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.',spells:[
    {id:'freeze',name:'Gel',en:'Freeze',cd:2,uses:4,desc:'Clique une case vide : pendant 2 tours complets, toute pièce entrant dessus glisse d’une case dans sa direction si possible.'},
    {id:'globe',name:'Boule de neige',en:'Snow Globe',cd:4,uses:3,desc:'Clique un pion allié : crée 3 cases de mur libres devant lui (gauche, centre, droite) pendant 2 tours complets.'},
    {id:'avalanche',name:'Avalanche',en:'Avalanche',cd:0,uses:1,desc:'Clique une pièce alliée non royale : immobilise les pièces non royales, mêmes alliées, autour d’elle pendant leurs 2 prochains tours. Leurs attaques restent actives.'}
  ]},
  dagath:{name:'Dagath',role:'Formation · Cavaliers',color:'#d9a8d1',sigil:'♞',desc:'Quatre cavaliers remplacent les deux cavaliers et deux fous. Ses pouvoirs restent à définir : formation seule, jouable dans le laboratoire.',spells:[]}
};
export const FORMATIONS={mag:'RNBQKBNR',volt:'RNBQKBNR',excalibur:'RNBQKBNR',ember:'RNBQKBNR',frost:'RNBQKBNR',dagath:'RNNQKNNR'};
export const RES_COST={p:1,n:2,b:3,r:4,q:5};
const ONE=new Set(['fireball','immolate','freeze','globe','avalanche']);
export const isSingleSpell=id=>ONE.has(id);
const minDist=(pos,where,color)=>Math.min(Infinity,...Object.entries(pos).filter(([,p])=>p.color===color&&!royal(p)).map(([s])=>man(s,where)));
export function startFen(w,b){const row=c=>FORMATIONS[c]||FORMATIONS.mag;return row(b).toLowerCase()+'/pppppppp/8/8/8/8/PPPPPPPP/'+row(w)+' w KQkq - 0 1';}
export function newGame(w='mag',b='volt',fen){
  if(!FRAMES[w]||!FRAMES[b])throw Error('Warframe inconnue');
  const chess=new Chess(fen||startFen(w,b)),pos=map(chess);
  const g={chess,frames:{w,b},turns:{w:0,b:0},slots:{},ply:0,terrain:{},frozen:{},ids:Object.fromEntries(Object.keys(pos).map(s=>[s,pos[s].color+':'+s])),grave:{w:[],b:[]},burned:{w:[],b:[]},flames:{w:0,b:0},bonus:{w:0,b:0},bonusAt:{w:-1,b:-1},stun:null,log:[],seen:new Map(),last:null};
  for(const c of ['w','b'])g.slots[c]=Object.fromEntries(FRAMES[g.frames[c]].spells.map(sp=>[sp.id,{remaining:sp.uses,readyAt:0}]));
  record(g);return g;
}
export function isCheck(g,c=g.chess.turn()){return kingInCheck(g,map(g.chess),c);}
export function frozenAt(g,s){const id=g.ids[s],p=g.chess.get(s),f=g.frozen[id];return Boolean(p&&f&&f.until>g.turns[p.color]);}
export function burnedAt(g,s){const id=g.ids[s];return !!id&&(g.burned.w.includes(id)||g.burned.b.includes(id));}
export const stunnedAt=(g,s)=>frozenAt(g,s)||g.stun?.square===s;
const stunned=(g,s)=>stunnedAt(g,s)&&g.chess.get(s)?.color===g.chess.turn();
const bonusReady=(g,c)=>g.frames[c]==='ember'&&g.bonus[c]>0&&g.bonusAt[c]!==g.turns[c];
export function info(g,sp){const c=g.chess.turn(),s=g.slots[c][sp.id];return s?{remaining:s.remaining,wait:Math.max(0,s.readyAt-g.turns[c]),bonus:sp.id==='fireball'&&bonusReady(g,c)}:null;}
const spellOf=(g,id)=>FRAMES[g.frames[g.chess.turn()]].spells.find(s=>s.id===id);
const nextTerrain=(g,t,bonus)=>activeTerrain(t,g.ply+(bonus?0:1));
function rookRight(p,s){if(p?.type!=='r')return '';return {a1:p.color==='w'?'Q':'',h1:p.color==='w'?'K':'',a8:p.color==='b'?'q':'',h8:p.color==='b'?'k':''}[s]||'';}
function fenFor(g,pos,affected,reset,ep='-',bonus=false){
 const old=g.chess.fen({forceEnpassantSquare:true}).split(' '),before=map(g.chess),c=g.chess.turn();
 let rights=old[2]==='-'?'':old[2];
 for(const s of affected){const p=before[s],r=rookRight(p,s);if(r)rights=rights.replace(r,'');if(royal(p))rights=rights.replace(p.color==='w'?/[KQ]/g:/[kq]/g,'');}
 const rows=[];
 for(let rank=8;rank>=1;rank--){let row='',n=0;for(const f of 'abcdefgh'){const p=pos[f+rank];if(!p)n++;else{if(n){row+=n;n=0;}row+=p.color==='w'?p.type.toUpperCase():p.type;}}if(n)row+=n;rows.push(row);}
 return rows.join('/')+' '+(bonus?c:other(c))+' '+(rights||'-')+' '+(bonus?old[3]:ep)+' '+(bonus?Number(old[4]):reset?0:Number(old[4])+1)+' '+(Number(old[5])+(!bonus&&c==='b'?1:0));
}
function makeAction(g,desc){
 const c=g.chess.turn(),before=map(g.chess),pos={...before},ids={...g.ids},captures=[],affected=[],transfers=desc.transfers||[],terrain={...g.terrain,...desc.terrain},bonus=!!desc.bonus;
 let reset=!!desc.revive,ep=desc.ep||'-';
 for(const s of desc.captures||[]){const p=pos[s];if(!p||royal(p))return null;captures.push({...p,id:ids[s]});delete ids[s];delete pos[s];affected.push(s);reset=true;}
 const moving=transfers.map(t=>({...t,p:before[t.from]||t.p,id:g.ids[t.from]||t.id}));
 for(const m of moving){if(!m.p||!m.id)return null;if(!m.revive){delete pos[m.from];delete ids[m.from];affected.push(m.from);}if(m.p.type==='p')reset=true;}
 for(const m of moving){if(pos[m.to]||blocks(g,m.to,m.p.color,terrain))return null;pos[m.to]={...m.p};ids[m.to]=m.id;affected.push(m.to);m.final=m.to;}
 // The initial landing square of a king must already be safe, even if ice would carry the king away.
 for(const m of moving)if(royal(m.p)&&attacked(g,pos,m.to,other(m.p.color),terrain))return null;
 const slips=[];
 if(!desc.castle)for(const m of moving)if(!m.revive&&slippery(g,m.to,m.p.color,terrain)){
   const [dx,dy]=delta(m.from,m.to),s=at(m.to,Math.sign(dx),Math.sign(dy));
   if(empty(pos,s)&&!blocks(g,s,m.p.color,terrain)&&!(m.p.type==='p'&&desc.power&&!allowedLanding(m.p,s)))slips.push({m,s});
 }
 for(const {m,s} of slips)if(slips.filter(x=>x.s===s).length===1&&empty(pos,s)){delete pos[m.to];delete ids[m.to];pos[s]={...m.p};ids[s]=m.id;m.final=s;affected.push(s);ep='-';}
 for(const m of moving)if(m.p.type==='p'&&!allowedLanding(m.p,m.final)){
   if(desc.power||!['q','r','b','n'].includes(desc.promotion))return null;pos[m.final]={...m.p,type:desc.promotion};
 }
 // Terrain expiration is part of the transition. A move may not expose its own king before or after expiration.
 if(kingInCheck(g,pos,c,terrain)||kingInCheck(g,pos,c,nextTerrain(g,terrain,bonus)))return null;
 try{const ch=new Chess(fenFor(g,pos,affected,reset,ep,bonus));return {...desc,ch,ids,captures,terrain,next:nextTerrain(g,terrain,bonus),land:moving[0]?.final||desc.to,moves:moving};}catch{return null;}
}
function normalAction(g,m){
 const pos=map(g.chess),p=pos[m.from],c=g.chess.turn(),d=c==='w'?1:-1;let transfers=[{from:m.from,to:m.to}],captures=[],ep='-',castle=false;
 if(m.flags.includes('e'))captures.push(at(m.to,0,-d));else if(pos[m.to])captures.push(m.to);
 if(m.flags.includes('b'))ep=at(m.from,0,d);
 if(m.flags.includes('k')||m.flags.includes('q')){castle=true;const east=m.flags.includes('k'),rank=m.from[1];transfers.push({from:(east?'h':'a')+rank,to:(east?'f':'d')+rank});}
 return makeAction(g,{kind:'normal',from:m.from,to:m.to,transfers,captures,castle,ep,promotion:m.promotion});
}
export function normalMoves(g,from){
 if(!Object.keys(g.terrain).length){
   const options=from?{square:from,verbose:true}:{verbose:true};
   return g.chess.moves(options).filter(m=>!stunned(g,m.from)&&(!m.flags.includes('k')||!stunned(g,m.from==='e1'?'h1':'h8'))&&(!m.flags.includes('q')||!stunned(g,m.from==='e1'?'a1':'a8')));
 }
 const raw=terrainPseudoMoves(g,from,s=>stunned(g,s)),out=[];
 for(const a of raw){
  // If a pawn could land on its last rank, including by slipping, try promotions; otherwise one ordinary action.
  const p=g.chess.get(a.from);
  if(p.type==='p'){
   const queen=normalAction(g,{...a,promotion:'q'});
   if(!queen)continue;
   if(queen.ch.get(queen.land)?.type==='q'){
     for(const promotion of ['q','r','b','n']){const action=promotion==='q'?queen:normalAction(g,{...a,promotion});if(action)out.push({...a,promotion,action,san:a.from+'→'+a.to+'='+promotion.toUpperCase()});}
   }else out.push({...a,action:queen,san:a.from+'→'+a.to});
  }else{const action=normalAction(g,a);if(action)out.push({...a,action,san:a.from+'→'+a.to});}
 }
 return out;
}
function oldSpell(g,id,from,to,pos){
 if(from===to||!SQ.includes(from)||!SQ.includes(to))return null;
 let c=g.chess.turn(),p=pos[from],q=pos[to];if(!p||royal(p)||royal(q))return null;
 const mine=p.color===c,theirs=!mine,d=man(from,to),[dx,dy]=delta(from,to);
 if(mine&&stunned(g,from)||q?.color===c&&stunned(g,to))return null;
 const open=(s,color=p.color)=>empty(pos,s)&&!blocks(g,s,color);
 let kind,stun=null;
 switch(id){
  case 'pull': if(theirs&&p.type==='p'&&open(to)&&dx===0&&dy===(c==='w'?-2:2)&&open(at(from,0,Math.sign(dy))))kind='move';break;
  case 'polarize': if(mine&&q?.color===c&&d===1&&!blocks(g,to,p.color)&&!blocks(g,from,q.color))kind='swap';break;
  case 'crush': if(theirs&&q?.color===other(c)&&d===1&&!blocks(g,to,p.color)&&!blocks(g,from,q.color)&&Math.min(minDist(pos,from,c),minDist(pos,to,c))<=3)kind='swap';break;
  case 'speed':{const step=at(from,0,c==='w'?1:-1);if(mine&&p.type==='p'&&open(to)&&open(step)&&adjacent(step,to))kind='move';break;}
  case 'shield': if(mine&&p.type==='r'&&open(to)&&Math.abs(dx)===1&&Math.abs(dy)===1)kind='move';break;
  case 'discharge': if(mine&&open(to)&&d===2&&(dx===0||dy===0)&&!blocks(g,at(from,Math.sign(dx),Math.sign(dy)),c))kind='move';break;
  case 'dash': if(mine&&p.type==='p'&&open(to)&&dx===0&&dy===(c==='w'?3:-3)&&open(at(from,0,Math.sign(dy)))&&open(at(from,0,2*Math.sign(dy))))kind='move';break;
  case 'blind': if(mine&&q?.color===other(c)&&d<=2) {kind='stun';stun={color:other(c),square:to};}break;
  case 'blade': if(mine&&q?.color===other(c)&&Math.max(Math.abs(dx),Math.abs(dy))<=2&&rayClear(g,pos,from,to,c))kind='remote';break;
 }
 if(!kind)return null;
 let transfers=[],captures=[];
 if(kind==='move'){if(!allowedLanding(p,to))return null;transfers=[{from,to}];}
 else if(kind==='swap'){if(!allowedLanding(p,to)||!allowedLanding(q,from))return null;transfers=[{from,to},{from:to,to:from}];}
 else if(kind==='remote')captures=[to];
 return makeAction(g,{kind,from,to,power:true,transfers,captures,stun});
}
function singleSpell(g,id,s,pos,bonus){
 if(!SQ.includes(s))return null;
 const c=g.chess.turn(),p=pos[s],d=c==='w'?1:-1,desc={from:s,to:s,kind:id,power:true,bonus};
 const clear=t=>empty(pos,t)&&!g.terrain[t];
 if(id==='fireball'||id==='freeze'){
    if(!clear(s))return null;desc.terrain={[s]:{kind:id==='fireball'?'fire':'ice',owner:c,until:g.ply+(id==='fireball'?2:4)}};
 }else if(id==='globe'){
    if(p?.type!=='p'||p.color!==c||stunned(g,s))return null;
    const squares=[at(s,-1,d),at(s,0,d),at(s,1,d)];if(!squares.every(clear))return null;
    desc.terrain=Object.fromEntries(squares.map(t=>[t,{kind:'wall',owner:c,until:g.ply+4}]));
 }else if(id==='immolate'){
    if(!p||royal(p)||g.burned[c].includes(g.ids[s]))return null;desc.burn=g.ids[s];
 }else if(id==='avalanche'){
    if(!p||royal(p)||p.color!==c||stunned(g,s))return null;desc.freeze=Object.entries(pos).filter(([t,p])=>adjacent(s,t)&&!royal(p)).map(([t,p])=>({id:g.ids[t],color:p.color,until:g.turns[p.color]+(p.color===c?1:0)+2}));
    if(!desc.freeze.length)return null;
 }
 return makeAction(g,desc);
}
export function spellActions(g,id,from){
 const sp=spellOf(g,id);if(!sp)return [];
 const s=info(g,sp);if(!s.bonus&&(!s.remaining||s.wait))return [];
 const pos=map(g.chess),out=[],c=g.chess.turn();
 if(ONE.has(id)){
    for(const f of from?[from]:SQ){const a=singleSpell(g,id,f,pos,s.bonus);if(a)out.push(a);}
 }else if(id==='inferno'){
    for(const p of g.grave[c])if((!from||from==='grave:'+p.id)&&RES_COST[p.type]&&g.flames[c]>=RES_COST[p.type]){
       for(const t of SQ)if(!pos[t]&&!blocks(g,t,c)&&!slippery(g,t,c)&&(p.type==='p'?(t[1]===(c==='w'?'2':'7')):(c==='w'?['1','2']:['7','8']).includes(t[1]))){
          const a=makeAction(g,{kind:'inferno',from:'grave:'+p.id,to:t,power:true,revive:p,transfers:[{from:'grave:'+p.id,to:t,p,id:p.id,revive:true}]});if(a)out.push(a);
       }
    }
 }else for(const f of from?[from]:Object.keys(pos))for(const t of SQ){const a=oldSpell(g,id,f,t,pos);if(a)out.push(a);}
 return out;
}
function positionKey(g){
 const state=g.chess.fen({forceEnpassantSquare:true}).split(' ').slice(0,4).join(' ');
 const powers=['w','b'].flatMap(c=>FRAMES[g.frames[c]].spells.map(sp=>{const s=g.slots[c][sp.id];return s.remaining+':'+Math.max(0,s.readyAt-g.turns[c])})).join(',');
 const effects=JSON.stringify([Object.entries(g.terrain).sort().map(([s,t])=>[s,t.kind,t.owner,t.until-g.ply]),Object.entries(g.frozen).sort().map(([id,f])=>[id,f.until-g.turns[f.color]]),g.stun,g.flames,g.bonus,bonusReady(g,'w'),bonusReady(g,'b'),g.burned,g.grave,['w','b'].some(c=>g.frames[c]==='ember')?Object.entries(g.ids).sort():[]]);
 return state+'|'+powers+'|'+effects;
}
function record(g){const k=positionKey(g);g.seen.set(k,(g.seen.get(k)||0)+1);}
function commitAction(g,a,c,entry){
 g.chess=a.ch;g.ids=a.ids;g.terrain=a.next;
 for(const p of a.captures){g.grave[p.color].push(p);delete g.frozen[p.id];}
 if(a.revive){g.grave[c]=g.grave[c].filter(p=>p.id!==a.revive.id);g.flames[c]-=RES_COST[a.revive.type];}
 if(a.burn){g.burned[c].push(a.burn);g.flames[c]++;if(g.burned[c].length%3===0)g.bonus[c]++;}
 if(a.freeze)for(const f of a.freeze){g.frozen[f.id]={color:f.color,until:Math.max(f.until,g.frozen[f.id]?.until||0)};}
 if(a.bonus){g.bonus[c]--;g.bonusAt[c]=g.turns[c];}
 else{g.turns[c]++;g.ply++;g.stun=a.stun||null;for(const [id,f] of Object.entries(g.frozen))if(f.until<=g.turns[f.color])delete g.frozen[id];}
 g.log.push({color:c,...entry,bonus:a.bonus,ply:g.ply});g.last={from:a.from,to:a.land,spell:entry.type==='spell'?entry.id:undefined};
 record(g);return true;
}
export function playMove(g,from,to,promotion='q'){
 if(outcome(g))return false;
 const m=normalMoves(g,from).find(m=>m.to===to&&(!m.promotion||m.promotion===promotion));
 if(!m)return false;const c=g.chess.turn(),a=m.action||normalAction(g,m);if(!a)return false;
 return commitAction(g,a,c,{text:m.san+(a.land!==to?' · glace → '+a.land:''),type:'move'});
}
export function playSpell(g,id,from,to=from){
 if(outcome(g))return false;const sp=spellOf(g,id);if(!sp)return false;
 const a=spellActions(g,id,from).find(m=>m.to===to);if(!a)return false;
 const c=g.chess.turn(),s=g.slots[c][id];
 if(!a.bonus){s.remaining--;s.readyAt=g.turns[c]+1+sp.cd;}
 const action=id==='inferno'?a.revive.type.toUpperCase()+' → '+to:from===to?to:from+' → '+to;
 return commitAction(g,a,c,{text:sp.name+(a.bonus?' (bonus)':'')+' · '+action+(a.land!==to?' · glace → '+a.land:''),type:'spell',id});
}
export function outcome(g){
 const c=g.chess.turn();
 if(g.chess.board().flat().filter(Boolean).every(royal)&&!['w','b'].some(x=>g.frames[x]==='ember'&&g.slots[x].inferno.remaining&&g.grave[x].some(p=>RES_COST[p.type]&&RES_COST[p.type]<=g.flames[x])))return {type:'draw',reason:'Rois seuls'};
 if(Number(g.chess.fen().split(' ')[4])>=100)return {type:'draw',reason:'50 coups sans prise ni déplacement de pion'};
 if((g.seen.get(positionKey(g))||0)>=3)return {type:'draw',reason:'Triple répétition, ressources et terrain inclus'};
 const has=normalMoves(g).length||FRAMES[g.frames[c]].spells.some(s=>spellActions(g,s.id).length>0);
 return has?null:isCheck(g)?{type:'win',winner:other(c),reason:'Échec et mat'}:{type:'draw',reason:'Pat'};
}
export function snapshot(g){return {fen:g.chess.fen(),frames:g.frames,turns:g.turns,slots:g.slots,stun:g.stun,log:g.log,last:g.last,terrain:g.terrain,frozen:g.frozen,grave:g.grave,flames:g.flames,bonus:g.bonus};}
function evaluate(ch,c){const values={p:1,n:3.1,b:3.3,r:5,q:9,k:0};let score=0;for(const p of ch.board().flat().filter(Boolean)){const [x,y]=xy(p.square),sign=p.color===c?1:-1;score+=sign*(values[p.type]+(p.type==='k'?0:(3.5-Math.abs(x-3.5)+3.5-Math.abs(y-4.5))*0.025)+(p.type==='p'?(p.color==='w'?y-2:7-y)*0.09:0));}return score;}
export function cpuChoice(g,random=Math.random){
 const c=g.chess.turn(),choices=[];
 for(const m of normalMoves(g)){const a=m.action||normalAction(g,m);if(a)choices.push({type:'move',from:m.from,to:m.to,promotion:m.promotion,score:evaluate(a.ch,c),a});}
 for(const s of FRAMES[g.frames[c]].spells)for(const a of spellActions(g,s.id)){
   const utility=(s.id==='immolate'?.48:(a.bonus?.12:0))+(a.freeze?.filter(f=>f.color!==c).length||0)*.15;
   choices.push({type:'spell',id:s.id,from:a.from,to:a.to,score:evaluate(a.ch,c)-(s.uses===1?.7:.3)+utility,a});
 }
 // Penalize immediately hanging material. When terrain is active, use terrain-aware pseudo-moves.
 for(const choice of choices){const a=choice.a;let loss=0;const variant={...g,chess:a.ch,terrain:a.next};const replies=Object.keys(a.next).length?terrainPseudoMoves(variant,null,()=>false):a.ch.moves({verbose:true});
  if(!a.bonus)for(const m of replies)if(m.captured){loss=Math.max(loss,(RES_COST[m.captured]||0)*.69);}
  choice.score-=loss;choice.score+=random()*0.06;
 }
 choices.sort((a,b)=>b.score-a.score);return choices[0]||null;
}
