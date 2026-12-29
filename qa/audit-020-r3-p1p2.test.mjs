import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {actionPreview} from '../public/echiquier/presentation.mjs';
import {encodeCanonical,applyIntent,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';

// Black cases are independently played on the rank-mirrored position, not inferred
// from a white-only engine result. All coordinates in the table are white-oriented.
const cflip=s=>s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
const flipFen=fen=>{const [board,turn,rights,ep,...rest]=fen.split(' ');return [board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()),turn==='w'?'b':'w',rights==='-'?'-':Array.from(rights,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()).sort().join(''),ep==='-'?ep:cflip(ep),...rest].join(' ')};
const fixture=(frame,id,fen,from,to,badFrom,badTo,check,setup=()=>{},op='volt')=>({frame,id,fen,from,to,badFrom,badTo,check,setup,op});
const F=fixture;
const cases=[
 F('mag','pull','7k/8/4p3/8/8/8/3P4/K7','e6','e4','e6','e5',q=>{q.piece('e6',null);q.piece('e4','p','enemy');q.noEP()}),
 F('mag','polarize','7k/8/8/8/8/3NR3/8/K7','d3','e3','d3','f3',q=>{q.piece('d3','r');q.piece('e3','n')}),
 F('mag','crush','7k/8/2nr4/8/2P5/8/8/K7','c6','d6','c6','e6',q=>{q.piece('c6','r','enemy');q.piece('d6','n','enemy')}),
 F('volt','speed','7k/8/8/8/8/8/4P3/K7','e2','d4','e2','e5',q=>{q.piece('e2',null);q.piece('d4','p');q.noEP()}),
 F('volt','shield','7k/8/8/8/8/8/8/R3K3','a1','b2','a1','a2',q=>{q.piece('b2','r');assert.equal(q.g.chess.fen().split(' ')[2],'-')}),
 F('volt','discharge','7k/8/8/8/8/8/2P5/2N1K3','c1','c3','c1','d3',q=>{q.piece('c2','p');q.piece('c3','n')}),
 F('excalibur','dash','7k/8/8/8/8/8/4P3/K7','e2','e5','e2','e4',q=>{q.piece('e5','p');q.piece('e2',null);q.noEP()}),
 F('excalibur','blind','7k/8/3n4/3P4/3R4/8/8/K7','d4','d6','d4','h8',q=>{q.stun('d6');q.piece('d5','p')}),
 F('excalibur','blade','7k/8/8/3n4/3R4/8/8/K7','d4','d5','d4','h8',q=>{q.piece('d4','r');q.piece('d5',null);q.grave('n')}),
 F('trinity','well','7k/8/8/8/3p4/4P3/8/K7','e3','e3','a1','a1',q=>{assert.equal(q.fx('e3').wellGuard,4);q.can('d4','e3',false)}),
 F('trinity','vampire','7k/8/3n4/8/3R4/8/8/K7','d6','d6','h8','h8',q=>{q.move('h8','g8');q.move('d4','d6');assert.equal(q.slot('well').remaining,2);assert.equal(q.slot('vampire').readyAt,3)},q=>{q.slot('well').remaining=1}),
 F('trinity','blessing','7k/8/5n2/8/4R3/8/8/K7','global','global','e4','e4',q=>{q.can('f6','e4',false)}),
 F('valkyr','ripline','7k/8/3n4/8/8/3R4/8/K7','d3','d5','d3','d4',q=>{q.piece('d5','r');q.piece('d6','n','enemy')}),
 F('valkyr','warcry','7k/8/8/3n4/3R4/8/8/K7','d4','d4','a1','a1',q=>{assert.equal(E.normalMoves(q.g,q.s('d5')).length,0)}),
 F('valkyr','hysteria','7k/8/4r3/8/3R4/8/8/K7','d4','e5','d4','d6',q=>{q.piece('e5','r');q.can('e6','e5',false);assert.equal(q.fx('e5').defy,4)}),
 F('banshee','sonicboom','7k/8/3n4/3p4/3R4/8/8/K7','d4','d5','d4','e5',q=>{q.piece('d7','n','enemy');q.piece('d6','p','enemy')}),
 F('banshee','sonar','7k/8/3n4/8/3R4/8/8/K7','d6','d6','h8','h8',q=>{q.move('h8','g8');q.move('d4','d6');q.piece('d6','r');q.grave('n');assert.equal(q.slot('sonicboom').readyAt,7)},q=>{q.setfx('d6',{shield:true,shieldUntil:10});q.slot('sonicboom').readyAt=8},'rhino'),
 F('banshee','silence','7k/8/4p3/8/8/8/3P4/K7','global','global','d2','d2',q=>{assert.equal(q.g.team[q.enemy].abilitiesDisabled,2);assert.equal(E.spellActions(q.g,'pull').length,0);q.move('h8','g8');q.move('a1','b1');assert.equal(E.spellActions(q.g,'pull').length,0);q.move('g8','h8');q.move('b1','a1');assert.ok(E.spellActions(q.g,'pull').length)},()=>{},'mag'),
 F('harrow','condemn','7k/8/3n4/8/3R4/8/8/K7','d4','d6','d4','h8',q=>q.stun('d6')),
 F('harrow','penance','7k/8/8/8/3R4/8/P7/K7','a2','a2','d4','d4',q=>{q.piece('a2',null);assert.equal(q.slot('condemn').remaining,2);assert.equal(q.slot('condemn').readyAt,4)},q=>{q.slot('condemn').remaining=1;q.slot('condemn').readyAt=6}),
 F('harrow','pact','7k/8/5n2/8/3RN3/8/8/K7','d4','e4','d4','a1',q=>{q.can('f6','e4',false);assert.ok(q.fx('d4').defy>q.g.ply);q.move('h8','g8');assert.ok(q.fx('e4').silence>q.g.turns[q.color])}),
 F('styanax','axios','7k/8/3n4/8/3R4/8/8/K7','d4','d6','d4','g6',q=>q.piece('d7','n','enemy')),
 F('styanax','tharros','7k/8/8/3n4/3R4/8/8/K7','d5','d5','h8','h8',q=>{q.piece('d6','n','enemy');assert.equal(q.fx('d6').shield,undefined)},q=>q.setfx('d5',{shield:true,shieldUntil:10}),'rhino'),
 F('styanax','laststand','7k/3n4/3p4/8/3R4/8/3P4/K7','d4','d4','h4','h4',q=>{q.piece('d6',null);q.piece('d8','n','enemy');assert.equal(q.g.grave[q.enemy].length,0)}),
 F('nyx','mindcontrol','7k/8/3p4/8/8/8/3P4/K7','d6','e6','d6','f6',q=>{q.piece('e6','p','enemy');q.silence('e6');q.noEP()}),
 F('nyx','bolts','7k/8/3r1n2/8/3R4/8/8/K7','d6','f6','d6','h8',q=>{assert.equal(q.fx('d6').shield,undefined);assert.ok(q.fx('d6').nyxRange>q.g.turns[q.enemy]);q.can('f6','e4',true)},q=>q.setfx('d6',{shield:true,shieldUntil:10}),'rhino'),
 F('nyx','chaos','7k/8/3np3/8/8/8/3P4/K7','global','global','d6','d6',q=>{q.silence('d6');q.silence('e6')}),
 F('garuda','mirror','7k/8/3r4/8/3R4/8/8/K7','d4','d5','d4','e5',q=>{q.piece('d5','r');q.can('d6','d5',false)}),
 F('garuda','bloodletting','7k/8/8/8/3N4/8/P7/K7','blood:a2:d4','f5','blood:a2:d4','d6',q=>{q.piece('a2',null);q.piece('f5','n')}),
 F('garuda','talons','7k/8/3r4/8/3R4/8/8/K7','d6','d6','d6','h8',q=>{q.can('d6','d5',false);q.can('d6','e6',true)}),
 F('hildryn','balefire','7k/8/3n4/8/3R4/8/8/K7','d4','d6','d4','h8',q=>q.piece('d7','n','enemy')),
 F('hildryn','pillage','7k/8/3r4/8/3R4/8/8/K7','d4','d6','d4','h8',q=>{assert.equal(q.fx('d6').shield,undefined);q.can('d6','d4',false);assert.equal(q.fx('d4').pillageHeavy,4)},q=>q.setfx('d6',{shield:true,shieldUntil:10}),'rhino'),
 F('hildryn','aegis','7k/8/3n4/8/3R4/8/8/K7','d4','d4','a1','a1',q=>{q.stun('d4');assert.equal(E.normalMoves(q.g,q.s('d6')).length,0);assert.equal(q.fx('d4').defy,4)}),
 F('revenant','thrall','7k/8/8/3p4/3R4/8/8/K7','d5','d5','h8','h8',q=>{q.move('h8','g8');q.move('d4','d6');q.piece('d5','p','enemy');q.piece('d6','r')}),
 F('revenant','reave','7k/8/8/3p4/3R4/8/8/K7','d4','d6','d4','f4',q=>{q.piece('d6','r');q.piece('d5','p','enemy');q.silence('d5')}),
 F('revenant','danse','7k/8/8/3p4/3R1nr1/8/8/K7','d4','d4','a1','a1',q=>{q.piece('d5',null);q.piece('f4','n','enemy');q.piece('g4','r','enemy')},q=>q.terrain('d6','wall')),
 F('inaros','desiccate','7k/8/8/2pnp3/3R4/8/8/K7','d4','d4','a1','a1',q=>['c5','d5','e5'].forEach(q.silence)),
 F('inaros','devour','7k/8/3n4/8/3R4/8/8/K7','d4','d6','d4','h8',q=>{q.piece('d5','n','enemy');q.stun('d5')}),
 F('inaros','sandstorm','7k/8/8/3n4/3R1p2/8/8/K7','d4','d4','a1','a1',q=>{const at=q.color==='w'?'e5':'c5';q.piece(at,'n','enemy');q.stun(at)}),
 F('cyte09','seek','7k/8/8/3n4/3p4/8/3R4/K7','d2','d5','d2','h8',q=>{q.move('h8','g8');q.move('d2','d5');q.piece('d5','r');q.piece('d4','p','enemy')}),
 F('cyte09','resupply','7k/8/8/2pn4/8/8/3R4/K7','d2','d2','a1','a1',q=>{q.move('h8','g8');q.move('d2','d5');q.piece('d5','r');q.stun('c5');assert.equal(q.fx('d5').ammoUntil,undefined)},q=>q.setfx('d5',{shield:true,shieldUntil:10}),'rhino'),
 F('cyte09','neutralize','7k/8/8/3n4/8/8/3R4/K7','d2','d5','d2','h8',q=>{q.piece('d5',null);q.piece('d2','r');assert.equal(q.g.grave[q.enemy].length,0)},q=>q.terrain('d4','wall')),
 F('chroma','spectral','7k/8/8/3n4/3p4/3R4/8/K7','d3','d3','a1','a1',q=>{assert.ok(q.fx('d4').slow>q.g.turns[q.enemy]);assert.ok(q.fx('d5').slow>q.g.turns[q.enemy])}),
 F('chroma','thorns','7k/8/8/3r4/8/3N4/8/K7','d3','d3','a1','a1',q=>{q.move('h8','g8');const ply=q.g.ply;q.spell('thornstep','d3','c3');q.piece('c3','n');assert.equal(q.g.ply,ply);assert.equal(E.spellActions(q.g,'thornstep').length,0)}),
 F('chroma','effigy','7k/8/8/3n4/3R4/3P4/8/K7','d4','d4','d3','d3',q=>{q.piece('d6','n','enemy');q.move('h8','g8');q.can('d4','d2',true)}),
 F('gyre','coil','7k/8/8/3n4/8/8/3R4/K7','d4','d5','d4','h8',q=>{q.piece('d4','n','enemy');q.piece('d5',null)}),
 F('gyre','cathode','7k/8/8/6n1/8/3B4/8/K7','d3','e3','d3','e4',q=>{q.move('h8','g8');q.move('e3','g5');q.piece('g5','b');assert.equal(q.slot('coil').remaining,2);assert.equal(q.fx('g5').cathodeUntil,undefined)},q=>{q.slot('coil').remaining=1}),
 F('gyre','rotor','7k/8/4p3/3n1p2/8/3R4/8/K7','d5','d5','h8','h8',q=>{q.stun('d5');q.silence('e6');q.silence('f5')}),
 F('voruna','dynar','7k/8/8/4r3/8/3N4/8/K7','d3','e4','d3','d4',q=>{q.piece('e4','n');q.can('e5','e4',false);assert.equal(q.fx('e4').dynarGuard,4)}),
 F('voruna','raksh','7k/8/8/4n3/4p3/2N5/8/K7','hunt:c3:e4','d4','hunt:c3:e4','d5',q=>{q.piece('d4','n');q.silence('e4');q.silence('e5')}),
 F('voruna','ulfrun','7k/8/8/4n3/8/3N4/8/K7','hunt:d3:e5','d5','hunt:d3:e5','e7',q=>{q.piece('d5','n');q.piece('e5',null);assert.equal(q.g.grave[q.enemy].length,0);assert.equal(q.fx('d5').defy,4)}),
];

function build(k,color,rapid=true){
 const s=x=>color==='w'?x:cflip(x), enemy=color==='w'?'b':'w';
 const original=k.fen+' w '+(k.id==='shield'?'Q':'-')+' - 0 1';
 const g=E.newGame(color==='w'?k.frame:k.op,color==='b'?k.frame:k.op,color==='w'?original:flipFen(original),{rapid,seed:123});
 const q={g,s,color,enemy,slot:id=>g.slots[color][id],fx:x=>g.fx[g.ids[s(x)]]||{},setfx:(x,fx)=>{g.fx[g.ids[s(x)]]=fx;},
 terrain:(x,kind)=>{g.terrain[s(x)]={kind,owner:enemy,until:20}},
 piece:(x,t,side='self')=>{let p=g.chess.get(s(x));assert.equal(p?.type??null,t,x);if(t)assert.equal(p.color,side==='self'?color:enemy,x)},
 move:(f,t)=>assert.ok(E.playMove(g,s(f),s(t)),f+'->'+t),
 spell:(id,f,t)=>assert.ok(E.playSpell(g,id,s(f),s(t)),id+' '+f+'->'+t),
 can:(f,t,expected)=>assert.equal(E.normalMoves(g,s(f)).some(m=>m.to===s(t)),expected,f+'->'+t),
 noEP:()=>assert.equal(g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'-'),
 stun:x=>assert.ok(E.stunnedAt(g,s(x)),x+' stun'),
 silence:x=>assert.ok((g.fx[g.ids[s(x)]]||{}).silence>g.turns[enemy],x+' silence'),
 grave:t=>assert.ok(g.grave[enemy].some(p=>p.type===t),t+' grave')};
 k.setup(q);return q;
}
const expected=E.FRAME_TIERS.slice(0,2).flatMap(t=>t.keys.flatMap(f=>E.FRAMES[f].spells.map(sp=>f+':'+sp.id)));
assert.deepEqual(cases.map(k=>k.frame+':'+k.id),expected);
for(const k of cases)for(const color of ['w','b'])test(k.frame+':'+k.id+' / '+color+' exact effect, invalid target, economics and purity',()=>{
 const q=build(k,color),{g,s}=q,sp=E.FRAMES[k.frame].spells.find(x=>x.id===k.id),slot=q.slot(k.id);
 const before=E.snapshot(g),legal=()=>E.spellActions(g,k.id,s(k.from));
 assert.ok(legal().some(a=>a.to===s(k.to)),'positive generation');assert.deepEqual(E.snapshot(g),before,'query is pure');
 assert.ok(!E.spellActions(g,k.id,s(k.badFrom)).some(a=>a.to===s(k.badTo)),'negative generation');
 assert.equal(E.playSpell(g,k.id,s(k.badFrom),s(k.badTo)),false,'negative commit refused');assert.deepEqual(E.snapshot(g),before,'refusal is pure');
 const r=slot.remaining;slot.remaining=0;assert.equal(legal().length,0,'no charge');slot.remaining=r;
 slot.readyAt=1;assert.equal(legal().length,0,'cooldown');slot.readyAt=0;
 g.team[color].abilitiesDisabled=1;assert.equal(legal().length,0,'global silence');delete g.team[color].abilitiesDisabled;
 const standard=build(k,color,false);
 if((sp.unlock||1)>1)assert.equal(E.spellActions(standard.g,k.id,standard.s(k.from)).length,0,'locked until personal turn '+sp.unlock);
 q.spell(k.id,k.from,k.to);assert.equal(g.ply,1);assert.equal(g.turns[color],1);assert.equal(g.chess.turn(),q.enemy);
 assert.equal(slot.remaining,r-1,'one charge');assert.equal(slot.readyAt,1+sp.cd,'one own turn then CD');
 assert.equal(E.isCheck(g,color),false,'own royal safe');
 k.check(q);
});



for(const color of ['w','b'])for(const [op,first,destination,final] of [
 ['vauban','mine','d4','e3'],
 ['vauban','mine','d3','e3'],
 ['frost','freeze','d3','c3'],
])test('Volt Vitesse takes its mandatory first step before '+first+' / '+destination+' / '+color,async()=>{
 const s=x=>color==='w'?x:cflip(x), enemy=color==='w'?'b':'w';
 const fen='7k/8/8/8/8/8/4P3/K7 b - - 0 1';
 let g=E.newGame(color==='w'?'volt':op,color==='w'?op:'volt',color==='w'?fen:flipFen(fen),{rapid:true,seed:123});
 const initial=encodeCanonical(g),entries=[];
 const tile=first==='mine'?'e3':'d3';
 for(const [seat,intent] of [[enemy,{kind:'spell',spellId:first,from:s(tile),to:s(tile)}],[color,{kind:'spell',spellId:'speed',from:s('e2'),to:s(destination)}]]){
   if(seat===color){
     const before=encodeCanonical(g),a=E.spellActions(g,'speed',s('e2')).find(x=>x.to===s(destination));
     const preview=actionPreview(g,{action:a,spellId:'speed',to:s(destination)});
     assert.equal(encodeCanonical(g),before);
     assert.ok(preview.markers.some(m=>m.kind==='arrival'&&m.square===s(final)));
     const segments=preview.segments.map(m=>[m.kind,m.from,m.to]);
     assert.deepEqual(segments,first==='mine'?[['move',s('e2'),s('e3')]]:[['move',s('e2'),s('e3')],['move',s('e3'),s('d3')],['slide',s('d3'),s('c3')]]);
   }
   const r=await applyIntent(g,{seat,expectedSeq:entries.length,actionId:'volt-path-'+entries.length,intent});assert.ok(r.ok,r.code);g=r.state;entries.push(r.entry);
 }
 assert.equal(g.chess.get(s(final))?.type,'p','real arrival along two-step trajectory');
 assert.equal(g.chess.get(s(final)).color,color);
 assert.equal(g.chess.get(s(destination)),undefined,'requested but intercepted/diverted destination');
 if(first==='mine')assert.equal(g.terrain[s(tile)],undefined);
 else assert.equal(g.terrain[s(tile)]?.kind,'ice');
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
test('Volt cannot use the sideways final step to evade Mag Polarité or Ash Shuriken',()=>{
 let g=E.newGame('volt','mag','7k/8/8/8/8/8/3rP3/K3n3 w - - 0 1',{rapid:true});
 assert.equal(E.spellActions(g,'speed','e2').length,0,'Mag forbids the mandatory advance, regardless of final square');
 g=E.newGame('volt','ash','7k/8/8/8/4r3/8/4P3/K7 b - - 0 1',{rapid:true});
 assert.ok(E.playSpell(g,'shuriken','e4','e2'));
 assert.equal(E.spellActions(g,'speed','e2').length,0,'Ash forbids the mandatory advance, regardless of final square');
});
const lab=(w,b,fen)=>E.newGame(w,b,fen,{rapid:true,seed:123});
const mv=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' -> '+b);
const sp=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' -> '+b);
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
const has=(g,id,a,b=a)=>E.spellActions(g,id,a).some(x=>x.to===b);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
test('Mag passive blocks forward but not capture; Volt first step cannot circumvent',()=>{
 const g=lab('mag','volt','7k/8/8/8/3r4/2RpR3/4P3/K7 b - - 0 1');
 assert.equal(can(g,'d3','d2'),false);assert.equal(can(g,'d3','e2'),true);assert.equal(has(g,'speed','d3','d2'),false);
});
test('Volt passive leaps one allied pawn only on quiet rook movement, not captures',()=>{
 const g=lab('volt','mag','7k/8/8/8/RP2n3/8/8/K7 w - - 0 1');
 assert.equal(can(g,'a4','d4'),true);assert.equal(can(g,'a4','e4'),false);
});
test('Excalibur passive protects an actual classical captor from pawn but not a rook',()=>{
 const g=lab('excalibur','volt','7k/3r4/4p3/3n4/3R4/8/8/K7 w - - 0 1');
 mv(g,'d4','d5');assert.equal(can(g,'e6','d5'),false);assert.equal(can(g,'d7','d5'),true);
});
test('Trinity passive preserves movement after real Blind and blocks Mag forced displacement',()=>{
 let g=lab('excalibur','trinity','4k3/4p3/8/4R3/8/8/8/K7 w - - 0 1');
 sp(g,'blind','e5','e7');assert.equal(E.stunnedAt(g,'e7'),false);assert.equal(can(g,'e7','e6'),true);
 g=lab('mag','trinity','4k3/3p4/8/8/8/8/8/K7 w - - 0 1');
 assert.equal(has(g,'pull','d7','d5'),false);
});
test('Valkyr Fury prevents Khora Ensnare from freezing the capturing knight',()=>{
 const g=lab('valkyr','khora','7k/8/8/3n4/8/2N5/8/K7 w - - 0 1');
 mv(g,'c3','d5');sp(g,'ensnare','d5');assert.equal(E.stunnedAt(g,'d5'),false);assert.equal(can(g,'d5','f4'),true);
});
test('Banshee ward taxes direct Mag pull exactly once, never an incidental Freeze zone',()=>{
 let g=lab('mag','banshee','4k3/3bp3/8/8/8/8/8/K7 w - - 0 1');
 sp(g,'pull','e7','e5');assert.equal(g.slots.w.pull.readyAt,5);
 g=lab('frost','banshee','7k/8/8/3bn3/3R4/8/8/K7 w - - 0 1');
 sp(g,'avalanche','d4');assert.equal(g.slots.w.avalanche.readyAt,1);
});
test('Harrow passive rewards capturing a truly frozen Frost ally, but not a healthy one',()=>{
 let g=lab('harrow','frost','7k/8/3nq3/8/3R4/8/8/K7 b - - 0 1');
 sp(g,'avalanche','e6');assert.ok(E.stunnedAt(g,'d6'));mv(g,'d4','d6');assert.equal(fx(g,'d6').triumph,3);
 g=lab('harrow','frost','7k/8/3nq3/8/3R4/8/8/K7 w - - 0 1');mv(g,'d4','d6');assert.equal(fx(g,'d6').triumph,undefined);
});
test('Styanax Phalange resists Mag while an isolated pawn may be attracted',()=>{
 let g=lab('mag','styanax','7k/3pp3/8/8/8/8/8/K7 w - - 0 1');assert.equal(has(g,'pull','d7','d5'),false);
 g=lab('mag','styanax','7k/3p4/8/8/8/8/8/K7 w - - 0 1');sp(g,'pull','d7','d5');assert.equal(g.chess.get('d5')?.color,'b');
});
test('Nyx control blocks the displaced pawn from a genuine available capture',()=>{
 const g=lab('nyx','volt','7k/8/3p4/3R4/8/8/8/K7 w - - 0 1');
 sp(g,'mindcontrol','d6','e6');assert.equal(can(g,'e6','d5'),false);mv(g,'h8','g8');mv(g,'a1','b1');assert.equal(can(g,'e6','d5'),true);
});
test('Garuda passive reduces current CD, not the turn gate, for an actual classical loss',()=>{
 const g=E.newGame('garuda','volt','7k/8/3r4/8/3N4/8/8/K7 b - - 0 1',{seed:123});
 g.slots.w.mirror.readyAt=8;const unlock=g.slots.w.talons.unlockAt;mv(g,'d6','d4');assert.equal(g.slots.w.mirror.readyAt,7);assert.equal(g.slots.w.talons.unlockAt,unlock);assert.equal(g.slots.w.talons.readyAt,unlock);
});
test('Hildryn frontier shield once only, crossing from own half by minor',()=>{
 const g=lab('hildryn','volt','7k/8/8/8/3N1N2/8/8/K7 w - - 0 1');
 mv(g,'d4','e6');assert.ok(fx(g,'e6').shield);mv(g,'h8','g8');mv(g,'f4','g6');assert.equal(fx(g,'g6').shield,undefined);
});
test('Revenant Mesmer applies to home-row capture, not a capture outside the home rows',()=>{
 let g=lab('revenant','volt','7k/8/8/8/3r4/8/3N4/K7 b - - 0 1');mv(g,'d4','d2');mv(g,'a1','b1');assert.ok(E.stunnedAt(g,'d2'));
 g=lab('revenant','volt','7k/8/8/3r4/8/3N4/8/K7 b - - 0 1');mv(g,'d5','d3');mv(g,'a1','b1');assert.equal(E.stunnedAt(g,'d3'),false);
});
test('Inaros Scarab Armor ignores Nyx Chaos capture prohibition only on the heavy piece',()=>{
 const g=lab('nyx','inaros','7k/8/3rn3/8/3R1P2/8/8/K7 w - - 0 1');
 sp(g,'chaos','global');assert.equal(can(g,'d6','d4'),true);assert.equal(can(g,'e6','f4'),false);
});
test('Cyte passive rewards a long capture, but not range-two capture',()=>{
 for(const [fen,from,to,expected] of [
 ['7k/8/3n4/8/8/3R4/8/K7 w - - 0 1','d3','d6',7],
 ['7k/8/8/3n4/8/3R4/8/K7 w - - 0 1','d3','d5',8],
 ]){const g=lab('cyte09','volt',fen);g.slots.w.seek.readyAt=8;mv(g,from,to);assert.equal(g.slots.w.seek.readyAt,expected)}
});
test('Chroma loss of a rook resets running cooldowns but imposes duration-two slow on the attacker',()=>{
 const g=lab('chroma','volt','7k/8/8/3r4/8/8/3R4/K7 b - - 0 1');
 g.slots.w.spectral.readyAt=8;mv(g,'d5','d2');assert.equal(g.slots.w.spectral.readyAt,0);mv(g,'a1','b1');assert.equal(can(g,'d2','d4'),false);
});
test('Gyre critical chain picks the north target over an east target',()=>{
 const g=lab('gyre','volt','7k/8/3n4/3pp3/8/1B6/8/K7 w - - 0 1');
 mv(g,'b3','d5');assert.ok(fx(g,'d6').silence>g.turns.b);assert.equal(fx(g,'e5').silence,undefined);
});
test('Voruna isolated knight bypasses actual Iron Skin; nonisolated knight breaks it without capture',()=>{
 for(const [fen,isolated] of [['7k/8/8/3b4/8/2N5/8/K7 b - - 0 1',true],['7k/8/8/3bp3/8/2N5/8/K7 b - - 0 1',false]]){
   const g=lab('voruna','rhino',fen);sp(g,'ironskin','d5');mv(g,'c3','d5');assert.equal(g.chess.get('d5')?.color,isolated?'w':'b');assert.equal(fx(g,'d5').shield,undefined);
 }
});
