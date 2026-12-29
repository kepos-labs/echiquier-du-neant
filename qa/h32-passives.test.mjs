import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {actionPreview} from '../public/echiquier/presentation.mjs';

const game=(w,b,fen)=>E.newGame(w,b,fen&&fen+' 0 1',{rapid:true,seed:9});
const moves=(g,...pairs)=>{for(const u of pairs)assert.ok(E.playMove(g,u.slice(0,2),u.slice(2)),u);};
const cast=(g,id,from,to=from)=>assert.ok(E.playSpell(g,id,from,to),[id,from,to].join(' '));
const can=(g,from,to)=>E.normalMoves(g,from).some(m=>m.to===to);
const effect=(g,s)=>g.fx[g.ids[s]]||{};
const patch=(g,s,f)=>g.fx[g.ids[s]]={...effect(g,s),...f};
const clock=(g,c,id,n)=>g.slots[c][id].readyAt=n;
const freeze=(g,s,c)=>g.frozen[g.ids[s]]={color:c,until:2};
const cases={};
function prove(id,fn){cases[id]=fn;}

// Expected outcomes are explicit, with synthetic fixtures for pre-existing effects.
prove('mag',()=>{const g=game('volt','mag','7k/8/8/8/2rPr3/8/8/K7 w - -');assert.equal(can(g,'d4','d5'),false);assert.equal(can(game('volt','volt','7k/8/8/8/2rPr3/8/8/K7 w - -'),'d4','d5'),true);});
prove('volt',()=>{const g=game('volt','mag','7k/8/8/8/8/p7/P7/R6K w - -');assert.equal(can(g,'a1','a3'),false);assert.equal(can(game('volt','mag','7k/8/8/8/8/8/P7/R6K w - -'),'a1','a3'),true);});
prove('excalibur',()=>{const g=game('excalibur','volt','7k/8/4p3/3n4/3R4/8/8/K7 w - -');moves(g,'d4d5');assert.equal(can(g,'e6','d5'),false);});
prove('trinity',()=>{const g=game('trinity','volt','7k/8/8/8/8/8/P1P5/K7 w - -');freeze(g,'a2','w');freeze(g,'c2','w');assert.equal(E.stunnedAt(g,'a2'),false);assert.equal(E.stunnedAt(g,'c2'),true);});
prove('valkyr',()=>{const g=game('valkyr','volt','7k/8/8/3p4/8/2N5/8/K7 w - -');moves(g,'c3d5');assert.ok(effect(g,'d5').furyUntil>g.ply);});
prove('harrow',()=>{const g=game('harrow','volt','7k/8/4p3/3n4/3R4/8/8/K7 w - -');freeze(g,'d5','b');moves(g,'d4d5');assert.equal(can(g,'e6','d5'),false);});
prove('styanax',()=>{const g=game('mag','styanax','7k/3pp3/8/8/8/8/8/K7 w - -');assert.equal(E.spellActions(g,'pull','d7').some(a=>a.to==='d5'),false);assert.ok(E.spellActions(game('mag','volt','7k/3pp3/8/8/8/8/8/K7 w - -'),'pull','d7').some(a=>a.to==='d5'));});
prove('garuda',()=>{const g=game('garuda','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');const id=E.FRAMES.garuda.spells[0].id;clock(g,'w',id,8);moves(g,'d5d4');assert.equal(g.slots.w[id].readyAt,7);});
prove('hildryn',()=>{const g=game('hildryn','volt','7k/8/8/8/8/2N5/8/K7 w - -');moves(g,'c3d5');assert.ok(effect(g,'d5').shield);assert.equal(g.team.w.frontierShield,true);});
prove('revenant',()=>{const g=game('revenant','volt','7k/8/8/8/3r4/8/3N4/K7 b - -');moves(g,'d4d2','a1b1');assert.equal(E.stunnedAt(g,'d2'),true);});
prove('inaros',()=>{const g=game('inaros','volt','7k/8/8/8/3R2n1/8/8/K7 w - -');patch(g,'d4',{slow:2,silence:2});assert.ok(can(g,'d4','g4'));});
prove('cyte09',()=>{const g=game('cyte09','volt','7k/8/8/8/3R2n1/8/8/K7 w - -');clock(g,'w','seek',8);moves(g,'d4g4');assert.equal(g.slots.w.seek.readyAt,7);});
prove('chroma',()=>{const g=game('chroma','volt','7k/8/8/3r4/3R4/8/8/K7 b - -');clock(g,'w','spectral',8);moves(g,'d5d4');assert.ok(g.slots.w.spectral.readyAt<8);assert.ok(effect(g,'d4').slow>g.turns.b);});
prove('gyre',()=>{const g=game('gyre','volt','7k/8/3p4/3n4/8/2N5/8/K7 w - -');moves(g,'c3d5');assert.ok(effect(g,'d6').silence>g.turns.b);});
prove('voruna',()=>{const g=game('voruna','volt','7k/8/8/3r4/8/2N5/8/K7 w - -');patch(g,'d5',{shield:true,shieldUntil:4});moves(g,'c3d5');assert.equal(g.ids.d5,'w:c3');});
prove('ember',()=>{const g=game('ember','volt','7k/8/8/8/3R4/8/8/K7 w - -');g.terrain.d5={kind:'fire',owner:'b',until:4};assert.ok(can(g,'d4','d6'));});
prove('frost',()=>{const g=game('frost','volt','7k/8/8/8/3R4/8/8/K7 w - -');g.terrain.d5={kind:'ice',owner:'b',until:4};moves(g,'d4d5');assert.equal(g.ids.d5,'w:d4');});
prove('loki',()=>{const g=game('loki','volt','7k/8/8/8/1p6/R7/8/K7 b - -');assert.equal(can(g,'b4','a3'),false);});
prove('nova',()=>{const g=game('nova','volt','7k/8/8/8/4r3/4N1P1/8/K7 b - -');moves(g,'e4e3','a1b1');assert.equal(can(g,'e3','g3'),false);});
prove('limbo',()=>{const g=game('limbo','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');patch(g,'d5',{rift:4,riftOwner:'b'});assert.equal(can(g,'d4','d5'),false);assert.ok(can(g,'d4','d6'));});
prove('saryn',()=>{const g=game('saryn','volt','7k/8/4p3/3n4/3R4/8/8/K7 w - -');moves(g,'d4d5');assert.equal(g.corrosion.d5.owner,'w');assert.equal(can(g,'e6','d5'),false);});
prove('protea',()=>{const g=game('protea','volt');g.team.w.cadenceReady=true;g.slots.w.fan.remaining=0;cast(g,'fan','a4','b4');assert.equal(g.slots.w.fan.remaining,0);assert.equal(g.team.w.cadenceReady,false);assert.equal(g.chess.turn(),'b');});
prove('ivara',()=>{const g=game('ivara','volt','7k/8/8/3P4/4n3/8/8/K7 w - -');assert.ok(can(g,'d5','e4'));});
prove('wisp',()=>{const g=game('wisp','volt','7k/8/8/8/8/2N5/8/K7 w - -');g.terrain.c3={kind:'cage',group:'test',owner:'b',until:5};assert.ok(can(g,'c3','d5'));g.frames.w='volt';assert.equal(can(g,'c3','d5'),false);});
prove('oberon',()=>{const g=game('oberon','volt','7k/8/8/8/3R4/8/8/K7 w - -');patch(g,'d4',{silence:2});g.terrain.d5={kind:'blessed',owner:'w',until:5};moves(g,'d4d5');assert.equal(effect(g,'d5').silence,undefined);});
prove('sevagoth',()=>{const g=game('sevagoth','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');moves(g,'d4d5');assert.equal(g.team.w.souls,1);});
prove('lavos',()=>{const g=game('lavos','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');const id=E.FRAMES.lavos.spells[0].id;clock(g,'w',id,8);moves(g,'d4d5');assert.equal(g.slots.w[id].readyAt,7);});
prove('gara',()=>{const g=game('gara','volt','7k/8/3n4/8/8/8/8/K7 w - -');g.terrain.d5={kind:'glass',owner:'w',until:1};moves(g,'a1b1');assert.equal(g.terrain.d5,undefined);assert.ok(effect(g,'d6').silence>g.turns.b);});
prove('nezha',()=>{const g=game('nezha','volt');moves(g,'e2e4');assert.equal(g.terrain.e3.kind,'fire');assert.equal(g.terrain.e3.owner,'w');});
prove('baruuk',()=>{const g=game('baruuk','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');assert.equal(g.team.w.restraint,4);moves(g,'d5d4');assert.equal(g.team.w.restraint,3);});
prove('citrine',()=>{const g=game('citrine','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');patch(g,'d5',{crystalUntil:4,crystalOwner:'w'});clock(g,'w','fractured',8);moves(g,'d4d5');assert.equal(g.team.w.shards,1);assert.equal(g.slots.w.fractured.readyAt,7);});
prove('hydroid',()=>{const g=game('rhino','hydroid','7k/8/8/8/3R4/8/8/K7 w - -');g.terrain.d5={kind:'flood',owner:'b',until:4};patch(g,'d4',{shield:true,shieldUntil:4});moves(g,'d4d5');assert.equal(effect(g,'d5').shield,undefined);assert.ok(effect(g,'d5').floodSlow>g.turns.w);});
prove('qorvex',()=>{const g=game('volt','qorvex','7k/8/8/8/3N4/8/8/K7 w - -');g.terrain.g5={kind:'pillar',owner:'b',until:5};moves(g,'d4f5');assert.ok(effect(g,'f5').radiationUntil>g.ply);});
prove('temple',()=>{const g=game('temple','volt');moves(g,'a2a3','a7a6');cast(g,'ripper','a3');assert.equal(g.team.w.lizzie,1);assert.ok(effect(g,'a3').defy>g.ply);});
prove('nokko',()=>{const g=game('nokko','volt','7k/8/8/3r4/3N4/5N2/8/K7 b - -');patch(g,'f3',{token:'mushroom_amanite',expires:6});moves(g,'d5d4');assert.equal(g.ids.f3,'w:d4');assert.equal(g.team.w.decompositionUsed,true);});
prove('dagath',()=>{const g=game('dagath','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');moves(g,'d5d4','a1b1');assert.equal(E.stunnedAt(g,'d4'),true);});
prove('rhino',()=>{const g=game('rhino','volt','7k/8/8/3p4/3n4/3R4/8/K7 w - -');moves(g,'d3d4');assert.equal(E.stunnedAt(g,'d5'),true);});
prove('nekros',()=>{const g=E.newGame('nekros','volt','7k/8/8/3n4/3R4/8/8/K7 w - - 0 1');const before=g.slots.w.shadows.unlockAt;moves(g,'d4d5');assert.equal(g.slots.w.shadows.unlockAt,before-1);});
prove('vauban',()=>{const g=game('mag','vauban','7k/3p4/8/8/8/8/8/K7 w - -');assert.equal(E.spellActions(g,'pull','d7').some(a=>a.to==='d5'),false);assert.equal(game('vauban','volt').chess.get('a1').type,'n');});
prove('nidus',()=>{const g=game('nidus','volt','7k/8/8/3P4/8/8/8/K7 w - -');assert.ok(E.playMove(g,'d5','d6','n'));assert.equal(g.chess.get('d6').type,'n');});
prove('equinox',()=>{const g=game('equinox','volt','7k/8/8/8/3N1N2/8/8/K7 w - -');freeze(g,'d4','w');freeze(g,'f4','w');assert.equal(E.stunnedAt(g,'d4'),false);assert.equal(E.stunnedAt(g,'f4'),true);});
prove('mirage',()=>{const g=game('mirage','volt','7k/8/8/8/8/2N5/3Q4/K7 w - -');patch(g,'c3',{token:'clone'});moves(g,'d2e2');assert.equal(g.ids.d3,'w:c3');});
prove('khora',()=>{const g=game('khora','volt','7k/8/8/3r4/3N4/8/P7/K7 b - -');patch(g,'d4',{venari:true});moves(g,'d5d4');assert.equal(g.team.w.venariPending,3);moves(g,'a1b1','h8g8','b1a1','g8h8','a1b1');assert.equal(g.team.w.venariPending,undefined);assert.ok(Object.keys(g.ids).some(s=>effect(g,s).venari));});
prove('atlas',()=>{const g=game('atlas','volt','7k/8/8/3n4/3N4/8/8/K7 w - -');patch(g,'d4',{golem:true});moves(g,'d4d5');assert.equal(effect(g,'d5').shield,true);assert.equal(effect(g,'d5').golemUsed,true);});
prove('xaku',()=>{const g=game('xaku','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');moves(g,'d5d4');assert.equal(g.ids.d4,'w:d4');assert.equal(g.ids.d5,'b:d5');assert.equal(g.team.w.evadeUsed,true);});
prove('mesa',()=>{const g=game('mesa','volt','7k/8/8/8/3Bn3/8/8/K7 w - -');assert.ok(can(g,'d4','e4'));patch(g,'d4',{mesaMoved:true});assert.equal(can(g,'d4','e4'),false);});
prove('gauss',()=>{const g=game('gauss','volt','7k/8/8/8/3R4/8/8/K7 w - -');const id=E.FRAMES.gauss.spells[0].id;clock(g,'w',id,8);moves(g,'d4g4');assert.equal(g.slots.w[id].readyAt,7);});
prove('wukong',()=>{const g=game('wukong','volt','7k/8/8/3r4/3Q4/8/8/K7 b - -');patch(g,'d4',{twin:true});moves(g,'d5d4');assert.equal(g.ids.d4,'b:d5');assert.ok(['a2','b1','b2'].some(s=>g.ids[s]==='w:d4'));});
prove('titania',()=>{const g=game('titania','volt','7k/8/8/8/8/4n3/3P4/2B4K w - -');assert.equal(can(g,'c1','e3'),false);assert.ok(can(game('titania','volt','7k/8/8/8/8/8/3P4/2B4K w - -'),'c1','e3'));});
prove('kullervo',()=>{const g=game('kullervo','volt','7k/8/8/3n4/8/2N5/8/K7 w - -');const id=E.FRAMES.kullervo.spells[0].id;clock(g,'w',id,8);moves(g,'c3d5');assert.equal(g.slots.w[id].readyAt,7);});
prove('caliban',()=>{const g=game('caliban','volt','7k/8/8/3r4/3P4/3B4/8/K7 b - -');patch(g,'d3',{special:'sentient'});moves(g,'d5d4','a1b1');assert.equal(g.team.w.adaptKind,'r');assert.equal(can(g,'d4','d3'),false);});
prove('yareli',()=>{const g=game('yareli','volt','7k/8/8/3r4/3Q4/8/8/K7 b - -');patch(g,'d4',{special:'merulina'});moves(g,'d5d4');assert.equal(g.ids.d5,'b:d5');assert.equal(E.logicalPiece(g,'d4').kind,'n');});
prove('jade',()=>{const g=game('jade','volt','7k/8/8/4p3/3PQ3/8/8/K7 b - -');patch(g,'e4',{special:'seraph'});assert.equal(can(g,'e5','d4'),false);});
prove('oraxia',()=>{const g=game('oraxia','volt','7k/8/8/r7/8/8/R7/K7 b - -');patch(g,'a2',{special:'weaver'});assert.equal(can(g,'a5','a2'),false);});
prove('uriel',()=>{const g=game('uriel','volt','7k/8/8/3p4/3N4/8/8/K7 w - -');patch(g,'d4',{special:'demon'});moves(g,'d4d5');assert.equal(g.team.w.sulfur,1);});
prove('brysko',()=>{const g=game('brysko','volt','7k/8/8/3r4/3N4/8/P7/K7 b - -');patch(g,'d4',{special:'laika'});moves(g,'d5d4');assert.equal(g.team.w.laikaPending,2);moves(g,'a1b1','h8g8','b1a1');assert.equal(g.team.w.laikaPending,undefined);assert.ok(Object.keys(g.ids).some(s=>effect(g,s).special==='laika'));});
prove('zephyr',()=>{const g=game('zephyr','volt','7k/8/8/8/p6P/8/8/K7 w - -');assert.ok(can(g,'h4','a5')===false);const h=game('zephyr','volt','7k/8/8/p7/7P/8/8/K7 w - -');moves(h,'h4a5');assert.equal(h.ids.a5,'w:h4');});
prove('follie',()=>{const g=game('follie','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');patch(g,'d5',{ink:4,inkOwner:'w'});g.slots.w.sketch.remaining=2;moves(g,'d4d5');assert.equal(g.slots.w.sketch.remaining,3);});
prove('siriusorion',()=>{const g=game('siriusorion','volt');assert.equal(E.normalMoves(g,'d3').length,0);cast(g,'sanctuary','mode:blackhole','e5');assert.equal(g.team.w.activeBrother,'orion');assert.deepEqual(g.team.w.stars,['orion']);});
prove('grendel',()=>{const g=game('grendel','volt','7k/8/8/3n1p2/3R2R1/8/8/K7 w - -');cast(g,'feast','d4','d5');assert.equal(can(g,'f5','g4'),false);assert.equal(Object.keys(g.offboard).length,1);});
prove('koumei',()=>{const g=game('koumei','volt');const before=E.snapshot(g),a=E.spellActions(g,'kumihimo','a3').find(x=>x.to==='c3');const preview=actionPreview(g,{action:a,spellId:'kumihimo'});assert.deepEqual(preview.zones,[]);assert.deepEqual(preview.markers,[]);assert.match(preview.summary,/dés/);assert.deepEqual(E.snapshot(g),before);cast(g,'kumihimo','a3','c3');assert.deepEqual(g.log.at(-1).dice,[4,1,1]);assert.equal(g.rollIndex,1);});

prove('banshee',()=>{
 const board='7k/3pb3/8/8/8/8/8/K7 w - -';
 const taxed=game('mag','banshee',board),control=game('mag','volt',board);
 cast(taxed,'pull','d7','d5');cast(control,'pull','d7','d5');
 assert.equal(taxed.slots.w.pull.readyAt,control.slots.w.pull.readyAt+1);
});
prove('nyx',()=>{const g=game('nyx','volt','7k/8/8/3p4/8/8/8/K7 w - -');cast(g,'mindcontrol','d5','e5');assert.ok(effect(g,'e5').silence>g.turns.b);});
prove('ash',()=>{
 const g=game('ash','volt','7k/8/8/3n4/3R4/8/8/K7 b - -');
 moves(g,'h8g8');assert.ok(effect(g,'d5').silence>g.turns.b);
});
prove('dante',()=>{
 const g=game('dante','volt','7k/8/8/3n4/4P3/8/8/K7 w - -');
 moves(g,'e4d5');assert.equal(g.team.w.pages,1);
});
prove('narin',()=>{
 const g=game('narin','volt','7k/8/8/3n4/8/3R4/8/K7 w - -');
 patch(g,'d5',{givre:4,givreOwner:'w'});cast(g,'naraemagi','d3','d5');
 assert.equal(g.team.w.ice,1);assert.equal(effect(g,'d5').givre,undefined);
});
prove('octavia',()=>{
 const g=game('octavia','volt','7k/8/8/8/8/3R4/8/K7 w - -');
 clock(g,'w','resonator',7);cast(g,'mallet','d4');assert.equal(g.slots.w.resonator.readyAt,6);
});

assert.deepEqual(Object.keys(cases).sort(),Object.keys(E.FRAMES).sort());
{
 const g=game('banshee','volt');
 moves(g,'a2a3','a7a6','b2b3','b7b6','c2c3','c7c6');
 const action=E.spellActions(g,'silence','global')[0];
 const preview=actionPreview(g,{action,spellId:'silence'});
 assert.match(preview.focus,/Pouvoirs bloqués.*2 tours personnels/);
 cast(g,'silence','global');
 assert.equal(g.team.b.abilitiesDisabled-g.turns.b,2);
}
{
 const g=game('dante','volt','7k/8/8/3p4/3R4/8/8/K7 w - -');
 moves(g,'d4d5');assert.equal(g.team.w.pages??0,0);
}
{
 const g=game('wisp','volt','7k/8/8/8/8/2N5/8/K7 w - -');
 g.terrain.d5={kind:'mine',owner:'b',until:5};moves(g,'c3d5');
 assert.equal(g.terrain.d5,undefined);
}
{
 const g=game('dante','volt','7k/8/5n2/4p3/3P4/8/8/K7 w - -');
 assert.match(E.FRAMES.dante.desc,/captures classiques effectuées par tes pions/);
 assert.match(E.FRAMES.dante.desc,/deux Pages.*Verset le moins chargé.*clair en cas d’égalité/);
 g.slots.w.lightverse.remaining=1;
 g.slots.w.darkverse.remaining=1;
 moves(g,'d4e5');
 assert.equal(g.team.w.pages,1);
 moves(g,'h8g8','e5f6');
 assert.equal(g.team.w.pages,0);
 assert.equal(g.slots.w.lightverse.remaining,2);
 assert.equal(g.slots.w.darkverse.remaining,1);
}
{
 const g=game('wisp','khora','7k/8/8/8/8/2N5/8/K7 w - -');
 assert.match(E.FRAMES.wisp.desc,/sortir d’une cage adverse.*hors cage/);
 assert.match(E.FRAMES.wisp.desc,/pièges s’appliquent à l’arrivée/);
 g.terrain.c3={kind:'cage',group:'test',owner:'b',until:8};
 moves(g,'c3e4','h8g8');
 assert.equal(can(g,'e4','c3'),false);
}
console.log('PASS H33 Dante and Wisp wording and rule boundaries');
let failures=0;
for(const [id,test] of Object.entries(cases)){
 try{test();console.log('PASS H32 '+id);}
 catch(error){failures++;console.error('FAIL H32 '+id+' '+error.message);}
}
console.log(Object.keys(cases).length-failures+'/'+Object.keys(cases).length+' H32 passive positions');
if(failures)process.exitCode=1;
