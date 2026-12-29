import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';

// Coordinates in independent fixtures use White's view. Every scenario runs with actual color reversal.
const other=c=>c==='w'?'b':'w';
const mirror=(s,c)=>c==='w'?s:s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
const fen=(pieces,c)=>Array.from({length:8},(_,i)=>{let r='',z=0;for(const f of 'abcdefgh'){const s=f+(8-i),p=pieces[mirror(s,c)];if(p){if(z)r+=z;z=0;r+=c==='w'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase();}else z++;}return r+(z||'');}).join('/')+' '+c+' - - 0 1';
function lab(frame,c,pieces,enemy='volt',rapid=true){return E.newGame(c==='w'?frame:enemy,c==='b'?frame:enemy,fen({a1:'K',h8:'k',...pieces},c),{rapid,seed:9});}
const cases=[];
function ability(frame,id,pieces,from,to,check,{setup=()=>{},bad=[],enemy='volt',cdAdjust=()=>0}={}){cases.push({frame,id,pieces,from,to,check,setup,bad,enemy,cdAdjust});}
const live=(x,g)=>assert.ok(x>g.ply);
const on=(g,s,c)=>g.fx[g.ids[mirror(s,c)]]||{};
const piece=(g,s,c)=>g.chess.get(mirror(s,c));
const is=(g,s,c,k,side=c)=>assert.deepEqual(piece(g,s,c),{type:k,color:side});
const can=(g,c,a,b)=>E.normalMoves(g,mirror(a,c)).some(x=>x.to===mirror(b,c));
const mark=(g,s,c,data)=>g.fx[g.ids[mirror(s,c)]]={...on(g,s,c),...data};
const move=(g,c,a,b)=>assert.ok(E.playMove(g,mirror(a,c),mirror(b,c)),`${a}-${b}`);
const spell=(g,c,id,a,b=a)=>assert.ok(E.playSpell(g,id,mirror(a,c),mirror(b,c)),`${id}:${a}-${b}`);
const terrain=(g,c,s,data)=>g.terrain[mirror(s,c)]=data;
const token=(g,c,s,k)=>mark(g,s,c,{token:k,expires:g.ply+10});

ability('dante','lightverse',{d4:'N',f5:'n',d6:'r'},'d4','d4',(g,c)=>{live(on(g,'d4',c).guard,g);assert.equal(can(g,c,'f5','d4'),false);assert.equal(can(g,c,'d6','d4'),true);assert.equal(g.team[c].lastVerse,'light');},{bad:[['a1','a1'],['f5','f5']]});
ability('dante','darkverse',{d4:'R',d6:'r',f5:'n'},'d6','d6',(g,c)=>{assert.equal(can(g,c,'d6','d3'),false);assert.equal(can(g,c,'d6','d4'),true);assert.equal(g.team[c].lastVerse,'dark');},{bad:[['h8','h8'],['d4','d4']]});
ability('dante','finalverse',{d4:'R',d6:'r',e3:'P',f5:'n'},'d4','e3',(g,c)=>{live(on(g,'d4',c).triumph,g);live(on(g,'e3',c).triumph,g);assert.equal(can(g,c,'f5','d4'),false);assert.equal(can(g,c,'d6','d4'),true);},{setup:(g,c)=>g.team[c].lastVerse='light',bad:[['a1','d4'],['d4','d6']]});
ability('garuda','mirror',{d4:'R',d6:'r',e3:'b'},'d4','d5',(g,c)=>{is(g,'d5',c,'r');live(on(g,'d5',c).frontGuard,g);assert.equal(can(g,c,'d6','d5'),false);},{bad:[['d4','d3'],['d4','d6'],['d4','e4']]});
ability('garuda','bloodletting',{a2:'P',d4:'N'},'blood:a2:d4','f5',(g,c)=>{assert.equal(piece(g,'a2',c),undefined);is(g,'f5',c,'n');},{bad:[['blood:a2:d4','f4'],['blood:d4:a2','a3']]});
ability('garuda','talons',{d4:'R',d6:'r'},'d6','d6',(g,c)=>{live(on(g,'d6',c).talons,g);assert.equal(can(g,c,'d6','d5'),false);assert.equal(can(g,c,'d6','e6'),true);},{bad:[['h8','h8'],['d4','d4']]});
ability('hildryn','balefire',{d4:'R',d6:'n'},'d4','d6',(g,c)=>{is(g,'d7',c,'n',other(c));assert.equal(piece(g,'d6',c),undefined);},{bad:[['d4','h8'],['d4','e5']]});
ability('hildryn','pillage',{d4:'R',d6:'r'},'d4','d6',(g,c)=>{assert.equal(on(g,'d6',c).shield,undefined);live(on(g,'d4',c).pillageHeavy,g);assert.equal(can(g,c,'d6','d4'),false);},{setup:(g,c)=>mark(g,'d6',c,{shield:true,shieldUntil:10}),bad:[['a1','d6'],['d4','h8']]});
ability('hildryn','aegis',{d4:'R',d6:'n',f4:'r'},'d4','d4',(g,c)=>{live(on(g,'d4',c).defy,g);assert.equal(E.normalMoves(g,mirror('d6',c)).length,0);assert.equal(can(g,c,'f4','d4'),false);},{bad:[['a1','a1'],['d6','d6']]});
ability('revenant','thrall',{d4:'R',d5:'p',d7:'b'},'d5','d5',(g,c)=>{live(on(g,'d5',c).thrall,g);move(g,c,'h8','g8');assert.equal(can(g,c,'d4','d6'),true);assert.equal(can(g,c,'d4','d7'),false);move(g,c,'d4','d6');is(g,'d5',c,'p',other(c));},{bad:[['d7','d7'],['d4','d4']]});
ability('revenant','reave',{d4:'R',d5:'p'},'d4','d6',(g,c)=>{is(g,'d6',c,'r');is(g,'d5',c,'p',other(c));assert.ok(on(g,'d5',c).silence>g.turns[other(c)]);},{bad:[['d4','d7'],['d4','b4']]});
ability('revenant','danse',{d4:'R',d5:'p',e4:'n',f4:'r'},'d4','d4',(g,c)=>{assert.equal(piece(g,'d5',c),undefined);is(g,'f4',c,'n',other(c));is(g,'g4',c,'r',other(c));},{setup:(g,c)=>terrain(g,c,'d6',{kind:'wall',owner:other(c),until:10}),bad:[['a1','a1'],['d5','d5']]});
ability('inaros','desiccate',{d4:'R',c5:'p',d5:'n',e5:'p',e3:'n'},'d4','d4',(g,c)=>{for(const t of ['c5','d5','e5'])assert.ok(on(g,t,c).silence>g.turns[other(c)]);assert.equal(on(g,'e3',c).silence,undefined);},{bad:[['a1','a1'],['d5','d5']]});
ability('inaros','devour',{d4:'R',d6:'n'},'d4','d6',(g,c)=>{is(g,'d5',c,'n',other(c));assert.ok(E.stunnedAt(g,mirror('d5',c)));},{bad:[['d4','d4'],['d4','h8']]});
ability('inaros','sandstorm',{d4:'R',d5:'n'},'d4','d4',(g,c)=>{const expected=c==='w'?'e5':'c5';is(g,expected,c,'n',other(c));assert.ok(E.stunnedAt(g,mirror(expected,c)));},{bad:[['a1','a1'],['d5','d5']]});
ability('narin','neote',{d3:'R',d5:'n'},'d3','d4',(g,c)=>{is(g,'d4',c,'r');live(on(g,'d5',c).givre,g);assert.equal(on(g,'d5',c).shield,undefined);assert.equal(g.team[c].ice,1);},{setup:(g,c)=>mark(g,'d5',c,{shield:true,shieldUntil:10}),bad:[['d3','d2'],['d3','d5']]});
ability('narin','naraemagi',{d3:'R',d5:'n',f4:'P'},'d3','d5',(g,c)=>{assert.equal(on(g,'d3',c).shield,true);assert.equal(on(g,'f4',c).shield,undefined);assert.equal(on(g,'d5',c).givre,undefined);assert.equal(g.team[c].ice,1);},{setup:(g,c)=>{mark(g,'d5',c,{givre:10,givreOwner:c});mark(g,'f4',c,{shield:true,shieldUntil:10});},bad:[['d3','f4'],['a1','d5']]});
ability('narin','hakchum',{d3:'R',e5:'n',d5:'b'},'frost:d3:d4','e5',(g,c)=>{is(g,'d4',c,'r');assert.equal(piece(g,'e5',c),undefined);assert.ok(E.stunnedAt(g,mirror('d5',c)));assert.equal(g.team[c].ice,0);},{setup:(g,c)=>{g.team[c].ice=3;mark(g,'e5',c,{givre:10,givreOwner:c});},bad:[['frost:d3:d4','d5'],['frost:d3:d4','d4']]});
ability('citrine','fractured',{d3:'R',c4:'n',d4:'p'},'d3','d3',(g,c)=>{live(on(g,'c4',c).crystalUntil,g);assert.equal(on(g,'c4',c).shield,undefined);is(g,'d5',c,'p',other(c));},{setup:(g,c)=>mark(g,'c4',c,{shield:true,shieldUntil:10}),bad:[['a1','a1'],['c4','c4']]});
ability('citrine','prismgem',{d3:'R',d5:'n'},'d4','d4',(g,c)=>{assert.equal(E.logicalPiece(g,mirror('d4',c)).kind,'prism');move(g,c,'h8','g8');assert.equal(E.spellActions(g,'prismgem').length,0);},{bad:[['d3','d3'],['h8','h8']]});
ability('citrine','crystallize',{d2:'R',c4:'n',d4:'p',e4:'n'},'d2','d4',(g,c)=>{assert.equal(g.team[c].shards,0);for(const t of ['c4','d4','e4']){live(on(g,t,c).crystalUntil,g);assert.ok(E.stunnedAt(g,mirror(t,c)));}assert.equal(on(g,'c4',c).shield,undefined);},{setup:(g,c)=>{g.team[c].shards=3;mark(g,'c4',c,{shield:true,shieldUntil:10});},bad:[['a1','d4'],['d2','h8']]});
ability('hydroid','tempest',{d3:'R',e6:'r'},'d4','e4',(g,c)=>{assert.equal(g.terrain[mirror('d4',c)].kind,'flood');assert.equal(g.terrain[mirror('e4',c)].kind,'flood');move(g,c,'e6','e4');assert.ok(on(g,'e4',c).floodSlow>g.turns[other(c)]);assert.equal(on(g,'e4',c).shield,undefined);},{setup:(g,c)=>mark(g,'e6',c,{shield:true,shieldUntil:10}),bad:[['d4','f4'],['d4','d3']]});
ability('hydroid','tidalsurge',{d3:'R',d6:'n'},'d3','d5',(g,c)=>{is(g,'d5',c,'r');is(g,'d7',c,'n',other(c));for(const t of ['d3','d4'])assert.equal(g.terrain[mirror(t,c)].kind,'flood');},{bad:[['d3','e5'],['d3','d6']]});
ability('hydroid','tentacledeluge',{d3:'R',d5:'p',e5:'p'},'d4','d4',(g,c)=>{assert.equal(piece(g,'d5',c),undefined);is(g,'e5',c,'p',other(c));assert.ok(E.stunnedAt(g,mirror('e5',c)));},{setup:(g,c)=>terrain(g,c,'d5',{kind:'flood',owner:c,until:10}),bad:[['a1','a1'],['a4','a4']]});
ability('octavia','mallet',{d3:'R',e6:'r'},'d4','d4',(g,c)=>{assert.equal(E.logicalPiece(g,mirror('d4',c)).kind,'mallet');move(g,c,'e6','e4');assert.ok(on(g,'e4',c).silence>g.turns[other(c)]);},{bad:[['d3','d3'],['h8','h8']]});
ability('octavia','resonator',{d3:'R',a2:'N',a6:'n'},'a2','a4',(g,c)=>{assert.equal(E.logicalPiece(g,mirror('a4',c)).kind,'mallet');is(g,'a5',c,'n',other(c));},{setup:(g,c)=>token(g,c,'a2','mallet'),bad:[['d3','d5'],['a2','a5']]});
ability('octavia','amp',{d4:'N',d6:'r'},'d4','d4',(g,c)=>{assert.equal(can(g,c,'d6','d4'),false);live(g.team[c].ampliUntil,g);},{setup:(g,c)=>token(g,c,'d4','mallet'),bad:[['e4','e4'],['a1','a1']]});
ability('qorvex','chyrinka',{d3:'R',e5:'n'},'d5','d5',(g,c)=>{assert.equal(g.terrain[mirror('d5',c)].kind,'pillar');live(on(g,'e5',c).radiationUntil,g);},{bad:[['d3','d3'],['h8','h8']]});
ability('qorvex','containment',{d3:'R',c5:'n',e5:'n'},'d3','d4',(g,c)=>{is(g,'d5',c,'n',other(c));assert.equal(piece(g,'c5',c),undefined);is(g,'e5',c,'n',other(c));live(on(g,'d5',c).radiationUntil,g);},{bad:[['d3','e4'],['d3','d2']]});
ability('qorvex','crucible',{d3:'R',e5:'p'},'creuset:d3:d4','e5',(g,c)=>{assert.equal(piece(g,'e5',c),undefined);},{setup:(g,c)=>{for(const t of ['d5','f5'])terrain(g,c,t,{kind:'pillar',owner:c,until:10});mark(g,'e5',c,{radiationUntil:10});},bad:[['creuset:d3:d4','h8'],['creuset:d3:d4','d4']]});
ability('temple','pyrotechnics',{d3:'R'},'d4','e4',(g,c)=>{for(const t of ['d4','e4'])assert.equal(g.terrain[mirror(t,c)].kind,'fire');assert.equal(g.team[c].lizzie,1);},{setup:(g,c)=>g.team[c].lastActionWasMove=true,bad:[['d4','d4'],['d4','h8']],cdAdjust:()=>-1});
ability('temple','ripper',{d4:'N',d6:'r'},'d4','d4',(g,c)=>{live(on(g,'d4',c).defy,g);assert.equal(on(g,'d4',c).silence,undefined);assert.equal(can(g,c,'d6','d4'),false);assert.equal(g.team[c].lizzie,1);},{setup:(g,c)=>{g.team[c].lastActionWasMove=true;mark(g,'d4',c,{silence:10});},bad:[['a1','a1'],['d6','d6']],cdAdjust:()=>-1});
ability('temple','templeSolo',{d3:'R',d4:'r',d5:'n'},'d3','d4',(g,c)=>{assert.equal(piece(g,'d5',c),undefined);is(g,'d4',c,'r',other(c));assert.ok(E.stunnedAt(g,mirror('d4',c)));assert.equal(g.team[c].lizzie,0);},{setup:(g,c)=>g.team[c].lizzie=3,bad:[['d3','e3'],['d3','d2']]});
ability('nokko','amanite',{d3:'R',e6:'r'},'d4','d4',(g,c)=>{assert.equal(E.logicalPiece(g,mirror('d4',c)).kind,'mushroom_amanite');move(g,c,'e6','e4');assert.ok(E.stunnedAt(g,mirror('e4',c)));assert.equal(on(g,'d4',c).amaniteUsed,true);},{bad:[['d3','d3'],['h8','h8']]});
ability('nokko','dawncap',{d3:'R',d5:'n'},'e3','e3',(g,c)=>{assert.equal(E.logicalPiece(g,mirror('e3',c)).kind,'mushroom_dawn');move(g,c,'h8','g8');assert.equal(can(g,c,'d3','d5'),true);const before=g.slots[c].dawncap.readyAt;move(g,c,'d3','d5');assert.equal(g.slots[c].dawncap.readyAt,before-1);},{setup:(g,c)=>mark(g,'d3',c,{slow:10,silence:10}),bad:[['d3','d3'],['h8','h8']]});
ability('nokko','sporesource',{d3:'R',d5:'n',e5:'p',e4:'N'},'d3','d5',(g,c)=>{assert.ok(on(g,'d5',c).silence>g.turns[other(c)]);assert.ok(E.stunnedAt(g,mirror('e5',c)));assert.equal(on(g,'e4',c).amaniteUsed,false);},{setup:(g,c)=>{token(g,c,'e4','mushroom_amanite');mark(g,'e4',c,{amaniteUsed:true});},bad:[['a1','d5'],['d3','h8']]});

for(const z of cases)for(const c of ['w','b'])test(`${z.frame}:${z.id}:${c} effect, refusals, charge/CD and no mutation`,()=>{
 const g=lab(z.frame,c,z.pieces,z.enemy),s=g.slots[c][z.id],spec=E.FRAMES[z.frame].spells.find(x=>x.id===z.id),initial=s.remaining;z.setup(g,c);
 const source=mirror(z.from,c),target=mirror(z.to,c),actions=()=>E.spellActions(g,z.id);
 const pristine=JSON.stringify(E.snapshot(g));const offered=actions();assert.equal(JSON.stringify(E.snapshot(g)),pristine,'generation pure');assert.ok(offered.some(a=>a.from===source&&a.to===target),'valid command offered');
 for(const [a,b] of z.bad){const old=JSON.stringify(E.snapshot(g));assert.ok(!E.playSpell(g,z.id,mirror(a,c),mirror(b,c)),`invalid ${a}:${b}`);assert.equal(JSON.stringify(E.snapshot(g)),old,'refusal atomic');}
 s.remaining=0;assert.equal(actions().length,0,'exhausted');s.remaining=initial;
 const oldReady=s.readyAt;s.readyAt=g.turns[c]+2;assert.equal(actions().length,0,'cooldown');s.readyAt=oldReady;
 g.team[c].abilitiesDisabled=g.turns[c]+1;assert.equal(actions().length,0,'disabled by adverse effect');delete g.team[c].abilitiesDisabled;
 const start=g.turns[c],ply=g.ply;spell(g,c,z.id,z.from,z.to);assert.equal(g.ply,ply+1);assert.equal(g.chess.turn(),other(c));assert.equal(g.slots[c][z.id].remaining,initial-1);assert.equal(g.slots[c][z.id].readyAt,start+spec.cd+1+z.cdAdjust(),'cooldown clock');assert.equal(E.isCheck(g,c),false,'own king remains safe');z.check(g,c);
});
test('exact assigned 36 unique powers',()=>assert.deepEqual(cases.map(z=>z.frame+':'+z.id).sort(),['dante','garuda','hildryn','revenant','inaros','narin','citrine','hydroid','octavia','qorvex','temple','nokko'].flatMap(f=>E.FRAMES[f].spells.map(s=>f+':'+s.id)).sort()));

// Real cross-frame setup: Qorvex's pillar and Follie's anvil are walls,
// therefore Sandstorm must skip them rather than offer no rotation at all.
for(const c of ['w','b'])for(const [op,power,kind] of [['qorvex','chyrinka','pillar'],['follie','sketch','anvil']])test(`Inaros Sandstorm skips ${kind} created by ${op}, ${c}`,()=>{
 const g=lab('inaros',c,{d4:'R',d5:'n'},op);const t=c==='w'?'e5':'c5',landing=c==='w'?'e4':'c4';
 move(g,c,'d4','e4'); // create an actual opposing turn, then return to d4 after the cast
 // Instead of another turn (which could alter targets), the obstacle is placed for the next own cast.
 if(op==='qorvex')spell(g,c,power,t);else spell(g,c,power,'mode:anvil',t);
 move(g,c,'e4','d4');move(g,c,'h8','g8');
 assert.equal(g.terrain[mirror(t,c)].kind,kind);const until=g.terrain[mirror(t,c)].until;
 spell(g,c,'sandstorm','d4');is(g,landing,c,'n',other(c));assert.ok(E.stunnedAt(g,mirror(landing,c)));assert.equal(g.terrain[mirror(t,c)]?.kind,until>g.ply?kind:undefined);
});

for(const c of ['w','b']){
 test(`outer gate: all 36 non-starter powers unavailable before unlock in normal mode, ${c}`,()=>{
  for(const z of cases){const g=lab(z.frame,c,z.pieces,z.enemy,false);z.setup(g,c);assert.equal(E.spellActions(g,z.id).length,0,z.frame+':'+z.id);assert.ok(E.info(g,E.FRAMES[z.frame].spells.find(x=>x.id===z.id)).wait>0);}
 });
 test(`Dante Noctua refunds exactly one charge for two real pawn captures, ${c}`,()=>{
  const g=lab('dante',c,{d4:'P',e5:'p',f6:'n'});g.slots[c].lightverse.remaining=1;
  move(g,c,'d4','e5');assert.equal(g.team[c].pages,1);move(g,c,'h8','g8');move(g,c,'e5','f6');assert.equal(g.team[c].pages,0);assert.equal(g.slots[c].lightverse.remaining,2);assert.equal(g.slots[c].darkverse.remaining,2);
 });
 test(`Garuda non-pawn loss reduces current but not locked cooldown, ${c}`,()=>{
  const g=lab('garuda',c,{d4:'N',e3:'P',d6:'r',e6:'r'});g.slots[c].mirror.readyAt=8;g.slots[c].talons.readyAt=g.slots[c].talons.unlockAt=12;
  move(g,c,'a1','b1');move(g,c,'d6','d4');assert.equal(g.slots[c].mirror.readyAt,7);assert.equal(g.slots[c].talons.readyAt,12);move(g,c,'b1','a1');move(g,c,'e6','e3');assert.equal(g.slots[c].mirror.readyAt,7);
 });
 test(`Hildryn frontier shield on first ordinary crossing only, ${c}`,()=>{
  const g=lab('hildryn',c,{d4:'N',f4:'N'});move(g,c,'d4','e6');assert.equal(on(g,'e6',c).shield,true);assert.equal(on(g,'e6',c).shieldUntil-g.ply,5);move(g,c,'h8','g8');move(g,c,'f4','g6');assert.equal(on(g,'g6',c).shield,undefined);
 });
 test(`Revenant Mesmer freezes nonroyal attacker after a home-square capture, not away, ${c}`,()=>{
  const g=lab('revenant',c,{d2:'N',f4:'N',d5:'r',f6:'r'});move(g,c,'a1','b1');move(g,c,'d5','d2');move(g,c,'b1','a1');assert.ok(E.stunnedAt(g,mirror('d2',c)));move(g,c,'f6','f4');move(g,c,'a1','b1');assert.ok(!E.stunnedAt(g,mirror('f4',c)));
 });
 test(`Inaros heavy immunity contrasts with minor under active Aegis Storm, ${c}`,()=>{
  const g=lab('inaros',c,{d4:'R',f4:'N',e5:'n'},'hildryn');move(g,c,'a1','b1');spell(g,c,'aegis','e5');assert.equal(can(g,c,'d4','d8'),true);assert.equal(can(g,c,'f4','g6'),false);
 });
 test(`Narin noncharged Hakchum reaches ice cap and chills each actual orthogonal target, ${c}`,()=>{
  const g=lab('narin',c,{d3:'R',c4:'n',d5:'b',e4:'n',f4:'p'});g.team[c].ice=2;spell(g,c,'hakchum','frost:d3:d4','d4');assert.equal(g.team[c].ice,4);for(const t of ['c4','d5','e4']){live(on(g,t,c).givre,g);assert.ok(E.stunnedAt(g,mirror(t,c)));}assert.equal(on(g,'f4',c).givre,undefined);
 });
 test(`Citrine actual marked capture near prism grants exactly one shard/CD, not two, ${c}`,()=>{
  const g=lab('citrine',c,{d3:'R',d5:'n'});spell(g,c,'prismgem','e4');move(g,c,'h8','g8');mark(g,'d5',c,{crystalUntil:10,crystalOwner:c});g.slots[c].fractured.readyAt=8;move(g,c,'d3','d5');assert.equal(g.team[c].shards,1);assert.equal(g.slots[c].fractured.readyAt,7);
 });
 test(`Hydroid forced Tidal Surge arrival on earlier flood strips shield and slows, ${c}`,()=>{
  const g=lab('hydroid',c,{d3:'R',d6:'r',g6:'B'});spell(g,c,'tempest','d7','e7');move(g,c,'h8','g8');mark(g,'d6',c,{shield:true,shieldUntil:10});spell(g,c,'tidalsurge','d3','d5');is(g,'d7',c,'r',other(c));assert.equal(on(g,'d7',c).shield,undefined);assert.ok(on(g,'d7',c).floodSlow>g.turns[other(c)]);
 });
 test(`Octavia strong beat only refunds other active CDs, weak beat clears malus on quiet minor, ${c}`,()=>{
  const g=lab('octavia',c,{d3:'N'});g.slots[c].resonator.readyAt=7;spell(g,c,'mallet','e3');assert.equal(g.slots[c].resonator.readyAt,6);assert.equal(g.slots[c].mallet.readyAt,4);move(g,c,'h8','g8');mark(g,'d3',c,{silence:10});move(g,c,'d3','f4');assert.equal(on(g,'f4',c).silence,undefined);
 });
 test(`Qorvex pillar residual radiation after an enemy arrives, own ally unaffected, ${c}`,()=>{
  const g=lab('qorvex',c,{d3:'R',e6:'r'});spell(g,c,'chyrinka','d4');move(g,c,'e6','e4');live(on(g,'e4',c).radiationUntil,g);move(g,c,'d3','c3');move(g,c,'h8','g8');move(g,c,'c3','c4');assert.equal(on(g,'c4',c).radiationUntil,undefined);
 });
 test(`Temple ignores fire; normal pyro without previous move gives no Sync or Lizzie, ${c}`,()=>{
  const g=lab('temple',c,{d3:'R'});spell(g,c,'pyrotechnics','d4');assert.equal(g.team[c].lizzie,0);move(g,c,'h8','g8');terrain(g,c,'d4',{kind:'fire',owner:other(c),until:10});assert.equal(can(g,c,'d3','d4'),true);move(g,c,'d3','d4');is(g,'d4',c,'r');
 });
 test(`Nokko decomposition once, saved victim not in cemetery, mushroom consumed, ${c}`,()=>{
  const g=lab('nokko',c,{d4:'N',b2:'N',f4:'B',d6:'r',f6:'r'});token(g,c,'b2','mushroom_dawn');const victim=g.ids[mirror('d4',c)];move(g,c,'a1','b1');move(g,c,'d6','d4');assert.equal(g.ids[mirror('b2',c)],victim);assert.equal(g.team[c].decompositionUsed,true);assert.ok(!g.grave[c].some(x=>x.id===victim));move(g,c,'b1','a1');move(g,c,'f6','f4');assert.equal(g.grave[c].length,1);assert.equal(g.grave[c][0].type,'b');
 });
}
for(const c of ['w','b'])test(`Inaros Sandstorm skips an actual reserved balloon square, ${c}`,()=>{
 const t=c==='w'?'e5':'c5',landing=c==='w'?'e4':'c4',sketch=c==='w'?'f6':'b6';const g=lab('inaros',c,{d4:'R',d5:'n',[t]:'P'},'follie');
 move(g,c,'a1','b1');spell(g,c,'sketch','mode:effigy',sketch);move(g,c,'b1','a1');spell(g,c,'pleinair',t);assert.ok(Object.values(g.offboard).some(x=>x.square===mirror(t,c)));
 spell(g,c,'sandstorm','d4');is(g,landing,c,'n',other(c));assert.ok(Object.values(g.offboard).some(x=>x.square===mirror(t,c)));
});
for(const c of ['w','b'])test(`Inaros Sandstorm skips a blessed Koumei barrage stop tile, ${c}`,()=>{
 const t=c==='w'?'e5':'c5',landing=c==='w'?'e4':'c4',end=t[0]+'7';const g=lab('inaros',c,{d4:'R',d5:'n'},'koumei');g.rngSeed=7;
 move(g,c,'a1','b1');spell(g,c,'kumihimo',t,end);assert.equal(g.terrain[mirror(t,c)].mode,'barrage');
 spell(g,c,'sandstorm','d4');is(g,landing,c,'n',other(c));assert.equal(g.terrain[mirror(t,c)].mode,'barrage');
});
for(const c of ['w','b'])test(`Octavia actual Resonator pull into Mallet aura forbids immediate next capture, ${c}`,()=>{
 const g=lab('octavia',c,{d3:'R',b5:'B',a6:'r'});spell(g,c,'mallet','a2');move(g,c,'h8','g8');spell(g,c,'resonator','a2','a4');
 is(g,'a5',c,'r',other(c));assert.equal(E.logicalPiece(g,mirror('a4',c)).kind,'mallet');assert.ok(on(g,'a5',c).silence>g.turns[other(c)]);assert.equal(can(g,c,'a5','b5'),false,'pulled enemy cannot capture on upcoming turn');
 move(g,c,'g8','h8');move(g,c,'d3','d2');assert.equal(can(g,c,'a5','b5'),true,'only upcoming opposing turn prohibited');
});
for(const c of ['w','b'])test(`Octavia Resonator fallback without a Mallet does not falsely silence, ${c}`,()=>{
 const g=lab('octavia',c,{a2:'R',b5:'B',a6:'r'});spell(g,c,'resonator','a2','a4');is(g,'a5',c,'r',other(c));assert.equal(on(g,'a5',c).silence,undefined);assert.equal(can(g,c,'a5','b5'),true);
});
for(const c of ['w','b'])test(`Octavia Mallet silence from Resonator does not defeat Inaros heavy immunity, ${c}`,()=>{
 const g=lab('octavia',c,{d3:'R',b5:'B',a6:'r'},'inaros');spell(g,c,'mallet','a2');move(g,c,'h8','g8');spell(g,c,'resonator','a2','a4');is(g,'a5',c,'r',other(c));assert.equal(can(g,c,'a5','b5'),true);
});
