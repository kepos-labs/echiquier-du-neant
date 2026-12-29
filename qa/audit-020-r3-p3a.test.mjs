import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const mirror=s=>/^[a-h][1-8]$/.test(s)?s[0]+(9-Number(s[1])):s;
function make(frame,raw,c,op='volt'){
 const S=c==='w'?s=>s:mirror, enemy=c==='w'?'b':'w';
 const pieces=Object.fromEntries(Object.entries({a1:'K',h8:'k',...raw}).map(([s,p])=>[S(s),c==='w'?p:p===p.toUpperCase()?p.toLowerCase():p.toUpperCase()]));
 const fen=Array.from({length:8},(_,i)=>{let r='',n=0;for(const f of 'abcdefgh'){const p=pieces[f+(8-i)];if(p){if(n)r+=n;n=0;r+=p;}else n++;}return r+(n||'');}).join('/')+' '+c+' - - 0 1';
 const g=E.newGame(c==='w'?frame:op,c==='b'?frame:op,fen,{rapid:true,seed:9});
 return {g,c,enemy,S,fx:s=>g.fx[g.ids[S(s)]]||{},p:s=>g.chess.get(S(s)),tile:s=>g.terrain[S(s)],can:(a,b)=>E.normalMoves(g,S(a)).some(m=>m.to===S(b)),move:(a,b)=>assert.ok(E.playMove(g,S(a),S(b)),`${a}-${b}`),spell:(id,a,b=a)=>assert.ok(E.playSpell(g,id,S(a),S(b)),id),reject:(id,a,b=a)=>{const prev=E.snapshot(g);assert.equal(E.playSpell(g,id,S(a),S(b)),false,`${id} ${a}-${b}`);assert.deepEqual(E.snapshot(g),prev);}};
}
const rows=[];
function power(frame,id,raw,from,to,assertion,invalid,setup=()=>{}){rows.push({frame,id,raw,from,to,assertion,invalid,setup});}
power('ember','fireball',{d4:'R',e6:'r'},'e4','e4',x=>{assert.equal(x.tile('e4').kind,'fire');assert.equal(x.can('e6','e3'),false);},['d4']);
power('ember','immolate',{d4:'R'},'d4','d4',x=>{assert.ok(E.burnedAt(x.g,x.S('d4')));assert.equal(x.g.flames[x.c],1);},['a1']);
power('ember','inferno',{d4:'R'},'grave:test','e2',x=>{assert.equal(x.p('e2').type,'p');assert.equal(x.g.flames[x.c],0);assert.equal(x.g.grave[x.c].length,0);},['grave:test','e3'],x=>{x.g.flames[x.c]=1;x.g.grave[x.c]=[{id:'test',type:'p',color:x.c}];});
power('frost','freeze',{d4:'R',e6:'p'},'e5','e5',x=>{assert.equal(x.tile('e5').kind,'ice');x.move('e6','e5');assert.equal(x.p('e4').type,'p');},['d4']);
power('frost','globe',{d3:'P',g6:'r'},'d3','d3',x=>{for(const t of ['c4','d4','e4'])assert.equal(x.tile(t).kind,'wall');},['a1']);
power('frost','avalanche',{d4:'R',e4:'n',c4:'P'},'d4','d4',x=>{assert.equal(E.frozenAt(x.g,x.S('e4')),true);assert.equal(E.frozenAt(x.g,x.S('c4')),true);},['a1']);
power('loki','decoy',{d4:'R',e6:'r'},'e4','e4',x=>{assert.equal(E.logicalPiece(x.g,x.S('e4')).kind,'decoy');x.move('e6','e4');assert.equal(x.g.grave[x.c].length,0);},['d4']);
power('loki','transposition',{d4:'R',f4:'B'},'d4','f4',x=>{assert.equal(x.p('d4').type,'b');assert.equal(x.p('f4').type,'r');},['d4','a1']);
power('loki','disarm',{d4:'R',f6:'r'},'global','global',x=>{assert.ok(x.can('f6','f4'));assert.equal(x.can('f6','f3'),false);},['d4']);
power('nova','wormhole',{d4:'R',e6:'p'},'e5','f3',x=>{assert.equal(x.tile('e5').exit,x.S('f3'));x.move('e6','e5');assert.equal(x.p('f3').type,'p');},['e5','d4']);
power('nova','antimatter',{d4:'R',f5:'p'},'d4','e4',x=>{assert.equal(x.tile('e4').kind,'orb');x.move('h8','g8');const turns=x.g.turns[x.c];x.spell('orbmove','e4','f5');assert.equal(x.p('f5'),undefined);assert.equal(x.g.turns[x.c],turns);},['d4','f4']);
power('nova','molecular',{d4:'P',f6:'r'},'mode:slow','mode:slow',x=>{assert.ok(x.can('f6','f1'));assert.equal(x.can('f6','f8'),true);assert.ok(x.g.team[x.enemy].slow>x.g.turns[x.enemy]);},['mode:wrong']);
power('limbo','banish',{d4:'R',d6:'r'},'d4','d4',x=>{assert.ok(x.fx('d4').rift>x.g.ply);assert.equal(x.can('d6','d4'),false);assert.equal(x.can('d6','d3'),true);},['a1']);
power('limbo','stasis',{d4:'R',f6:'r'},'global','global',x=>{assert.equal(E.frozenAt(x.g,x.S('f6')),true);assert.equal(E.frozenAt(x.g,x.S('d4')),false);},['d4'],x=>{x.g.fx[x.g.ids[x.S('f6')]]={rift:20,riftOwner:x.enemy};});
power('limbo','cataclysm',{d4:'R',e5:'n'},'e4','e4',x=>{assert.ok(x.fx('d4').rift>x.g.ply);assert.equal(x.fx('d4').riftGroup,x.fx('e5').riftGroup);},['b2']);
power('saryn','spores',{d4:'R',e6:'p',f6:'n'},'e6','e6',x=>{assert.equal(x.fx('e6').spores,1);x.move('h8','g8');assert.equal(x.fx('f6').spores,1);},['a1']);
power('saryn','molt',{d4:'R',d6:'r'},'d4','e4',x=>{assert.equal(x.p('e4').type,'r');assert.equal(E.logicalPiece(x.g,x.S('d4')).kind,'molt');x.move('d6','d4');assert.equal(x.fx('d4').spores,1);},['d4','e5']);
power('saryn','miasma',{d4:'R',e6:'p',f6:'n'},'global','global',x=>{assert.equal(x.p('e6'),undefined);assert.equal(E.frozenAt(x.g,x.S('f6')),true);},['e6'],x=>{x.g.fx[x.g.ids[x.S('e6')]]={sporeOwner:x.c,spores:2};x.g.fx[x.g.ids[x.S('f6')]]={sporeOwner:x.c,spores:1};});
power('protea','fan',{d4:'R',e6:'r'},'e5','f5',x=>{assert.equal(x.tile('e5').kind,'noStop');assert.equal(x.can('e6','e5'),false);assert.ok(x.can('e6','e4'));},['e5','f4']);
power('protea','artillery',{d4:'R',e7:'p'},'d4','e4',x=>{assert.equal(E.logicalPiece(x.g,x.S('e4')).kind,'turret');x.move('e7','e5');assert.equal(x.p('e5'),undefined);assert.equal(x.p('e4'),undefined);},['d4','f4']);
power('protea','anchor',{d4:'R'},'d4','d4',x=>{assert.equal(x.fx('d4').anchor,x.S('d4'));x.move('h8','g8');x.move('d4','e4');x.move('g8','h8');x.g.frozen[x.g.ids[x.S('e4')]]={color:x.c,until:99};x.spell('anchorRecall','e4','d4');assert.equal(x.p('d4').type,'r');assert.equal(E.frozenAt(x.g,x.S('d4')),false);assert.equal(x.g.chess.turn(),x.c);},['a1']);
power('ivara','sleep',{d4:'B',f6:'r',e4:'p'},'d4','f6',x=>assert.equal(E.frozenAt(x.g,x.S('f6')),true),['d4','e4']);
power('ivara','zipline',{d3:'P',d5:'p'},'d4','d7',x=>{assert.equal(x.tile('d4').exit,x.S('d7'));x.move('h8','g8');x.move('d3','d4');x.move('g8','h8');x.move('d4','d7');assert.equal(x.p('d7').type,'p');assert.equal(x.g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'-');},['d4','e5']);
power('ivara','artemis',{d4:'B',f6:'n',c5:'r'},'d4','f6',x=>{assert.equal(x.p('f6'),undefined);assert.equal(x.p('d4').type,'b');},['d4','c5']);
power('wisp','reservoir',{d4:'R'},'mode:haste','d3',x=>{assert.equal(x.tile('d3').mode,'haste');assert.equal(x.tile('d3').until,null);},['mode:haste','d6']);
power('wisp','willo',{d4:'R'},'d4','d4',x=>{assert.equal(x.fx('d4').willoDest,x.S('d6'));x.move('h8','g8');x.spell('willoRecall','d4','d6');assert.equal(x.p('d6').type,'r');assert.equal(x.g.chess.turn(),x.c);},['a1']);
power('wisp','solar',{d4:'P',d6:'r'},'d4','d4',x=>{x.move('h8','g8');assert.equal(E.frozenAt(x.g,x.S('d6')),true);},['a1']);
power('ash','shuriken',{d4:'R',d6:'p',f6:'r'},'d4','d6',x=>{assert.ok(x.fx('d6').noAdvanceUntil>x.g.turns[x.enemy]);assert.equal(x.can('d6','d5'),false);},['d4','f6']);
power('ash','smoke',{d4:'R',f5:'n',e4:'Q'},'d4','d4',x=>{assert.ok(x.fx('d4').smoke>x.g.ply);assert.equal(x.can('f5','d4'),false);},['e4']);
power('ash','fatalteleport',{d4:'R',e5:'n',d5:'P'},'d4','e5',x=>{assert.equal(x.p('e6').type,'r');assert.equal(E.frozenAt(x.g,x.S('e5')),true);},['a1','e5']);
power('oberon','smite',{d4:'R',e5:'n',f6:'p'},'e5','e5',x=>{assert.equal(x.p('e6').type,'n');assert.ok(x.fx('f6').silence>x.g.turns[x.enemy]);},['h8']);
power('oberon','hallowed',{d4:'R'},'d4','d4',x=>{for(const s of ['c4','d4','e4'])assert.equal(x.tile(s).kind,'blessed');assert.equal(x.g.corrosion[x.S('d4')],undefined);},['a4'],x=>{x.g.terrain[x.S('c4')]={kind:'fire',owner:x.enemy,until:20};x.g.corrosion[x.S('d4')]={owner:x.enemy,until:20};});
power('oberon','reckoning',{d4:'R',e4:'n',e5:'p'},'d4','d4',x=>{assert.equal(E.frozenAt(x.g,x.S('e4')),true);assert.equal(E.frozenAt(x.g,x.S('e5')),false);},['a1']);
power('sevagoth','reap',{d4:'P',d6:'n'},'f5','f5',x=>{assert.equal(x.tile('f5').kind,'reap');x.move('d6','f5');assert.equal(x.tile('f5'),undefined);assert.equal(x.fx('f5').silence,x.g.turns[x.enemy]+1);},['d4']);
power('sevagoth','gloom',{e4:'P',d5:'r'},'e4','e4',x=>{assert.ok(x.can('d5','d7'));assert.equal(x.can('d5','d8'),false);},['a1']);
power('sevagoth','summonshadow',{d4:'R'},'b2','b2',x=>{assert.equal(E.logicalPiece(x.g,x.S('b2')).kind,'shadow');assert.equal(x.fx('b2').expires-x.g.ply,7);},['c3']);
assert.deepEqual(rows.map(r=>`${r.frame}:${r.id}`),E.FRAME_TIERS[2].keys.slice(0,12).flatMap(f=>E.FRAMES[f].spells.map(s=>`${f}:${s.id}`)));
for(const r of rows)test(`${r.frame}:${r.id} — mirror, positive effect, illegal target, charge, cooldown`,()=>{
 for(const c of ['w','b']){
  const x=make(r.frame,r.raw,c),{g,S}=x;r.setup(x);const slot=g.slots[c][r.id],remaining=slot.remaining,turns=g.turns[c],ply=g.ply;
  x.reject(r.id,...r.invalid);const snap=E.snapshot(g);const actions=E.spellActions(g,r.id,S(r.from));assert.ok(actions.some(a=>a.to===S(r.to)),`${c}: positive action`);assert.deepEqual(E.snapshot(g),snap);
  slot.remaining=0;x.reject(r.id,r.from,r.to);slot.remaining=remaining;
  const readyAt=slot.readyAt;slot.readyAt=turns+1;x.reject(r.id,r.from,r.to);slot.readyAt=readyAt;
  x.spell(r.id,r.from,r.to);assert.equal(slot.remaining,remaining-1);assert.equal(g.turns[c],turns+1);assert.equal(g.ply,ply+1);assert.equal(slot.readyAt,g.turns[c]+E.FRAMES[r.frame].spells.find(s=>s.id===r.id).cd);assert.equal(E.isCheck(g,c),false);
  r.assertion(x);
 }
});
test('Loki Switch Teleport exchanges exactly, even if a piece occupies a Nova portal',()=>{
 for(const c of ['w','b']){const x=make('loki',{d4:'R',f4:'B'},c,'nova'),{g,S,enemy}=x;g.terrain[S('f4')]={kind:'portal',owner:enemy,exit:S('f6'),until:20};g.terrain[S('f6')]={kind:'portal',owner:enemy,exit:S('f4'),until:20};x.spell('transposition','d4','f4');assert.equal(x.p('d4').type,'b');assert.equal(x.p('f4')?.type,'r');assert.equal(x.p('f6'),undefined);}
});
test('Loki Switch Teleport exchanges exactly on Frost ice',()=>{
 for(const c of ['w','b']){const x=make('loki',{d4:'R',f4:'B'},c,'frost'),{g,S,enemy}=x;g.terrain[S('f4')]={kind:'ice',owner:enemy,until:20};x.spell('transposition','d4','f4');assert.equal(x.p('d4').type,'b');assert.equal(x.p('f4')?.type,'r');assert.equal(x.p('g4'),undefined);}
});
test('Loki vs Nova: two real turns establish occupied portal, teleport must not reactivate it',()=>{
 for(const c of ['w','b']){const x=make('loki',{d3:'R',f4:'B',e7:'p'},c,'nova'),{g,S}=x;
  x.move('a1','b1');x.spell('wormhole','d4','f5');x.move('d3','d4');assert.equal(x.p('f5')?.type,'r');x.move('e7','e6');x.spell('transposition','f5','f4');assert.equal(x.p('f5')?.type,'b');assert.equal(x.p('f4')?.type,'r');assert.equal(x.p('d4'),undefined);
 }
});
test('Frost Avalanche respects opposing active Immolation, but freezes ordinary nearby pieces',()=>{
 for(const c of ['w','b']){const x=make('frost',{d4:'R',e4:'n',c4:'p'},c,'ember'),{g,S,enemy}=x;g.team[enemy].immolationId=g.ids[S('e4')];x.spell('avalanche','d4');assert.equal(E.frozenAt(g,S('e4')),false);assert.equal(E.frozenAt(g,S('c4')),true);}
});
test('Protea bonus Recall on enemy artillery line cannot trigger turret until a main movement',()=>{
 for(const c of ['w','b']){const x=make('protea',{d4:'P',e5:'r'},c,'protea');x.spell('anchor','d4');x.spell('artillery','e5','e4');x.move('d4','d5');x.move('h8','g8');x.spell('anchorRecall','d5','d4');assert.equal(x.p('d4')?.type,'p');assert.equal(E.logicalPiece(x.g,x.S('e4')).kind,'turret');}
});
test('Wisp Solar Gate delayed freeze respects enemy Hallowed Ground',()=>{
 for(const c of ['w','b']){const x=make('wisp',{d3:'P',d6:'r',d7:'n'},c,'oberon');x.spell('solar','d3');x.spell('hallowed','d6');assert.equal(E.frozenAt(x.g,x.S('d6')),false);assert.equal(E.frozenAt(x.g,x.S('d7')),true);}
});
test('Nova Speedva allows advanced pawn double-step, never en passant on advanced pawn',()=>{
 for(const c of ['w','b']){const x=make('nova',{d4:'P',e6:'p'},c);x.g.fx[x.g.ids[x.S('d4')]]={hasMoved:true};x.spell('molecular','mode:speed');x.move('h8','g8');x.move('d4','d6');assert.equal(x.g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'-');}
});
test('Ember material witness: two kings with affordable Inferno can be checkmate in two actions',()=>{
 const g=E.newGame('ember','volt','7k/8/6K1/8/8/8/8/8 w - - 0 1',{seed:9,rapid:true});g.turns.w=8;g.turns.b=8;g.flames.w=5;g.grave.w=[{type:'q',color:'w',id:'lost-q'}];for(const s of Object.values(g.slots.b))s.remaining=0;assert.equal(E.outcome(g),null);assert.ok(E.playSpell(g,'inferno','grave:lost-q','b2'));assert.deepEqual(E.normalMoves(g).map(m=>m.from+m.to),['h8g8']);assert.ok(E.playMove(g,'h8','g8'));assert.ok(E.playMove(g,'b2','g7'));assert.equal(E.outcome(g).winner,'w');
});
