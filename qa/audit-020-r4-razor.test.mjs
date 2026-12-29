import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {attacked,boardMap,captureAllowed,protectionPurge} from '../public/echiquier/terrain.mjs';
import {geometryInfo,pieceStatuses,actionPreview} from '../public/echiquier/presentation.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';

const mirror=s=>s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
const flipFen=fen=>{const [board,turn,...rest]=fen.split(' ');return [board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()),turn==='w'?'b':'w',...rest].join(' ')};
const fx=(g,s)=>g.fx[g.ids[s]]||{};
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
const move=(from,to)=>({kind:'move',from,to});
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const setup=(color,op,fen='8/7k/3r4/4p3/3Q4/8/8/K7 w - - 0 1')=>E.newGame(color==='w'?'titania':op,color==='w'?op:'titania',color==='w'?fen:flipFen(fen),{rapid:true,seed:123});
const hasGuard=(g,s)=>pieceStatuses(g,s).some(x=>x.label==='Garde anti-pions (Ailes rasoirs)');
const hasShape=(g,s)=>pieceStatuses(g,s).some(x=>x.label==='Ailes rasoirs');
const key=(g)=>E.privateRepetitionKey(g);
function rekey(g){g.seen.clear();g.seen.set(key(g),1);}
function publicPiece(g,s){return projectPublic(g).board.find(x=>x.square===s);}
async function runner(g){
 const initial=encodeCanonical(g),entries=[];
 return {async do(intent){const before=encodeCanonical(g),r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'razor-'+entries.length,intent});assert.ok(r.ok,JSON.stringify(intent)+' '+r.code);assert.equal(encodeCanonical(g),before);g=r.state;entries.push(r.entry);return g;},async verify(){assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(g))),E.snapshot(g));}};
}
for(const color of ['w','b'])test('Pillage strips only Razorwing guard, once per activation, preserving form and canonical projection / '+color,async()=>{
 const s=x=>color==='w'?x:mirror(x),enemy=color==='w'?'b':'w',run=await runner(setup(color,'hildryn'));
 let g=await run.do(spell('razorwing',s('d4')));
 assert.equal(fx(g,s('d4')).razor,4);assert.equal(fx(g,s('d4')).razorGuardUntil,4);
 assert.equal(can(g,s('e5'),s('d4')),false);assert.equal(hasGuard(g,s('d4')),true);assert.equal(hasShape(g,s('d4')),true);
 assert.ok(publicPiece(g,s('d4')).statuses.some(x=>x.label==='Garde anti-pions (Ailes rasoirs)'));
 const action=E.spellActions(g,'pillage',s('d6')).find(a=>a.to===s('d4'));
 const preview=actionPreview(g,{action,spellId:'pillage',to:s('d4')});assert.match(preview.summary,/Garde anti-pions/);
 assert.equal(protectionPurge(g,boardMap(g.chess),s('d4'),enemy).active,true);
 g=await run.do(spell('pillage',s('d6'),s('d4')));
 assert.equal(fx(g,s('d6')).pillageHeavy,5);
 assert.equal(fx(g,s('d4')).razor,4);assert.equal(fx(g,s('d4')).razorGuardUntil,undefined);
 assert.ok(protectionPurge(g,boardMap(g.chess),s('d4'),enemy).active===false);
 assert.equal(hasGuard(g,s('d4')),false);assert.equal(hasShape(g,s('d4')),true);
 assert.ok(publicPiece(g,s('d4')).geometry.includes('Ailes rasoirs'));assert.ok(!publicPiece(g,s('d4')).statuses.some(x=>x.label==='Garde anti-pions (Ailes rasoirs)'));
 assert.equal(can(g,s('d4'),s('e6')),true);assert.equal(can(g,s('d4'),s('d7')),false);
 assert.ok(attacked(g,boardMap(g.chess),s('e6'),color,g.terrain,s('d4')));assert.ok(!attacked(g,boardMap(g.chess),s('d7'),color,g.terrain,s('d4')));
 assert.equal(E.isCheck(g,enemy),false);
 g=await run.do(move(s('a1'),s('b1')));assert.ok(can(g,s('e5'),s('d4')),'pawn capture is now legal');
 await run.verify();
 // Explicitly accelerate the cooldown ONLY to exercise two purges before expiry.
 // In real play cooldown 5 ordinarily outlasts the original 2-turn protection.
 g.slots[enemy].pillage.readyAt=g.turns[enemy];
 assert.ok(E.playSpell(g,'pillage',s('e5'),s('d4')));
 assert.equal(fx(g,s('e5')).pillageHeavy,undefined,'already removed guard is not a second heavy refund');
});

for(const color of ['w','b'])test('Razorwing form safety extension does not prolong its guard / '+color,async()=>{
 const s=x=>color==='w'?x:mirror(x),enemy=color==='w'?'b':'w',run=await runner(setup(color,'volt','4k3/8/8/4p3/3Q4/8/8/K7 w - - 0 1'));
 let g=await run.do(spell('razorwing',s('d4')));
 assert.equal(fx(g,s('d4')).razorGuardUntil,4);
 await run.do(move(s('e8'),s('d8')));await run.do(move(s('a1'),s('b1')));
 g=await run.do(move(s('d8'),s('d7')));
 assert.equal(g.ply,4);assert.equal(fx(g,s('d4')).razor,5,'shape deferred to preserve previous mover royal safety');
 assert.ok(!(fx(g,s('d4')).razorGuardUntil>g.ply),'guard expires independently');assert.equal(hasGuard(g,s('d4')),false);
 assert.equal(hasShape(g,s('d4')),true);assert.equal(E.isCheck(g,enemy),false);
 assert.equal(captureAllowed(g,boardMap(g.chess),s('e5'),s('d4'),true),true);
 await run.verify();
});
test('Sonar bypasses active guard without purging the form or guard',async()=>{
 const run=await runner(setup('w','banshee'));
 let g=await run.do(spell('razorwing','d4'));
 g=await run.do(spell('sonar','d4'));
 assert.equal(fx(g,'d4').razorGuardUntil,4);assert.equal(fx(g,'d4').razor,4);assert.ok(hasGuard(g,'d4'));
 g=await run.do(move('a1','b1'));assert.ok(can(g,'e5','d4'));g=await run.do(move('e5','d4'));assert.equal(g.chess.get('d4')?.color,'b');
 await run.verify();
});
for(const [op,id,from,to,after] of [
 ['nyx','bolts','d4','d4','d4'],
 ['cyte09','neutralize','d6','d4',null],
 ['styanax','tharros','d4','d4','d3'],
 ['hildryn','pillage','d6','d4','d4'],
])test('Central purge semantics / '+op,async()=>{
 const fen=op==='styanax'?'8/7k/8/3r4/3Q4/8/8/K7 w - - 0 1':undefined;
 const run=await runner(setup('w',op,fen));
 let g=await run.do(spell('razorwing','d4'));
 if(after===null){assert.ok(!E.spellActions(g,id,from).some(x=>x.to===to),'Neutralize excludes queen by type even in Razorwing');return}
 g=await run.do(spell(id,from,to));assert.equal(fx(g,after).razor,4);assert.equal(fx(g,after).razorGuardUntil,undefined);
 assert.equal(hasShape(g,after),true);assert.equal(hasGuard(g,after),false);
 await run.verify();
});

test('Razorwing guard is strict codec state and independently normalized in repetition key',()=>{
 const g=setup('w','hildryn'),id=g.ids.d4;
 g.fx[id]={razor:5,razorGuardUntil:4};const active=key(g);delete g.fx[id].razorGuardUntil;const stripped=key(g);assert.notEqual(active,stripped);
 g.fx[id].razorGuardUntil=0;assert.equal(key(g),stripped,'expired guard does not change repetition state');
 g.fx[id].razorGuardUntil=4;rekey(g);assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(g))),E.snapshot(g));
 for(const bad of [4.1,'4',6,-1]){g.fx[id].razorGuardUntil=bad;assert.throws(()=>encodeCanonical(g),/razorGuardUntil|Razorwing/);}
 g.fx[id]={razorGuardUntil:4};assert.throws(()=>encodeCanonical(g),/razorGuardUntil|Razorwing/);
});

for(const type of ['belly','balloon'])test('Synthetic clock fixture: Razorwing storage '+type+' preserves independent guard policy',async()=>{
 // Real Feast and Plein Air exclude queen; this synthetic canonical state
 // tests the shared storage/return codec paths without claiming reachability.
 const owner=type==='belly'?'grendel':'follie';
 const g=E.newGame(owner,'titania','7k/8/8/8/3R4/8/8/K7 w - - 0 1',{rapid:true,seed:123});
 const id='b:e5',entry={id,p:{type:'q',color:'b'},fx:{razor:4,razorGuardUntil:3},square:'e5',owner:'w',type,until:type==='belly'?6:4};
 if(type==='belly')Object.assign(entry,{storedPly:0,storedTurns:{w:0,b:0},frozen:null});
 g.offboard[id]=entry;rekey(g);const run=await runner(g);
 await run.do(move('a1','b1'));let h=await run.do(move('h8','g8'));
 if(type==='belly'){
   h=await run.do(spell('regurgitate','belly:'+encodeURIComponent(id)+':d4','d5'));
   const landed=Object.keys(h.ids).find(s=>h.ids[s]===id);assert.ok(landed);
   assert.equal(fx(h,landed).razor,6);assert.equal(fx(h,landed).razorGuardUntil,5);assert.ok(hasGuard(h,landed));
 }else{
   await run.do(move('b1','a1'));h=await run.do(move('g8','h8'));
   const landed=Object.keys(h.ids).find(s=>h.ids[s]===id);assert.ok(landed);assert.equal(hasGuard(h,landed),false);
   assert.ok(!(fx(h,landed).razorGuardUntil>h.ply));
 }
 await run.verify();
});
for(const color of ['w','b'])test('Xaku Vast explicitly spares Razorwing shape geometry, not ordinary queen / '+color,async()=>{
 const s=x=>color==='w'?x:mirror(x),run=await runner(setup(color,'xaku'));
 let g=await run.do(spell('razorwing',s('d4')));
 g=await run.do(spell('vast','global'));
 assert.ok(g.team[color].xakuSlow>g.turns[color]);assert.equal(fx(g,s('d4')).razor,4);
 assert.ok(can(g,s('d4'),s('e6')),'transformed knight leap exempt from Vast');assert.ok(attacked(g,boardMap(g.chess),s('e6'),color,g.terrain,s('d4')));
 const ordinary=await runner(setup(color,'xaku','7k/8/8/8/8/8/Q7/K7 b - - 0 1'));
 const h=await ordinary.do(spell('vast','global'));assert.ok(can(h,s('a2'),s('g2')));assert.ok(!can(h,s('a2'),s('h2')),'ordinary queen reduced to 6');
 await ordinary.verify();
 await run.verify();
});

test('Hydroid flood strips Razorwing guard on actual arrival without changing shape',async()=>{
 const run=await runner(setup('w','hydroid','8/7k/3r4/8/3Q4/8/8/K7 b - - 0 1'));
 await run.do(spell('tempest','e6','f6'));let g=await run.do(spell('razorwing','d4'));
 assert.equal(fx(g,'d4').razorGuardUntil,5);
 await run.do(move('h7','g7'));g=await run.do(move('d4','e6'));
 assert.equal(g.chess.get('e6')?.type,'q');assert.equal(fx(g,'e6').razor,5);assert.equal(fx(g,'e6').razorGuardUntil,undefined);
 assert.ok(hasShape(g,'e6'));assert.equal(hasGuard(g,'e6'),false);assert.ok(fx(g,'e6').floodSlow>g.turns.w);
 await run.verify();
});
test('Solo and public geometry text describe range-limited Ailes rasoirs instead of advertising a disabled jump',async()=>{
 const run=await runner(setup('w','valkyr','8/7k/8/3r4/3Q4/8/8/K7 w - - 0 1'));
 await run.do(spell('razorwing','d4'));const g=await run.do(spell('warcry','d5'));
 assert.equal(can(g,'d4','e6'),false);assert.equal(can(g,'d4','e4'),true);
 assert.match(geometryInfo(g,'d4'),/saut.*bloqué/);assert.equal(publicPiece(g,'d4').geometry,geometryInfo(g,'d4'));
 await run.verify();
});
