import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newGame,playMove,playSpell} from '../public/echiquier/engine.mjs';
import {snapshotImpactState,deriveImpactEvent,impactArt} from '../public/echiquier/impact-events.mjs';
const lab=(w,b,fen)=>newGame(w,b,fen,{rapid:true,seed:9});
function act(g,intent,expect,check=()=>{}){
 const before=snapshotImpactState(g),unchanged=JSON.stringify(before);
 const committed=intent.kind==='move'?playMove(g,intent.from,intent.to,intent.promotion):playSpell(g,intent.spellId,intent.from,intent.to);
 const after=snapshotImpactState(g),args={committed,intent};
 assert.deepEqual(deriveImpactEvent(before,after,args),expect,JSON.stringify(intent));
 assert.deepEqual(deriveImpactEvent(before,after,args),expect,'deterministic');
 assert.equal(JSON.stringify(before),unchanged,'no mutation of snapshot');
 assert.equal(deriveImpactEvent(before,after,{...args,committed:false}),null,'failed commit never emits');
 check(g,committed,before,after);return committed;
}
const move=(g,from,to,expect=null,promotion,check)=>act(g,{kind:'move',from,to,...(promotion?{promotion}:{})},expect,check);
const spell=(g,spellId,from,to,expect=null,check)=>act(g,{kind:'spell',spellId,from,to},expect,check);
const event=(kind,square,id,seq)=>({kind,square,id,seq});
{
 const g=lab('mag','volt','4k3/8/8/3n4/3R4/8/8/4K3 w - - 0 1');
 assert.ok(move(g,'d4','d5',event('capture','d5','b:d5',1)));
 assert.equal(move(g,'d5','d6'),false,'wrong actor');
}
{
 const g=lab('mag','volt','4k3/8/8/3n4/3R4/8/8/4K3 w - - 0 1');g.fx[g.ids.d5]={shield:true};
 assert.ok(move(g,'d4','d5',null,undefined,(state)=>{assert.equal(state.ids.d5,'b:d5');assert.equal(state.grave.b.length,0);}));
}
{
 const g=lab('mag','volt');assert.ok(move(g,'e2','e4'));assert.ok(move(g,'a7','a6'));assert.ok(move(g,'e4','e5'));assert.ok(move(g,'d7','d5'));
 assert.ok(move(g,'e5','d6',event('capture','d5','b:d7',5)));
}
{
 const g=lab('volt','mag','4k3/P7/8/8/8/8/8/4K3 w - - 0 1');assert.ok(move(g,'a7','a8',null,'n'));
 const h=lab('volt','mag','1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1');assert.ok(move(h,'a7','b8',event('capture','b8','b:b8',1),'n'));
 const castle=lab('mag','volt','r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');assert.ok(move(castle,'e1','g1'));
}
{
 const g=lab('grendel','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1');
 assert.ok(spell(g,'feast','d4','d5',null,(s)=>{assert.equal(s.ids.d5,undefined);assert.ok(s.offboard['b:d5']);assert.equal(s.grave.b.length,0);}));
 const g2=lab('mag','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1');g2.fx[g2.ids.d5]={token:'decoy',expires:1};
 assert.ok(move(g2,'a1','b1',null,undefined,s=>{assert.equal(s.ids.d5,undefined);assert.equal(s.grave.b.length,0);}));
}
{
 const g=lab('ember','mag','4k3/8/8/8/8/4r3/4P3/4K2R w - - 0 1');
 assert.ok(spell(g,'immolate','e2','e2'));assert.ok(move(g,'e3','e2',event('capture','e2','w:e2',2)));assert.ok(move(g,'e1','f1'));assert.ok(move(g,'e2','d2'));
 assert.ok(spell(g,'inferno','grave:w:e2','e2',event('respawn','e2','w:e2',5)));
}
{
 const g=lab('follie','volt','4k3/8/3n4/8/3R4/8/8/K7 w - - 0 1');assert.ok(spell(g,'sketch','mode:spring','c6'));assert.ok(move(g,'e8','f8'));assert.ok(spell(g,'pleinair','d6','d6'));assert.ok(move(g,'f8','e8'));assert.ok(spell(g,'balloonPop','global','global'));
}
{
 const g=lab('mag','volt','4k3/4p3/8/8/8/8/P7/4K3 w - - 0 1');
 assert.ok(spell(g,'pull','e7','e5',null,s=>assert.equal(s.ids.e5,'b:e7')));
 const mer=lab('yareli','volt','7k/8/8/3r4/8/3Q4/8/K7 b - - 0 1');mer.fx[mer.ids.d3]={special:'merulina'};
 assert.ok(move(mer,'d5','d3',null,undefined,s=>{assert.equal(s.ids.d3,'w:d3');assert.equal(s.grave.w.length,0);}));
}
// H27: Zephyr's own cylindrical pawn geometry, not the opponent's geometry.
for(const c of [
 {seat:'w',fen:'4k3/8/8/p6P/8/8/8/4K3 w - a6 0 1',from:'h5',to:'a6',victim:'a5'},
 {seat:'w',fen:'4k3/8/8/P6p/8/8/8/4K3 w - h6 0 1',from:'a5',to:'h6',victim:'h5'},
 {seat:'b',fen:'4k3/8/8/8/P6p/8/8/4K3 b - a3 0 1',from:'h4',to:'a3',victim:'a4'},
 {seat:'b',fen:'4k3/8/8/8/p6P/8/8/4K3 b - h3 0 1',from:'a4',to:'h3',victim:'h4'},
]){
 const frames=c.seat==='w'?['zephyr','mag']:['mag','zephyr'];
 const g=lab(...frames,c.fen),victimId=g.ids[c.victim],intent={kind:'move',from:c.from,to:c.to};
 const expected=event('capture',c.victim,victimId,1);
 assert.ok(move(g,c.from,c.to,expected,undefined,(state,committed,before,after)=>{
  assert.ok(committed);assert.equal(state.ids[c.victim],undefined);
  assert.ok(state.grave[c.seat==='w'?'b':'w'].some(p=>p.id===victimId));
  const evidence={committed:true,intent};
  assert.equal(deriveImpactEvent({...before,ep:'-'},after,evidence),null,'No EP right => no event');
  assert.equal(deriveImpactEvent(before,{...after,grave:after.grave.filter(p=>p.id!==victimId)},evidence),null,'No grave evidence => no event');
  assert.equal(deriveImpactEvent({...before,frames:{w:frames[1],b:frames[0]}},after,evidence),null,'Opponent geometry does not authorize the seam');
 }));
 const ordinary=lab(...frames.reverse(),c.fen);
 assert.equal(move(ordinary,c.from,c.to),false,'Non-Zephyr cannot use seam even if opponent is Zephyr');
}
for(const c of [
 {seat:'w',fen:'4k3/8/8/pP6/8/8/8/4K3 w - a6 0 1',from:'b5',to:'a6',victim:'a5'},
 {seat:'b',fen:'4k3/8/8/8/Pp6/8/8/4K3 b - a3 0 1',from:'b4',to:'a3',victim:'a4'},
])for(const frames of [['mag','volt'],c.seat==='w'?['zephyr','mag']:['mag','zephyr']]){
 const g=lab(...frames,c.fen);assert.ok(move(g,c.from,c.to,event('capture',c.victim,g.ids[c.victim],1)));
}
const manifest=JSON.parse(await readFile(new URL('../docs/VFX-ATLAS-MANIFEST.json',import.meta.url),'utf8'));
const manifestText=JSON.stringify(manifest);
for(const kind of ['capture','respawn']){const path=impactArt(kind);assert.equal(path,'impact/'+kind);assert.ok(manifestText.includes('"'+kind+'"'));for(const size of [96,192]){const bytes=await readFile(new URL('../public/echiquier/art/'+path+'-'+size+'.webp',import.meta.url));assert.equal(bytes.toString('ascii',8,12),'WEBP');}}
assert.equal(impactArt('unproven'),null);
console.log('PASS verified committed capture/respawn, en passant, promotion, protection, offboard, expiry, no invented effects');
