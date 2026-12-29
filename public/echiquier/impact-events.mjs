// Presentation-only proof adapter. No legal-action enumeration, predicted actions,
// rule evaluation, text parsing, network or mutation of the committed engine state.
import {moveAt} from './terrain.mjs?v=21.0';
export function snapshotImpactState(g){
 const pieces=Object.entries(g.ids).flatMap(([square,id])=>{const p=g.chess.get(square);return p?[{square,id,color:p.color,type:p.type}]:[];});
 const grave=['w','b'].flatMap(c=>g.grave[c].map(p=>({id:p.id,color:p.color,type:p.type})));
 const log=g.log.at(-1);
 return {seq:g.log.length,ply:g.ply,seat:g.chess.turn(),frames:{w:g.frames.w,b:g.frames.b},ep:g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],pieces,grave,offboard:Object.keys(g.offboard||{}),last:g.last?{...g.last}:null,entry:log?{type:log.type,color:log.color,id:log.id}:null};
}
const square=(state,s)=>state.pieces.find(p=>p.square===s);
const identity=(state,id)=>state.pieces.find(p=>p.id===id);
const grave=(state,id)=>state.grave.find(p=>p.id===id);
const samePiece=(a,b)=>a&&b&&a.id===b.id&&a.color===b.color&&a.type===b.type;
const gone=(state,id)=>!identity(state,id)&&!state.offboard.includes(id);
const SQUARE=/^[a-h][1-8]$/;

// Deliberately incomplete. Emit at most one confirmed event. A move without a
// matching newly buried victim is never treated as a capture; a removed identity
// alone is not sufficient. Only Inferno is admitted as a proven grave return.
export function deriveImpactEvent(before,after,{committed,intent}={}){
 if(committed!==true||!before||!after||!intent||after.seq!==before.seq+1||after.entry?.color!==before.seat||after.entry?.type!==intent.kind||after.last?.from!==intent.from||after.last?.to!==intent.to||!SQUARE.test(intent.to))return null;
 const result=(kind,square,id)=>({kind,square,id,seq:after.seq});
 if(intent.kind==='move'){
  if(!SQUARE.test(intent.from)||before.ply+1!==after.ply)return null;
  const attacker=square(before,intent.from),arrived=square(after,intent.to);
  if(!attacker||attacker.color!==before.seat||!arrived||arrived.id!==attacker.id||arrived.color!==attacker.color||identity(after,attacker.id)?.square!==intent.to)return null;
  let victimSquare=intent.to,victim=square(before,victimSquare);
  if(!victim&&attacker.type==='p'&&before.ep===intent.to&&before.frames&&[-1,1].some(dx=>moveAt(before,intent.from,dx,attacker.color==='w'?1:-1,attacker.color)===intent.to)){
   victimSquare=intent.to[0]+intent.from[1];victim=square(before,victimSquare);if(victim?.type!=='p')return null;
  }
  if(!victim||victim.color===attacker.color||grave(before,victim.id)||!gone(after,victim.id)||!samePiece(victim,grave(after,victim.id)))return null;
  return result('capture',victimSquare,victim.id);
 }
 if(intent.kind==='spell'&&intent.spellId==='inferno'&&after.entry.id==='inferno'&&after.last.spell==='inferno'&&intent.from.startsWith('grave:')){
  const id=intent.from.slice(6),dead=grave(before,id),returned=square(after,intent.to);
  if(!dead||dead.color!==before.seat||!gone(before,id)||square(before,intent.to)||grave(after,id)||!samePiece(dead,returned)||after.offboard.includes(id))return null;
  return result('respawn',intent.to,id);
 }
 return null;
}
// Names are the existing manifest cellIds, not ability names or conjectured effects.
export const impactArt=kind=>kind==='capture'||kind==='respawn'?'impact/'+kind:null;
