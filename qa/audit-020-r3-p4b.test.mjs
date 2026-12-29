import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal} from '../public/echiquier/match-codec.mjs';
// Independent miniature laboratories: square labels below describe White;
// rank reflection and color inversion produce the same physical effect for Black.
const mirrorFen=fen=>fen.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const fixture=(frame,board,c,opponent='volt',options={})=>{
 const w=c==='w',enemy=w?'b':'w';
 const sq=s=>w?s:s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
 const g=E.newGame(w?frame:opponent,w?opponent:frame,(w?board:mirrorFen(board))+' '+c+' - - 0 1',{rapid:true,seed:9,...options});
 const id=s=>g.ids[sq(s)],piece=s=>g.chess.get(sq(s)),kind=s=>E.logicalPiece(g,sq(s))?.kind,fx=s=>g.fx[id(s)]||{};
 const patch=(s,data)=>g.fx[id(s)]={...fx(s),...data},typed=(s,k)=>patch(s,k==='twin'?{twin:true}:{special:k});
 const tile=(s,data)=>g.terrain[sq(s)]={owner:enemy,until:g.ply+20,...data};
 const freeze=s=>g.frozen[id(s)]={color:enemy,until:g.turns[enemy]+2};
 const can=(a,b)=>E.normalMoves(g,sq(a)).some(m=>m.to===sq(b));
 const mv=(a,b)=>assert.ok(E.playMove(g,sq(a),sq(b)),a+'→'+b);
 const stunned=s=>E.stunnedAt(g,sq(s));
 return {g,c,enemy,sq,id,piece,kind,fx,patch,typed,tile,freeze,can,mv,stunned};
};
const cases=[
 ['gauss','sonic','7k/8/8/8/8/3P4/8/K7','d3','d6','d3','e5',null,h=>{assert.equal(h.piece('d6')?.type,'p');assert.equal(h.piece('d3'),undefined);assert.equal(h.g.chess.fen().split(' ')[3],'-')}],
 ['gauss','kinetic','7k/3r4/8/8/3P4/8/8/K7','d4','d4','a1','a1',null,h=>{assert.equal(h.fx('d4').kinetic,4);assert.equal(h.can('d7','d4'),false)}],
 ['gauss','redline','7k/8/8/8/4P3/8/8/R3K3','global','global','e4','e4',null,h=>{h.mv('h8','g8');assert.ok(h.can('e4','e6'));assert.ok(h.can('a1','b4'));h.mv('e4','e6');assert.equal(h.g.chess.fen().split(' ')[3],'-')}],
 ['wukong','cloud','7k/8/8/8/8/3P4/3Q4/K7','d2','d4','d2','d5',h=>h.typed('d2','twin'),h=>{assert.equal(h.kind('d4'),'twin');assert.equal(h.piece('d3')?.type,'p')}],
 ['wukong','defy','7k/8/3r4/8/3Q4/8/P7/K7','d4','d4','a2','a2',h=>h.typed('d4','twin'),h=>{assert.equal(h.fx('d4').defy,4);assert.equal(h.can('d6','d4'),false);h.mv('h8','g8');assert.equal(h.can('d4','d6'),true);h.mv('a2','a3');h.mv('g8','h8');assert.equal(h.can('d4','d6'),false);assert.equal(h.can('d4','e4'),true)}],
 ['wukong','staff','7k/8/3n4/8/3Q4/8/8/K7','d4','d6','d4','d7',h=>h.typed('d4','twin'),h=>{assert.equal(h.piece('d6'),undefined);assert.equal(h.kind('d4'),'twin')}],
 ['titania','enchant','7k/8/3r4/8/3R4/8/8/K7','d6','e6','d6','f6',null,h=>{assert.equal(h.piece('e6')?.color,h.enemy);assert.ok(h.fx('e6').silence>h.g.turns[h.enemy]);assert.equal(h.piece('d6'),undefined)}],
 ['titania','lantern','7k/8/8/3p4/3r4/3R4/8/K7','d5','d5','d4','d4',null,h=>{assert.ok(h.stunned('d5'));assert.equal(h.can('d4','d2'),false);assert.ok(h.can('d4','e4'))}],
 ['titania','razorwing','7k/8/8/4p3/3Q4/8/8/K7','d4','d4','a1','a1',null,h=>{assert.equal(h.can('e5','d4'),false);h.mv('h8','g8');assert.ok(h.can('d4','e6'));assert.equal(h.can('d4','d7'),false)}],
 ['kullervo','wrath','7k/8/3r4/8/3N4/8/8/K7','d4','e6','d4','a6',null,h=>assert.equal(h.piece('e6')?.type,'n')],
 ['kullervo','recompense','7k/8/3r4/8/3N4/8/P7/K7','a2','d4','a2','a1',null,h=>{assert.equal(h.piece('a2'),undefined);assert.equal(h.fx('d4').shield,true);h.mv('d6','d4');assert.equal(h.piece('d4')?.color,h.c);assert.equal(h.fx('d4').shield,undefined)}],
 ['kullervo','curse','7k/8/3r1n2/8/3R4/8/8/K7','d6','f6','d6','h8',null,h=>{assert.equal(h.fx('d6').curseId,h.id('f6'));h.mv('h8','g8');h.mv('d4','d6');assert.equal(h.piece('f6'),undefined)}],
 ['caliban','razorwhirl','7k/8/8/3n4/8/2B5/8/K7','whirl:c3:c5','d5','whirl:c3:c6','d5',h=>h.typed('c3','sentient'),h=>{assert.equal(h.kind('c5'),'sentient');assert.equal(h.piece('e5')?.color,h.enemy)}],
 ['caliban','progeny','7k/8/8/3n4/8/3B4/8/K7','d3','d3','a1','a1',h=>h.typed('d3','sentient'),h=>{assert.equal(h.fx('d3').triumph,4);assert.equal(h.can('d5','d3'),false)}],
 ['caliban','fusionstrike','7k/8/8/3n4/8/8/3B4/K7','d2','d5','d2','h8',h=>{h.typed('d2','sentient');h.tile('d4',{kind:'wall'});h.patch('d5',{shield:true,shieldUntil:10})},h=>{assert.equal(h.g.terrain[h.sq('d4')],undefined);assert.ok(h.stunned('d5'));assert.equal(h.fx('d5').shield,undefined)}],
 ['yareli','seasnares','7k/8/8/3n4/8/3Q4/8/K7','d5','d5','h8','h8',h=>{h.typed('d3','merulina');h.patch('d5',{shield:true,shieldUntil:10})},h=>{assert.ok(h.stunned('d5'));assert.equal(h.fx('d5').shield,undefined)}],
 ['yareli','aquablades','7k/8/3r4/8/8/3Q4/8/K7','d3','d3','a1','a1',h=>h.typed('d3','merulina'),h=>{assert.equal(h.fx('d3').aqualames,2);h.mv('d6','d4');assert.ok(h.fx('d4').silence>h.g.turns[h.enemy])}],
 ['yareli','riptide','7k/8/8/3n4/8/3Q4/8/K7','d4','d4','d5','d5',h=>h.typed('d3','merulina'),h=>{assert.equal(h.piece('d4')?.type,'n');assert.ok(h.stunned('d4'))}],
 ['jade','judgment','7k/8/3r4/8/8/3Q4/8/K7','d4','d4','d3','d3',h=>{h.typed('d3','seraph');h.patch('d6',{shield:true,shieldUntil:20})},h=>{assert.equal(h.g.terrain[h.sq('d4')].kind,'jadeWell');h.mv('d6','d4');assert.equal(h.fx('d4').shield,undefined)}],
 ['jade','symphony','7k/8/8/8/3P4/3Q4/8/K7','d3','d5','d3','e5',h=>{h.typed('d3','seraph');h.g.team[h.c].jadeSong='grace'},h=>{assert.equal(h.kind('d5'),'seraph');assert.equal(h.g.team[h.c].jadeSong,'fury');assert.equal(h.piece('d4')?.type,'p')}],
 ['jade','ophanim','7k/8/8/3r4/3p4/3Q4/8/K7','d3','d6','d3','d5',h=>{h.typed('d3','seraph');h.patch('d5',{shield:true,shieldUntil:20})},h=>{assert.equal(h.fx('d5').shield,undefined);assert.ok(h.fx('d5').slow>h.g.turns[h.enemy]);assert.ok(h.fx('d4').slow>h.g.turns[h.enemy]);assert.equal(h.can('d5','d7'),false)}],
 ['oraxia','web','7k/8/3r4/8/4R3/8/8/K7','d4','d4','e4','e4',h=>h.typed('e4','weaver'),h=>{assert.equal(h.g.terrain[h.sq('d4')].kind,'web');h.mv('d6','d3');assert.equal(h.piece('d4')?.type,'r');assert.ok(h.stunned('d4'));assert.equal(h.g.terrain[h.sq('d4')],undefined)}],
 ['oraxia','mercy','7k/8/8/4n3/8/3R4/8/K7','mercy:d3:e5','d5','mercy:d3:e5','c5',h=>{h.typed('d3','weaver');h.freeze('e5')},h=>{assert.equal(h.kind('d5'),'weaver');assert.equal(h.piece('e5'),undefined)}],
 ['oraxia','silky','7k/8/8/8/3R4/8/8/K7','d4','h5','d4','g5',h=>h.typed('d4','weaver'),h=>{assert.equal(h.kind('h5'),'weaver');assert.equal(Object.values(h.g.terrain).filter(t=>t.kind==='web').length,2)}],
 ['uriel','infernalis','7k/8/8/4p3/8/3N4/8/K7','d3','d5','d3','f5',h=>h.typed('d3','demon'),h=>{assert.equal(h.kind('d5'),'demon');assert.equal(h.g.terrain[h.sq('d3')].kind,'fire');assert.ok(h.fx('e5').sulfurMark>h.g.ply)}],
 ['uriel','remedium','7k/8/8/3n4/8/3N4/8/K7','d5','d5','h8','h8',h=>{h.typed('d3','demon');h.patch('d3',{silence:5});h.g.frozen[h.id('d3')]={color:h.c,until:3}},h=>{assert.equal(h.fx('d3').silence,undefined);assert.equal(h.stunned('d3'),false);assert.ok(h.fx('d5').sulfurMark>h.g.ply);assert.ok(h.fx('d5').silence>h.g.turns[h.enemy])}],
 ['uriel','sulfur','7k/8/8/3pn3/8/3N4/8/K7','d4','d4','h8','h8',h=>{h.typed('d3','demon');h.g.team[h.c].sulfur=3;h.patch('d5',{sulfurMark:5,sulfurOwner:h.c})},h=>{assert.equal(h.piece('d5'),undefined);assert.ok(h.stunned('e5'));assert.equal(h.g.team[h.c].sulfur,0)}],
 ['brysko','deadhand','7k/8/8/3np3/8/3R4/8/K7','d3','d5','d3','e5',null,h=>{assert.ok(h.fx('d5').silence>h.g.turns[h.enemy]);assert.ok(h.fx('e5').silence>h.g.turns[h.enemy])}],
 ['brysko','takedown','7k/8/8/3np3/8/3N4/3R4/K7','d5','e5','d5','d5',h=>{h.typed('d3','laika');h.patch('d5',{shield:true,shieldUntil:20})},h=>{assert.equal(h.fx('d5').laikaLink,h.id('e5'));h.mv('h8','g8');h.mv('d3','e5');assert.ok(h.stunned('d5'));assert.equal(h.fx('d5').shield,undefined)}],
 ['brysko','corebreaker','7k/8/8/3np3/8/3R4/8/K7','d3','d5','d3','h8',null,h=>{assert.equal(h.kind('d5'),'oversphere');assert.ok(h.fx('e5').silence>h.g.turns[h.enemy]);assert.equal(h.g.fx[h.id('d5')].expires,4)}],
];
for(const [frame,spell,board,from,to,badFrom,badTo,setup,expect] of cases)for(const c of ['w','b'])test(frame+' / '+spell+' / '+c,async()=>{
 const build=()=>{const h=fixture(frame,board,c);setup?.(h);return h};
 const h=build(),{g,sq}=h,slot=g.slots[c][spell],spec=E.FRAMES[frame].spells.find(s=>s.id===spell);
 g.seen=new Map([[E.privateRepetitionKey(g),1]]);const initial=encodeCanonical(g);
 const before=E.snapshot(g);assert.equal(E.playSpell(g,spell,sq(badFrom),sq(badTo)),false,'wrong geometry or target');assert.deepEqual(E.snapshot(g),before,'invalid cast mutated state');
 assert.ok(E.spellActions(g,spell,sq(from)).some(a=>a.to===sq(to)),'positive selector');
 assert.deepEqual(E.snapshot(g),before,'selection mutated state');
 for(const exhausted of [true,false]){
  const trial=build(),s=trial.g.slots[c][spell];
  if(exhausted)s.remaining=0;else {s.readyAt=8;s.unlockAt=8}
  const prior=E.snapshot(trial.g);assert.equal(E.playSpell(trial.g,spell,trial.sq(from),trial.sq(to)),false,exhausted?'empty charges':'unlock/cooldown');
  assert.deepEqual(E.snapshot(trial.g),prior);
 }
 assert.ok(E.playSpell(g,spell,sq(from),sq(to)),'cast');
 assert.equal(g.chess.turn(),h.enemy);assert.equal(g.ply,1);assert.equal(slot.remaining,spec.uses-1);assert.equal(slot.readyAt,spec.cd+1);
 assert.equal(E.isCheck(g,c),false,'own royal safety');
 const after=encodeCanonical(g),intent={kind:'spell',spellId:spell,from:sq(from),to:sq(to)};
 const applied=await applyIntent(decodeCanonical(initial),{seat:c,expectedSeq:0,actionId:'audit-r3-'+frame+'-'+spell+'-'+c,intent});assert.ok(applied.ok,applied.code);assert.equal(encodeCanonical(applied.state),after);assert.equal(encodeCanonical(await replayJournal(initial,[applied.entry])),after);assert.equal(encodeCanonical(decodeCanonical(after)),after);
 expect(h);
});
assert.equal(cases.length,30);
import {attacked,boardMap} from '../public/echiquier/terrain.mjs';
for(const c of ['w','b'])test('Razorwing obeys Warcry range in movement and attack map / '+c,()=>{
 const h=fixture('titania','8/7k/8/3r4/3Q4/8/8/K7',c,'valkyr'),{g,sq}=h;
 assert.ok(E.playSpell(g,'razorwing',sq('d4')));
 assert.ok(attacked(g,boardMap(g.chess),sq('e6'),c,undefined,sq('d4')));
 assert.ok(E.playSpell(g,'warcry',sq('d5')));
 assert.ok(h.fx('d4').razor>g.ply);
 assert.ok(h.fx('d4').slow>g.turns[c]);
 assert.equal(h.can('d4','e6'),false,'range-one hybrid must lose knight jumps');
 assert.equal(attacked(g,boardMap(g.chess),sq('e6'),c,undefined,sq('d4')),false,'range-one hybrid must not attack knight squares');
 assert.ok(h.can('d4','e4'),'king step preserved');
 assert.ok(attacked(g,boardMap(g.chess),sq('e4'),c,undefined,sq('d4')));
});
for(const c of ['w','b']){
 test('Gauss battery: move reduces active cooldown but not unlock / '+c,()=>{
  const h=fixture('gauss','7k/8/8/8/8/8/8/R3K3',c,'volt',{rapid:false}),s=h.g.slots[c];
  s.sonic.readyAt=8;const unlock=s.redline.unlockAt;h.mv('a1','a5');
  assert.equal(s.sonic.readyAt,7);assert.equal(s.redline.unlockAt,unlock);assert.equal(s.redline.readyAt,unlock);
 });
 test('Wukong Immortel: original identity restored after landed capture / '+c,()=>{
  const h=fixture('wukong','7k/8/8/3r4/8/3Q4/8/4K3',c);h.typed('d3','twin');const id=h.id('d3');
  h.mv('e1','f1');h.mv('d5','d3');
  assert.equal(h.piece('d3').color,h.enemy);
  const restored=Object.entries(h.g.ids).find(([s,i])=>i===id);assert.ok(restored);assert.notEqual(restored[0],h.sq('d3'));assert.equal(h.g.fx[id].twin,true);assert.equal(h.g.team[c].immortalUsed,true);assert.equal(h.g.grave[c].length,0);
 });
 test('Titania levitation moves but cannot attack through allied pawn / '+c,()=>{
  const h=fixture('titania','7k/8/8/8/8/2n5/1P6/B3K3',c);
  assert.equal(h.can('a1','c3'),false);assert.equal(attacked(h.g,boardMap(h.g.chess),h.sq('c3'),c,undefined,h.sq('a1')),false);
  const open=fixture('titania','7k/8/8/8/8/8/1P6/B3K3',c);assert.ok(open.can('a1','c3'));
 });
 test('Kullervo thirst only actual capture of non-pawn / '+c,()=>{
  for(const [target,expected] of [['n',7],['p',8]]){
   const h=fixture('kullervo','7k/8/8/8/3'+target+'4/1N6/8/K7',c);h.g.slots[c].wrath.readyAt=8;h.mv('b3','d4');assert.equal(h.g.slots[c].wrath.readyAt,expected);
  }
  const h=fixture('kullervo','7k/8/8/8/3n4/1N6/8/K7',c,'rhino');h.g.slots[c].wrath.readyAt=8;h.patch('d4',{shield:true,shieldUntil:10});h.mv('b3','d4');assert.equal(h.g.slots[c].wrath.readyAt,8);
 });
 test('Caliban Adaptation grants protection only from captured type / '+c,()=>{
  const h=fixture('caliban','7k/8/3r4/8/3P4/3B4/8/K7',c);h.typed('d3','sentient');
  h.mv('a1','b1');h.mv('d6','d4');
  assert.equal(h.g.team[c].adaptKind,'r');h.mv('b1','a1');assert.equal(h.can('d4','d3'),false);
 });
 test('Yareli passive: dissipation unlocks allies for traps and aura, but not Riptide / '+c,()=>{
  const h=fixture('yareli','7k/8/8/3r4/8/3Q4/8/K7',c);h.typed('d3','merulina');
  h.mv('a1','b1');h.mv('d5','d3');
  assert.equal(h.kind('d3'),'n');assert.equal(h.g.team[c].merulinaDissipated,true);
  assert.equal(E.spellActions(h.g,'riptide').length,0);assert.ok(E.spellActions(h.g,'aquablades',h.sq('d3')).length);
 });
 test('Jade fury bypasses absorbed shield, not absolute Defy / '+c,()=>{
  for(const [effect,allowed] of [[{shield:true,shieldUntil:20},true],[{defy:20},false]]){
   const h=fixture('jade','7k/8/8/3b4/2Q5/2N5/8/K7',c);h.typed('c4','seraph');h.g.team[c].jadeSong='fury';h.patch('d5',effect);assert.equal(h.can('c3','d5'),allowed);
   if(allowed){h.mv('c3','d5');assert.equal(h.piece('d5').color,c);}
  }
 });
 test('Oraxia edge passive: long-range capture forbidden, near capture allowed / '+c,()=>{
  const h=fixture('oraxia','7k/8/8/R6r/8/8/R7/K7',c);h.typed('a5','weaver');h.mv('a2','b2');assert.equal(h.can('h5','a5'),false);
  const near=fixture('oraxia','7k/8/8/R1r5/8/8/R7/K7',c);near.typed('a5','weaver');near.mv('a2','b2');assert.ok(near.can('c5','a5'));
 });
 test('Uriel Pacte: cap sulfur, CD refund and accelerated T10 / '+c,()=>{
  const h=fixture('uriel','7k/8/8/5p2/8/3N4/8/K7',c,'volt',{rapid:false});h.typed('d3','demon');h.g.team[c].sulfur=3;h.g.turns[c]=8;
  const sp=E.FRAMES.uriel.spells[2];assert.equal(E.info(h.g,sp).wait,1);h.g.turns[c]=9;assert.equal(E.info(h.g,sp).wait,0);
  h.g.slots[c].infernalis.readyAt=14;h.mv('d3','f5');assert.equal(h.g.team[c].sulfur,3);assert.equal(h.g.slots[c].infernalis.readyAt,13);
 });
 test('Brysko passive: capture another ally resets Takedown but preserves unlock / '+c,()=>{
  const h=fixture('brysko','7k/8/8/3r4/8/3B4/2N5/K7',c,'volt',{rapid:false});h.typed('c2','laika');const slot=h.g.slots[c].takedown;slot.readyAt=10;const gate=slot.unlockAt;h.mv('a1','b1');h.mv('d5','d3');assert.equal(slot.readyAt,gate);assert.equal(slot.unlockAt,gate);
 });
 test('Caliban Progeny reanimates original ID; no buff alternative / '+c,()=>{
  const h=fixture('caliban','7k/8/8/3r4/8/3B1B2/8/K7',c);h.typed('d3','sentient');h.typed('f3','sentient');const lost=h.id('d3');h.mv('a1','b1');h.mv('d5','d3');assert.equal(h.g.grave[c].at(-1).id,lost);
  assert.equal(E.spellActions(h.g,'progeny',h.sq('f3')).length,0);assert.ok(E.playSpell(h.g,'progeny',h.sq('c1')));assert.equal(h.id('c1'),lost);assert.equal(h.kind('c1'),'sentient');
 });
 test('Brysko Core Breaker requires both endpoints outside Rift from actual Banish / '+c,()=>{
  for(const where of ['d3','d5']){
   const h=fixture('brysko','7k/8/8/3np3/8/3R4/8/K7',c,'limbo');
   h.mv('a1','b1');assert.ok(E.playSpell(h.g,'banish',h.sq(where)));const before=E.snapshot(h.g);
   assert.equal(E.playSpell(h.g,'corebreaker',h.sq('d3'),h.sq('d5')),false);assert.deepEqual(E.snapshot(h.g),before);
  }
 });
}
for(const c of ['w','b'])test('Razorwing + Ophanim: transformed queen obeys explicit range cap / '+c,()=>{
 const h=fixture('titania','8/7k/3q4/8/3Q4/8/8/K7',c,'jade'),{g,sq}=h;
 h.typed('d6','seraph');
 assert.ok(E.playSpell(g,'razorwing',sq('d4')));
 assert.ok(attacked(g,boardMap(g.chess),sq('f5'),c,undefined,sq('d4')));
 assert.ok(E.playSpell(g,'ophanim',sq('d6'),sq('d3')));
 assert.ok(h.fx('d4').slow>g.turns[c]);
 assert.equal(h.can('d4','f5'),false);
 assert.equal(attacked(g,boardMap(g.chess),sq('f5'),c,undefined,sq('d4')),false);
 // Current product keeps transformation when stripping; purge semantics are separately on HOLD.
 assert.ok(h.can('d4','e4'));
});
for(const c of ['w','b']){
 test('Kullervo Curse: captured lower value freezes higher; shield hit does not trigger / '+c,()=>{
  for(const shield of [false,true]){
   const h=fixture('kullervo','7k/8/3n1r2/8/3R4/8/8/K7',c);if(shield)h.patch('d6',{shield:true,shieldUntil:20});
   assert.ok(E.playSpell(h.g,'curse',h.sq('d6'),h.sq('f6')));h.mv('h8','g8');h.mv('d4','d6');
   assert.equal(h.stunned('f6'),!shield);assert.equal(h.piece('f6').type,'r');
  }
 });
 test('Caliban Fusion: pawn branch and royal on line rejects without mutation / '+c,()=>{
  const h=fixture('caliban','7k/8/8/3p4/8/8/3B4/K7',c);h.typed('d2','sentient');h.patch('d5',{shield:true,shieldUntil:20});
  assert.ok(E.playSpell(h.g,'fusionstrike',h.sq('d2'),h.sq('d5')));assert.equal(h.piece('d5'),undefined);
  const x=fixture('caliban','3k4/8/8/3p4/8/8/3B4/K7',c);x.typed('d2','sentient');const before=E.snapshot(x.g);assert.equal(E.playSpell(x.g,'fusionstrike',x.sq('d2'),x.sq('d5')),false);assert.deepEqual(E.snapshot(x.g),before);
 });
 test('Oraxia Mercy: restrained rook stripped and frozen, unrestrained minor not targetable / '+c,()=>{
  const h=fixture('oraxia','7k/8/8/4r3/8/3R4/8/K7',c);h.typed('d3','weaver');h.patch('e5',{silence:1,shield:true,shieldUntil:20});
  assert.ok(E.playSpell(h.g,'mercy',h.sq('mercy:d3:e5'),h.sq('d5')));assert.equal(h.piece('e5').type,'r');assert.equal(h.fx('e5').shield,undefined);assert.ok(h.stunned('e5'));
  const x=fixture('oraxia','7k/8/8/4n3/8/3R4/8/K7',c);x.typed('d3','weaver');assert.equal(E.playSpell(x.g,'mercy',x.sq('mercy:d3:e5'),x.sq('d5')),false);
 });
 test('Uriel Remedium: original captured demon identity and name / '+c,()=>{
  const h=fixture('uriel','7k/8/8/3r4/8/3N1N2/8/K7',c);h.typed('d3','demon');h.patch('d3',{demonName:'Catenach'});h.typed('f3','demon');const lost=h.id('d3');h.mv('a1','b1');h.mv('d5','d3');
  assert.ok(E.playSpell(h.g,'remedium',h.sq('c1')));assert.equal(h.id('c1'),lost);assert.equal(h.kind('c1'),'demon');assert.equal(h.fx('c1').demonName,'Catenach');
 });
 test('Brysko explicit recall and pending auto recall cannot duplicate Laika / '+c,()=>{
  const h=fixture('brysko','7k/8/8/3r4/8/3N4/8/K7',c);h.typed('d3','laika');const lost=h.id('d3');h.mv('a1','b1');h.mv('d5','d3');assert.ok(h.g.team[c].laikaPending>0);
  assert.ok(E.playSpell(h.g,'takedown',h.sq('summon:c1:c1'),h.sq('c1')));assert.equal(h.id('c1'),lost);assert.equal(h.g.team[c].laikaPending,0);h.mv('h8','g8');h.mv('b1','a1');
  assert.equal(Object.keys(h.g.ids).filter(s=>h.g.fx[h.g.ids[s]]?.special==='laika').length,1);
 });
}
