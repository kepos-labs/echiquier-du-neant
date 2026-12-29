import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal} from '../public/echiquier/match-codec.mjs';
const flip=board=>board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const build=(frame,board,c,op='volt',rapid=true)=>{
 const w=c==='w',enemy=w?'b':'w',sq=s=>w?s:s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
 const g=E.newGame(w?frame:op,w?op:frame,(w?board:flip(board))+' '+c+' - - 0 1',{rapid,seed:9});
 const id=s=>g.ids[sq(s)],p=s=>g.chess.get(sq(s)),fx=s=>g.fx[id(s)]||{},tile=s=>g.terrain[sq(s)],slot=s=>g.slots[c][s];
 const patch=(s,data)=>g.fx[id(s)]={...fx(s),...data},terrain=(s,data)=>g.terrain[sq(s)]={owner:enemy,until:g.ply+20,...data};
 const can=(a,b)=>E.normalMoves(g,sq(a)).some(m=>m.to===sq(b)),mv=(a,b)=>assert.ok(E.playMove(g,sq(a),sq(b)),a+'→'+b);
 const stunned=s=>E.stunnedAt(g,sq(s)),silenced=s=>fx(s).silence>g.turns[enemy];
 return {g,c,enemy,sq,id,p,fx,tile,slot,patch,terrain,can,mv,stunned,silenced};
};
const cases=[
 ['lavos','ophidian','8/7k/5n2/7P/3B4/8/8/K7','d4','f6','d4','e7',h=>h.slot('vial').readyAt=7,h=>{assert.ok(h.silenced('f6'));assert.equal(h.slot('vial').readyAt,6);assert.equal(h.p('f6').type,'n');assert.equal(h.can('f6','h5'),false);assert.equal(h.can('f6','e8'),true)}],
 ['lavos','vial','7k/8/8/8/r2R4/8/8/7K','d4','f4','d4','f5',null,h=>{assert.equal(h.p('f4').color,h.c);assert.equal(h.tile('d4').kind,'alchemical');assert.equal(h.tile('e4').kind,'alchemical');h.mv('a4','f4');assert.equal(h.p('d4').color,h.enemy);assert.equal(h.p('f4').color,h.c)}],
 ['lavos','probe','7k/8/3n4/3p4/3R4/8/8/K7','mode:file','d4','mode:file','h4',h=>{h.slot('ophidian').remaining=0;h.slot('vial').readyAt=8},h=>{assert.equal(h.p('d7').type,'n');assert.equal(h.p('d6').type,'p');assert.equal(h.p('d5'),undefined);assert.equal(h.slot('vial').readyAt,1);assert.equal(h.slot('ophidian').remaining,1)}],
 ['gara','splinter','7k/4r3/8/3p4/4R3/8/8/K7','e4','e4','a1','a1',null,h=>{assert.equal(h.fx('e4').splinter,4);assert.equal(h.can('d5','e4'),false);assert.equal(h.can('e7','e4'),true)}],
 ['gara','vitrify','7k/8/2r5/8/3R4/8/8/K7','c4','e4','c4','f4',null,h=>{for(const t of ['c4','e4'])assert.equal(h.tile(t).kind,'glass');assert.equal(h.can('c6','c3'),false);assert.equal(h.can('c6','c5'),true)}],
 ['gara','shatter','7k/8/8/2p1n3/3R4/8/8/K7','c5','c5','h8','h8',h=>{for(const t of ['c4','e4'])h.terrain(t,{kind:'glass',owner:h.c})},h=>{assert.equal(h.p('c5'),undefined);assert.ok(h.stunned('e5'));assert.equal(h.tile('c4'),undefined);assert.equal(h.tile('e4'),undefined)}],
 ['nezha','firewalker','7k/8/8/8/r2R4/8/8/7K','d4','f4','d4','f5',null,h=>{assert.equal(h.p('f4').color,h.c);assert.equal(h.tile('d4').kind,'fire');assert.equal(h.tile('e4').kind,'fire');assert.equal(h.can('a4','f4'),false);assert.equal(h.can('a4','c4'),true)}],
 ['nezha','chakram','7k/8/3n4/8/3R4/8/8/K7','chakra:d4:d6','e6','chakra:d4:d6','f6',null,h=>{assert.equal(h.p('e6').type,'r');assert.equal(h.p('d6').color,h.enemy);assert.ok(h.silenced('d6'));assert.equal(h.p('d4'),undefined)}],
 ['nezha','halo','7k/8/3r4/8/3R4/8/8/K7','d4','d4','a1','a1',null,h=>{assert.equal(h.fx('d4').halo,true);h.mv('d6','d4');assert.equal(h.p('d4').color,h.c);assert.equal(h.p('d6').color,h.enemy);assert.equal(h.fx('d4').halo,undefined);assert.ok(h.stunned('d6'))}],
 ['baruuk','elude','7k/4r3/5n2/8/4R3/8/8/K7','e4','e4','a1','a1',null,h=>{assert.equal(h.g.team[h.c].restraint,3);assert.equal(h.fx('e4').elude,4);assert.equal(h.can('f6','e4'),false);assert.equal(h.can('e7','e4'),true)}],
 ['baruuk','lull','7k/8/8/3n4/2pR4/8/8/K7','d4','d4','a1','a1',null,h=>{assert.equal(h.g.team[h.c].restraint,2);assert.ok(h.stunned('d5'));assert.ok(h.stunned('c4'));assert.equal(E.normalMoves(h.g,h.sq('d5')).length,0)}],
 ['baruuk','serenestorm','7k/8/8/3n4/3R4/8/8/K7','d4','d5','d4','c4',h=>h.g.team[h.c].restraint=0,h=>{assert.equal(h.p('d7').type,'n');assert.equal(h.p('d5'),undefined);assert.equal(h.g.team[h.c].restraint,0)}],
];
const expected=E.FRAME_TIERS[2].keys.filter(f=>['lavos','gara','nezha','baruuk'].includes(f)).flatMap(f=>E.FRAMES[f].spells.map(sp=>f+':'+sp.id));
assert.deepEqual(cases.map(([f,id])=>f+':'+id),expected);
for(const [frame,spell,board,from,to,badFrom,badTo,setup,expect] of cases)for(const c of ['w','b'])test(frame+':'+spell+' / '+c,async()=>{
 const make=(rapid=true)=>{const h=build(frame,board,c,'volt',rapid);setup?.(h);return h};
 const h=make(),{g,sq,slot}=h,sp=E.FRAMES[frame].spells.find(x=>x.id===spell);
 g.seen=new Map([[E.privateRepetitionKey(g),1]]);const initial=encodeCanonical(g);
 const before=E.snapshot(g);assert.equal(E.playSpell(g,spell,sq(badFrom),sq(badTo)),false);assert.deepEqual(E.snapshot(g),before);
 assert.ok(E.spellActions(g,spell,sq(from)).some(a=>a.to===sq(to)));assert.deepEqual(E.snapshot(g),before);
 for(const gate of ['charge','cooldown','silence','standard unlock']){
  const trial=make(gate!=='standard unlock'),t=trial.slot(spell);
  if(gate==='charge')t.remaining=0;else if(gate==='cooldown')t.readyAt=8;else if(gate==='silence')trial.g.team[c].abilitiesDisabled=1;
  const snapshot=E.snapshot(trial.g);assert.equal(E.playSpell(trial.g,spell,trial.sq(from),trial.sq(to)),false,gate);assert.deepEqual(E.snapshot(trial.g),snapshot);
 }
 assert.ok(E.playSpell(g,spell,sq(from),sq(to)),spell+' cast');
 assert.equal(g.chess.turn(),h.enemy);assert.equal(g.ply,1);assert.equal(slot(spell).remaining,sp.uses-1);assert.equal(slot(spell).readyAt,sp.cd+1);assert.equal(E.isCheck(g,c),false);
 const final=encodeCanonical(g),intent={kind:'spell',spellId:spell,from:sq(from),to:sq(to)},result=await applyIntent(decodeCanonical(initial),{seat:c,expectedSeq:0,actionId:frame+'-'+spell+'-'+c,intent});
 assert.ok(result.ok,result.code);assert.equal(encodeCanonical(result.state),final);assert.equal(encodeCanonical(await replayJournal(initial,[result.entry])),final);
 expect(h);
});
for(const c of ['w','b']){
 test('Lavos rank Probe alternative and no royal on affected line / '+c,()=>{
  const h=build('lavos','7k/8/8/8/2Rn4/8/8/K7',c);assert.ok(E.playSpell(h.g,'probe',h.sq('mode:rank'),h.sq('d4')));assert.equal(h.p('d5').type,'n');assert.equal(h.p('d4'),undefined);
  const x=build('lavos','7k/8/8/8/2Rn3k/8/8/K7'.replace('7k','8'),c);assert.equal(E.spellActions(x.g,'probe',x.sq('mode:rank')).some(a=>a.to===x.sq('d4')),false);
 });
 test('Gara Shatter virtual cut and one wall set cap / '+c,()=>{
  const h=build('gara','7k/8/8/3p4/3R4/8/8/K7',c);assert.ok(E.playSpell(h.g,'shatter',h.sq('cut:d4:d5'),h.sq('d5')));assert.equal(h.p('d5'),undefined);
  const x=build('gara','7k/8/8/8/3R4/8/8/K7',c);x.terrain('g5',{kind:'glass',owner:c});assert.equal(E.spellActions(x.g,'vitrify').length,0);
 });
 test('Nezha ordinary pawn double step creates fire, immune own travel / '+c,()=>{
  const h=build('nezha','7k/8/8/8/8/8/4P3/K7',c);h.mv('e2','e4');assert.equal(h.tile('e3').kind,'fire');
  const x=build('nezha','7k/8/8/8/3R4/8/8/K7',c,'ember');x.terrain('d5',{kind:'fire'});assert.equal(x.can('d4','d6'),true);
 });
 test('Baruuk storm gated by restraint, immobilizes blocked enemy; Lull ignores real immunity / '+c,()=>{
  const h=build('baruuk','7k/3p4/8/3n4/3R4/8/8/K7',c);assert.equal(E.spellActions(h.g,'serenestorm').length,0);h.g.team[c].restraint=0;assert.ok(E.playSpell(h.g,'serenestorm',h.sq('d4'),h.sq('d5')));assert.equal(h.p('d6').type,'n');assert.ok(h.stunned('d6'));
  const x=build('baruuk','7k/8/8/3n4/2pR4/8/8/K7',c,'ember');x.g.team[x.enemy].immolationId=x.id('d5');assert.ok(E.playSpell(x.g,'lull',x.sq('d4')));assert.equal(x.g.team[c].restraint,3);assert.equal(x.stunned('d5'),false);assert.ok(x.stunned('c4'));
 });
}
