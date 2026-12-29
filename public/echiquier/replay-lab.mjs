// Local-only replay viewer. Verification must succeed for the ENTIRE archived
// match before any state can be accessed. No storage, scoring or network calls.
import {newGame,normalMoves,spellActions,availableSpells,playMove,playSpell,outcome,isCheck,FRAMES} from './engine.mjs?v=22.0';
import {encodeCanonical,decodeCanonical,projectPublic} from './match-codec.mjs?v=22.0';
import {verifyAiReplay,sha256Hex,MAX_REPLAY_ACTIONS} from './ai-replay-verifier.mjs?v=22.0';
import {pieceKindLabel} from './presentation.mjs?v=22.0';
const sides=['w','b'];
const camp=c=>c==='w'?'Blancs':c==='b'?'Noirs':'Neutre';
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const play=(g,i)=>i.kind==='move'?playMove(g,i.from,i.to,i.promotion):playSpell(g,i.spellId,i.from,i.to);
const fromInit=i=>newGame(i.frames.w,i.frames.b,i.customFen?i.fen:undefined,{rapid:i.rapid,seed:i.rngSeed,kitLevels:i.kitLevels});
const clone=g=>decodeCanonical(encodeCanonical(g));
const by=(list,key)=>new Map(list.map(x=>[key(x),x]));
const keys=(a,b)=>new Set([...a.keys(),...b.keys()]);
// The canonical projected grave preserves special + demonName even when the
// underlying chess piece is a Knight. Never infer identity from its type alone.
export function replayPieceLabel(p){
 const kind=p.logicalKind||p.special||p.type;
 return pieceKindLabel(kind)+(kind==='demon'&&p.demonName?' '+p.demonName:'');
}
const piece=p=>replayPieceLabel(p)+' · '+camp(p.color);
const savedByNokko=(before,after,c)=>before.frames[c]==='nokko'
  &&!before.team[c].decompositionUsed&&!!after.team[c].decompositionUsed;
const status=p=>p.statuses.map(s=>s.label+(s.turns==null?'':' ('+s.turns+' t)')+(s.count==null?'':' ×'+s.count)).join(', ')||'aucun';
const grave=(p,id)=>sides.some(c=>p.players[c].grave.some(x=>x.id===id));
const off=(p,id)=>p.offboard.find(x=>x.id===id);
const spellName=(frame,id)=>FRAMES[frame].spells.find(x=>x.id===id)?.name||id;
const charges=s=>s.remaining+'/'+s.maxCharges+' charges, recharge '+s.wait+' t, déblocage '+s.unlockWait+' t'+(s.disabled?' · neutralisé':'')+(s.lockedShop?' · verrouillé':'')+(s.restraintBlocked?' · retenue':'')+(s.bonus?' · bonus':'')+(s.free?' · gratuit':'');
const resource=r=>r.kind==='queue'?(r.tokens||[]).join(', ')||'vide':r.kind==='segments'?r.current+'/'+r.max:String(r.value);
const labelTerrain=t=>t.label+(t.turns==null?'':' · '+t.turns+' t')+' · '+camp(t.owner);

// Presentation derives only observed changes between two committed states;
// no inferred tactical evaluation, no recomputation of rules.
export function describeReplayTransition(before,after,entry){
 const a=projectPublic(before),b=projectPublic(after),lines=[],squares=new Set();
 const imp=s=>{if(square(s))squares.add(s);};
 imp(entry.intent?.from);imp(entry.intent?.to);
 const old=by(a.board,x=>x.id),next=by(b.board,x=>x.id);
 for(const id of keys(old,next)){
  const p=old.get(id),q=next.get(id);
  if(!p){
   imp(q.square);
   lines.push(piece(q)+' : '+(grave(a,id)?'revient du cimetière':off(a,id)?'revient du hors-plateau':'apparaît')+' en '+q.square+'.');
  }else if(!q){
   imp(p.square);
   const detail=off(b,id)?'passe hors-plateau':grave(b,id)?(entry.intent?.kind==='move'&&p.color!==entry.seat?'capturée, au cimetière':'rejoint le cimetière'):'quitte le plateau';
   lines.push(piece(p)+' : '+detail+' depuis '+p.square+'.');
  }else{
   if(p.square!==q.square){
    imp(p.square);imp(q.square);lines.push(piece(q)+' : '+p.square+' → '+q.square+'.');
   }
   if(p.type!==q.type||p.logicalKind!==q.logicalKind){
    imp(q.square);lines.push(piece(p)+' → '+piece(q)+' en '+q.square+'.');
   }
   if(!eq(p.statuses,q.statuses)||p.geometry!==q.geometry){
    imp(q.square);lines.push('État '+piece(q)+' en '+q.square+' : '+status(p)+' → '+status(q)+(p.geometry!==q.geometry?' · portée : '+(q.geometry||'standard'):'')+'.');
   }
  }
 }
 // Presentation kinds are archetypes: flood and corrosion both use hazard.
 const terrainKey=t=>t.square+':'+t.terrainKind;
 const at=by(a.terrain,terrainKey),bt=by(b.terrain,terrainKey);
 for(const id of keys(at,bt)){
  const x=at.get(id),y=bt.get(id);if(eq(x,y))continue;
  const s=(y||x).square;imp(s);
  lines.push('Terrain '+s+' : '+(x?labelTerrain(x):'aucun')+' → '+(y?labelTerrain(y):'aucun')+'.');
 }
 const ao=by(a.offboard,x=>x.id),bo=by(b.offboard,x=>x.id);
 for(const id of keys(ao,bo)){
  const x=ao.get(id),y=bo.get(id);if(eq(x,y))continue;
  imp((y||x).origin);
  const describe=o=>o?o.container+' ('+o.origin+', '+o.turnsLeft+' t)':'absent';
  lines.push('Hors-plateau '+piece(y||x)+' : '+describe(x)+' → '+describe(y)+'.');
 }
 for(const c of sides){
  const ap=a.players[c],bp=b.players[c],name=FRAMES[bp.frame].name+' ('+camp(c)+')';
  if(savedByNokko(before,after,c))lines.push(name+' · Décomposition vitale : utilisée, pièce préservée hors du cimetière.');
  const as=by(ap.spells,x=>x.id),bs=by(bp.spells,x=>x.id);
  for(const id of keys(as,bs)){
   const x=as.get(id),y=bs.get(id);if(eq(x,y)||!x||!y)continue;
   lines.push(name+' · '+spellName(bp.frame,id)+' : '+charges(x)+' → '+charges(y)+'.');
  }
  const ar=by(ap.resources,x=>x.label),br=by(bp.resources,x=>x.label);
  for(const id of keys(ar,br)){
   const x=ar.get(id),y=br.get(id);if(eq(x,y))continue;
   lines.push(name+' · '+id+' : '+(x?resource(x):'absent')+' → '+(y?resource(y):'absent')+'.');
  }
  if(!eq(ap.challenge,bp.challenge))lines.push(name+' · Défi : '+(bp.challenge?bp.challenge.id+' ('+bp.challenge.turnsLeft+' t)':'aucun')+'.');
  if(!eq(ap.decrees,bp.decrees))lines.push(name+' · Décrets : '+(bp.decrees.join(', ')||'aucun')+'.');
 }
 const committed=after.log.at(-1);
 return {seq:entry.seq,seat:entry.seat,actor:entry.actor,bonus:!!committed?.bonus,text:committed?.text||'',intent:structuredClone(entry.intent),squares:[...squares].sort(),lines,...(committed?.dice?{dice:[...committed.dice]}:{}),...(committed?.decree?{decree:committed.decree}:{})};
}

function legalActions(g){
 if(g.log.length>=MAX_REPLAY_ACTIONS||outcome(g))return [];
 return [
  ...normalMoves(g).map(m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})})),
  ...availableSpells(g).flatMap(sp=>spellActions(g,sp.id).map(a=>({kind:'spell',spellId:sp.id,from:a.from,to:a.to})))
 ];
}
function sameIntent(a,b){
 return !!b&&typeof b==='object'&&Object.keys(b).every(k=>Object.hasOwn(a,k))&&
 a.kind===b.kind&&a.from===b.from&&a.to===b.to&&a.promotion===b.promotion&&a.spellId===b.spellId;
}
function createSandbox(initial){
 const origin=encodeCanonical(initial);let state=decodeCanonical(origin),last=null;
 return {
  state:()=>clone(state),
  legalActions:()=>legalActions(state),
  play(intent){
   const legal=legalActions(state).find(a=>sameIntent(a,intent));if(!legal)return false;
   const candidate=clone(state),seat=candidate.chess.turn();
   if(!play(candidate,legal))return false;
   // Refuse rather than leave a partially committed non-canonical simulation.
   encodeCanonical(candidate);
   last=describeReplayTransition(state,candidate,{seq:candidate.log.length,seat,actor:'sandbox',intent:legal});
   state=candidate;return true;
  },
  event:()=>last?structuredClone(last):null,
  reset(){state=decodeCanonical(origin);last=null;}
 };
}

export function createReplayLab(input){
 const match=structuredClone(input);
 const verdict=verifyAiReplay(match);
 if(!verdict.ok)throw Object.assign(new Error('Rejeu refusé : '+(verdict.anomaly?.message||'invalide')),{code:verdict.anomaly?.code});
 if(match.status==='in_progress')throw new Error('Partie encore en cours : termine-la ou quitte-la avant l’analyse.');
 let index=0,game=fromInit(match.initial),markers=null;
 // Keep one verified cursor (bounded memory). Backward seeking rebuilds from
 // the initial descriptor; forward seeking reuses the already verified path.
 function stateAt(target){
  if(!Number.isInteger(target)||target<0||target>match.actions.length)throw new RangeError('Index de rejeu invalide.');
  if(target<index){game=fromInit(match.initial);index=0;}
  while(index<target){
   if(!play(game,match.actions[index].intent))throw new Error('Transition de rejeu impossible.');
   index++;
  }
  const encoded=encodeCanonical(game);
  const expected=target===0?match.initial.stateHash:match.actions[target-1].stateHash;
  if(sha256Hex(encoded)!==expected)throw new Error('État canonique divergent.');
  return decodeCanonical(encoded);
 }
 function moments(){
  if(!markers){
   const temp=fromInit(match.initial),found=new Map();
   for(const [i,entry] of match.actions.entries()){
    const enemy=entry.seat==='w'?'b':'w';
    const graveBefore=new Set(temp.grave[enemy].map(p=>p.id));
    const nokkoSavedBefore=!!temp.team[enemy].decompositionUsed;
    if(!play(temp,entry.intent))throw new Error('Transition de rejeu impossible.');
    const add=(kind,label)=>{if(!found.has(kind))found.set(kind,{kind,label,index:i+1});};
    if(temp.frames[enemy]==='nokko'&&!nokkoSavedBefore&&temp.team[enemy].decompositionUsed)add('capture','Première capture sauvée par Décomposition vitale');
    if(temp.grave[enemy].some(p=>!graveBefore.has(p.id)))add('capture',entry.intent.kind==='move'?'Première capture au cimetière':'Première pièce adverse au cimetière');
    if(entry.intent.kind==='spell')add('spell','Premier pouvoir : '+spellName(temp.frames[entry.seat],entry.intent.spellId));
    if(isCheck(temp))add('check','Premier échec');
    if(found.size===3)break;
   }
   markers=[...found.values()].sort((a,b)=>a.index-b.index);
  }
  return structuredClone(markers);
 }
 return {
  moments,
  length:match.actions.length,
  frames:{...match.initial.frames},
  stateAt,
  eventAt(target){
   if(target===0)return null;
   const before=stateAt(target-1),after=stateAt(target);
   return describeReplayTransition(before,after,match.actions[target-1]);
  },
  sandboxAt(target){return createSandbox(stateAt(target));}
 };
}
